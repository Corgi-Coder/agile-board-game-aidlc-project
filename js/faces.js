// The drawings of the 36 characters and their three moods, as shapes in a square of 64 by 64. It never
// touches the page and knows nothing about the game. The colours of the characters, their mug and their
// sweat belong to the drawings, so they are here and not in styles.css. (FR23.2, FR24.1, FR40.1)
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

  // ---- The animals of Nature ----

  // Characters differ in shape, not only in colour. (FR24.6, FR41.2)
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

  // ---- People ----

  // Skin, and the same skin in the shade.
  const SKIN = {
    rosy: ['#ffdcc6', '#eeb59a'],
    light: ['#f6cba4', '#dfa67a'],
    beige: ['#eec08f', '#cf9860'],
    olive: ['#d9a26f', '#b97f4c'],
    brown: ['#bf8455', '#99613a'],
    deep: ['#a56c43', '#7d4b2b'],
    dark: ['#8d5a3a', '#64391f'],
    green: ['#8dbb5a', '#648f38'],
  };

  // Shoulders, neck, ears and head. `behind` lies below the head, and `over` on top of it.
  function person({ skin, back, shirt, behind = [], over, hasEars = true }) {
    const [face, shade] = SKIN[skin];
    return {
      back,
      eyes: [24.5, 39.5, 34],
      mouth: 43.5,
      head: [
        ...behind,
        path('M5 66 Q6 55 23 52.5 H41 Q58 55 59 66Z', shirt),
        path('M25.5 45 H38.5 V54 Q32 60 25.5 54Z', shade),
        ...(hasEars ? [circle(14.5, 36, 3.8, face), circle(49.5, 36, 3.8, face)] : []),
        path('M15 30 Q15 14 32 14 Q49 14 49 30 V36 Q48 53 32 53 Q16 53 15 36Z', face),
        line('M32 37 Q34.2 40 31.4 40.4', 1.7, shade),
        ...over,
      ],
    };
  }

  function glasses(colour) {
    return [
      circle(24.5, 34, 7.2, 'none', { stroke: colour, 'stroke-width': 2 }),
      circle(39.5, 34, 7.2, 'none', { stroke: colour, 'stroke-width': 2 }),
      line('M31.5 33 H32.5 M17.4 33 L14 32 M46.6 33 L50 32', 2, colour),
    ];
  }

  // ---- The people of Professional: seven skin tones, six women and six men (FR41.1) ----

  const PROFESSIONALS = {
    amir: person({
      skin: 'olive', back: '#cfe3f5', shirt: '#2f5d8a',
      over: [
        path('M15 35 Q15 53 32 55 Q49 53 49 35 L46 38 Q44 40 39 39.6 Q32 38.6 25 39.6 Q20 40 18 38Z M26 43.5 Q32 41.5 38 43.5 Q38 50 32 50 Q26 50 26 43.5Z', '#2b211f', { 'fill-rule': 'evenodd' }),
        path('M13.5 31 Q11 9 32 9 Q53 9 50.5 31 Q48 23 43 21 Q32 25 20 20.5 Q16 23 13.5 31Z', '#2b211f'),
      ],
    }),
    priya: person({
      skin: 'brown', back: '#fbe3c0', shirt: '#b8405e', hasEars: false,
      behind: [path('M10 60 Q6 8 32 7.5 Q58 8 54 60 Q46 64 42 56 H22 Q18 64 10 60Z', '#231a20')],
      over: [
        path('M13 38 Q11 11 32 10.5 Q53 11 51 38 Q48 24 32 15.5 Q16 24 13 38Z', '#231a20'),
        circle(14.8, 42.5, 2.1, '#f7b718'),
        circle(49.2, 42.5, 2.1, '#f7b718'),
      ],
    }),
    sam: person({
      skin: 'rosy', back: '#d3eedd', shirt: '#4c8f6b',
      over: [
        ...[[15, 24, 6], [19, 15.5, 7], [28, 11, 7.4], [38, 11.5, 7.2], [46, 17, 6.6], [49.5, 25, 5.4], [32, 17, 6], [23.5, 19.5, 5]]
          .map(([x, y, r]) => circle(x, y, r, '#c2562a')),
        ...[[18.5, 40.5], [21.5, 42.5], [42.5, 42.5], [45.5, 40.5]].map(([x, y]) => circle(x, y, 1, '#d98a63')),
      ],
    }),
    tess: person({
      skin: 'dark', back: '#ffe6a8', shirt: '#e0792f', hasEars: false,
      behind: [path('M10 53 Q4 46 8.5 38 Q4 28 11 19 Q18 7 33 7 Q49 6.5 54 19 Q60 28 55.5 38 Q60 46 54 53 Q47 57 43 49 H21 Q17 57 10 53Z', '#3a221d')],
      over: [
        path('M13.8 38 Q11 16 27 11.5 Q47 9 50.4 38 Q48.5 27 41 22.5 Q31 19 26.5 14.5 Q24 24 17.5 27 Q14.6 31 13.8 38Z', '#4a2c25'),
        circle(15.6, 44.5, 2.2, '#f7b718'),
        circle(48.6, 44.5, 2.2, '#f7b718'),
      ],
    }),
    noor: person({
      skin: 'beige', back: '#dff0e2', shirt: '#6d3f6b', hasEars: false,
      behind: [path('M9 66 Q8 46 11 31 Q13 8.5 32 8.5 Q51 8.5 53 31 Q56 46 55 66Z', '#7d4a7a')],
      over: [
        path('M11 33 Q11 8 32 8 Q53 8 53 33 Q53.5 47 47 55 Q32 64 17 55 Q10.5 47 11 33Z M32 17 Q16.6 17 16.2 34 Q16.4 50 32 51.8 Q47.6 50 47.8 34 Q47.4 17 32 17Z', '#a2659d', { 'fill-rule': 'evenodd' }),
        path('M16.4 31 Q17.5 16 32 16 Q46.5 16 47.6 31 Q42 21.5 32 21.5 Q22 21.5 16.4 31Z', '#5d3259'),
        path('M13 49 Q27 61 50 45 Q58 55 53 66 H12 Q6 58 13 49Z', '#8f558b'),
        line('M15 55 Q30 65 52 51 M20 62 Q34 67 48 60', 1.6, '#6d3f6b'),
        line('M21 27.6 Q24.5 25.6 28 27.4 M36 27.4 Q39.5 25.6 43 27.6', 1.8, '#4a2f2a'),
      ],
    }),
    leo: person({
      skin: 'light', back: '#dcd9f3', shirt: '#4b4f63',
      over: [
        path('M14 34 Q10.5 20 16.5 13.5 Q22 5.5 36 6.5 Q53.5 8 50.3 34 Q49.4 27 46.5 22.5 Q37 23.5 28.5 18 Q23 23.5 17.6 24.5 Q15 28.5 14 34Z', '#7b4a29'),
        line('M22 14 Q29 9.5 39 11.5', 1.8, '#a56b42'),
        line('M20.5 25 Q24.5 23 28 24.6 M36 24.6 Q39.5 23 43.5 25', 1.9, '#6a3e21'),
        ...glasses('#2b2b3a'),
      ],
    }),
    mei: person({
      skin: 'beige', back: '#ffd9cf', shirt: '#6b57a8', hasEars: false,
      behind: [path('M8 49 Q5 8 32 7.5 Q59 8 56 49 Q50 52 45 49 H19 Q14 52 8 49Z', '#1f1b2c')],
      over: [
        path('M12 40 Q9 9 32 8.5 Q55 9 52 40 L48.5 41 Q49 32 48 26.5 H16 Q15 32 15.5 41Z', '#1f1b2c'),
        line('M24 13 Q30 10.5 36 12', 2, '#5d5678'),
      ],
    }),
    ravi: person({
      skin: 'deep', back: '#dbeecb', shirt: '#7a2e3c',
      over: [
        path('M13.5 33 Q10 21 16 15 Q22 8 34 9 Q52 8.5 50.5 33 Q48.5 23 42 19.5 Q30 23 21 18.5 Q15.5 23 13.5 33Z', '#b9bcc6'),
        path('M32 40.6 Q27 39.4 22 44.5 Q28 45 32 42.8 Q36 45 42 44.5 Q37 39.4 32 40.6Z', '#c9ccd4'),
        line('M19.5 26.8 Q24 24 28.5 26.4 M35.5 26.4 Q40 24 44.5 26.8', 2.2, '#c9ccd4'),
      ],
    }),
    zoe: person({
      skin: 'rosy', back: '#c9e8ef', shirt: '#d0506b',
      behind: [circle(32, 7.5, 8.5, '#d79a2c')],
      over: [
        path('M13.5 36 Q10 11 32 11 Q54 11 50.5 36 Q49 27 44 21.5 Q30 26 19.5 27 Q15 30 13.5 36Z', '#ecb544'),
        line('M26 5.5 Q32 9 38 5.5', 1.8, '#ecb544'),
        line('M20 20 Q30 19 39 14.5', 1.6, '#cf922a'),
      ],
    }),
    omar: person({
      skin: 'dark', back: '#f9d8bb', shirt: '#1f7a72',
      over: [
        path('M14.8 27 Q14 11.5 32 11.5 Q50 11.5 49.2 27 L46.5 22.5 Q32 18 17.5 22.5Z', '#2b1c1a'),
        path('M23.5 42 Q32 38.6 40.5 42 Q42 54.5 32 55 Q22 54.5 23.5 42Z M26 43.5 Q32 41.8 38 43.5 Q38 50 32 50 Q26 50 26 43.5Z', '#2b1c1a', { 'fill-rule': 'evenodd' }),
      ],
    }),
    ines: person({
      skin: 'olive', back: '#e5dcf5', shirt: '#33648f', hasEars: false,
      behind: [path('M10 47 Q3 40 9 31 Q5 18 17 13 Q24 4 34 7.5 Q47 5 51 15 Q60 21 55.5 32 Q61 41 53 48 Q44 53 42 46 H22 Q20 53 10 47Z', '#dfe1ea')],
      over: [
        path('M13.5 34 Q12 13 31 12 Q52 12 50.5 34 Q48 25 40 19 Q33 25 22 23.5 Q16 27 13.5 34Z', '#eef0f6'),
        line('M18 41 Q17 42.6 18.6 44 M46 41 Q47 42.6 45.4 44', 1.3, '#b97f4c'),
        ...glasses('#c0334d'),
      ],
    }),
    kofi: person({
      skin: 'deep', back: '#cdeae4', shirt: '#e3a51d',
      over: [
        path('M14.6 32 Q13 20 18 15 H46 Q51 20 49.4 32 Q48.6 26 46.5 22 H17.5 Q15.4 26 14.6 32Z', '#5e3b28'),
        path('M16.5 22.5 Q14 8.5 32 7.5 Q50 8.5 47.5 22.5 Q46 19.8 42 19.6 H22 Q18 19.8 16.5 22.5Z', '#2a1c1c'),
        line('M23 13 Q31 9.5 40 12', 2, '#5a4440'),
      ],
    }),
  };

  // ---- The adventurers ----

  const ADVENTURERS = {
    mike: { // Pointed hat with a brim, and a long white beard.
      ...person({
        skin: 'light', back: '#d5dcff', shirt: '#3d4fa8',
        over: [
          path('M15 36 Q14 60 32 67 Q50 60 49 36 Q46 42 39 41 Q32 38.5 25 41 Q18 42 15 36Z M26.5 44 Q32 42.5 37.5 44 Q37.5 50 32 50 Q26.5 50 26.5 44Z', '#eceff7', { 'fill-rule': 'evenodd' }),
          path('M13 25 Q22 14 30 -3 Q40 -2 44 6 Q39 4 37 7 Q44 16 51 25Z', '#4458c4'),
          oval(32, 25, 28, 5.4, '#33439c'),
          path('M27 11.5 L28.4 14.6 L31.7 14.9 L29.2 17.1 L30 20.4 L27 18.7 L24 20.4 L24.8 17.1 L22.3 14.9 L25.6 14.6Z', '#ffd964'),
          circle(39, 17, 1.8, '#ffd964'),
        ],
      }),
      eyes: [24.5, 39.5, 35],
    },
    ellie: person({ // Very long ears, and silver hair with a leaf.
      skin: 'brown', back: '#cdf0d6', shirt: '#2f7d55', hasEars: false,
      behind: [
        path('M12 62 Q8 9 32 8 Q56 9 52 62 Q44 58 42 50 H22 Q20 58 12 62Z', '#cfd6e6'),
        path('M17 33 Q8 28 -2 18 Q1 38 17 42Z M47 33 Q56 28 66 18 Q63 38 47 42Z', '#bf8455'),
        path('M14 35 Q8 32 3 25 Q6 36 14 39Z M50 35 Q56 32 61 25 Q58 36 50 39Z', '#99613a'),
      ],
      over: [
        path('M14 36 Q11 11 32 10.5 Q53 11 50 36 Q47 23 32 17 Q17 23 14 36Z', '#e6ebf6'),
        line('M16.5 25 Q24 20 32 21.5 Q40 20 47.5 25', 1.8, '#e0a31a'),
        path('M32 16 Q37 21 32 27 Q27 21 32 16Z', '#3fae6a'),
      ],
    }),
    bob: person({ // A helmet with horns, wild hair and red paint.
      skin: 'rosy', back: '#ffd9b3', shirt: '#7b5232', hasEars: false,
      behind: [path('M7 58 L10 26 Q32 10 54 26 L57 58 L49 54 L46 62 L40 50 H24 L18 62 L15 54Z', '#a5481f')],
      over: [
        path('M15 37 L16 50 L21 49 L24 57 L29 53 L32 60 L35 53 L40 57 L43 49 L48 50 L49 37 Q45 42 39 40.8 Q32 39.4 25 40.8 Q19 42 15 37Z M26 43.8 Q32 42.2 38 43.8 Q38 50 32 50 Q26 50 26 43.8Z', '#c25a28', { 'fill-rule': 'evenodd' }),
        path('M17 24 Q3 25 6 13 Q8 5 17 3 Q11 10 14 14 Q16 17 21 16Z M47 24 Q61 25 58 13 Q56 5 47 3 Q53 10 50 14 Q48 17 43 16Z', '#fff4dc', { stroke: '#8a6a3a', 'stroke-width': 1.6 }),
        path('M14.5 27 Q14 10 32 9.5 Q50 10 49.5 27Z', '#8d96a8'),
        path('M11.5 23 H52.5 V28.5 H11.5Z', '#5f687a'),
        ...[17, 27, 37, 47].map((x) => circle(x, 25.8, 1.3, '#d9dee8')),
      ],
    }),
    vera: person({ // A silver helmet with white wings, and two blonde braids.
      skin: 'light', back: '#cfe3fb', shirt: '#3f6f9e', hasEars: false,
      over: [
        path('M15.5 28 Q9 33 11 41 Q7 46 11 50 Q8 56 13 63 H20 Q22 56 18 50 Q21 46 17.4 41Z M48.5 28 Q55 33 53 41 Q57 46 53 50 Q56 56 51 63 H44 Q42 56 46 50 Q43 46 46.6 41Z', '#f0c052'),
        line('M11 41.5 L17.5 42.5 M11 50.5 H18 M53 41.5 L46.5 42.5 M53 50.5 H46', 1.7, '#b9842a'),
        path('M13.5 28 Q12 8 32 6.5 Q52 8 50.5 28 Q42 22 35.5 25.5 L32 32 L28.5 25.5 Q22 22 13.5 28Z', '#aab7cc'),
        path('M13.5 28 Q22 22 28.5 25.5 L32 32 L35.5 25.5 Q42 22 50.5 28 L50.2 23.5 Q41 17.5 32 22 Q23 17.5 13.8 23.5Z', '#e3a51d'),
        circle(32, 14, 2.8, '#3f8fd0', { stroke: '#e3a51d', 'stroke-width': 1.5 }),
        path('M20 26 Q7 27 4 17 L10 18.5 Q6 14 7.5 9 L12.5 13.5 Q11.5 8 14.5 4 Q22 13 20 26Z M44 26 Q57 27 60 17 L54 18.5 Q58 14 56.5 9 L51.5 13.5 Q52.5 8 49.5 4 Q42 13 44 26Z', WHITE, { stroke: '#6f7f9c', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      ],
    }),
    kit: { // A closed helmet with a red plume. The face shows in the opening.
      back: '#cfe6f7',
      eyes: [24.5, 39.5, 35],
      mouth: 45,
      head: [
        path('M4 66 Q6 53 32 53 Q58 53 60 66Z', '#77829a'),
        path('M31 13 Q26 -3 44 -2 Q61 2 58 27 Q53 15 45 13 Q38 11 34 14Z', '#d03a4e'),
        path('M10 34 Q9 9 32 9 Q55 9 54 34 V47 Q48 60 32 60 Q16 60 10 47Z', '#aab4c8'),
        path('M16.5 29 Q32 23.5 47.5 29 V42 Q45 53.5 32 53.5 Q19 53.5 16.5 42Z', '#8d5a3a'),
        line('M32 37.5 Q34 40.5 31.5 41', 1.7, '#64391f'),
        path('M10 29 Q32 18.5 54 29 V23.5 Q32 13 10 23.5Z', '#7a86a0'),
        line('M32 9.5 V17', 3, '#e3a51d'),
        ...[[13, 41], [51, 41], [15.5, 49], [48.5, 49]].map(([x, y]) => circle(x, y, 1.5, '#66718a')),
      ],
    },
    rosa: { // A hood, and a dark mask.
      back: '#e8d3e6',
      eyes: [24.5, 39.5, 34],
      hasDarkPatches: true,
      mouth: 45,
      head: [
        path('M2 66 Q6 50 32 50 Q58 50 62 66Z', '#3c3a52'),
        path('M32 1 Q58 10 57 40 Q57 58 46 63 H18 Q7 58 7 40 Q6 10 32 1Z', '#514e70'),
        path('M32 11 Q49 17 48.5 37 Q47 54 32 54.5 Q17 54 15.5 37 Q15 17 32 11Z', '#eec08f'),
        path('M32 10 Q50 16 49 36 Q44 22 30 21 Q20 22 15 36 Q14 16 32 10Z', '#6b2f22'),
        path('M14.5 28.5 Q24 25 32 30 Q40 25 49.5 28.5 Q50 40.5 40 41 Q34.5 41 32 37.5 Q29.5 41 24 41 Q14 40.5 14.5 28.5Z', INK),
        circle(32, 59.5, 3, '#e3a51d'),
      ],
    },
    remy: person({ // A green cap with a long feather.
      skin: 'beige', back: '#f6ecb5', shirt: '#5a6b2a',
      over: [
        path('M14 34 Q13 22 20 20 H45 Q51 22 50 34 Q47 28 44 26 H20 Q16 28 14 34Z', '#5b3a20'),
        path('M9 25 Q12 9 34 7 Q48 8 52 20 L63 25.5 Q36 21.5 9 25Z', '#3f8a3c'),
        path('M7 25.5 Q34 19 63 25.5 Q36 30.5 7 25.5Z', '#2c6a2c'),
        path('M20 20 Q8 14 7 -2 Q21 3 24 18Z', '#d8433f'),
        line('M22 19.5 Q15 11 9.5 2', 1.4, '#8d1f24'),
      ],
    }),
    bella: person({ // A wide beret with a feather, curls and a lute.
      skin: 'dark', back: '#ffd3dc', shirt: '#c23b6f',
      behind: [[11, 33], [10, 42], [13, 50], [53, 33], [53, 42], [50, 50]].map(([x, y]) => circle(x, y, 6, '#2a1a18')),
      over: [
        path('M14.5 32 Q14 20 32 19.5 Q50 20 49.5 32 Q44 25.5 32 25.5 Q20 25.5 14.5 32Z', '#2a1a18'),
        path('M8 22 Q-1 8 17 5 Q36 -2 49 9 Q58 17 49.5 23.5 Q30 17.5 8 22Z', '#8b3fc0'),
        line('M12 22.5 Q31 18.5 49 23.5', 3.4, '#5f2489'),
        path('M46 11 Q51 0 63 2 Q61 13 48 15Z', '#ffd964'),
        line('M46 57 L59 41', 4.6, '#7a4a1a'),
        oval(43, 59, 9.5, 7.5, '#e0a045', { transform: 'rotate(-50 43 59)' }),
        circle(44, 57.5, 2.7, '#5b3413'),
      ],
    }),
    otto: { // Green, with tusks, pointed ears and a topknot.
      ...person({
        skin: 'green', back: '#f3dcc0', shirt: '#5b4636', hasEars: false,
        behind: [
          path('M17 32 L3 22 Q3 38 16 42Z M47 32 L61 22 Q61 38 48 42Z', '#7aa84a'),
          path('M25 14 Q22 0 32 -1 Q42 0 39 14Z', '#2b2430'),
        ],
        over: [
          path('M14 41 Q13 55 32 56.5 Q51 55 50 41 Q32 47 14 41Z', '#8dbb5a'),
          line('M17 27.5 L29 29.5 M47 27.5 L35 29.5', 3.6, '#4c7026'),
          path('M26 12.5 H38 V17 H26Z', '#c9503a'),
          circle(30, 40, 1.2, '#4c7026'),
          circle(34, 40, 1.2, '#4c7026'),
          path('M21.5 50 L22.5 41 L27 49.5Z M42.5 50 L41.5 41 L37 49.5Z', '#fff8e3', { stroke: '#9b8a5a', 'stroke-width': 0.8 }),
        ],
      }),
      eyes: [24, 40, 35],
      mouth: 48.5,
    },
    pippa: person({ // A black hat with three corners, a red scarf below it, and a gold ring.
      skin: 'brown', back: '#bfe6ea', shirt: '#f3efe4',
      behind: [path('M11 58 Q7 26 32 20 Q57 26 53 58 Q46 58 43 49 H21 Q18 58 11 58Z', '#4a2618')],
      over: [
        path('M14.5 31 Q14 20 32 20 Q50 20 49.5 31 Q32 23 14.5 31Z', '#d8433f'),
        ...[[21, 24.6], [28, 23], [36, 23], [43, 24.6]].map(([x, y]) => circle(x, y, 1, WHITE)),
        path('M-1 19 Q10 17 14 9 Q20 -2 32 -2 Q44 -2 50 9 Q54 17 65 19 Q50 27 32 21.5 Q14 27 -1 19Z', '#2d2a3a'),
        line('M1.5 19.2 Q15 23.4 32 18.2 Q49 23.4 62.5 19.2', 2.2, '#f0b93a'),
        line('M27.5 6 L36.5 13 M36.5 6 L27.5 13', 2, '#e9e6dc'),
        circle(32, 7.6, 3.6, '#f4f1e8'),
        circle(30.6, 7.6, 0.9, '#2d2a3a'), circle(33.4, 7.6, 0.9, '#2d2a3a'),
        circle(49.8, 43.4, 2.8, 'none', { stroke: '#f7b718', 'stroke-width': 1.8 }),
        path('M24 53.5 Q32 60 40 53.5 L36 62 H28Z', '#d8433f'),
      ],
    }),
    drew: person({ // Antlers, and a wreath of leaves.
      skin: 'deep', back: '#dff0b8', shirt: '#6d5a34',
      behind: [
        line('M25 18 Q19 13 20 3 M20 9.5 Q14 11 11 7 M39 18 Q45 13 44 3 M44 9.5 Q50 11 53 7', 3.8, '#8a5a28'),
        path('M11 58 Q9 17 32 16 Q55 17 53 58 Q46 58 43 50 H21 Q18 58 11 58Z', '#4a3020'),
      ],
      over: [
        path('M14 34 Q13 14 32 13.5 Q51 14 50 34 Q46 24.5 32 24 Q18 24.5 14 34Z', '#4a3020'),
        ...[[14.5, 27, -70], [19, 20, -45], [26, 16.2, -20], [34, 15.4, 5], [42, 17.5, 32], [48, 23, 55], [50, 29.5, 75]]
          .map(([x, y, turn], index) => oval(x, y, 5.6, 3.1, index % 2 ? '#4fa24a' : '#2f7a3a', { transform: `rotate(${turn} ${x} ${y})` })),
        line('M18.5 41.5 H23 M19 44.8 H22.5 M41 41.5 H45.5 M41.5 44.8 H45', 1.8, '#9fd06a'),
      ],
    }),
    ada: person({ // Goggles on the forehead, and wild teal hair.
      skin: 'light', back: '#fbe0f0', shirt: '#efeff5',
      behind: [path('M8 50 L2 41 L8 37 L0 28 L8 24 L4 13 L14 14 L15 3 L25 9 L32 0 L39 9 L49 3 L50 14 L60 13 L56 24 L64 28 L56 37 L62 41 L56 50 L46 48 H18Z', '#1f9aa0')],
      over: [
        path('M14 34 Q13 14 32 13.5 Q51 14 50 34 L45 26 L39 29 L32 25 L25 29 L19 26Z', '#27b3b5'),
        line('M13.5 22 Q32 14 50.5 22', 3.6, '#5b3a20'),
        circle(24, 19.5, 6.6, '#b9812c'),
        circle(40, 19.5, 6.6, '#b9812c'),
        circle(24, 19.5, 4.2, '#c8f2f7'),
        circle(40, 19.5, 4.2, '#c8f2f7'),
        line('M22 18.5 L24.5 16.8 M38 18.5 L40.5 16.8', 1.4, WHITE),
        line('M27 58 L32 63 L37 58', 2, '#b9bcd0'),
      ],
    }),
  };

  const CHARACTERS = { ...PROFESSIONALS, ...ANIMALS, ...ADVENTURERS };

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

  const NAMES = Object.keys(CHARACTERS);
  const MOODS = Object.keys(MARKS);

  // Every shape of one face, from back to front. The head has to be cut to a circle, and the marks do not.
  function describeFace(name, mood) {
    if (!NAMES.includes(name)) throw new Error(`Unknown character: ${name}`);
    if (!MOODS.includes(mood)) throw new Error(`Unknown mood: ${mood}`);
    const character = CHARACTERS[name];
    const back = circle(32, 32, 32, mood === 'stressed' ? STRESSED_BACK : character.back);
    return { head: [back, ...character.head, ...drawEyes(character, mood), ...drawMouth(character, mood)], marks: MARKS[mood] };
  }

  const faces = { NAMES, MOODS, describeFace };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = faces;
  } else {
    window.BoardGameFaces = faces;
  }
})();
