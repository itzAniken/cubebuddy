import { useEffect, useMemo, useRef, useState } from 'react';
import { apply, invert, type State } from '../cube/model';
import { pieceStickers, type Step } from '../cube/coach';
import { moveWords } from '../cube/words';
import { CubeStage, type StageHandle } from '../three/CubeStage';
import { MoveChip, Row, Says, Bar } from './bits';
import { setSave, useSave } from '../lib/store';
import { speak } from '../lib/voice';

interface Props { start: State; steps: Step[]; at?: number; manual?: boolean; onManual?: (m: boolean) => void; onPos?: (n: number) => void; onDone?: () => void; doneText?: string }
/** Plays steps one move at a time. The cube shown is always start + the moves so far. */
export function StepPlayer({ start, steps, at = 0, manual = false, onManual, onPos, onDone, doneText = 'Finished! Well done.' }: Props) {
  const list = useMemo(() => steps.flatMap((s, k) => s.moves.map((m, i) => ({ m, k, i }))), [steps]);
  const states = useMemo(() => list.reduce((a, x) => [...a, apply(a[a.length - 1], x.m)], [start]), [start, list]);
  const [pos, setPosRaw] = useState(Math.min(at, list.length)), [play, setPlay] = useState(false), [hint, setHint] = useState(false), [busy, setBusy] = useState(false);
  const ref = useRef<StageHandle>(null), alive = useRef(true), lock = useRef(false), slow = useSave().slow;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const setPos = (n: number) => { setPosRaw(n); onPos?.(n); setHint(false); };
  const act = async (f: () => Promise<boolean>, n?: number) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    const ok = await f();
    lock.current = false;
    if (!alive.current) return;
    setBusy(false);
    if (ok && n !== undefined) { setPos(n); if (n === list.length) { setPlay(false); onDone?.(); } }
  };
  const next = () => pos < list.length && act(() => ref.current!.turn(list[pos].m, states[pos + 1]), pos + 1);
  const back = () => { setPlay(false); if (pos) void act(() => ref.current!.turn(invert(list[pos - 1].m), states[pos - 1]), pos - 1); };
  const show = () => { if (pos < list.length) void act(() => ref.current!.turn(list[pos].m, states[pos], 1300)); };
  const again = () => { setPlay(false); if (pos) void act(async () => { await ref.current!.turn(invert(list[pos - 1].m), states[pos - 1], 200); return ref.current!.turn(list[pos - 1].m, states[pos], 1300); }); };
  useEffect(() => { if (!play || busy || pos >= list.length) return; const t = setTimeout(next, slow ? 900 : 350); return () => clearTimeout(t); }, [play, busy, pos]);
  const cur = list[pos], step = cur ? steps[cur.k] : null, w = cur && moveWords(cur.m);
  useEffect(() => { if (!step || !w) return; const intro = cur!.i === 0 ? step.text + ' ' : ''; if (manual || intro) speak(intro + (manual ? w.text : '')); }, [manual, pos]);
  return (
    <div className="two">
      <CubeStage ref={ref} state={states[pos]} next={cur?.m ?? null} focus={step ? pieceStickers(states[pos], step.focus) : []} />
      <div className="card grid gap-4">
        <Row className="justify-between"><b>{step ? `Step ${cur!.k + 1} of ${steps.length}` : 'All done'}</b><span className="text-dim">{pos} of {list.length} moves</span></Row>
        <Bar value={list.length ? pos / list.length : 1} />
        {step ? <>
          <div><h3>{step.title}</h3><p>{step.text}</p></div>
          <div className="rounded-2xl p-4 flex items-center gap-4 bg-pop text-white" aria-live="polite"><span className="text-[44px] leading-none font-extrabold" aria-hidden="true">{w!.arrow}</span><b className="text-[21px] leading-tight">{w!.text}</b></div>
          {!manual && <Row>{step.moves.map((m, i) => <MoveChip key={i} m={m} state={i < cur!.i ? 'done' : i === cur!.i ? 'now' : ''} />)}</Row>}
          {hint && <Says mood="think">{step.hint}</Says>}
        </> : <Says mood="cheer">{doneText}</Says>}
        {manual ? <Row>
          <button className="btn go" disabled={!cur || busy} onClick={next}>I did it!</button>
          <button className="btn" disabled={!cur || busy} onClick={show}>Show me</button>
          <button className="btn" disabled={!pos || busy} onClick={back}>Go back one</button>
          <button className="btn" disabled={!step} onClick={() => setHint(!hint)}>Hint</button>
        </Row> : <Row>
          <button className="btn go" disabled={!cur} onClick={() => setPlay(!play)}>{play ? 'Pause' : 'Play'}</button>
          <button className="btn" disabled={!pos || busy} onClick={back}>Back</button>
          <button className="btn" disabled={!cur || busy} onClick={() => { setPlay(false); next(); }}>Next</button>
          <button className="btn" disabled={!pos || busy} onClick={again}>Repeat move</button>
          <button className="btn" disabled={!pos || busy} onClick={() => { setPlay(false); setPos(0); }}>Restart</button>
          <button className="btn" disabled={!step} onClick={() => setHint(!hint)}>Hint</button>
        </Row>}
        <Row>
          <button className={'btn sm ' + (slow ? 'on' : '')} aria-pressed={slow} onClick={() => setSave({ slow: !slow })}>Slow motion</button>
          {onManual && <button className="btn sm" onClick={() => { setPlay(false); onManual(!manual); }}>{manual ? 'Let Cubby do the moves' : 'I will do the moves'}</button>}
        </Row>
      </div>
    </div>
  );
}
