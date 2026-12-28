import { useMemo, useState } from 'react';
import { isSolved, run, scramble, SOLVED, validate, type State } from '../cube/model';
import { solveSteps, type Step } from '../cube/coach';
import { quickSolve } from '../lib/quick';
import { getSave, pack, say, setSave, unpack, useSave } from '../lib/store';
import { celebrate, Cubby, Row, Says } from '../ui/bits';
import { FaceNet } from '../ui/pictures';
import { StepPlayer } from '../ui/StepPlayer';

const quickSteps = (moves: string[]): Step[] => [{ stage: 0, title: 'The short way', text: 'Do each move on your cube. Keep the same side in front all the time.', hint: `The ${say('U')} centre stays on top and the ${say('F')} centre stays in front. The arrows show which way to turn.`, moves, focus: '' }];
/** Helps with the learner's real cube, one move at a time. */
export function Solve() {
  const save = useSave(), mine = unpack(save.paint), ready = mine && !validate(mine), s = save.session, start = s && unpack(s.start);
  const [wait, setWait] = useState(false), [msg, setMsg] = useState(''), [done, setDone] = useState(false);
  const steps = useMemo(() => { if (!start || !s) return null; try { return s.quick ? quickSteps(s.quick) : solveSteps(start, say); } catch { return null; } }, [s?.start, s?.quick, save.scheme]);
  const begin = async (state: State, quick: boolean) => {
    setDone(false); setMsg('');
    if (isSolved(state)) { setMsg('This cube is already solved! Mix it up first.'); return; }
    let moves: string[] | null = null;
    if (quick) { setWait(true); try { moves = await quickSolve(state); } catch { setMsg('The short way did not work this time, so here are the easy steps.'); } setWait(false); }
    setSave({ session: { start: pack(state), quick: moves, pos: 0, manual: true } });
  };
  const patch = (p: object) => { const v = getSave().session; if (v) setSave({ session: { ...v, ...p } }); };
  if (s && start && steps) return (
    <div className="wrap py-6 grid gap-5">
      <Row className="justify-between"><h1>{s.quick ? 'Quick solve' : 'Solve with Cubby'}</h1><button className="btn sm" onClick={() => setSave({ session: null })}>Stop and choose again</button></Row>
      {msg && <Says>{msg}</Says>}
      {!done && <p>Hold your cube with the {say('U')} centre on top and the {say('F')} centre in front to begin. Do one move, then press “I did it!”.</p>}
      <StepPlayer key={s.start + !!s.quick} start={start} steps={steps} at={s.pos} manual={s.manual} onManual={(m) => patch({ manual: m })} onPos={(pos) => patch({ pos })} doneText="You solved it! You are a cube star!"
        onDone={() => { celebrate(); setDone(true); setSave((v) => ({ solves: v.solves + 1, stars: v.stars + 3 })); }} />
      <details className="card"><summary className="font-bold cursor-pointer min-h-[44px] flex items-center">My cube looks different</summary><p className="my-3">That happens to everyone! A turn may have gone the other way. Press “Go back one” and compare. If you are lost, copy your cube again and we start from there.</p><a className="btn" href="#cube" onClick={() => setSave({ session: null })}>Copy my cube again</a></details>
    </div>
  );
  return (
    <div className="wrap py-6 grid gap-5"><h1>Solve my real cube</h1>
      {msg && <Says>{msg}</Says>}
      {ready ? <div className="card grid gap-5">
        <FaceNet state={mine} />
        {wait ? <Says mood="think">Thinking hard! This takes a few seconds the first time.</Says> : <>
          <div className="two">
            <div className="rounded-2xl bg-soft p-5 grid gap-3 content-start justify-items-start"><h2>Easy steps</h2><p>Learn as you go. We solve it layer by layer, just like in the lessons. It takes about 160 moves.</p><button className="btn go" onClick={() => begin(mine, false)}>Start easy steps</button></div>
            <div className="rounded-2xl bg-soft p-5 grid gap-3 content-start justify-items-start"><h2>Quick solve</h2><p>The short way, with 22 moves or fewer. It is fast, but it does not teach you why.</p><button className="btn" onClick={() => begin(mine, true)}>Start quick solve</button></div>
          </div><a className="btn justify-self-start" href="#cube">Change my cube</a></>}
      </div> : <div className="card grid sm:grid-cols-[140px_1fr] gap-5 items-center"><Cubby size={140} mood="think" /><div className="grid gap-4"><h2>Show me your cube first</h2><p>Copy its colours or scan it with a camera. Then I will tell you each move.</p><Row><a className="btn go" href="#cube">Copy my cube</a><button className="btn" onClick={() => begin(run(SOLVED, scramble()), false)}>Practise with a pretend cube</button></Row></div></div>}
    </div>
  );
}
