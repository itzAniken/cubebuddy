/**
 * The cube itself: 54 stickers, how each move shuffles them, and checks that a
 * cube is possible.
 *
 * A sticker's value is the SIDE it belongs to when solved ('U','D','L',...),
 * never a colour. Colours live in the scheme (colours.ts), so every colour
 * arrangement, standard or not, works with the same moves and solvers.
 *
 * Space: x points right, y points up, z points at you.
 */
export type Face = 'U' | 'D' | 'L' | 'R' | 'F' | 'B';
export type Sticker = Face | '.';
export type State = Sticker[];
export type Move = string; // "R", "R'", "R2", and y / y' / y2 for the whole cube
export type Vec = [number, number, number];

export const FACES: Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];
export const NORMAL: Record<Face, Vec> = {
  U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1],
};
/** axis, layer (null = whole cube), and the maths sign of a clockwise turn */
export const TURN: Record<string, [number, number | null, number]> = {
  U: [1, 1, -1], D: [1, -1, 1], R: [0, 1, -1], L: [0, -1, 1], F: [2, 1, -1], B: [2, -1, 1], y: [1, null, -1],
};

export const STICKERS: { p: Vec; n: Vec; f: Face }[] = [];
const KEY: Record<string, number> = {};
const NAMES = ['U', 'D', 'R', 'L', 'F', 'B'] as Face[];

/** Reading order of a side when you look straight at it. */
const CELL: Record<Face, (r: number, c: number) => Vec> = {
  U: (r, c) => [c - 1, 1, r - 1],
  F: (r, c) => [c - 1, 1 - r, 1],
  R: (r, c) => [1, 1 - r, 1 - c],
  B: (r, c) => [1 - c, 1 - r, -1],
  L: (r, c) => [-1, 1 - r, c - 1],
  D: (r, c) => [c - 1, -1, 1 - r],
};
for (const f of FACES)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const p = CELL[f](r, c);
      KEY[p + '|' + f] = STICKERS.length;
      STICKERS.push({ p, n: NORMAL[f], f });
    }
/** Index of row r, column c on a side. */
export const cellIndex = (f: Face, r: number, c: number) => FACES.indexOf(f) * 9 + r * 3 + c;
export const indexAt = (p: Vec, f: Face): number | undefined => KEY[p + '|' + f];

const faceOf = (n: Vec) => NAMES.find((f) => NORMAL[f].every((v, i) => v === n[i]))!;
const rotate = (v: Vec, a: number, sign: number): Vec => {
  const b = (a + 1) % 3, c = (a + 2) % 3, r: Vec = [0, 0, 0];
  r[a] = v[a];
  r[b] = -sign * v[c] || 0;
  r[c] = sign * v[b] || 0;
  return r;
};
const PERM: Record<string, number[]> = {};
for (const m in TURN) {
  const [a, layer, sign] = TURN[m];
  const from = STICKERS.map((_, i) => i);
  STICKERS.forEach((s, i) => {
    if (layer === null || s.p[a] === layer) from[KEY[rotate(s.p, a, sign) + '|' + faceOf(rotate(s.n, a, sign))]] = i;
  });
  PERM[m] = from;
}

export const quarters = (m: Move) => (m[1] === '2' ? 2 : m[1] === "'" ? 3 : 1);
export const makeMove = (f: string, q: number): Move => ((q = ((q % 4) + 4) % 4) ? f + ['', '', '2', "'"][q] : '');
export const invert = (m: Move) => makeMove(m[0], 4 - quarters(m));
export const invertAll = (ms: Move[]) => [...ms].reverse().map(invert);
export function apply(s: State, m: Move): State {
  const from = PERM[m[0]];
  for (let k = quarters(m); k--; ) { const o = s; s = from.map((i) => o[i]); }
  return s;
}
export const run = (s: State, ms: Move[]) => ms.reduce(apply, s);
export const parse = (alg: string): Move[] => alg.split(' ').filter(Boolean);
export const SOLVED: State = STICKERS.map((s) => s.f);

