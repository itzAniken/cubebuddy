import { useEffect, useMemo, useRef, useState } from 'react';
import { invertAll, kindOf, parse, run, scramble, SOLVED, type Move, type State } from '../cube/model';
import { cubeForStage, pieceStickers, RECIPES, solveSteps, stageOf, type RecipeId, type Step } from '../cube/coach';
import { moveWords } from '../cube/words';
import { getSave, say, setSave, useSave } from '../lib/store';
import { speak } from '../lib/voice';
import { CubeStage, type StageHandle } from '../three/CubeStage';
import { GOALS, MiniCube } from '../ui/pictures';
import { celebrate, Cubby, MoveChip, MovePad, Row, Says, Star } from '../ui/bits';
import { StepPlayer } from '../ui/StepPlayer';
import { usePlayer } from '../ui/usePlayer';
import { lessons, type Case } from './lessons';

function finish(k: number) {
  const s = getSave(), first = !s.lessons[k];
  setSave({ lessons: s.lessons.map((v, i) => v || i === k), open: Math.max(s.open, Math.min(7, k + 1)), stars: s.stars + (first ? 3 : 0) });
  celebrate();
}
export function Learn({ n }: { n: number | null }) {
  const save = useSave(), all = lessons();
  if (n === null) return (
    <div className="wrap py-7 grid gap-5"><h1>Lessons</h1><p>Eight small steps. Finish one to open the next.</p><LessonMap /></div>
  );
  const l = all[n], locked = n > save.open;
  return (
    <div className="wrap py-6 grid gap-5" key={n}>
      <div><a className="font-bold underline" href="#learn">All lessons</a><h1 className="mt-1">{n + 1}. {l.name}</h1></div>
      {locked ? <div className="card grid gap-4 justify-items-start"><Says mood="think">{`Finish lesson ${save.open + 1} first, or skip ahead if you already know it.`}</Says><Row><a className="btn go" href={`#learn-${save.open + 1}`}>Go to lesson {save.open + 1}</a><button className="btn" onClick={() => setSave({ open: n })}>Skip ahead</button></Row></div>
        : n === 0 ? <Meet /> : <StageLesson n={n} />}
      {!locked && !save.lessons[n] && n < 7 && <p className="text-center"><a className="underline font-bold" href={`#learn-${n + 2}`} onClick={() => setSave({ open: Math.max(save.open, n + 1) })}>Skip this lesson</a></p>}
    </div>
  );
}
/** The path of eight lessons. */
export function LessonMap() {
  const save = useSave(), all = lessons();
  return (
    <ol className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-5 list-none p-0 m-0">
      {all.map((l, k) => {
        const open = k <= save.open, done = save.lessons[k], here = open && !done && !save.lessons.slice(0, k).some((d, i) => !d && i < k);
        return (
          <li key={k}>
            <a href={`#learn-${k + 1}`} className={'card !p-4 h-full grid justify-items-center content-start text-center gap-1.5 no-underline ' + (here ? 'outline-4 outline-pop' : '')} style={{ opacity: open ? 1 : 0.62 }}>
              <MiniCube state={GOALS[k]} flip={l.flip} size={104} label="" />
              <b className="text-[19px] leading-tight">{k + 1}. {l.name}</b>
              {done ? <span className="flex"><Star /><Star /><Star /></span> : <span className="text-dim font-semibold">{here ? 'Start here' : open ? 'Open' : 'Locked'}</span>}
            </a>
          </li>
        );
      })}
    </ol>
  );
}
function Finished({ n }: { n: number }) {
  const l = lessons()[n];
  return (
    <div className="card grid sm:grid-cols-[150px_1fr] gap-5 items-center"><Cubby mood="cheer" size={150} />
      <div className="grid gap-3"><h2>{l.done}</h2><span className="flex"><Star size={38} /><Star size={38} /><Star size={38} /></span>
        <Row>{n < 7 ? <a className="btn go" href={`#learn-${n + 2}`}>Next lesson</a> : <a className="btn go" href="#solve">Now solve my real cube</a>}<a className="btn" href="#games">Play a game</a></Row></div></div>
  );
}

