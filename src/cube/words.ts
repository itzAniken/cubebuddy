import { quarters, type Move } from './model';
export const SIDE: Record<string, string> = { U: 'top', D: 'bottom', R: 'right', L: 'left', F: 'front', B: 'back' };
const ONE: Record<string, [string, string]> = {
  R: ['↑', 'Turn the right side up'], "R'": ['↓', 'Turn the right side down'],
  L: ['↓', 'Turn the left side down'], "L'": ['↑', 'Turn the left side up'],
  U: ['←', 'Slide the top layer to the left'], "U'": ['→', 'Slide the top layer to the right'],
  D: ['→', 'Slide the bottom layer to the right'], "D'": ['←', 'Slide the bottom layer to the left'],
  F: ['↻', 'Turn the front like a clock'], "F'": ['↺', 'Turn the front backwards, against the clock'],
  B: ['↺', 'Turn the back so its top goes left'], "B'": ['↻', 'Turn the back so its top goes right'],
  y: ['⟵', 'Turn the whole cube so the right side faces you'], "y'": ['⟶', 'Turn the whole cube so the left side faces you'],
};
/** Plain words and an arrow, as seen from the front. */
export function moveWords(m: Move) {
  const two = quarters(m) === 2, [arrow, text] = ONE[two ? m[0] : m];
  if (m === 'y2') return { arrow: '⟲', text: 'Turn the whole cube around to see the back', two };
  return { arrow, text: two ? text + ', two times' : text, two };
}
