import { useEffect, useRef, useState } from 'react';
import { isSolved, run, scramble, SOLVED, type Move } from '../cube/model';
import { getSave, pack, setSave, unpack, useSave } from '../lib/store';
import { celebrate, MoveChip, MovePad, Row, Says } from '../ui/bits';
import { CubeStage } from '../three/CubeStage';
import { usePlayer } from '../ui/usePlayer';

export const clock = (ms: number) => { const t = Math.floor(ms / 100), m = Math.floor(t / 600), s = (t % 600) / 10; return m ? `${m}:${s.toFixed(1).padStart(4, '0')}` : s.toFixed(1); };
export function useTimer() {
  const [from, setFrom] = useState<number | null>(null), [ms, setMs] = useState(0), ref = useRef<number | null>(null);
  useEffect(() => { if (from === null) return; const t = setInterval(() => setMs(performance.now() - from), 100); return () => clearInterval(t); }, [from]);
  return { ms, running: from !== null, start: () => { ref.current = performance.now(); setMs(0); setFrom(ref.current); }, stop: () => { const v = ref.current === null ? ms : performance.now() - ref.current; ref.current = null; setFrom(null); setMs(v); return v; }, reset: () => { ref.current = null; setFrom(null); setMs(0); } };
}
export function Play() {
  const save = useSave(), timer = useTimer(), real = useTimer(), [mix, setMix] = useState<Move[]>([]), [msg, setMsg] = useState('Swipe a sticker to turn a layer. Drag beside the cube to look around it.'), race = useRef(false);
  const p = usePlayer(() => unpack(getSave().play) ?? SOLVED, { onTurn: (m, after) => {
    if (race.current && !timer.running && m[0] !== 'y') timer.start();
    if (race.current && isSolved(after)) { race.current = false; const t = timer.stop(), best = getSave().best, top = best === null || t < best; setSave({ best: top ? t : best }); setMsg(top ? `Solved in ${clock(t)} seconds! That is your best time!` : `Solved in ${clock(t)} seconds! Great job!`); celebrate(); }
  } });
  useEffect(() => { setSave({ play: pack(p.state) }); }, [p.state]);
  const mixUp = (n: number) => { const m = scramble(n); setMix(m); p.load(run(SOLVED, m)); race.current = n >= 20; timer.reset(); setMsg(n >= 20 ? 'All mixed up! The timer starts with your first turn.' : 'A little mixed up. Can you put it back?'); };
  return (
    <div className="wrap py-6 grid gap-5"><h1>Free play</h1>
      <div className="two">
        <div className="grid gap-4"><CubeStage ref={p.ref} state={p.state} onMove={p.turn} />
          <Row className="justify-center"><button className="btn" disabled={!p.canUndo} onClick={p.undo}>Undo</button><button className="btn" disabled={!p.canRedo} onClick={p.redo}>Redo</button><button className="btn" onClick={() => { p.load(SOLVED); setMix([]); race.current = false; timer.reset(); setMsg('Here is a solved cube.'); }}>Reset</button></Row>
          <div className="card grid gap-3"><h3>Side names on the cube</h3><Row><button className={'btn sm ' + (save.names ? 'on' : '')} aria-pressed={save.names} onClick={() => setSave({ names: !save.names })}>{save.names ? 'Showing' : 'Hidden'}</button></Row></div></div>
        <div className="grid gap-4">
          <div className="card grid gap-4"><Says>{msg}</Says>
            <Row><b>Mix it up:</b><button className="btn sm" onClick={() => mixUp(3)}>A little</button><button className="btn sm" onClick={() => mixUp(7)}>Some</button><button className="btn sm go" onClick={() => mixUp(20)}>A lot</button></Row>
            <Row className="justify-between"><span className="text-[44px] leading-none font-extrabold tabular-nums">{clock(timer.ms)}</span><span className="text-dim">{p.moves} turns{save.best !== null && `. Best time ${clock(save.best)}`}</span></Row></div>
          <div className="card grid gap-3"><MovePad onMove={p.turn} /><p className="text-dim">On a keyboard, press R, L, U, D, F or B. Hold Shift to turn the other way. The left and right arrow keys turn the whole cube.</p></div>
          {mix.length > 0 && <div className="card grid gap-3"><h3>Mix your real cube the same way</h3><p>Start with it solved and hold it like the one on screen.</p><Row>{mix.map((m, i) => <MoveChip key={i} m={m} />)}</Row></div>}
          <div className="card grid gap-3"><h3>Time your real cube</h3><Row className="justify-between"><span className="text-[34px] leading-none font-extrabold tabular-nums">{clock(real.ms)}</span><button className={'btn ' + (real.running ? '' : 'go')} onClick={() => (real.running ? void real.stop() : real.start())}>{real.running ? 'Stop' : 'Start'}</button></Row></div>
        </div>
      </div>
    </div>
  );
}
