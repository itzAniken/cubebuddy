/**
 * The teacher. Looks at any cube and works out the next small step of the
 * layer-by-layer method. Colour names come in through `say`, so the words
 * match the learner's own cube.
 */
import { apply, at, centre, CORNERS, EDGES, makeMove, parse, run, sortKey, STICKERS, stickersOf, type Face, type Move, type State } from './model';

export const RECIPES = {
  corner: "R U R' U'",
  right: "U R U' R' U' F' U F",
  left: "U' L' U L U F U' F'",
  cross: "F R U R' U' F'",
  face: "R U R' U R U2 R'",
  corners: "R' F R' B2 R F' R' B2 R2",
  edges: "R U' R U R U R U' R' U' R2",
} as const;
export type RecipeId = keyof typeof RECIPES;

export interface Step {
  stage: number; // 1..7, matching the lesson numbers
  title: string;
  text: string;
  hint: string;
  moves: Move[];
  /** Belongs-to letters of the piece to watch, e.g. "DF" */
  focus: string;
  recipe?: RecipeId;
}
export type Say = (face: string) => string;

const TOP_E = ['UF', 'UR', 'UB', 'UL'], BOT_E = ['DF', 'DR', 'DB', 'DL'], MID_E = ['FR', 'FL', 'BL', 'BR'];
const TOP_C = CORNERS.slice(0, 4), BOT_C = CORNERS.slice(4), SIDES = ['F', 'R', 'B', 'L'];
const FR_TOP = 'URF', FR_BOT = 'DFR', FL_TOP = 'UFL';

const values = (s: State, cubie: string) => stickersOf(cubie).map((i) => s[i]);
const right = (s: State, cubie: string) => [...cubie].every((f) => at(s, cubie, f) === centre(s, f));
export const findPiece = (s: State, piece: string) =>
  [...EDGES, ...CORNERS].find((c) => c.length === piece.length && sortKey(values(s, c)) === sortKey(piece));
/** Sticker positions of a piece, wherever it is now. */
export const pieceStickers = (s: State, piece: string): number[] => {
  if (!piece) return [];
  if (piece.length === 1) return [STICKERS.findIndex((_, i) => i % 9 === 4 && s[i] === piece)];
  const c = findPiece(s, piece);
  return c ? stickersOf(c) : [];
};
const headlights = (s: State) => SIDES.filter((f) => new Set(TOP_C.filter((c) => c.includes(f)).map((c) => at(s, c, f))).size === 1);

/** DONE[k] is true when lesson k+1 is finished, assuming the ones before it are. */
const DONE: ((s: State) => boolean)[] = [
  (s) => BOT_E.every((c) => right(s, c)),
  (s) => BOT_C.every((c) => right(s, c)),
  (s) => MID_E.every((c) => right(s, c)),
  (s) => TOP_E.every((c) => at(s, c, 'U') === centre(s, 'U')),
  (s) => TOP_C.every((c) => at(s, c, 'U') === centre(s, 'U')),
  (s) => TOP_C.every((c) => right(s, c)),
  (s) => TOP_E.every((c) => right(s, c)),
];
/** 1..7 = lesson the cube needs next, 8 = solved. */
export const stageOf = (s: State) => { const i = DONE.findIndex((d) => !d(s)); return i < 0 ? 8 : i + 1; };

function spin(s: State, f: 'y' | 'U', test: (t: State) => boolean): { t: State; m: Move[] } {
  for (const q of [0, 1, 3, 2]) {
    const m = makeMove(f, q), t = m ? apply(s, m) : s;
    if (test(t)) return { t, m: m ? [m] : [] };
  }
  throw new Error('impossible cube');
}
const petal = (s: State, c: string) => at(s, c, 'U') === centre(s, 'D');
const placed = (s: State) => [...TOP_E.filter((c) => petal(s, c)), ...BOT_E.filter((c) => right(s, c))];

/** Shortest way to get one more petal, without losing any. */
function findPetal(s: State): Move[] {
  const low = centre(s, 'D');
  const slim = s.map((v, i) => (i % 9 === 4 ? v : '.')) as State;
  for (const e of EDGES) if (values(s, e).includes(low)) for (const i of stickersOf(e)) slim[i] = s[i];
  const goal = placed(s).length + 1, seen = new Set([slim.join('')]);
  let queue: [State, Move[]][] = [[slim, []]];
  for (let depth = 0; depth < 5; depth++) {
    const next: typeof queue = [];
    for (const [t, ms] of queue)
      for (const f of 'FRLBUD')
        for (const x of ['', "'", '2']) {
          if (ms.length && ms[ms.length - 1][0] === f) continue;
          const u = apply(t, f + x), k = u.join('');
          if (seen.has(k)) continue;
          seen.add(k);
          const path = [...ms, f + x];
          if (placed(u).length >= goal) return path;
          next.push([u, path]);
        }
    queue = next;
  }
  throw new Error('impossible cube');
}

