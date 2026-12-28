import { useEffect, useRef, useState } from 'react';
import { apply, invert, makeMove, quarters, SOLVED, type Move, type State } from '../cube/model';
import { nextStep, stageOf, type Step } from '../cube/coach';
import type { StageHandle } from '../three/CubeStage';
import { say } from '../lib/store';

export interface Guide { step: Step | null; i: number; off: boolean }
const guideFor = (s: State, off = false): Guide => { try { return { step: nextStep(s, say), i: 0, off }; } catch { return { step: null, i: 0, off }; } };
/** Follows the learner through a step. A different move is fine: we plan again from there. */
function follow(g: Guide, m: Move, after: State): Guide {
  const want = g.step?.moves[g.i];
  if (!g.step || !want || want[0] !== m[0]) return guideFor(after, !!g.step);
  const left = (quarters(want) - quarters(m) + 4) % 4;
  if (!left) return g.i + 1 < g.step.moves.length ? { ...g, i: g.i + 1, off: false } : guideFor(after);
  if (quarters(want) !== 2) return guideFor(after, true);
  const moves = [...g.step.moves]; moves[g.i] = makeMove(m[0], left);
  return { step: { ...g.step, moves }, i: g.i, off: false };
}
interface Snap { state: State; guide: Guide | null }
/** A cube the learner can turn, with undo, redo and (if asked for) a teacher watching. */
export function usePlayer(first: () => State, opts: { guided?: boolean; onTurn?: (m: Move, after: State) => void } = {}) {
  const make = (s: State): Snap => ({ state: s, guide: opts.guided ? guideFor(s) : null });
  const [now, setNow] = useState<Snap>(() => make(first())), [past, setPast] = useState<{ snap: Snap; m: Move }[]>([]), [future, setFuture] = useState<{ snap: Snap; m: Move }[]>([]);
  const ref = useRef<StageHandle>(null), live = useRef({ now, past, future, busy: false, queue: [] as (() => Promise<void>)[], alive: true, run: 0 });
  const cb = useRef(opts.onTurn); cb.current = opts.onTurn;
  useEffect(() => { live.current.alive = true; return () => { live.current.alive = false; live.current.queue = []; }; }, []);
  const commit = (n: Snap, p: typeof past, f: typeof future) => { Object.assign(live.current, { now: n, past: p, future: f }); setNow(n); setPast(p); setFuture(f); };
  const pump = async () => {
    const l = live.current; if (l.busy) return;
    l.busy = true;
    while (l.queue.length && l.alive) await l.queue.shift()!();
    l.busy = false;
  };
  const go = (job: () => Promise<void>) => { const l = live.current; if (l.queue.length < 5) l.queue.push(job); void pump(); };
  const turn = (m: Move) => go(async () => {
    const l = live.current, id = l.run, after = apply(l.now.state, m);
    if (!(await ref.current?.turn(m, after)) || id !== l.run || !l.alive) return;
    const before = l.now;
    commit({ state: after, guide: before.guide && follow(before.guide, m, after) }, [...l.past, { snap: before, m }], []);
    cb.current?.(m, after);
  });
  const undo = () => go(async () => {
    const l = live.current, id = l.run, last = l.past[l.past.length - 1]; if (!last) return;
    if (!(await ref.current?.turn(invert(last.m), last.snap.state)) || id !== l.run || !l.alive) return;
    commit(last.snap, l.past.slice(0, -1), [{ snap: l.now, m: last.m }, ...l.future]);
  });
  const redo = () => go(async () => {
    const l = live.current, id = l.run, n = l.future[0]; if (!n) return;
    if (!(await ref.current?.turn(n.m, n.snap.state)) || id !== l.run || !l.alive) return;
    commit(n.snap, [...l.past, { snap: l.now, m: n.m }], l.future.slice(1));
    cb.current?.(n.m, n.snap.state);
  });
  const load = (s: State = SOLVED) => { const l = live.current; l.queue = []; l.run++; commit(make(s), [], []); };
  /** Show a move without keeping it. */
  const preview = (m: Move) => go(async () => { await ref.current?.turn(m, live.current.now.state, 1300); });
  return { state: now.state, guide: now.guide, moves: past.length, canUndo: past.length > 0, canRedo: future.length > 0, ref, turn, undo, redo, load, preview, stage: stageOf };
}
