// Kept free of platform dependencies so the browser mock and editor use the same templates.
export const SLIDE_LAYOUTS = [
  'title-content',
  'two-column',
  'figure',
  'equation',
  'theorem',
  'code',
  'section',
  'cover',
  'agenda',
  'statement',
  'comparison',
  'metrics',
  'timeline',
  'image-text',
  'takeaways',
  'reveal-boxes',
  'reveal-derivation',
] as const;

export type SlideLayout = typeof SLIDE_LAYOUTS[number];
/** A cover owns the whole page, so it cannot be inserted inside an existing frame. */
export type SnippetLayout = Exclude<SlideLayout, 'cover'>;
type Engine = 'beamer' | 'typst';

export function isSlideLayout(value: unknown): value is SlideLayout {
  return SLIDE_LAYOUTS.some((layout) => value === layout);
}

export function isSnippetLayout(value: unknown): value is SnippetLayout {
  return isSlideLayout(value) && value !== 'cover';
}

// Styled layouts use only packages from the default preamble and take their
// colours from the deck theme: `structure.fg` in Beamer, `accent` in Typst.
const beamerBodies: Record<SnippetLayout, string> = {
  'title-content': String.raw`\begin{itemize}
  \item First point
  \item Second point
\end{itemize}`,
  'two-column': String.raw`\begin{columns}[T,onlytextwidth]
  \begin{column}{0.47\textwidth}
    \textbf{Left column}\par
    First idea
  \end{column}
  \begin{column}{0.47\textwidth}
    \textbf{Right column}\par
    Second idea
  \end{column}
\end{columns}`,
  figure: String.raw`\begin{figure}
  \centering
  % Replace the box with \includegraphics[width=.55\linewidth]{assets/example.png}
  \fbox{\rule{0pt}{2.5cm}\rule{.55\linewidth}{0pt}}
  \caption{Describe the figure.}
\end{figure}`,
  equation: String.raw`\[
  E = mc^2
\]`,
  theorem: String.raw`\begin{theorem}
  State the result here.
\end{theorem}`,
  code: String.raw`{\ttfamily print("Hello, world!")\par}`,
  section: String.raw`{\centering\Large Section overview\par}`,
  agenda: String.raw`\par\medskip
\begin{tikzpicture}[y=1.35cm]
  \useasboundingbox (0,0.45) rectangle (\linewidth-0.4pt,-3.45);
  \draw[structure.fg!25, line width=1.2pt] (0.45,0) -- (0.45,-3);
  % number / topic / detail
  \foreach \n/\topic/\detail in {
    1/{Motivation}/{Why this question matters},
    2/{Method}/{How we approach it},
    3/{Results}/{What we found},
    4/{Outlook}/{Where to go next}%
  } {
    \node[circle, fill=structure.fg, text=white, font=\bfseries, minimum size=0.8cm, inner sep=0pt]
      at (0.45,1-\n) {\n};
    \node[anchor=west, align=left, inner sep=0pt] at (1.3,1-\n)
      {\textbf{\topic}\\[1pt]{\small\color{black!65}\detail\strut}};
  }
\end{tikzpicture}`,
  statement: String.raw`\begin{center}
  {\color{structure.fg}\rule{1.4cm}{2.5pt}}\par
  \vspace{0.55cm}
  \begin{minipage}{0.7\linewidth}
    \centering\LARGE\bfseries
    One clear sentence your audience should remember.
  \end{minipage}\par
  \vspace{0.55cm}
  {\small\color{black!65} Source, speaker or short context}
\end{center}`,
  comparison: String.raw`\par\medskip
\tikzset{
  card/.style={rounded corners=5pt, fill=structure.fg!7, draw=structure.fg!25, line width=0.8pt,
    text width=0.485\linewidth-24.8pt, inner sep=12pt, minimum height=4.6cm, align=left, anchor=north},
  main card/.style={card, fill=structure.fg!16, draw=structure.fg},
}
\noindent
\begin{tikzpicture}[baseline=(current bounding box.north)]
  \node[card] {%
    {\large\bfseries Option A}\par
    {\small\color{black!65} The current approach}\par\medskip
    {\color{structure.fg}\rule{0.9cm}{1.5pt}}\par\medskip
    Familiar to everyone\par\smallskip
    Quick to start\par\smallskip
    Harder to scale\strut};
\end{tikzpicture}\hfill
\begin{tikzpicture}[baseline=(current bounding box.north)]
  \node[main card] {%
    {\large\bfseries\color{structure.fg} Option B}\par
    {\small\color{black!65} The proposed approach}\par\medskip
    {\color{structure.fg}\rule{0.9cm}{1.5pt}}\par\medskip
    Clear structure\par\smallskip
    Grows with demand\par\smallskip
    Needs a short setup\strut};
\end{tikzpicture}`,
  metrics: String.raw`\par\medskip
\begin{tikzpicture}[x=0.345\linewidth]
  \useasboundingbox (0,0) rectangle (\linewidth-0.4pt,-4.2cm);
  % column / value / label / detail
  \foreach \n/\value/\metric/\detail in {
    0/{98\%}/{Accuracy}/{on the test set},
    1/{3.2x}/{Faster}/{than the baseline},
    2/{12k}/{Samples}/{across four sites}%
  } {
    \node[rounded corners=5pt, fill=structure.fg!8, anchor=north west, align=center, inner sep=6pt,
      text width=0.31\linewidth-12pt, minimum height=4.2cm] (card) at (\n,0)
      {{\fontsize{30}{34}\selectfont\bfseries\color{structure.fg}\value\strut}\\[4pt]
       \textbf{\metric}\\[2pt]{\small\color{black!65}\detail\strut}};
    \fill[structure.fg] (card.north) ++(-0.5cm,0) rectangle ++(1cm,-2.5pt);
  }
\end{tikzpicture}`,
  timeline: String.raw`\par\medskip
\begin{tikzpicture}[x=0.25\linewidth]
  \useasboundingbox (0,1.3) rectangle (\linewidth-0.4pt,-2.2);
  \draw[structure.fg!30, line width=2pt] (0,0) -- (\linewidth-0.4pt,0);
  % position / phase / milestone / detail
  \foreach \n/\phase/\milestone/\detail in {
    0/{Phase 1}/{Explore}/{Collect questions and data},
    1/{Phase 2}/{Design}/{Choose a simple model},
    2/{Phase 3}/{Build}/{Test it on real cases},
    3/{Phase 4}/{Share}/{Publish and get feedback}%
  } {
    \fill[structure.fg] (\n+0.5,0) circle[radius=0.2cm];
    \fill[white] (\n+0.5,0) circle[radius=0.08cm];
    \node[anchor=south, font=\small\bfseries, text=structure.fg] at (\n+0.5,0.35) {\phase};
    \node[anchor=north, align=flush center, inner sep=0pt, text width=0.22\linewidth] at (\n+0.5,-0.5)
      {\textbf{\milestone}\\[3pt]{\small\color{black!65}\detail}};
  }
\end{tikzpicture}`,
  'image-text': String.raw`\begin{columns}[c,onlytextwidth]
  \begin{column}{0.52\textwidth}
    % Replace the picture with \includegraphics[width=\linewidth]{assets/example.png}
    \begin{tikzpicture}
      \clip[rounded corners=5pt] (0,0) rectangle (\linewidth-0.4pt,4.6);
      \fill[structure.fg!12] (0,0) rectangle (\linewidth,4.6);
      \fill[structure.fg!30] (1.6,3.4) circle[radius=0.45];
      \fill[structure.fg!25] (-0.5,0) -- (2.4,2.5) -- (5.3,0) -- cycle;
      \fill[structure.fg!45] (2.6,0) -- (5.2,3.3) -- (8.2,0) -- cycle;
    \end{tikzpicture}
  \end{column}
  \begin{column}{0.42\textwidth}
    {\large\bfseries\color{structure.fg} What to notice\par}
    \medskip
    Explain the picture in one or two short sentences.\par
    \bigskip
    {\small\color{black!65} Source: add a credit here\par}
  \end{column}
\end{columns}`,
  takeaways: String.raw`\par\medskip
\begin{tikzpicture}[y=1.5cm]
  \useasboundingbox (0,0.45) rectangle (\linewidth-0.4pt,-2.45);
  % row / takeaway / detail
  \foreach \n/\takeaway/\detail in {
    0/{The main result}/{Say it in one plain sentence.},
    1/{Why it matters}/{Link it to the question you started with.},
    2/{What comes next}/{Name one concrete step.}%
  } {
    \fill[structure.fg!8, rounded corners=5pt] (0,0.42-\n) rectangle (\linewidth-0.4pt,-0.42-\n);
    \fill[structure.fg] (0.75,-\n) circle[radius=0.32cm];
    \draw[white, line width=1.6pt, line cap=round, line join=round]
      (0.75,-\n) ++(-0.13cm,0) -- ++(0.1cm,-0.11cm) -- ++(0.18cm,0.22cm);
    \node[anchor=west, align=left, inner sep=0pt] at (1.45,-\n)
      {\textbf{\takeaway}\\[1pt]{\small\color{black!65}\detail\strut}};
  }
\end{tikzpicture}`,
  // Each \pause adds a page; hidden boxes keep their space, so nothing moves.
  'reveal-boxes': String.raw`\par\medskip
\tikzset{
  step number/.style={circle, fill=structure.fg, text=white, font=\bfseries, minimum size=0.8cm, inner sep=0pt},
  step box/.style={rounded corners=5pt, fill=structure.fg!8, draw=structure.fg!35, anchor=west,
    align=left, text width=\linewidth-1.2cm-24.4pt, inner xsep=12pt, inner ysep=8pt},
}
\begin{tikzpicture}
  \node[step number] at (0.4,0) {1};
  \node[step box] at (1.2,0) {\textbf{Start with the idea}\\[1pt]{\small State the question in plain words.}};
\end{tikzpicture}\par
\pause
\medskip
\begin{tikzpicture}
  \node[step number] at (0.4,0) {2};
  \node[step box] at (1.2,0) {\textbf{Add the evidence}\\[1pt]{\small Show the one fact that supports it.}};
\end{tikzpicture}\par
\pause
\medskip
\begin{tikzpicture}
  \node[step number] at (0.4,0) {3};
  \node[step box] at (1.2,0) {\textbf{Draw the conclusion}\\[1pt]{\small Say what the audience should do next.}};
\end{tikzpicture}\par`,
  'reveal-derivation': String.raw`\par\medskip
\tikzset{
  equation box/.style={rounded corners=5pt, fill=structure.fg!8, draw=structure.fg!35,
    text width=\linewidth-24.4pt, inner xsep=12pt, inner ysep=9pt, minimum height=1.25cm},
  result box/.style={equation box, fill=structure.fg!18, draw=structure.fg, line width=1.2pt,
    text width=\linewidth-25.2pt},
}
\begin{tikzpicture}
  \node[equation box] {$\displaystyle S = 1 + r + r^2 + r^3 + \cdots$\hfill{\small\color{black!65}Start with the series}};
\end{tikzpicture}\par
\pause
\medskip
\begin{tikzpicture}
  \node[equation box] {$\displaystyle S - rS = 1$\hfill{\small\color{black!65}Subtract $rS$, term by term}};
\end{tikzpicture}\par
\pause
\medskip
\begin{tikzpicture}
  \node[result box] {$\displaystyle S = \frac{1}{1 - r}$\hfill{\small\color{black!65}Solve for $S$ when $|r| < 1$}};
\end{tikzpicture}\par`,
};

