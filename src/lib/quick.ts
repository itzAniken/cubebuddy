import QuickWorker from '../cube/quick.worker?worker&inline';
import { apply, FACES, invertAll, isSolved, normalise, parse, run, SOLVED, toFacelets, type Move, type State } from '../cube/model';
/** Everything within three turns of a cube. */
function nearby(s: State) {
  const seen = new Map<string, Move[]>([[s.join(''), []]]);
  let edge: [State, Move[]][] = [[s, []]];
  for (let d = 0; d < 3; d++) {
    const next: typeof edge = [];
    for (const [t, ms] of edge) for (const f of FACES) for (const x of ['', "'", '2']) {
      const u = apply(t, f + x), k = u.join('');
      if (!seen.has(k)) { seen.set(k, [...ms, f + x]); next.push([u, [...ms, f + x]]); }
    }
    edge = next;
  }
  return seen;
}
/** The shortest answer for cubes up to six turns from solved. */
export function easySolve(s: State): Move[] | null {
  const from = nearby(normalise(s)), to = nearby(SOLVED);
  let best: Move[] | null = null;
  for (const [k, a] of from) { const b = to.get(k); if (b && (!best || a.length + b.length < best.length)) best = [...a, ...invertAll(b)]; }
  return best;
}
let worker: Worker | null = null;
/** A short solution (22 moves or fewer) for any possible cube. */
export function quickSolve(s: State): Promise<Move[]> {
  if (isSolved(s)) return Promise.resolve([]);
  const easy = easySolve(s);
  if (easy) return Promise.resolve(easy);
  return new Promise((yes, no) => {
    try { worker ??= new QuickWorker(); } catch (e) { return no(e); }
    const w = worker, stop = (e: unknown) => { w.terminate(); worker = null; no(e); };
    const timer = setTimeout(() => stop(new Error('too slow')), 60000);
    w.onerror = (e) => { clearTimeout(timer); stop(e); };
    w.onmessage = (e) => {
      clearTimeout(timer);
      const moves = e.data.ok !== undefined ? parse(e.data.ok) : null;
      if (moves && isSolved(run(normalise(s), moves))) yes(moves); else stop(new Error('no answer'));
    };
    w.postMessage(toFacelets(s));
  });
}