/* Lesson 1 */
const byKind = (k: string) => SOLVED.map((_, i) => i).filter((i) => kindOf(i) === k);
function Meet() {
  const slides: { title: string; text: string; focus?: number[]; move?: Move; names?: boolean; from?: State }[] = useMemo(() => [
    { title: 'This is your cube', text: 'It has 6 sides. We call them top, bottom, front, back, left and right. Drag the cube to look at them all!', names: true },
    { title: 'Centres are the bosses', text: `The middle square of each side is a centre. A centre never leaves its place. This side will be ${say('F')}, because its centre is ${say('F')}.`, focus: byKind('centre'), names: false },
    { title: 'Edges have 2 colours', text: 'An edge sits between two corners. There are 12 edges.', focus: byKind('edge') },
    { title: 'Corners have 3 colours', text: 'A corner sits at the tip of the cube. There are 8 corners.', focus: byKind('corner') },
    ...(["R", "L", "U", "D", "F", "B"].map((m) => ({ title: `The letter ${m}`, text: `${m} is short for the ${{ R: 'right', L: 'left', U: 'top (U is for up)', D: 'bottom (D is for down)', F: 'front', B: 'back' }[m]} side. ${moveWords(m).text}. That is one ${m} move.`, move: m }))),
    { title: 'The little mark ’', text: 'A little mark means turn the other way. R goes up, so R’ goes down.', move: "R'" },
    { title: '×2 means two times', text: 'When you see ×2, do the same turn two times.', move: 'R2' },
  ], []);
  const [k, setK] = useState(0), ref = useRef<StageHandle>(null), s = slides[k];
  const show = () => s?.move && void ref.current?.turn(s.move, SOLVED, 1500);
  useEffect(() => { if (s) speak(s.text); if (s?.move) { const t = setTimeout(show, 700); return () => clearTimeout(t); } }, [k]);
  if (k >= slides.length) return <PartQuiz onDone={() => finish(0)} />;
  return (
    <div className="two">
      <CubeStage ref={ref} state={SOLVED} focus={s.focus} next={s.move ?? null} names={s.names ?? true} />
      <div className="card grid gap-4"><span className="text-dim font-semibold">{k + 1} of {slides.length}</span>
        <h2>{s.title}</h2><Says read={false}>{s.text}</Says>
        {s.move && <Row><MoveChip m={s.move} /><button className="btn" onClick={show}>Show me again</button></Row>}
        <Row><button className="btn go" onClick={() => setK(k + 1)}>{k === slides.length - 1 ? 'Quick quiz' : 'Next'}</button><button className="btn" disabled={!k} onClick={() => setK(k - 1)}>Back</button></Row></div>
    </div>
  );
}
function PartQuiz({ onDone }: { onDone: () => void }) {
  const ask = ['centre', 'corner', 'edge'], [k, setK] = useState(0), [msg, setMsg] = useState(''), [hint, setHint] = useState(false), done = k >= 3;
  const state = useMemo(() => run(SOLVED, scramble(12)), []);
  const pick = (i: number) => { const got = kindOf(i); if (got === ask[k]) { setMsg('Yes! You got it.'); setHint(false); setK(k + 1); if (k === 2) onDone(); } else setMsg(`That is ${got === 'edge' ? 'an edge' : 'a ' + got}. Nice try! Look again.`); };
  if (done) return <Finished n={0} />;
  return (
    <div className="two"><CubeStage state={state} onPick={pick} names={false} focus={hint ? byKind(ask[k]) : []} />
      <div className="card grid gap-4"><h2>Tap {ask[k] === 'edge' ? 'an edge' : 'a ' + ask[k]}</h2>
        <Says mood={msg.startsWith('That') ? 'think' : 'happy'}>{(msg ? msg + ' ' : '') + `Find ${ask[k] === 'edge' ? 'an edge' : 'a ' + ask[k]} and tap it.`}</Says>
        <Row><button className="btn" onClick={() => setHint(true)}>Hint</button></Row></div></div>
  );
}