const typstBodies: Record<SnippetLayout, string> = {
  'title-content': '- First point\n- Second point',
  'two-column': `#grid(
  columns: (1fr, 1fr),
  gutter: 1em,
  [*Left column* \\ First idea],
  [*Right column* \\ Second idea],
)`,
  figure: `#figure(
  // Replace the box with image("/assets/example.png", width: 55%).
  rect(width: 55%, height: 25mm),
  caption: [Describe the figure.],
)`,
  equation: '$ E = m c^2 $',
  theorem: `#block(stroke: 0.5pt, inset: 0.6em, radius: 3pt, width: 100%)[
  *Theorem.* State the result here.
]`,
  code: '#raw("print(\\"Hello, world!\\")", lang: "python", block: true)',
  section: '#align(center)[#text(size: 1.4em)[Section overview]]',
  agenda: String.raw`#import "/template/deck.typ": accent
#let topic(number, name, detail) = grid(
  columns: (1.6em, 1fr),
  column-gutter: 0.8em,
  align: horizon,
  circle(radius: 0.8em, fill: accent, inset: 0pt)[
    #set align(center + horizon)
    #text(fill: white, weight: "bold")[#number]
  ],
  [*#name* \ #text(size: 0.8em, fill: luma(90))[#detail]],
)

#v(0.6em)
#stack(
  spacing: 1.7em,
  topic(1)[Motivation][Why this question matters],
  topic(2)[Method][How we approach it],
  topic(3)[Results][What we found],
  topic(4)[Outlook][Where to go next],
)`,
  statement: String.raw`#import "/template/deck.typ": accent
#v(1fr)
#align(center)[
  #line(length: 2.6em, stroke: 3pt + accent)
  #v(0.6em)
  #block(width: 76%)[
    #text(size: 1.7em, weight: "bold")[One clear sentence your audience should remember.]
  ]
  #v(0.6em)
  #text(size: 0.8em, fill: luma(90))[Source, speaker or short context]
]
#v(1.4fr)`,
  comparison: String.raw`#import "/template/deck.typ": accent
#let card(name, detail, main: false, body) = block(
  width: 100%,
  height: 11em,
  inset: 1.1em,
  radius: 8pt,
  fill: if main { accent.lighten(82%) } else { accent.lighten(93%) },
  stroke: if main { 1.5pt + accent } else { 0.75pt + accent.lighten(65%) },
)[
  #text(size: 1.15em, weight: "bold", fill: if main { accent } else { black })[#name] \
  #text(size: 0.8em, fill: luma(90))[#detail]

  #line(length: 2em, stroke: 2pt + accent)

  #body
]

#v(0.6em)
#grid(
  columns: (1fr, 1fr),
  gutter: 1em,
  card[Option A][The current approach][
    Familiar to everyone \
    Quick to start \
    Harder to scale
  ],
  card(main: true)[Option B][The proposed approach][
    Clear structure \
    Grows with demand \
    Needs a short setup
  ],
)`,
  metrics: String.raw`#import "/template/deck.typ": accent
#let metric(value, name, detail) = block(
  width: 100%,
  height: 9.5em,
  radius: 8pt,
  fill: accent.lighten(91%),
)[
  #place(top + center, rect(width: 2em, height: 3pt, fill: accent))
  #set align(center + horizon)
  #set par(spacing: 0.7em)
  #text(size: 2.6em, weight: "bold", fill: accent)[#value]

  *#name* \
  #text(size: 0.8em, fill: luma(90))[#detail]
]

#v(1.2em)
#grid(
  columns: (1fr, 1fr, 1fr),
  gutter: 0.9em,
  metric[98%][Accuracy][on the test set],
  metric[3.2x][Faster][than the baseline],
  metric[12k][Samples][across four sites],
)`,
  timeline: String.raw`#import "/template/deck.typ": accent
#let milestone(phase, name, detail) = {
  set align(center)
  text(size: 0.85em, weight: "bold", fill: accent)[#phase]
  v(0.1em)
  box(width: 100%, height: 0.9em)[
    #place(center + horizon, line(length: 100%, stroke: 2.5pt + accent.lighten(65%)))
    #place(center + horizon, circle(radius: 0.4em, fill: white, stroke: 5pt + accent))
  ]
  v(0.3em)
  block(width: 88%)[
    *#name* \
    #text(size: 0.8em, fill: luma(90))[#detail]
  ]
}

#v(2em)
#grid(
  columns: (1fr, 1fr, 1fr, 1fr),
  milestone[Phase 1][Explore][Collect questions and data],
  milestone[Phase 2][Design][Choose a simple model],
  milestone[Phase 3][Build][Test it on real cases],
  milestone[Phase 4][Share][Publish and get feedback],
)`,
  'image-text': String.raw`#import "/template/deck.typ": accent
#v(0.6em)
#grid(
  columns: (1.2fr, 1fr),
  gutter: 1.4em,
  align: horizon,
  // Replace the box with image("/assets/example.png", width: 100%).
  box(width: 100%, height: 11em, radius: 8pt, clip: true, fill: accent.lighten(86%))[
    #place(dx: 22%, dy: 14%, circle(radius: 1em, fill: accent.lighten(65%)))
    #place(bottom, polygon(fill: accent.lighten(70%), (0%, 6em), (32%, 0em), (66%, 6em)))
    #place(bottom, polygon(fill: accent.lighten(45%), (30%, 8em), (66%, 0em), (105%, 8em)))
  ],
  [
    #text(size: 1.15em, weight: "bold", fill: accent)[What to notice]

    Explain the picture in one or two short sentences.

    #text(size: 0.8em, fill: luma(90))[Source: add a credit here]
  ],
)`,
  takeaways: String.raw`#import "/template/deck.typ": accent
#let takeaway(name, detail) = block(
  width: 100%,
  inset: (x: 1em, y: 0.75em),
  radius: 8pt,
  fill: accent.lighten(91%),
  grid(
    columns: (1.4em, 1fr),
    column-gutter: 0.9em,
    align: horizon,
    circle(radius: 0.7em, fill: accent, inset: 0pt)[
      #place(center + horizon, curve(
        stroke: (paint: white, thickness: 2.5pt, cap: "round", join: "round"),
        curve.move((0em, 0.25em)),
        curve.line((0.2em, 0.45em)),
        curve.line((0.55em, 0em)),
      ))
    ],
    [*#name* \ #text(size: 0.8em, fill: luma(90))[#detail]],
  ),
)

#v(0.6em)
#stack(
  spacing: 0.9em,
  takeaway[The main result][Say it in one plain sentence.],
  takeaway[Why it matters][Link it to the question you started with.],
  takeaway[What comes next][Name one concrete step.],
)`,
  // Each #pause adds a page; hidden boxes keep their space, so nothing moves.
  'reveal-boxes': String.raw`#import "/template/deck.typ": accent, pause
#let step-box(number, name, detail) = grid(
  columns: (1.6em, 1fr),
  column-gutter: 0.8em,
  align: horizon,
  circle(radius: 0.8em, fill: accent, inset: 0pt)[
    #set align(center + horizon)
    #text(fill: white, weight: "bold")[#number]
  ],
  block(
    width: 100%,
    inset: (x: 1em, y: 0.75em),
    radius: 8pt,
    fill: accent.lighten(91%),
    stroke: 0.75pt + accent.lighten(55%),
  )[*#name* \ #text(size: 0.8em)[#detail]],
)

#v(0.4em)
#step-box(1)[Start with the idea][State the question in plain words.]
#pause
#step-box(2)[Add the evidence][Show the one fact that supports it.]
#pause
#step-box(3)[Draw the conclusion][Say what the audience should do next.]`,
  'reveal-derivation': String.raw`#import "/template/deck.typ": accent, pause
#let equation-box(formula, reason, result: false) = block(
  width: 100%,
  height: 3.4em,
  inset: (x: 1em),
  radius: 8pt,
  fill: if result { accent.lighten(80%) } else { accent.lighten(91%) },
  stroke: if result { 2pt + accent } else { 0.75pt + accent.lighten(55%) },
  align(horizon, grid(
    columns: (auto, 1fr),
    align: (left + horizon, right + horizon),
    formula,
    text(size: 0.8em, fill: luma(90))[#reason],
  )),
)

#v(0.4em)
#equation-box[$display(S = 1 + r + r^2 + r^3 + dots.c)$][Start with the series]
#pause
#equation-box[$display(S - r S = 1)$][Subtract $r S$, term by term]
#pause
#equation-box(result: true)[$display(S = 1 / (1 - r))$][Solve for $S$ when $abs(r) < 1$]`,
};

