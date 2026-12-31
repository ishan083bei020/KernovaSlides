import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { assembleDeck } from '../.build/core/deck-assembler.js';

async function placeholder(title, caption = '') {
  const { bytes } = await assembleDeck(
    [{ kind: 'placeholder', slideId: '001-video', title, caption, poster: null }],
    'Deck',
  );
  const task = getDocument({ data: Uint8Array.from(bytes), verbosity: 0, useSystemFonts: false });
  try {
    const page = await (await task.promise).getPage(1);
    const { items } = await page.getTextContent();
    const lines = new Map();
    for (const item of items) {
      const baseline = item.transform[5];
      const key = [...lines.keys()].find((y) => Math.abs(y - baseline) < 5) ?? baseline;
      lines.set(key, (lines.get(key) ?? '') + item.str);
    }
    return {
      bytes,
      width: page.getViewport({ scale: 1 }).width,
      right: Math.max(...items.map((item) => item.transform[4] + item.width)),
      lines: [...lines].sort(([a], [b]) => b - a).map(([, text]) => text),
    };
  } finally {
    await task.destroy();
  }
}

test('placeholder pages keep Greek, Cyrillic and Vietnamese titles and captions', async () => {
  const { lines, bytes } = await placeholder('Μαγνητική ροή Φ', 'Схема · Tiếng Việt · e\u0301');
  assert.equal(lines[0], 'Μαγνητική ροή Φ');
  assert.equal(lines.at(-1), 'Схема · Tiếng Việt · é');
  assert.ok(bytes.length < 200_000, `only used glyphs are embedded, got ${bytes.length} bytes`);
});

test('placeholder pages shape Devanagari instead of drawing characters in typed order', async () => {
  const { lines } = await placeholder('हिन्दी', 'क्षेत्र');
  // The vowel sign i is typed after its consonant but drawn before it.
  assert.ok(lines[0].startsWith('ि'), lines[0]);
  assert.ok(!lines.join('').includes('?'));
});

test('characters outside the font become one ? each and never fail the export', async () => {
  assert.equal((await placeholder('A 磁 👩‍🔬 B')).lines[0], 'A ? ? B');
  assert.equal((await placeholder('x\u0007\ufe0fy \ud800')).lines[0], 'xy ?');
  await placeholder('', '\u0301\u094d\u093f\u200d');
});

test('long placeholder text is cut to the page width without splitting a syllable', async () => {
  const { lines, right, width } = await placeholder('की'.repeat(5_000), 'caption '.repeat(5_000));
  assert.ok(right < width, `${right} must be inside ${width}`);
  assert.match(lines[0], /^(की)+…$/u);
  assert.match(lines.at(-1), /^caption .*…$/);
});

test('the build ships the placeholder fonts with their license', async () => {
  const license = await readFile(new URL('../.build/assets/fonts/OFL.txt', import.meta.url), 'utf8');
  assert.match(license, /SIL Open Font License, Version 1\.1/);
});
