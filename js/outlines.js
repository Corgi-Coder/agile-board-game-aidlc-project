// The outlines scattered over the background of the start screen: nine for each theme, as lines in a square of
// 48 by 48. It never touches the page. The tile that they repeat in is in index.html, and their colour in
// styles.css. (FR41.9)
(function () {
  'use strict';

  function ring(x, y, r) {
    return `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }

  const OUTLINES = {
    professional: {
      briefcase: 'M6 16 H42 V40 H6Z M17 16 V10 H31 V16 M6 26 H21 M27 26 H42 M21 23.5 H27 V30 H21Z',
      mug: 'M8 18 H34 V36 Q34 42 28 42 H14 Q8 42 8 36Z M34 23 H37 Q42 23 42 28.5 Q42 34 37 34 H34 M16 12 Q13 9 16 5 M26 12 Q23 9 26 5',
      pencil: 'M7 41 L10.5 30 L33 7.5 L40.5 15 L18 37.5Z M28.5 12 L36 19.5 M10.5 30 L18 37.5',
      bulb: 'M18 33 Q10 28 10 19 Q11 6 24 6 Q37 6 38 19 Q38 28 30 33 V37 H18Z M20 42 H28 M19 21 L24 25 L29 21 M24 25 V33',
      laptop: 'M10 10 H38 V32 H10Z M8 32 L4 39 H44 L40 32 M20 35.5 H28',
      calendar: 'M8 11 H40 V41 H8Z M8 19 H40 M16 7 V14 M32 7 V14 M15 26 H19 M23 26 H27 M31 26 H34 M15 33 H19 M23 33 H27',
      chart: 'M8 7 V41 H42 M15 35 V27 M23 35 V20 M31 35 V24 M39 35 V12',
      bubble: 'M7 9 H41 V31 H24 L15 40 V31 H7Z M14 17 H34 M14 24 H27',
      clip: 'M33 14 L19 30 Q16 34 19 36.5 Q22 38.5 25 35 L38 20 Q42 13 36 8.5 Q30 5 25 10.5 L11 27 Q5 36 13 42 Q20 46 27 39 L36 28',
    },
    nature: {
      leaf: 'M9 40 Q4 12 41 7 Q44 38 14 35 M7 43 Q16 24 33 15 M17 28 V19 M24 21.5 V14 M19 27 L28 28 M26 20 L35 21',
      acorn: 'M9 20 Q9 10 24 10 Q39 10 39 20Z M12 20 Q13 35 24 43 Q35 35 36 20 M24 10 Q24 6 28 4 M17 15 L20 18 M23 14.5 L26 17.5 M29 15 L32 18',
      branch: 'M6 43 Q24 34 42 6 M19 34 Q9 30 11 20 Q21 22 22 31 M27 27.5 Q38 34 43 26 Q36 18 29 24 M32 20 Q24 14 28 5 Q37 10 35 16',
      mushroom: 'M6 26 Q8 7 24 7 Q40 7 42 26Z M18 26 Q20 34 16 42 H32 Q28 34 30 26 ' + ring(17, 18, 3) + ' ' + ring(29, 15, 3.5),
      paw: 'M24 24 Q32 24 35 33 Q36 41 29 40 Q24 38 19 40 Q12 41 13 33 Q16 24 24 24Z ' + [ring(9, 23, 4), ring(18, 13, 4.5), ring(30, 13, 4.5), ring(39, 23, 4)].join(' '),
      tree: 'M24 4 L34 17 H30 L39 31 H9 L18 17 H14Z M21 31 V42 H27 V31',
      flower: ring(24, 18, 5) + ' M20 14 Q17 4 24 4 Q31 4 28 14 M28 15 Q38 10 40 17 Q41 24 29 20 M20 21 Q10 25 8 17 Q9 10 20 15 M27 22 Q33 30 24 31 Q15 30 21 22 M24 31 V44 M24 40 Q33 40 35 33',
      snail: 'M4 40 H36 Q44 38 42 27 M42 27 L38 19 M42 27 L45 19 M34 40 Q38 38 37 30 M10 40 ' + ring(21, 26, 13) + ' M21 33 Q14 32 14 26 Q15 19 22 19 Q28 20 27 26 Q25 29 21 27',
      feather: 'M8 42 L18 31 M18 31 Q12 14 40 5 Q42 32 18 31 L34 13 M22 27 L22 18 M28 20 L28 12 M24 25 L34 25',
    },
    adventure: {
      compass: ring(24, 24, 18) + ' M32 16 L27 27 L16 32 L21 21Z M24 6 V10 M24 38 V42 M6 24 H10 M38 24 H42',
      map: 'M5 12 L18 7 L30 12 L43 7 V36 L30 41 L18 36 L5 41Z M18 7 V36 M30 12 V41 M9 31 L12 29 M14 24 L15 20 M21 19 L25 20 M33 23 L39 29 M39 23 L33 29',
      staff: 'M10 45 L27 20 Q19 12 26 6 Q35 1 40 9 Q42 17 34 19 Q29 19 30 13 M8 20 V26 M5 23 H11 M42 27 V33 M39 30 H45',
      fireball: 'M7 33 Q6 22 17 19 Q28 17 43 5 Q39 13 35 17 Q40 16 44 17 Q37 21 34 26 Q35 41 20 43 Q8 42 7 33Z M14 34 Q14 26 24 25 Q22 28 26 30 Q26 38 19 37 Q14 37 14 34Z',
      dragon: 'M43 15 L36 9 L31 11 L29 5 L26 12 Q21 16 23 23 Q14 21 6 27 Q12 28 12 32 Q17 30 19 34 Q24 31 26 34 Q24 43 14 40 L10 44 Q28 49 32 34 Q33 26 30 21 L36 20 L42 20Z ' + ring(34, 14.5, 0.8),
      potion: 'M18 6 H30 M20 6 V17 L9 36 Q7 42 14 42 H34 Q41 42 39 36 L28 17 V6 M13 29 H35 ' + ring(20, 35, 2) + ' ' + ring(28, 34, 1.5),
      sword: 'M41 6 L39 15 L21 33 L15 27 L33 9Z M10 25 L23 38 M16 32 L8 40 M36 12 L20 28',
      shield: 'M24 5 Q32 11 41 10 Q42 32 24 43 Q6 32 7 10 Q16 11 24 5Z M24 5 V43 M7.5 22 H40.5',
      castle: 'M7 42 V11 H13 V16 H21 V11 H27 V16 H35 V11 H41 V42Z M19 42 V34 Q24 26 29 34 V42 M7 22 H41',
    },
  };

  // Where each of the nine lies in the tile of 400 by 340, and how far it is turned, so that they look scattered.
  const PLACES = [
    [12, 14, -14], [140, 40, 10], [268, 8, -6],
    [66, 128, 16], [204, 142, -10], [330, 110, 8],
    [8, 246, 12], [138, 250, -16], [270, 236, 6],
  ];

  function describeOutlines(themeId) {
    if (!Object.hasOwn(OUTLINES, themeId)) throw new Error(`Unknown theme: ${themeId}`);
    return Object.values(OUTLINES[themeId]).map((d, index) => {
      const [x, y, turn] = PLACES[index];
      return { d, transform: `translate(${x} ${y}) rotate(${turn} 29 29) scale(1.2)` };
    });
  }

  const outlines = { describeOutlines };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = outlines;
  } else {
    window.BoardGameOutlines = outlines;
  }
})();
