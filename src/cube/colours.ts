import type { Face } from './model';

export interface Paint { id: string; name: string; hex: string; ink: string }
/** Every colour a cube can have. */
export const PAINTS: Paint[] = [
  { id: 'white', name: 'white', hex: '#fafafa', ink: '#241640' },
  { id: 'yellow', name: 'yellow', hex: '#ffd60a', ink: '#241640' },
  { id: 'green', name: 'green', hex: '#0aa84f', ink: '#ffffff' },
  { id: 'blue', name: 'blue', hex: '#1660e0', ink: '#ffffff' },
  { id: 'red', name: 'red', hex: '#d8172f', ink: '#ffffff' },
  { id: 'orange', name: 'orange', hex: '#ff8412', ink: '#241640' },
  { id: 'pink', name: 'pink', hex: '#ff7dbd', ink: '#241640' },
  { id: 'purple', name: 'purple', hex: '#8338d6', ink: '#ffffff' },
  { id: 'sky', name: 'light blue', hex: '#6cd0ff', ink: '#241640' },
  { id: 'lime', name: 'light green', hex: '#a6ec4a', ink: '#241640' },
  { id: 'brown', name: 'brown', hex: '#8a5230', ink: '#ffffff' },
  { id: 'grey', name: 'grey', hex: '#99a1ab', ink: '#241640' },
  { id: 'black', name: 'black', hex: '#33303a', ink: '#ffffff' },
];
/** Which colour sits on each side of the solved cube. */
export type Scheme = Record<Face, string>;
export const paint = (id: string) => PAINTS.find((p) => p.id === id) ?? PAINTS[0];

export const PRESETS: { name: string; note: string; scheme: Scheme }[] = [
  { name: 'Classic', note: 'Most cubes. White is opposite yellow.', scheme: { U: 'yellow', D: 'white', F: 'green', B: 'blue', R: 'orange', L: 'red' } },
  { name: 'Swapped sides', note: 'Like Classic, with red and orange swapped.', scheme: { U: 'yellow', D: 'white', F: 'green', B: 'blue', R: 'red', L: 'orange' } },
  { name: 'Japanese', note: 'White is opposite blue.', scheme: { U: 'blue', D: 'white', F: 'green', B: 'yellow', R: 'orange', L: 'red' } },
  { name: 'Black, no white', note: 'Black is opposite yellow.', scheme: { U: 'yellow', D: 'black', F: 'green', B: 'blue', R: 'orange', L: 'red' } },
  { name: 'Candy', note: 'Pink and purple in place of red and orange.', scheme: { U: 'yellow', D: 'white', F: 'green', B: 'blue', R: 'purple', L: 'pink' } },
];
export const sameScheme = (a: Scheme, b: Scheme) => (Object.keys(a) as Face[]).every((f) => a[f] === b[f]);
export const schemeOk = (s: Scheme) => new Set(Object.values(s)).size === 6;
