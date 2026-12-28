// The drawings of the twelve animals and their three moods, as shapes in a square of 64 by 64. It never
// touches the page and knows nothing about the game. The colours of the animals, their mug and their
// sweat belong to the drawings, so they are here and not in styles.css. (FR23.2, FR24.1)
(function () {
  'use strict';

  const INK = '#261c4d';
  const WHITE = '#ffffff';
  const PINK = '#e0607a';
  const STRESSED_BACK = '#ffc9d2';

  // ---- Shapes: a tag and its attributes ----

  function path(d, fill, more) {
    return ['path', { d, fill, ...more }];
  }

  function circle(cx, cy, r, fill, more) {
    return ['circle', { cx, cy, r, fill, ...more }];
  }

  function oval(cx, cy, rx, ry, fill, more) {
    return ['ellipse', { cx, cy, rx, ry, fill, ...more }];
  }

  function line(d, width, colour = INK) {
    return path(d, 'none', { stroke: colour, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  }

  // ---- The animals ----

  // They differ in shape, not only in colour. (FR24.6)
  // back: the colour behind the head. eyes: the x of each eye, and their y. mouth: its y, or null for a beak.
  const ANIMALS = {
    fox: {
      back: '#ffe3a8',
      eyes: [22, 42, 34],
      mouth: 51,
      head: [
        path('M8 6 L27 20 L13 34Z', '#e8702a'),
        path('M56 6 L37 20 L51 34Z', '#e8702a'),
        path('M12 12 L22 20 L14 27Z', '#5b2a12'),
        path('M52 12 L42 20 L50 27Z', '#5b2a12'),
        path('M10 28 Q32 8 54 28 Q56 44 32 60 Q8 44 10 28Z', '#e8702a'),
        path('M9 36 Q22 38 32 47 Q42 38 55 36 Q52 48 32 60 Q12 48 9 36Z', WHITE),
        oval(32, 46, 4, 3, INK),
      ],
    },
    cat: {
      back: '#c4ecde',
      eyes: [22, 42, 34],
      mouth: 46,
      head: [
        path('M10 8 L29 19 L11 34Z', '#74708f'),
        path('M54 8 L35 19 L53 34Z', '#74708f'),
        path('M14 14 L22 19 L14 26Z', '#f3a9b8'),
        path('M50 14 L42 19 L50 26Z', '#f3a9b8'),
        oval(32, 37, 23, 20, '#8f8bab'),
        line('M32 18 V25 M25 19.5 L26 25 M39 19.5 L38 25', 3, '#55516f'),
        oval(32, 47, 10, 7, WHITE),
        path('M29 41 H35 L32 44.5Z', PINK),
        line('M4 38 L15 41 M4 47 L15 45 M60 38 L49 41 M60 47 L49 45', 1.8),
      ],
    },
    bear: {
      back: '#ffd0d9',
      eyes: [22, 42, 32],
      mouth: 48,
      head: [
        circle(13, 17, 9, '#8a5630'),
        circle(51, 17, 9, '#8a5630'),
        circle(13, 17, 4.5, '#d9a273'),
        circle(51, 17, 4.5, '#d9a273'),
        circle(32, 36, 23, '#a86c3f'),
        oval(32, 46, 13, 10.5, '#f0cfa6'),
        oval(32, 41, 5, 3.5, INK),
      ],
    },
    owl: {
      back: '#d3e2ff',
      eyes: [21, 43, 31],
      mouth: null,
      head: [
        path('M9 5 L30 17 L10 33Z', '#5d4596'),
        path('M55 5 L34 17 L54 33Z', '#5d4596'),
        path('M9 32 Q9 12 32 13 Q55 12 55 32 V48 Q50 62 32 62 Q14 62 9 48Z', '#7a5fb8'),
        circle(21, 31, 12, WHITE),
        circle(43, 31, 12, WHITE),
        path('M26 37 H38 L32 47Z', '#f5a623'),
        line('M20 52 L23 55 L26 52 M29 55 L32 58 L35 55 M38 52 L41 55 L44 52', 2, '#d8cbf2'),
      ],
    },
    rabbit: {
      back: '#cdeeb5',
      eyes: [23, 41, 40],
      mouth: 52,
      head: [
        oval(21, 15, 6.5, 15, '#ece0cf', { transform: 'rotate(-8 21 15)' }),
        oval(43, 15, 6.5, 15, '#ece0cf', { transform: 'rotate(8 43 15)' }),
        oval(21, 16, 3, 11, '#f4a3b5', { transform: 'rotate(-8 21 16)' }),
        oval(43, 16, 3, 11, '#f4a3b5', { transform: 'rotate(8 43 16)' }),
        oval(32, 43, 20, 18, '#ece0cf'),
        circle(18, 48, 4, '#f9c3cf'),
        circle(46, 48, 4, '#f9c3cf'),
        path('M29 45.5 H35 L32 49Z', PINK),
      ],
    },
    panda: {
      back: '#ffd9a0',
      eyes: [22, 42, 34],
      hasDarkPatches: true, // So the eyes on them are white.
      mouth: 49,
      head: [
        circle(12, 17, 9.5, INK),
        circle(52, 17, 9.5, INK),
        circle(32, 37, 23, WHITE),
        oval(21, 34, 7.5, 9.5, INK, { transform: 'rotate(22 21 34)' }),
        oval(43, 34, 7.5, 9.5, INK, { transform: 'rotate(-22 43 34)' }),
        oval(32, 44, 4, 3, INK),
      ],
    },
    frog: {
      back: '#ffd3ee',
      eyes: [18, 46, 20],
      mouth: 43,
      hasWideMouth: true,
      head: [
        circle(18, 20, 11.5, '#3f9a4b'),
        circle(46, 20, 11.5, '#3f9a4b'),
        oval(32, 40, 27, 20, '#54b35f'),
        oval(32, 49, 19, 10, '#b9e6a8'),
        circle(18, 20, 8, WHITE),
        circle(46, 20, 8, WHITE),
        circle(29, 34, 1.3, '#23602c'),
        circle(35, 34, 1.3, '#23602c'),
      ],
    },
    penguin: {
      back: '#ffe9a0',
      eyes: [23, 41, 31],
      mouth: null,
      head: [
        path('M8 40 Q8 7 32 7 Q56 7 56 40 V64 H8Z', '#2f4a86'),
        path('M32 25 Q24 14 15 24 Q9 36 20 46 Q26 52 32 52 Q38 52 44 46 Q55 36 49 24 Q40 14 32 25Z', WHITE),
        oval(32, 40, 9, 4.5, '#f08a1c'),
        line('M23.5 40 H40.5', 1.5, '#9a4a00'),
        path('M16 64 Q32 50 48 64Z', WHITE),
      ],
    },
    // The four that came with bigger teams differ most in their ears and nose. (FR34.9)
    dog: { // Long ears that hang down, and a patch around one eye.
      back: '#cfe6ff',
      eyes: [23, 41, 31],
      mouth: 51,
      head: [
        path('M18 11 Q32 4 46 11 Q54 22 51 42 Q47 60 32 60 Q17 60 13 42 Q10 22 18 11Z', '#f3dcb6'),
        path('M35 8 Q50 8 51 27 Q50 41 41 40 Q33 38 34 26Z', '#b9793f'),
        path('M19 9 Q6 8 3 26 Q1 45 8 50 Q15 50 16 36 Q17 22 21 14Z', '#7a4a26'),
        path('M45 9 Q58 8 61 26 Q63 45 56 50 Q49 50 48 36 Q47 22 43 14Z', '#7a4a26'),
        oval(32, 49, 11, 8.5, WHITE),
        path('M25 41 Q32 37 39 41 Q38 48 32 49 Q26 48 25 41Z', INK),
      ],
    },
    pig: { // Ears that fold over, and a big snout.
      back: '#d6f0c4',
      eyes: [19, 45, 31],
      mouth: 54,
      head: [
        oval(32, 36, 25, 23, '#f5a3b7'),
        path('M8 7 Q22 6 28 16 L12 29 Q8 18 8 7Z', '#e27d97'),
        path('M56 7 Q42 6 36 16 L52 29 Q56 18 56 7Z', '#e27d97'),
        oval(32, 43, 13, 9.5, '#ffc6d3', { stroke: '#d9708b', 'stroke-width': 1.8 }),
        oval(27, 43, 2.6, 4.2, '#a13d59'),
        oval(37, 43, 2.6, 4.2, '#a13d59'),
      ],
    },
    koala: { // Very big ears at the sides, and a long nose.
      back: '#ffdcb8',
      eyes: [20, 44, 34],
      mouth: 53,
      head: [
        circle(11, 22, 14, '#8996a8'),
        circle(53, 22, 14, '#8996a8'),
        circle(11, 23, 8.5, '#f1e4ea'),
        circle(53, 23, 8.5, '#f1e4ea'),
        oval(32, 38, 21, 22, '#a7b3c3'),
        oval(32, 40, 5.5, 10, INK),
      ],
    },
    tiger: { // Small round ears, stripes and white cheeks.
      back: '#c9ecf2',
      eyes: [22, 42, 33],
      mouth: 49,
      head: [
        circle(15, 14, 7.5, '#f39a2d'),
        circle(49, 14, 7.5, '#f39a2d'),
        circle(15, 14, 3.5, INK),
        circle(49, 14, 3.5, INK),
        path('M32 11 Q56 11 57 36 Q56 60 32 60 Q8 60 7 36 Q8 11 32 11Z', '#f39a2d'),
        path('M28 11 H36 L32 25Z M19 13 L25 12 L25 22Z M45 13 L39 12 L39 22Z', INK),
        path('M7 31 L16 35 L7 38Z M9 44 L17 45 L12 50Z M57 31 L48 35 L57 38Z M55 44 L47 45 L52 50Z', INK),
        oval(25.5, 49, 8.5, 7.5, WHITE),
        oval(38.5, 49, 8.5, 7.5, WHITE),
        path('M27 41 H37 L32 47Z', '#d0506b'),
      ],
    },
  };

  // ---- The moods ----

  // Squeezed shut, closed, or open with a light in each. (FR25.1, NFR37)
  function drawEyes({ eyes: [left, right, y], hasDarkPatches }, mood) {
    const [colour, light] = hasDarkPatches ? [WHITE, INK] : [INK, WHITE];
    if (mood === 'stressed') {
      return [line(`M${left - 4} ${y - 4} L${left + 4} ${y} L${left - 4} ${y + 4} `
        + `M${right + 4} ${y - 4} L${right - 4} ${y} L${right + 4} ${y + 4}`, 3.4, colour)];
    }
    if (mood === 'relaxed') {
      return [line([left, right].map((x) => `M${x - 5} ${y - 1} Q${x} ${y + 5} ${x + 5} ${y - 1}`).join(' '), 3.4, colour)];
    }
    return [left, right].flatMap((x) => [circle(x, y, 4.3, colour), circle(x + 1.4, y - 1.5, 1.4, light)]);
  }

  // A wavy line or a smile. A beak has neither: there the eyes tell the mood.
  function drawMouth({ mouth: y, hasWideMouth }, mood) {
    if (y === null) return [];
    const half = hasWideMouth ? 14 : 6;
    if (mood === 'stressed') {
      return [line(`M${32 - half} ${y + 3} L${32 - half / 2} ${y} L32 ${y + 3} L${32 + half / 2} ${y} L${32 + half} ${y + 3}`, 2.4)];
    }
    return [line(`M${32 - half} ${y} Q32 ${y + (hasWideMouth ? 11 : 7)} ${32 + half} ${y}`, 2.4)];
  }

  const STEAM = 'M43 40 Q40 36.5 43 33 M50.5 40 Q47.5 36.5 50.5 33';

  // What lies over the head, and may stick out of the round face.
  const MARKS = {
    happy: [],
    stressed: [ // A thick ring in the red of the game, and a drop of sweat.
      circle(32, 32, 29.5, 'none', { stroke: 'var(--refused)', 'stroke-width': 5 }),
      path('M54 1.5 Q62 11 62 16 A8 8 0 0 1 46 16 Q46 11 54 1.5Z', '#35a7e8', { stroke: WHITE, 'stroke-width': 2 }),
    ],
    relaxed: [ // Steam, and a mug of coffee with an ear.
      line(STEAM, 4.6, WHITE),
      line(STEAM, 2.2, '#6b4a2a'),
      circle(57, 51.5, 4, 'none', { stroke: INK, 'stroke-width': 5.6 }),
      circle(57, 51.5, 4, 'none', { stroke: WHITE, 'stroke-width': 2 }),
      path('M37 43 H57 V56 Q57 62.5 50 62.5 H44 Q37 62.5 37 56Z', WHITE, { stroke: INK, 'stroke-width': 2.4 }),
      path('M39 45 H55 V48.5 H39Z', '#7a4a22'),
    ],
  };

  const NAMES = Object.keys(ANIMALS);
  const MOODS = Object.keys(MARKS);

  // Every shape of one face, from back to front. The head has to be cut to a circle, and the marks do not.
  function describeFace(name, mood) {
    if (!NAMES.includes(name)) throw new Error(`Unknown animal: ${name}`);
    if (!MOODS.includes(mood)) throw new Error(`Unknown mood: ${mood}`);
    const animal = ANIMALS[name];
    const back = circle(32, 32, 32, mood === 'stressed' ? STRESSED_BACK : animal.back);
    return { head: [back, ...animal.head, ...drawEyes(animal, mood), ...drawMouth(animal, mood)], marks: MARKS[mood] };
  }

  const faces = { NAMES, MOODS, describeFace };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = faces;
  } else {
    window.BoardGameFaces = faces;
  }
})();
