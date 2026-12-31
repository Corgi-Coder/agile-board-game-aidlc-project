// The sheet with the results of a game, to print or to save as a file, with who played and in the colours of the
// theme. It has no script and no link, and loads nothing. It is described as a tree, [tag, attributes, children], so that the file and the paper are the same.
// (FR48, NFR86.3)
(function () {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const view = isNode ? require('./view.js') : window.BoardGameView;
  const faces = isNode ? require('./faces.js') : window.BoardGameFaces;

  const TITLE = 'Agile board game: the results';
  const CREDIT = 'Agile board game, made by Ramage Marzden: linkedin.com/in/marzden'; // As text, because the sheet has no links.
  const CHART = { width: 300, height: 270, left: 24, right: 8, top: 24, bottom: 88 }; // The space around the bands.
  const LEGEND_LINE = 17;

  // Those of styles.css, which a file on its own cannot read. A test compares them. Done is dark, doing is light and
  // waiting is striped, so that nothing is lost in black and white. (BR43.2)
  const EVERYWHERE = { 'band-waiting': '#b87a00', 'band-waiting-pale': '#ffdf9a' };
  const COLOURS = {
    professional: { ink: '#12283f', line: '#c3def3', main: '#1a6fb5', 'main-pale': '#e6f3fd', 'band-done': '#123f73', 'band-doing': '#5b96cc', ...EVERYWHERE },
    nature: { ink: '#25301a', line: '#ccd9ac', main: '#36501a', 'main-pale': '#e8f0d0', 'band-done': '#2f4716', 'band-doing': '#7f9b38', ...EVERYWHERE },
    adventure: { ink: '#261c4d', line: '#cfc4f3', main: '#5a3cc4', 'main-pale': '#e9e2ff', 'band-done': '#4226a4', 'band-doing': '#9b7fe6', ...EVERYWHERE },
  };

  // Everything is within ".sheet", because this style also goes into the page while it prints. Without "exact"
  // browsers leave out coloured backgrounds on paper.
  const STYLE = `
.sheet { max-width: 190mm; margin: 0 auto; color: var(--ink); font: 14px/1.4 "Segoe UI", system-ui, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sheet header { padding: 12px 16px; border-radius: 8px; background: var(--main); color: #ffffff; }
.sheet h1 { margin: 0; font-size: 24px; }
.sheet h2 { margin: 20px 0 6px; color: var(--main); font-size: 17px; }
.sheet h3 { margin: 0 0 4px; font-size: 14px; }
.sheet p { margin: 4px 0; }
.sheet .top { display: grid; grid-template-columns: minmax(0, 1fr) 44mm; gap: 16px; align-items: start; margin-top: 14px; }
.sheet .headline { margin: 0 0 8px; font-size: 18px; font-weight: 700; }
.sheet aside { padding: 10px 12px; border-radius: 8px; background: var(--main-pale); }
.sheet aside h2 { margin-top: 0; }
.sheet .player { display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 8px; align-items: center; margin-top: 7px; line-height: 1.25; overflow-wrap: anywhere; }
.sheet table { width: 100%; border-collapse: collapse; }
.sheet th, .sheet td { padding: 6px 8px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
.sheet thead > * > * { background: var(--main-pale); }
.sheet td { font-weight: 700; }
.sheet .hint { display: block; font-size: 12px; font-weight: 400; }
.sheet .rounds { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.sheet svg { display: block; width: 100%; height: auto; }
.sheet .sheet-face { border-radius: 50%; }
.sheet svg text { fill: var(--ink); font-size: 12px; }
.sheet section, .sheet tr, .sheet svg, .sheet .player { break-inside: avoid; }
.sheet h1, .sheet h2, .sheet h3 { break-after: avoid; }
.sheet .credit-line { margin-top: 16px; padding-top: 8px; border-top: 1px solid var(--line); font-size: 12px; }
@page { margin: 12mm; }
`;

  // ---- The charts ----

  function describeBand({ id, from, to }, pointsAt, fillOf) {
    return ['path', { d: `M${[...pointsAt(to), ...pointsAt(from).reverse()].join('L')}Z`, fill: fillOf(id), stroke: '#ffffff' }];
  }

  // From the top down, as the bands are.
  function describeLegend(bands, top, fillOf) {
    return [...bands].reverse().flatMap(({ id, name }, index) => [
      ['rect', { x: CHART.left, y: top + index * LEGEND_LINE, width: 16, height: 11, fill: fillOf(id), stroke: '#000000' }],
      ['text', { x: CHART.left + 22, y: top + index * LEGEND_LINE + 10 }, [name]],
    ]);
  }

  // Each chart has its own stripes, because a pattern of one drawing is not always found from another.
  function describeChart(chart, stripes, colours) {
    const fillOf = (id) => (id === 'waiting' ? `url(#${stripes})` : colours[`band-${id}`]);
    const { width, height, left, right, top, bottom } = CHART;
    const x = (day) => left + (day - 1) * ((width - left - right) / (chart.dayCount - 1));
    const y = (cards) => top + (1 - cards / chart.cardCount) * (height - top - bottom);
    const pointsAt = (counts) => counts.map((count, index) => `${x(index + 1).toFixed(1)},${y(count).toFixed(1)}`);
    const days = Array.from({ length: chart.dayCount }, (_, index) => index + 1);
    return ['svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': 'Where the cards were at the end of each day' }, [
      ['pattern', { id: stripes, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, [
        ['rect', { width: 6, height: 6, fill: colours['band-waiting-pale'] }], ['rect', { width: 2, height: 6, fill: colours['band-waiting'] }],
      ]],
      ...chart.gridLines.flatMap((cards) => [
        ['path', { d: `M${left},${y(cards).toFixed(1)}H${width - right}`, stroke: colours.line }],
        ['text', { x: left - 5, y: (y(cards) + 4).toFixed(1), 'text-anchor': 'end' }, [cards]],
      ]),
      ...chart.bands.map((band) => describeBand(band, pointsAt, fillOf)),
      ...(chart.mark ? describeMark(chart.mark, x(chart.mark.day).toFixed(1), y(0)) : []),
      ...days.map((day) => ['text', { x: x(day).toFixed(1), y: y(0) + 15, 'text-anchor': 'middle' }, [day]]),
      ['text', { x: (left + width - right) / 2, y: y(0) + 30, 'text-anchor': 'middle' }, ['End of day']],
      ...describeLegend(chart.bands, y(0) + 38, fillOf),
    ]];
  }

  // The day of the worst pile-up: dark dashes on a white edge, which show over every band.
  function describeMark({ text, align }, x, bottom) {
    const line = `M${x},${CHART.top}V${bottom}`;
    return [
      ['path', { d: line, stroke: '#ffffff', 'stroke-width': 4 }],
      ['path', { d: line, stroke: '#000000', 'stroke-width': 1.5, 'stroke-dasharray': '5 3' }],
      ['text', { x, y: CHART.top - 9, 'text-anchor': align }, [text]],
    ];
  }

  // ---- The sheet ----

  function describeTable({ rounds, rows }) {
    return ['table', {}, [
      ['thead', {}, [['tr', {}, [['td'], ...rounds.map((name) => ['th', { scope: 'col' }, [name]])]]]],
      ['tbody', {}, rows.map(({ label, hint, values }) => ['tr', {}, [
        ['th', { scope: 'row' }, [label, ['span', { class: 'hint' }, [hint]]]], ...values.map((value) => ['td', {}, [value]]),
      ]])],
    ]];
  }

  // A face is cut round by the style.
  function describeFace(drawing) {
    const { head, marks } = faces.describeFace(drawing, 'happy');
    return ['svg', { class: 'sheet-face', viewBox: '0 0 64 64', 'aria-hidden': 'true' }, [...head, ...marks]];
  }

  function describePlayers(people) {
    return ['aside', {}, [
      ['h2', {}, ['Who played']],
      ...people.map(({ name, role, drawing }) => ['div', { class: 'player' }, [
        describeFace(drawing), ['div', {}, [['strong', {}, [name]], ['span', { class: 'hint' }, [role]]]],
      ]]),
    ]];
  }

  // The other words come from view.js. people: the name, the role and the drawing of each. (FR48.2, BR43.2)
  function describeContent(game, date, { themeId, people }) {
    const colours = COLOURS[themeId];
    const { headline, figures, moreFigures, limits, rounds } = view.describeComparison(game);
    const variables = Object.entries(colours).map(([name, colour]) => `--${name}: ${colour}`).join('; ');
    return ['div', { class: 'sheet', style: variables }, [
      ['header', {}, [
        ['h1', {}, [TITLE]],
        ['p', {}, [date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })]],
      ]],
      ['div', { class: 'top' }, [
        ['div', {}, [
          ['p', { class: 'headline' }, [headline]],
          describeTable({ rounds: figures.rounds, rows: [...figures.rows, ...moreFigures.rows] }),
        ]],
        describePlayers(people),
      ]],
      ['section', {}, [
        ['h2', {}, ['The limits that were used']],
        ['p', {}, [limits]],
      ]],
      ['section', {}, [
        ['h2', {}, ['The worst pile-up in each round']],
        ['div', { class: 'rounds' }, rounds.map(({ name, pileUp }) => ['div', {}, [
          ['h3', {}, [name]], ['p', {}, [pileUp.summary]], ...(pileUp.details ? [['p', { class: 'hint' }, [pileUp.details]]] : []),
        ]])],
      ]],
      ['section', {}, [
        ['h2', {}, ['Where the cards were, day by day']],
        ['div', { class: 'rounds' }, rounds.map(({ name, chart }, index) => ['div', {}, [['h3', {}, [name]], describeChart(chart, `sheet-stripes-${index + 1}`, colours)]])],
      ]],
      ['p', { class: 'credit-line' }, [CREDIT]],
    ]];
  }

  // The whole page of the file.
  function describeSheet(game, date, look) {
    return ['html', { lang: 'en' }, [
      ['head', {}, [
        ['meta', { charset: 'utf-8' }],
        ['meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }],
        ['title', {}, [TITLE]],
        ['style', {}, [STYLE]],
      ]],
      ['body', {}, [describeContent(game, date, look)]],
    ]];
  }

  // ---- To text, and to the page ----

  const ESCAPED = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' };
  const escape = (text) => String(text).replace(/[&<>"']/g, (character) => ESCAPED[character]);

  // Every text is escaped, but for our own style, in which a browser does not read such signs.
  function toHtml(tree) {
    if (!Array.isArray(tree)) return escape(tree);
    const [tag, attributes = {}, children = []] = tree;
    const start = `<${tag}${Object.entries(attributes).map(([name, value]) => ` ${name}="${escape(value)}"`).join('')}>`;
    if (tag === 'meta') return start;
    if (tag === 'style') return `${start}${children.join('')}</style>`;
    return `${tag === 'html' ? '<!DOCTYPE html>\n' : ''}${start}${children.map(toHtml).join('')}</${tag}>`;
  }

  // The same as elements of this page, for printing. Drawings need their own kind of element.
  function toElement(tree, document, drawingKind, isInDrawing = false) {
    if (!Array.isArray(tree)) return String(tree);
    const [tag, attributes = {}, children = []] = tree;
    const isDrawing = isInDrawing || tag === 'svg';
    const element = isDrawing ? document.createElementNS(drawingKind, tag) : document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    element.append(...children.map((child) => toElement(child, document, drawingKind, isDrawing)));
    return element;
  }

  // With the date of that day, in the time of the visitor. (FR48.1)
  function fileName(date) {
    const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0'));
    return `agile-board-game-results-${parts.join('-')}.html`;
  }

  const resultsSheet = { COLOURS, STYLE, describeContent, describeSheet, toHtml, toElement, fileName };

  if (isNode) {
    module.exports = resultsSheet;
  } else {
    window.BoardGameResultsSheet = resultsSheet;
  }
})();
