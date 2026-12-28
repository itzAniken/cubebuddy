/** Run with: npm test */
import assert from 'node:assert/strict';
import Cube from 'cubejs';
import { apply, FACES, invertAll, isSolved, normalise, parse, run, scramble, SOLVED, STICKERS, toFacelets, validate, type State } from '../src/cube/model';
import { cubeForStage, plain, solveSteps, stageOf } from '../src/cube/coach';

const N = 1500;
// moves agree with an independent cube library, move by move
Cube.initSolver();
for (const f of FACES) for (const x of ['', "'", '2']) {
  const c = Cube.fromString(SOLVED.join('')) as any; c.move(f + x);
  assert.equal(toFacelets(apply(SOLVED, f + x)), c.asString(), f + x);
}
for (let i = 0; i < 300; i++) { const m = scramble(25); const c = Cube.fromString(SOLVED.join('')) as any; c.move(m.join(' ')); assert.equal(run(SOLVED, m).join(''), c.asString()); assert(isSolved(run(run(SOLVED, m), invertAll(m)))); }
// the teacher solves everything
let total = 0, most = 0; const per: Record<number, number> = {};
for (let i = 0; i < N; i++) {
  const s = run(SOLVED, [...scramble(25), ...(i % 2 ? ['y'] : [])]);
  assert.equal(validate(s), null);
  const steps = solveSteps(s, (f) => 'c' + f), moves = steps.flatMap((t) => t.moves);
  assert(isSolved(run(s, moves)));
  for (const t of steps) { assert(t.moves.length && t.moves.every(Boolean)); assert(!/undefined/.test(t.text + t.title + t.hint)); per[t.stage] = (per[t.stage] ?? 0) + 1; }
  total += moves.length; most = Math.max(most, moves.length);
}
console.log('teacher ok', N, 'cubes, average', (total / N).toFixed(0), 'moves, most', most, 'steps per stage', Object.values(per).map((v) => (v / N).toFixed(1)).join(' '));
for (let g = 1; g < 8; g++) for (let i = 0; i < 15; i++) assert.equal(stageOf(cubeForStage(g, () => run(SOLVED, scramble()))), g);
// quick solver, including a cube that was turned around in the hand
for (let i = 0; i < 40; i++) { const s = normalise(run(SOLVED, [...scramble(25), 'y'])); const m = parse(Cube.fromString(toFacelets(s)).solve()); assert(isSolved(run(s, m))); assert(m.length <= 22); }
// impossible cubes are caught
const swap = (s: State, a: number, b: number) => { const t = [...s]; [t[a], t[b]] = [t[b], t[a]]; return t; };
const ix = (p: string, f: string) => STICKERS.findIndex((s) => s.p + '' === p && s.f === f);
const uf = [ix('0,1,1', 'U'), ix('0,1,1', 'F')], ur = [ix('1,1,0', 'U'), ix('1,1,0', 'R')], cn = [ix('1,1,1', 'U'), ix('1,1,1', 'R'), ix('1,1,1', 'F')];
for (let i = 0; i < 50; i++) {
  const s = run(SOLVED, scramble());
  assert.equal(validate(swap(s, uf[0], uf[1]))?.kind, 'flip');
  const t = [...s]; [t[cn[0]], t[cn[1]], t[cn[2]]] = [s[cn[1]], s[cn[2]], s[cn[0]]]; assert.equal(validate(t)?.kind, 'twist');
  assert.equal(validate(swap(swap(s, uf[0], ur[0]), uf[1], ur[1]))?.kind, 'swap');
  assert.equal(validate(swap(s, cn[0], cn[1]))?.kind, 'piece');
}
const bad = [...SOLVED]; bad[0] = 'F'; assert.equal(validate(bad)?.kind, 'count'); bad[0] = '.'; assert.equal(validate(bad)?.kind, 'empty');
// photo reading copes with uneven light on every side, for classic and candy colours
import { ORDER, readColours, type RGB } from '../src/cube/scan';
import { paint, PRESETS } from '../src/cube/colours';
for (const { name, scheme } of PRESETS) {
  let right = 0; const tries = 60;
  for (let i = 0; i < tries; i++) {
    const s = run(SOLVED, scramble()), shots = {} as Record<string, RGB[]>;
    for (const f of ORDER) { const light = 0.7 + Math.random() * 0.3; shots[f] = [...Array(9)].map((_, k) => { const h = paint(scheme[s[FACES.indexOf(f) * 9 + k] as 'U']).hex; return [1, 3, 5].map((o) => Math.min(255, Math.max(0, parseInt(h.slice(o, o + 2), 16) * light + (Math.random() - 0.5) * 14))) as RGB; }); }
    if (readColours(shots as never).join('') === s.join('')) right++;
  }
  console.log('scan', name, right, 'of', tries); assert(right >= tries * 0.95);
}
console.log('all good');
