import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateMockPages as beamerPages } from '../.build/engines/beamer.js';
import { SLIDE_LAYOUTS, isSnippetLayout, layoutSource, snippetSource } from '../.build/engines/layouts.js';
import { estimateMockPages as typstPages } from '../.build/engines/typst.js';

test('Beamer layout treats LaTeX syntax in titles as text and uses a fragile frame for code', () => {
  const source = layoutSource('beamer', 'code', 'Rate_1 & {2%} #1 $ ~ ^ \\ [data]\nNext');
  assert.ok(source.includes(String.raw`\frametitle{Rate\_1 \& \{2\%\} \#1 \$ \textasciitilde{} \textasciicircum{} \textbackslash{} [data] Next}`));
  assert.match(source, /\\begin\{frame\}\[fragile\]/);
  assert.match(source, /\\begin\{verbatim\}\nprint\("Hello, world!"\)\n\\end\{verbatim\}/);
});

test('Typst layout uses a literal title and inserts engine-specific body snippets', () => {
  const source = layoutSource('typst', 'equation', '#eval("x") [y] *z* \\ \nNext');
  assert.ok(source.startsWith(String.raw`== #text("#eval(\"x\") [y] *z* \\ Next")`));
  assert.match(source, /\$ E = m c\^2 \$/);
  assert.match(snippetSource('beamer', 'figure'), /\\includegraphics\[.*\]\{assets\/example\.png\}/);
  assert.match(snippetSource('typst', 'figure'), /image\("\/assets\/example\.png"/);
});

test('only reveal layouts add pages, as slides and as snippets', () => {
  for (const [engine, pages] of [['beamer', beamerPages], ['typst', typstPages]]) {
    for (const layout of SLIDE_LAYOUTS) {
      const expected = layout.startsWith('reveal-') ? 3 : 1;
      assert.equal(pages(layoutSource(engine, layout, 'Title')), expected, `${engine} ${layout}`);
      if (isSnippetLayout(layout)) assert.equal(pages(snippetSource(engine, layout)), expected, `${engine} ${layout} snippet`);
    }
  }
});
