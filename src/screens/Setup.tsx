import { useState } from 'react';
import { kindOf, SOLVED, validate, type Face, type Problem, type State, type Sticker } from '../cube/model';
import { PAINTS, paint, PRESETS, sameScheme, type Scheme } from '../cube/colours';
import { SIDE } from '../cube/words';
import { pack, say, setSave, unpack, useSave } from '../lib/store';
import { FaceNet } from '../ui/pictures';
import { Row, Says } from '../ui/bits';
import { Scan } from './Scan';

const BLANK: State = SOLVED.map((v, i) => (kindOf(i) === 'centre' ? v : '.'));
export function explain(p: Problem): string {
  const names = (s: string) => [...s].map(say).join(' and ');
  switch (p.kind) {
    case 'empty': return `${p.count} ${p.count === 1 ? 'square is' : 'squares are'} still grey. Fill them in first.`;
    case 'count': return `I count ${p.count} ${say(p.face)} squares. Every cube has 9 of each colour. Check the ${say(p.face)} ones.`;
    case 'centre': return 'Two centres have the same colour. Every centre must be different.';
    case 'piece': return `I can’t find the ${names(p.piece)} ${p.piece.length === 2 ? 'edge' : 'corner'}. Check the squares with those colours.`;
    case 'flip': return 'One edge looks flipped over. Check your squares. If they are right, a piece was put back the wrong way, and a grown-up can pop it out and turn it.';
    case 'twist': return 'One corner looks twisted. Check your squares. If they are right, gently twist that corner on your real cube.';
    case 'swap': return 'Two pieces look swapped. Check your squares. If they are right, the cube was taken apart and put back wrongly.';
  }
}
export function Setup() {
  const save = useSave(), [side, setSide] = useState<Face>('F'), [pen, setPen] = useState<Sticker>('D'), [scan, setScan] = useState(false), [note, setNote] = useState('');
  const state = unpack(save.paint) ?? BLANK, problem = validate(state);
  const store = (s: State) => setSave({ paint: pack(s), session: null });
  const choose = (scheme: Scheme) => setSave({ scheme, schemeSet: true });
  /** Two sides can't share a colour, so picking a used one swaps them. */
  const colour = (id: string) => { const s = { ...save.scheme }, other = (Object.keys(s) as Face[]).find((f) => s[f] === id); if (other) s[other] = s[side]; s[side] = id; choose(s); };
  return (
    <div className="wrap py-6 grid gap-6">
      <h1>My cube</h1>
      <section className="card grid gap-4" id="step-colours">
        <h2>First, pick your colours</h2><p>Look at the middle square of each side of your cube. Tap the cube that looks like yours.</p>
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(46%,150px),1fr))' }}>
          {PRESETS.map((p) => <button key={p.name} aria-pressed={sameScheme(p.scheme, save.scheme)} onClick={() => choose(p.scheme)} className={'rounded-2xl bg-soft p-3 grid justify-items-center content-start gap-1 text-center cursor-pointer ' + (sameScheme(p.scheme, save.scheme) ? 'outline-4 outline-pop' : '')}><Preset scheme={p.scheme} /><b>{p.name}</b><span className="text-[15px] leading-tight text-dim">{p.note}</span></button>)}
        </div>
        <h3>Not the same? Make your own</h3>
        <p>Hold your cube still. Tap a side here, then tap its colour.</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">{(Object.keys(SIDE) as Face[]).map((f) => <button key={f} aria-pressed={side === f} className={'btn sm !px-1 flex-col !gap-1 py-2 ' + (side === f ? 'on' : '')} onClick={() => setSide(f)}><i className="w-10 h-10 rounded-lg border-2 border-[#17131f]" style={{ background: paint(save.scheme[f]).hex }} /><span>{SIDE[f]}</span></button>)}</div>
        <Row>{PAINTS.map((p) => <button key={p.id} onClick={() => colour(p.id)} aria-label={`Make the ${SIDE[side]} side ${p.name}`} title={p.name} className={'w-12 h-12 rounded-xl border-[3px] border-[#17131f] cursor-pointer ' + (save.scheme[side] === p.id ? 'outline-4 outline-pop outline-offset-2' : '')} style={{ background: p.hex }} />)}</Row>
        <Row><button className="btn sm" onClick={() => choose(PRESETS[0].scheme)}>Reset colours</button></Row>
      </section>

      {scan ? <Scan onClose={() => setScan(false)} onDone={(s) => { store(s); setSave((v) => ({ scans: v.scans + 1 })); setScan(false); setNote('Scan finished! Check every square against your cube. Tap one to fix it.'); }} /> :
      <section className="card grid gap-4" id="step-stickers">
        <Row className="justify-between"><h2>Next, copy your mixed-up cube</h2><button className="btn go" onClick={() => setScan(true)}>Scan with camera</button></Row>
        <p>Hold your cube with the {say('U')} centre on top and the {say('F')} centre in front. Tap a colour, then tap the squares.</p>
        <Row>{(['D', 'U', 'F', 'B', 'R', 'L'] as Face[]).map((f) => <button key={f} aria-pressed={pen === f} onClick={() => setPen(f)} className={'rounded-xl border-[3px] border-[#17131f] h-14 min-w-14 px-2 font-extrabold cursor-pointer ' + (pen === f ? 'outline-4 outline-pop outline-offset-2' : '')} style={{ background: paint(save.scheme[f]).hex, color: paint(save.scheme[f]).ink }} aria-label={`${say(f)}, ${9 - state.filter((v) => v === f).length} left`}>{Math.max(0, 9 - state.filter((v) => v === f).length)}</button>)}<span className="text-dim">Number of squares left</span></Row>
        <FaceNet state={state} onPaint={(i) => { const s = [...state]; s[i] = pen; setNote(''); store(s); }} />
        <Says mood={problem ? 'think' : 'cheer'} read={!problem || problem.kind !== 'empty'}>{note && problem?.kind !== 'empty' ? note + (problem ? ' ' + explain(problem) : '') : problem ? explain(problem) : 'Your cube looks perfect. Let’s solve it!'}</Says>
        <Row>{problem ? <button className="btn go" disabled>Solve my cube</button> : <a className="btn go" href="#solve">Solve my cube</a>}<button className="btn" onClick={() => { setNote(''); store(BLANK); }}>Clear all squares</button><button className="btn" onClick={() => { setNote(''); store(SOLVED); }}>Start from a solved cube</button></Row>
      </section>}
    </div>
  );
}
function Preset({ scheme }: { scheme: Scheme }) {
  // MiniCube always uses the saved scheme, so presets draw their own three sides plus the hidden three.
  const s = (f: Face) => paint(scheme[f]).hex;
  return <svg viewBox="0 0 120 92" width="120" aria-hidden="true"><g stroke="#17131f" strokeWidth="5" strokeLinejoin="round"><path d="M40 4l32 17-32 17L8 21z" fill={s('U')} /><path d="M8 21l32 17v38L8 59z" fill={s('F')} /><path d="M72 21L40 38v38l32-17z" fill={s('R')} /></g>{(['D', 'B', 'L'] as Face[]).map((f, i) => <rect key={f} x="90" y={10 + i * 24} width="20" height="20" rx="5" fill={s(f)} stroke="#17131f" strokeWidth="4" />)}</svg>;
}