export const kindOf = (i: number): 'centre' | 'edge' | 'corner' =>
  (['', 'centre', 'edge', 'corner'] as const)[STICKERS[i].p.filter(Boolean).length] as 'centre' | 'edge' | 'corner';
export const EDGES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
/** Letters run clockwise around each corner, starting from the top or bottom. */
export const CORNERS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const spot = (cubie: string): Vec => {
  const p: Vec = [0, 0, 0];
  for (const f of cubie) NORMAL[f as Face].forEach((v, i) => (p[i] += v));
  return p;
};
export const stickersOf = (cubie: string) => [...cubie].map((f) => KEY[spot(cubie) + '|' + f]);
export const at = (s: State, cubie: string, f: string) => s[KEY[spot(cubie) + '|' + f]];
export const centre = (s: State, f: string) => s[KEY[NORMAL[f as Face] + '|' + f]];
export const isSolved = (s: State) => s.every((v, i) => v === centre(s, STICKERS[i].f));
export const sortKey = (v: Iterable<string>) => [...v].sort().join('');

/** Rename stickers so each centre matches the side it is on (undoes whole-cube turns). */
export function normalise(s: State): State {
  const map: Record<string, Sticker> = { '.': '.' };
  for (const f of FACES) map[centre(s, f)] = f;
  return s.map((v) => map[v]);
}
/** 54 letters in U R F D L B order, as the two-phase solver expects. */
export const toFacelets = (s: State) => normalise(s).join('');

export function scramble(length = 20, rnd: () => number = Math.random): Move[] {
  const out: Move[] = [], opposite: Record<string, string> = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' };
  let last = '';
  while (out.length < length) {
    const f = FACES[(rnd() * 6) | 0];
    if (f === last || opposite[f] === last) continue;
    last = f;
    out.push(f + ['', "'", '2'][(rnd() * 3) | 0]);
  }
  return out;
}

export type Problem =
  | { kind: 'empty'; count: number }
  | { kind: 'count'; face: Face; count: number }
  | { kind: 'centre' }
  | { kind: 'piece'; piece: string }
  | { kind: 'flip' }
  | { kind: 'twist' }
  | { kind: 'swap' };

const parity = (p: number[]) => {
  let odd = 0;
  for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) if (p[j] > p[i]) odd ^= 1;
  return odd;
};
/** Returns the first thing that makes this cube impossible, or null if it is fine. */
export function validate(raw: State): Problem | null {
  const empty = raw.filter((v) => v === '.').length;
  if (empty) return { kind: 'empty', count: empty };
  if (new Set(FACES.map((f) => centre(raw, f))).size < 6) return { kind: 'centre' };
  const s = normalise(raw);
  for (const f of FACES) { const count = s.filter((v) => v === f).length; if (count !== 9) return { kind: 'count', face: f, count }; }
  const ep: number[] = [], cp: number[] = [];
  let flip = 0, twist = 0;
  for (const slot of EDGES) {
    const c = [...slot].map((f) => at(s, slot, f)).join('');
    const i = EDGES.findIndex((e) => e === c || e[1] + e[0] === c);
    if (i >= 0) { ep.push(i); if (EDGES[i] !== c) flip++; }
  }
  for (const slot of CORNERS) {
    const c = [...slot].map((f) => at(s, slot, f)).join('');
    for (let k = 0; k < 3; k++) {
      const i = CORNERS.indexOf(c.slice(k) + c.slice(0, k));
      if (i >= 0) { cp.push(i); twist += k; }
    }
  }
  const lostEdge = EDGES.find((_, i) => !ep.includes(i));
  if (lostEdge) return { kind: 'piece', piece: lostEdge };
  const lostCorner = CORNERS.find((_, i) => !cp.includes(i));
  if (lostCorner) return { kind: 'piece', piece: lostCorner };
  if (flip % 2) return { kind: 'flip' };
  if (twist % 3) return { kind: 'twist' };
  if (parity(ep) !== parity(cp)) return { kind: 'swap' };
  return null;
}