function beamerCover(heading: string): string {
  return String.raw`\begingroup
\setbeamercolor{background canvas}{bg=structure.fg!45!black}
\setbeamertemplate{background}{%
  \begin{tikzpicture}
    \clip (0,0) rectangle (\paperwidth,\paperheight);
    \fill[structure.fg!65!black] (\paperwidth-1cm,\paperheight) circle[radius=4.6cm];
    \fill[structure.fg!85!black] (\paperwidth,\paperheight-0.6cm) circle[radius=2.6cm];
  \end{tikzpicture}}
\setbeamertemplate{navigation symbols}{}
\begin{frame}[plain]
  \raggedright\color{white}
  {\color{structure.fg!35}\rule{1.6cm}{3pt}\par}
  \vspace{0.5cm}
  \begin{minipage}{0.78\textwidth}
    \raggedright\Huge\bfseries ${heading}
  \end{minipage}\par
  \vspace{0.45cm}
  {\large\color{structure.fg!25} One line that says what this talk is about\par}
  \vspace{1.3cm}
  {\small Your name \quad$\vert$\quad Event \quad$\vert$\quad Date\par}
\end{frame}
\endgroup
`;
}

function typstCover(heading: string): string {
  return String.raw`#import "/template/deck.typ": *

#empty-slide(config: config-page(fill: accent.darken(55%), margin: 0pt))[
  #place(top + right, dx: 25mm, dy: -45mm, circle(radius: 46mm, fill: accent.darken(35%)))
  #place(top + right, dx: 24mm, dy: -22mm, circle(radius: 26mm, fill: accent.darken(12%)))
  #set text(fill: white)
  #pad(x: 2.4em)[
    #v(1fr)
    #line(length: 2.6em, stroke: 4pt + accent.lighten(45%))
    #v(0.5em)
    #block(width: 78%)[
      #set par(leading: 0.45em)
      #text(size: 2em, weight: "bold")[${heading}]
    ]
    #v(0.3em)
    #text(fill: accent.lighten(70%))[One line that says what this talk is about]
    #v(2.4em)
    #text(size: 0.8em)[Your name #h(0.8em) | #h(0.8em) Event #h(0.8em) | #h(0.8em) Date]
    #v(1fr)
  ]
]
`;
}