/* Lessons 2 to 8 */
const mixed = () => run(SOLVED, scramble());
function StageLesson({ n }: { n: number }) {
  const [tab, setTab] = useState<'goal' | 'watch' | 'try' | 'done'>('goal'), [round, setRound] = useState(0), l = lessons()[n];
  const demo = useMemo(() => { const start = cubeForStage(n, mixed); return { start, steps: solveSteps(start, say, n + 1) }; }, [n, round]);
  if (tab === 'done') return <Finished n={n} />;
  return (
    <>
      <Row>{([['goal', 'What to do'], ['watch', 'Watch me'], ['try', 'Try it yourself']] as const).map(([t, name]) => <button key={t} className={'btn ' + (tab === t ? 'on' : '')} aria-pressed={tab === t} onClick={() => setTab(t)}>{name}</button>)}</Row>
      {tab === 'goal' && <Goal n={n} onNext={() => setTab('watch')} />}
      {tab === 'watch' && <>
        <StepPlayer key={round} start={demo.start} steps={demo.steps} doneText={l.done} />
        <Row className="justify-center"><button className="btn go" onClick={() => setTab('try')}>I get it! Try it yourself</button><button className="btn" onClick={() => setRound(round + 1)}>Show me another one</button></Row>
      </>}
      {tab === 'try' && <TryIt n={n} onDone={() => { finish(n); setTab('done'); }} />}
    </>
  );
}
function Goal({ n, onNext }: { n: number; onNext: () => void }) {
  const l = lessons()[n], [demo, setDemo] = useState<RecipeId | null>(null);
  return (
    <>
      <div className="card grid sm:grid-cols-[minmax(0,200px)_1fr] gap-5 items-center">
        <div className="justify-self-center"><MiniCube state={GOALS[n]} flip={l.flip} size={190} label="What your cube will look like" /></div>
        <div className="grid gap-3"><h2>{l.goal}</h2><p>This is what we want. Grey squares do not matter yet. {l.note}</p><Says>{l.goal}</Says></div>
      </div>
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,290px),1fr))' }}>{l.cases.map((c, i) => <CaseCard key={i} c={c} onDemo={setDemo} />)}</div>
      {demo && <RecipeDemo id={demo} key={demo} jump />}
      <Row className="justify-center"><button className="btn go" onClick={onNext}>Watch me do it</button></Row>
    </>
  );
}
function CaseCard({ c, onDemo }: { c: Case; onDemo: (r: RecipeId) => void }) {
  return (
    <div className="card grid gap-3 content-start justify-items-start">
      {c.pic && <div className="justify-self-center">{c.pic}</div>}<h3>{c.see}</h3><p>{c.act}</p>
      {c.recipe && <><Row>{parse(RECIPES[c.recipe]).map((m, i) => <MoveChip key={i} m={m} />)}</Row><button className="btn sm" onClick={() => onDemo(c.recipe!)}>See these moves</button></>}
    </div>
  );
}
/** A recipe on its own: starts from the cube that this recipe solves. */
export function RecipeDemo({ id, title = 'The moves, one by one', jump = false }: { id: RecipeId; title?: string; jump?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const { start, steps } = useMemo(() => { const moves = parse(RECIPES[id]); const steps: Step[] = [{ stage: 0, title, text: 'Watch the pink layer. The arrows show which way it goes.', hint: 'Press Slow motion to see each turn better.', moves, focus: '' }]; return { start: run(SOLVED, invertAll(moves)), steps }; }, [id]);
  useEffect(() => { if (jump) box.current?.scrollIntoView({ block: 'start' }); }, []);
  return <div ref={box}><StepPlayer start={start} steps={steps} doneText="That is the whole recipe. Press Restart to see it again." /></div>;
}
function TryIt({ n, onDone }: { n: number; onDone: () => void }) {
  const l = lessons()[n], [hint, setHint] = useState(0), done = useRef(false);
  const p = usePlayer(() => cubeForStage(n, mixed), { guided: true, onTurn: (_m, after) => { setHint((h) => (h === 2 ? 2 : 0)); if (!done.current && stageOf(after) > n) { done.current = true; setTimeout(onDone, 500); } } });
  const won = stageOf(p.state) > n, g = p.guide, step = won ? null : g?.step, m = step?.moves[g!.i];
  const text = won ? l.done : !step ? 'Keep going!' : hint === 0 ? (g!.off ? 'That was a different move. No problem! Press Undo, or keep going from here.' : l.goal + ' Press Hint any time.') : hint === 1 ? `${step.title}. ${step.text}` : m ? moveWords(m).text + '.' : '';
  return (
    <div className="two">
      <CubeStage ref={p.ref} state={p.state} onMove={p.turn} next={hint === 2 ? m : null} focus={step ? pieceStickers(p.state, step.focus) : []} />
      <div className="card grid gap-4">
        <h2>Your turn!</h2><Says mood={g?.off ? 'think' : 'happy'}>{text}</Says>
        <Row><button className="btn go" onClick={() => setHint(Math.min(2, hint + 1))}>{hint === 0 ? 'Hint' : 'Show the next move'}</button><button className="btn" disabled={!p.canUndo} onClick={p.undo}>Undo</button><button className="btn" disabled={!p.canRedo} onClick={p.redo}>Redo</button><button className="btn" onClick={() => { setHint(0); done.current = false; p.load(cubeForStage(n, mixed)); }}>New cube</button></Row>
        {hint === 2 && <button className="btn sm justify-self-start" onClick={() => setHint(0)}>Hide the moves</button>}
        <MovePad onMove={p.turn} />
        <p className="text-dim">You can also swipe a sticker on the cube.</p>
      </div>
    </div>
  );
}