export function nextStep(s: State, say: Say): Step | null {
  const stage = stageOf(s);
  if (stage === 8) return null;
  const low = centre(s, 'D'), high = centre(s, 'U'), LOW = say(low), HIGH = say(high);
  const step = (title: string, text: string, hint: string, moves: Move[], focus = '', recipe?: RecipeId): Step => ({ stage, title, text, hint, moves, focus, recipe });

  if (stage === 1) {
    if (placed(s).length < 4) {
      const moves = findPetal(s), before = placed(s).map((c) => sortKey(values(s, c))), end = run(s, moves);
      const piece = placed(end).map((c) => values(end, c).join('')).find((v) => !before.includes(sortKey(v)))!;
      const other = [...piece].find((v) => v !== low)!;
      return step('Make a daisy', `Bring the ${LOW} and ${say(other)} edge up next to the ${HIGH} centre. ${cap(LOW)} must face up.`,
        `Look for the piece with the white rings. It has two colours: ${LOW} and ${say(other)}.`, moves, piece);
    }
    const o = [0, 1, 3, 2].map((q) => { const m = makeMove('U', q), t = m ? apply(s, m) : s; return { m, t, e: TOP_E.find((c) => petal(t, c) && at(t, c, c[1]) === centre(t, c[1])) }; }).find((x) => x.e)!;
    const f = o.e![1], c = centre(s, f);
    return step('Send a petal down', `Turn the top until the ${say(c)} side of the petal touches the ${say(c)} centre. Then turn that side two times.`,
      `The petal has ${LOW} on top. Look at its side colour. It must match the centre right below it.`, [...(o.m ? [o.m] : []), f + '2'], low + c);
  }

  if (stage === 2) {
    const up = TOP_C.find((c) => values(s, c).includes(low));
    if (up) {
      const piece = values(s, up), pair = piece.filter((v) => v !== low);
      const a = spin(s, 'y', (t) => pair.includes(centre(t, 'F')) && pair.includes(centre(t, 'R')));
      const b = spin(a.t, 'U', (t) => findPiece(t, piece.join('')) === FR_TOP);
      const alg = parse(RECIPES.corner), moves = [...a.m, ...b.m];
      let t = b.t, n = 0;
      while (!right(t, FR_BOT)) { if (++n > 6) throw new Error('impossible cube'); t = run(t, alg); moves.push(...alg); }
      return step('Drop in a corner', `This corner lives between ${say(pair[0])} and ${say(pair[1])}. Hold it above its home, at the front right. Then do the corner recipe ${times(n)}.`,
        `Keep doing the same 4 moves until the corner sits in the bottom with ${LOW} facing down.`, moves, piece.join(''), 'corner');
    }
    const bad = BOT_C.find((c) => !right(s, c))!, piece = values(s, bad).join('');
    const a = spin(s, 'y', (t) => findPiece(t, piece) === FR_BOT);
    return step('Set a stuck corner free', `This corner is in the wrong home. Hold it at the front right and do the corner recipe once. It pops up to the top.`,
      `There are no ${LOW} corners on top, so we lift one out first.`, [...a.m, ...parse(RECIPES.corner)], piece, 'corner');
  }

  if (stage === 3) {
    const e = TOP_E.find((c) => !values(s, c).includes(high));
    if (e) {
      const [top, side] = values(s, e) as string[];
      const a = spin(s, 'y', (t) => centre(t, 'F') === side), b = spin(a.t, 'U', (t) => findPiece(t, top + side) === 'UF');
      const goRight = centre(b.t, 'R') === top;
      if (!goRight && centre(b.t, 'L') !== top) throw new Error('impossible cube');
      const way = goRight ? 'right' : 'left';
      return step(`Send an edge to the ${way}`, `Match the ${say(side)} side of this edge with the ${say(side)} centre in front. Its top is ${say(top)}, so it must go to the ${way}.`,
        `Pick an edge on top with no ${HIGH} on it. Look at its top colour to see which way it goes.`, [...a.m, ...b.m, ...parse(RECIPES[way])], top + side, way);
    }
    const bad = MID_E.find((c) => !right(s, c))!, piece = values(s, bad).join('');
    const a = spin(s, 'y', (t) => findPiece(t, piece) === 'FR');
    return step('Set a stuck edge free', 'This edge is in the wrong home. Hold it at the front right and do the right recipe once. It pops up to the top.',
      `Every edge on top has ${HIGH} on it, so we lift one out first.`, [...a.m, ...parse(RECIPES.right)], piece, 'right');
  }

  if (stage === 4) {
    const y = (t: State, c: string) => at(t, c, 'U') === high, n = TOP_E.filter((c) => y(s, c)).length;
    const alg = parse(RECIPES.cross);
    if (n === 2) {
      const line = y(s, 'UF') === y(s, 'UB');
      const a = spin(s, 'y', (t) => y(t, 'UL') && y(t, line ? 'UR' : 'UB'));
      return line
        ? step('You have a line', `Hold the ${HIGH} line so it goes from left to right. Then do the cross recipe once.`, 'Only look at the edges on top. The corners do not matter yet.', [...a.m, ...alg], '', 'cross')
        : step('You have a corner shape', `Hold the ${HIGH} shape so it points to the back and to the left. Then do the cross recipe once.`, 'It looks like a clock showing 9 o’clock.', [...a.m, ...alg], '', 'cross');
    }
    if (n) throw new Error('impossible cube');
    return step('You have a dot', `Only the ${HIGH} centre is showing. Do the cross recipe once. You can hold any side in front.`, 'Only look at the edges on top. The corners do not matter yet.', alg, '', 'cross');
  }

  if (stage === 5) {
    const n = TOP_C.filter((c) => at(s, c, 'U') === high).length;
    const spotFor = n === 0 ? 'L' : n === 1 ? 'U' : 'F';
    const a = spin(s, 'y', (t) => at(t, FL_TOP, spotFor) === high);
    const text = n === 0 ? `No corner shows ${HIGH} on top. Turn the cube until the front left corner has ${HIGH} on its left side.`
      : n === 1 ? `One corner shows ${HIGH} on top. It looks like a fish! Put the fish’s nose at the front left.`
      : `Two corners show ${HIGH} on top. Turn the cube until the front left corner has ${HIGH} facing you.`;
    return step(n === 1 ? 'You have a fish' : 'Turn the corners', text + ' Then do the fish recipe once.', 'Hold the cube the right way first. Then do all 7 moves. Look again when you finish.', [...a.m, ...parse(RECIPES.face)], values(a.t, FL_TOP).join(''), 'face');
  }

  if (stage === 6) {
    for (const q of [1, 3, 2]) {
      const m = makeMove('U', q);
      if (DONE[5](apply(s, m))) return step('Line up the corners', 'Turn the top until all the corners match the sides.', 'Look at one corner. Turn the top until its colours match the centres.', [m]);
    }
    const alg = parse(RECIPES.corners);
    if (!headlights(s).length) return step('Mix the corners once', 'Look for two corners on one side with the same colour. There are none yet, so do the corner swap recipe once.', 'You can hold any side in front.', alg, '', 'corners');
    const a = spin(s, 'y', (t) => headlights(t).includes('B'));
    return step('Find the twins', 'Two corners on one side have the same colour. They are twins! Hold the twins at the back. Then do the corner swap recipe once.', 'Look at each side, only at the top two corners. Twins have the same colour.', [...a.m, ...alg], '', 'corners');
  }

  const alg = parse(RECIPES.edges), good = TOP_E.find((c) => right(s, c));
  if (!good) return step('Move the edges', 'No top edge is home yet. Do the last recipe once. Then one edge will be home.', 'You can hold any side in front.', alg, '', 'edges');
  const piece = values(s, good).join(''), a = spin(s, 'y', (t) => findPiece(t, piece) === 'UB');
  return step('Finish the edges', 'One side is all done! Hold that side at the back. Then do the last recipe once.', 'You may need the recipe two times. Keep the finished side at the back.', [...a.m, ...alg], piece, 'edges');
}
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const times = (n: number) => (n === 1 ? 'once' : `${n} times`);

/** Every step until lesson `until` is reached (8 = solved). */
export function solveSteps(s: State, say: Say, until = 8): Step[] {
  const out: Step[] = [];
  while (stageOf(s) < until) {
    if (out.length > 60) throw new Error('impossible cube');
    const st = nextStep(s, say)!;
    out.push(st);
    s = run(s, st.moves);
  }
  return out;
}
export const plain: Say = (f) => f as Face;
/** A cube where lessons before `stage` are done and `stage` is not. */
export function cubeForStage(stage: number, make: () => State): State {
  for (;;) {
    let s = make();
    for (const st of solveSteps(s, plain, stage)) s = run(s, st.moves);
    if (stageOf(s) === stage) return s;
  }
}
