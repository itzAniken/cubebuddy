import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { apply, isSolved, kindOf, run, scramble, SOLVED, stickersOf, CORNERS, EDGES, FACES, type Face, type Move } from '../cube/model';
import { stageOf, pieceStickers } from '../cube/coach';
import { moveWords, SIDE } from '../cube/words';
import { paint } from '../cube/colours';
import { getSave, say, setSave, today, useSave } from '../lib/store';
import { CubeStage, type StageHandle } from '../three/CubeStage';
import { celebrate, Cubby, MoveChip, MovePad, Row, Says, Star, type Mood } from '../ui/bits';
import { usePlayer } from '../ui/usePlayer';
import { easySolve } from '../lib/quick';

const any = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0];
const mix = <T,>(a: readonly T[]) => a.map((v) => [Math.random(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const GAMES = [
  { id: 'colours', name: 'Colour match', text: 'Which colour goes where?' },
  { id: 'centre', name: 'Find the centre', text: 'Tap the right piece on the cube.' },
  { id: 'cross', name: 'Cross challenge', text: 'Rebuild the first cross.' },
  { id: 'moves', name: 'Move challenge', text: 'Watch a turn. Which way did it go?' },
  { id: 'scramble', name: 'Solve the scramble', text: 'Put a mixed cube back together.' },
  { id: 'memory', name: 'Memory challenge', text: 'Watch the turns, then copy them.' },
];
/** A level is cleared after its last round. Wrong answers cost nothing. */
function useLevel(id: string, rounds: number) {
  const level = useSave().games[id] ?? 0, [round, setRound] = useState(0), [won, setWon] = useState(false);
  return {
    level, round, won, rounds,
    good() { if (round + 1 < rounds) setRound(round + 1); else { setWon(true); setSave((s) => ({ games: { ...s.games, [id]: level + 1 }, stars: s.stars + 1 })); celebrate(); } },
    again() { setRound(0); setWon(false); },
  };
}
type Lv = ReturnType<typeof useLevel>;
function Frame({ name, lv, children }: { name: string; lv: Lv; children: ReactNode }) {
  return (
    <div className="wrap py-6 grid gap-5"><div><a className="font-bold underline" href="#games">All games</a><Row className="justify-between"><h1>{name}</h1><b className="text-[20px]">Level {lv.won ? lv.level : lv.level + 1}</b></Row></div>
      {lv.won ? <div className="card grid sm:grid-cols-[150px_1fr] gap-5 items-center"><Cubby mood="cheer" size={150} /><div className="grid gap-3"><h2>Level {lv.level} done! You win a star.</h2><Star size={46} /><Row><button className="btn go" onClick={lv.again}>Play level {lv.level + 1}</button><a className="btn" href="#games">Other games</a></Row></div></div> : children}
    </div>
  );
}
const cheers = ['Yes! Well spotted.', 'You got it!', 'Super!', 'That is right!'];

/** The next turn of the shortest answer when the cube is nearly solved. */
const useShortHint = (on: boolean, s: typeof SOLVED) => useMemo(() => (on ? easySolve(s)?.[0] ?? null : null), [on, s]);

function ColourGame() {
  const lv = useLevel('colours', 5), save = useSave(), [msg, setMsg] = useState(''), [mood, setMood] = useState<Mood>('happy'), [hint, setHint] = useState(false);
  const q = useMemo(() => {
    const f = any(FACES), op: Record<Face, Face> = { U: 'D', D: 'U', L: 'R', R: 'L', F: 'B', B: 'F' }, kind = lv.level === 0 ? 0 : lv.level === 1 ? 1 : any([1, 2]);
    const ans = kind === 2 ? op[f] : f, opts = mix([ans, ...mix(FACES.filter((x) => x !== ans)).slice(0, Math.min(5, 2 + lv.level))]);
    return { ans, opts, kind, f, text: kind === 0 ? `Tap the ${say(f)} square.` : kind === 1 ? `Which colour is on the ${SIDE[f]} side of your cube?` : `Which colour is opposite ${say(f)}?` };
  }, [lv.round, lv.won, save.scheme]);
  useEffect(() => { setHint(false); }, [q]);
  return <Frame name="Colour match" lv={lv}><div className="two"><CubeStage state={SOLVED} names={hint || q.kind === 1} focus={hint ? pieceStickers(SOLVED, q.ans) : []} /><div className="card grid gap-4"><span className="text-dim font-semibold">Question {lv.round + 1} of 5</span><Says mood={mood}>{(msg ? msg + ' ' : '') + q.text}</Says>
    <div className="grid grid-cols-3 gap-3">{q.opts.map((o) => <button key={o} className="aspect-square rounded-2xl border-4 border-[#17131f] cursor-pointer" style={{ background: paint(save.scheme[o]).hex }} aria-label={say(o)} onClick={() => { if (o === q.ans) { setMsg(any(cheers)); setMood('cheer'); lv.good(); } else { setMsg(`That is ${say(o)}. Try again!`); setMood('think'); } }} />)}</div>
    <Row><button className="btn" onClick={() => setHint(true)}>Hint</button><span className="text-dim">Drag the cube to look around it.</span></Row></div></div></Frame>;
}
function PieceGame() {
  const lv = useLevel('centre', 5), [msg, setMsg] = useState(''), [hint, setHint] = useState(false);
  const q = useMemo(() => {
    const state = run(SOLVED, scramble(lv.level < 1 ? 4 : 20)), kind = lv.level < 2 ? 'centre' : lv.level < 4 ? any(['centre', 'edge']) : any(['centre', 'edge', 'corner']);
    const piece = kind === 'centre' ? any(FACES) : any(kind === 'edge' ? EDGES : CORNERS);
    return { state, target: pieceStickers(state, piece), text: `Find the ${[...piece].map(say).join(' and ')} ${kind}. Tap it!` };
  }, [lv.round, lv.won]);
  const pick = (i: number) => {
    if (q.target.includes(i)) { setMsg(any(cheers)); setHint(false); lv.good(); return; }
    const cubie = [...EDGES, ...CORNERS].find((c) => stickersOf(c).includes(i)), names = (cubie ? stickersOf(cubie) : [i]).map((k) => say(q.state[k])).join(' and ');
    setMsg(`That is the ${names} ${kindOf(i)}. Keep looking!`);
  };
  return <Frame name="Find the centre" lv={lv}><div className="two"><CubeStage state={q.state} onPick={pick} names={false} focus={hint ? q.target : []} /><div className="card grid gap-4"><span className="text-dim font-semibold">Question {lv.round + 1} of 5</span><Says mood={msg.startsWith('That is the') ? 'think' : 'happy'}>{(msg ? msg + ' ' : '') + q.text}</Says><p>Drag the cube to see the other sides. The piece may be hiding at the back!</p><Row><button className="btn" onClick={() => setHint(true)}>Hint</button></Row></div></div></Frame>;
}
function Rebuild({ id, name, goal, done, lengths }: { id: string; name: string; goal: string; done: (s: typeof SOLVED) => boolean; lengths: (l: number) => number }) {
  const lv = useLevel(id, 1), [hint, setHint] = useState(false), over = useRef(false);
  const make = () => { let s = SOLVED; do s = run(SOLVED, scramble(lengths(lv.level))); while (done(s)); return s; }, first = useRef(SOLVED);
  const fresh = () => (first.current = make());
  const p = usePlayer(fresh, { guided: true, onTurn: (_m, after) => { if (!over.current && done(after)) { over.current = true; setHint(false); setTimeout(lv.good, 400); } } });
  const short = lengths(lv.level) <= 4;
  useEffect(() => { if (!lv.won) { over.current = false; p.load(fresh()); } }, [lv.won]);
  const g = p.guide, quick = useShortHint(hint && id === 'scramble', p.state), m = quick ?? g?.step?.moves[g.i];
  return <Frame name={name} lv={lv}><div className="two"><CubeStage ref={p.ref} state={p.state} onMove={p.turn} next={hint ? m : null} focus={hint && !quick && g?.step ? pieceStickers(p.state, g.step.focus) : []} /><div className="card grid gap-4"><Says mood={hint ? 'think' : 'happy'}>{hint && m ? `${quick || !g?.step ? '' : g.step.title + '. '}${moveWords(m).text}.` : goal + (short ? ` It is only ${lengths(lv.level)} turn${lengths(lv.level) > 1 ? 's' : ''} away!` : '')}</Says>
    <Row><button className={'btn ' + (hint ? 'on' : 'go')} onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Hint'}</button><button className="btn" disabled={!p.canUndo} onClick={p.undo}>Undo</button><button className="btn" disabled={!p.canRedo} onClick={p.redo}>Redo</button><button className="btn" onClick={() => p.load(first.current)}>Start over</button></Row><span className="text-dim">{p.moves} turns so far</span><MovePad onMove={p.turn} /></div></div></Frame>;
}
function MoveGame() {
  const lv = useLevel('moves', 5), [msg, setMsg] = useState(''), ref = useRef<StageHandle>(null), [hint, setHint] = useState(false), state = useMemo(() => run(SOLVED, scramble(8)), []);
  const q = useMemo(() => {
    const pool = lv.level === 0 ? ['R', "R'", 'U', "U'"] : lv.level === 1 ? ['R', "R'", 'U', "U'", 'L', "L'", 'D', "D'"] : ['R', "R'", 'U', "U'", 'L', "L'", 'D', "D'", 'F', "F'", 'B', "B'"], m = any(pool), twin = m[1] ? m[0] : m + "'";
    return { m, opts: mix([m, twin, ...mix(pool.filter((x) => x !== m && x !== twin)).slice(0, 2)]) };
  }, [lv.round, lv.won]);
  const show = () => void ref.current?.turn(q.m, state, 1300);
  useEffect(() => { setHint(false); const t = setTimeout(show, 900); return () => clearTimeout(t); }, [q]);
  return <Frame name="Move challenge" lv={lv}><div className="two"><CubeStage ref={ref} state={state} next={hint ? q.m : null} /><div className="card grid gap-4"><span className="text-dim font-semibold">Question {lv.round + 1} of 5</span><Says mood={msg.startsWith('Not') ? 'think' : 'happy'}>{(msg ? msg + ' ' : '') + 'Watch the cube. Which move was that?'}</Says>
    <div className="grid gap-2">{q.opts.map((m) => <button key={m} className="btn !justify-start !text-left" onClick={() => { if (m === q.m) { setMsg(any(cheers)); lv.good(); } else { setMsg('Not that one. Watch again!'); show(); } }}><MoveChip m={m} />{moveWords(m).text}</button>)}</div>
    <Row><button className="btn go" onClick={show}>Watch again</button><button className="btn" onClick={() => setHint(true)}>Hint</button></Row></div></div></Frame>;
}
function MemoryGame() {
  const lv = useLevel('memory', 3), ref = useRef<StageHandle>(null), [phase, setPhase] = useState<'ready' | 'watch' | 'copy'>('ready'), [i, setI] = useState(0), [state, setState] = useState(SOLVED), [msg, setMsg] = useState(''), alive = useRef(true), busy = useRef(false), [hint, setHint] = useState(false);
  const pool = lv.level < 2 ? 'RU' : lv.level < 4 ? 'RUF' : 'RUFL', len = Math.min(8, 2 + lv.level);
  const seq = useMemo(() => { const out: Move[] = []; while (out.length < len) { const f = any([...pool]); if (out.length && out[out.length - 1][0] === f) continue; out.push(f + any(['', "'"])); } return out; }, [lv.round, lv.won]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setPhase('ready'); setState(SOLVED); setI(0); }, [seq]);
  const watch = async () => {
    if (busy.current) return; busy.current = true; setPhase('watch'); setHint(false); setMsg('');
    let s = SOLVED; setState(s); await new Promise((r) => setTimeout(r, 500));
    for (const m of seq) { if (!alive.current) return; const n = apply(s, m); await ref.current?.turn(m, n, 850); s = n; if (!alive.current) return; setState(n); await new Promise((r) => setTimeout(r, 350)); }
    busy.current = false; setState(SOLVED); setI(0); setPhase('copy');
  };
  const copy = async (m: Move) => {
    if (phase !== 'copy' || busy.current || i >= seq.length) return;
    if (m !== seq[i]) { setMsg('Not quite. Think about the turns, or watch again.'); return; }
    busy.current = true; const n = apply(state, m); await ref.current?.turn(m, n, 400); busy.current = false; if (!alive.current) return;
    setState(n); setHint(false); setMsg('Yes!'); if (i + 1 === seq.length) { setI(i + 1); setTimeout(lv.good, 500); } else setI(i + 1);
  };
  return <Frame name="Memory challenge" lv={lv}><div className="two"><CubeStage ref={ref} state={state} next={hint ? seq[i] : null} onMove={phase === 'copy' ? copy : undefined} /><div className="card grid gap-4"><span className="text-dim font-semibold">Round {lv.round + 1} of 3</span>
    <Says mood={msg.startsWith('Not') ? 'think' : 'happy'}>{phase === 'ready' ? `I will do ${len} turns. Watch closely!` : phase === 'watch' ? 'Watch…' : (msg ? msg + ' ' : '') + `Your turn! Do turn ${Math.min(i + 1, len)} of ${len}.`}</Says>
    <Row><button className="btn go" disabled={phase === 'watch'} onClick={watch}>{phase === 'ready' ? 'Start' : 'Watch again'}</button><button className="btn" disabled={phase !== 'copy'} onClick={() => setHint(true)}>Hint</button></Row>{phase === 'copy' && <MovePad only={pool} onMove={copy} />}</div></div></Frame>;
}
/** The same small puzzle for everyone each day. */
function Daily() {
  const save = useSave(), day = today(), done = save.daily.includes(day), over = useRef(false), [hint, setHint] = useState(false);
  const moves = useMemo(() => { let h = [...day].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return scramble(3 + (h % 3), () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }); }, [day]);
  const p = usePlayer(() => run(SOLVED, moves), { guided: true, onTurn: (_m, after) => { if (!over.current && isSolved(after)) { over.current = true; celebrate(); const s = getSave(); if (!s.daily.includes(day)) setSave({ daily: [...s.daily, day], stars: s.stars + 2 }); } } });
  const solved = isSolved(p.state), g = p.guide, m = useShortHint(hint && !solved, p.state) ?? g?.step?.moves[g.i];
  return <div className="wrap py-6 grid gap-5"><h1>Today’s challenge</h1><div className="two"><CubeStage ref={p.ref} state={p.state} onMove={p.turn} next={hint && !solved ? m : null} /><div className="card grid gap-4"><Says mood={solved ? 'cheer' : 'happy'}>{solved ? `You did it in ${p.moves} turns! Come back tomorrow for a new one.` : hint && m ? moveWords(m).text + '.' : `This cube is ${moves.length} turns or fewer from solved. Can you put it back?`}</Says>
    <Row><button className={'btn ' + (hint ? 'on' : 'go')} disabled={solved} onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Hint'}</button><button className="btn" disabled={!p.canUndo} onClick={p.undo}>Undo</button><button className="btn" disabled={!p.canRedo} onClick={p.redo}>Redo</button><button className="btn" onClick={() => { over.current = false; p.load(run(SOLVED, moves)); }}>Start over</button></Row>
    <p className="text-dim">{done ? 'Done for today. ' : ''}{save.daily.length} {save.daily.length === 1 ? 'challenge' : 'challenges'} finished so far.</p><MovePad onMove={p.turn} /></div></div></div>;
}
export function Games({ id }: { id: string | null }) {
  const save = useSave();
  switch (id) {
    case 'colours': return <ColourGame />;
    case 'centre': return <PieceGame />;
    case 'cross': return <Rebuild key="c" id="cross" name="Cross challenge" goal={`Make the ${say('D')} cross on the bottom again.`} done={(s) => stageOf(s) > 1} lengths={(l) => Math.min(20, 1 + l)} />;
    case 'moves': return <MoveGame />;
    case 'scramble': return <Rebuild key="s" id="scramble" name="Solve the scramble" goal="Put every colour back on its own side." done={isSolved} lengths={(l) => (l < 6 ? 1 + l : 20)} />;
    case 'memory': return <MemoryGame />;
    case 'daily': return <Daily />;
  }
  return (
    <div className="wrap py-6 grid gap-5"><h1>Games</h1>
      <a href="#games-daily" className="card !bg-pop text-white no-underline flex flex-wrap items-center justify-between gap-3"><span><b className="text-[26px] leading-tight block">Today’s challenge</b>{save.daily.includes(today()) ? 'Done! Come back tomorrow.' : 'A new little puzzle every day. Win 2 stars.'}</span><Star size={46} on={save.daily.includes(today())} /></a>
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,280px),1fr))' }}>{GAMES.map((g) => <a key={g.id} href={`#games-${g.id}`} className="card no-underline grid gap-1 content-start"><h2>{g.name}</h2><p>{g.text}</p><b className="text-dim">Level {(save.games[g.id] ?? 0) + 1}</b></a>)}</div>
    </div>
  );
}
