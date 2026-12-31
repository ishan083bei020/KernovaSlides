import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';
import {
  beginText,
  endText,
  setFillingRgbColor,
  setFontAndSize,
  setTextMatrix,
  showText,
  PDFHexString,
  type PDFDocument,
  type PDFFont,
  type PDFOperator,
  type PDFPage,
} from 'pdf-lib';
import { readRegularFile } from './node-file-system.js';

export interface PlaceholderFont {
  /** Shapes text; pdf-lib alone drops the glyph offsets that place Devanagari vowel signs. */
  shaper: fontkit.Font;
  embedded: PDFFont;
}

export interface TextPlacement {
  x: number;
  y: number;
  size: number;
  maxWidth: number;
  color: [number, number, number];
}

const FONT_DIRECTORY = new URL('../assets/fonts/', import.meta.url);

// pdf-lib expects its own fontkit fork, whose Indic shaper is broken. This adapts
// the maintained release, which only lacks the fork's streaming subset encoder.
const pdfFontkit = {
  create(bytes: Uint8Array) {
    const font = openFont(bytes);
    const createSubset = font.createSubset.bind(font);
    font.createSubset = () => {
      const subset = createSubset();
      return Object.assign(subset, {
        encodeStream() {
          const stream = {
            on(event: string, listener: (bytes?: Uint8Array) => void) {
              if (event === 'data') listener(subset.encode());
              if (event === 'end') listener();
              return stream;
            },
          };
          return stream;
        },
      });
    };
    return font;
  },
};

function openFont(bytes: Uint8Array): fontkit.Font {
  const font = fontkit.create(Buffer.from(bytes));
  if (!font || !('layout' in font)) throw new Error('The bundled placeholder font cannot be read.');
  return font;
}

export async function embedPlaceholderFonts(deck: PDFDocument): Promise<{ regular: PlaceholderFont; bold: PlaceholderFont }> {
  deck.registerFontkit(pdfFontkit as unknown as Parameters<PDFDocument['registerFontkit']>[0]);
  const load = async (filename: string): Promise<PlaceholderFont> => {
    const bytes = await readRegularFile(fileURLToPath(new URL(filename, FONT_DIRECTORY)));
    return { shaper: openFont(bytes), embedded: await deck.embedFont(bytes, { subset: true }) };
  };
  return { regular: await load('NotoSans-Regular.ttf'), bold: await load('NotoSans-Bold.ttf') };
}

export function drawPlaceholderText(page: PDFPage, text: string, font: PlaceholderFont, placement: TextPlacement): void {
  const { size, maxWidth, x, y, color } = placement;
  const line = fitText(text, font.shaper, maxWidth / size * font.shaper.unitsPerEm);
  if (!line) return;
  const { glyphs, positions } = font.shaper.layout(line);
  const codes = font.embedded.encodeText(line).asString().match(/.{4}/g) ?? [];
  const scale = size / font.shaper.unitsPerEm;
  const operators: PDFOperator[] = [
    beginText(),
    setFillingRgbColor(...color),
    setFontAndSize(page.node.newFontDictionary(font.embedded.name, font.embedded.ref), size),
  ];
  // Glyphs that follow their natural advance share one operator, which keeps text selectable.
  let run = '';
  let pen = 0;
  let natural = { x: Number.NaN, y: Number.NaN };
  const flush = (): void => {
    if (run) operators.push(showText(PDFHexString.of(run)));
    run = '';
  };
  positions.forEach((position, index) => {
    const at = { x: pen + position.xOffset, y: position.yOffset };
    if (at.x !== natural.x || at.y !== natural.y) {
      flush();
      operators.push(setTextMatrix(1, 0, 0, 1, x + at.x * scale, y + at.y * scale));
    }
    run += codes[index];
    natural = { x: at.x + (glyphs[index]?.advanceWidth ?? 0), y: at.y };
    pen += position.xAdvance;
  });
  flush();
  page.pushOperators(...operators, endText());
}

/** One line in font units: characters outside the font become `?` and long text ends in an ellipsis. */
function fitText(text: string, font: fontkit.Font, maxWidth: number): string {
  const clusters: string[] = [];
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  for (const { segment } of segmenter.segment(text.normalize('NFC').replace(/\s+/g, ' ').trim())) {
    if (clusters.length > MAX_LINE_CLUSTERS) break;
    const visible = [...segment].filter((character) => covers(font, character) || !IGNORABLE.test(character));
    clusters.push(visible.every((character) => covers(font, character)) ? visible.join('') : '?');
  }
  const fits = (line: string): boolean => font.layout(line).advanceWidth <= maxWidth;
  const whole = clusters.join('');
  if (fits(whole)) return whole;
  const shortened = (count: number): string => `${clusters.slice(0, count).join('').trimEnd()}…`;
  let low = 0;
  let high = clusters.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(shortened(middle))) low = middle;
    else high = middle - 1;
  }
  return shortened(low);
}

// More than any slide line can show; keeps very long captions fast.
const MAX_LINE_CLUSTERS = 1_000;
const IGNORABLE = /[\p{Default_Ignorable_Code_Point}\p{Cc}]/u;

function covers(font: fontkit.Font, character: string): boolean {
  return font.hasGlyphForCodePoint(character.codePointAt(0)!);
}