const latexEscapes: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  '$': '\\$',
  '&': '\\&',
  '#': '\\#',
  '%': '\\%',
  '_': '\\_',
  '^': '\\textasciicircum{}',
  '~': '\\textasciitilde{}',
  '<': '\\textless{}',
  '>': '\\textgreater{}',
  '|': '\\textbar{}',
};

export function layoutSource(engine: Engine, layout: SlideLayout, title: string): string {
  // Titles are metadata, not markup; keep them on one source line.
  const oneLine = Array.from(title, (char) =>
    char.charCodeAt(0) < 32 || char === '\x7f' ? ' ' : char,
  ).join('').replace(/\s+/g, ' ').trim();
  if (engine === 'typst') {
    const heading = `#text(${JSON.stringify(oneLine)})`;
    if (layout === 'cover') return typstCover(heading);
    return layout === 'section'
      ? `= ${heading}\n`
      : `== ${heading}\n\n${typstBodies[layout]}\n`;
  }
  const heading = oneLine.replace(/[\\{}$&#%_^~<>|]/g, (char) => latexEscapes[char]!);
  if (layout === 'cover') return beamerCover(heading);
  if (layout === 'section') {
    return [
      `\\section{${heading}}`,
      '\\begin{frame}[plain]',
      `\\centering\\Huge ${heading}\\par`,
      '\\end{frame}',
      '',
    ].join('\n');
  }
  const body = layout === 'code'
    ? '\\begin{verbatim}\nprint("Hello, world!")\n\\end{verbatim}'
    : beamerBodies[layout];
  return [
    layout === 'code' ? '\\begin{frame}[fragile]' : '\\begin{frame}',
    `\\frametitle{${heading}}`,
    body,
    '\\end{frame}',
    '',
  ].join('\n');
}

export function snippetSource(engine: Engine, layout: SnippetLayout): string {
  return `\n${(engine === 'typst' ? typstBodies : beamerBodies)[layout]}\n`;
}
