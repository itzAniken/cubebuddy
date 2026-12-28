import { useState } from 'react';
import { kindOf, parse, run, SOLVED, STICKERS } from '../cube/model';
import { RECIPES, type RecipeId } from '../cube/coach';
import { moveWords } from '../cube/words';
import { BADGES, resetSave, useSave } from '../lib/store';
import { Bar, MoveChip, Row, Star, Stars } from '../ui/bits';
import { MiniCube, only } from '../ui/pictures';
import { RECIPE_INFO } from './lessons';
import { RecipeDemo } from './Learn';
import { clock } from './Play';

export function Recipes() {
  const [id, setId] = useState<RecipeId>('corner'), [picked, setPicked] = useState(false), info = RECIPE_INFO.find((r) => r.id === id)!;
  return (
    <div className="wrap py-6 grid gap-5"><h1>Move recipes</h1><p>A recipe is a few moves in a row that does one job. These seven are all you need.</p>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,300px),1fr))' }}>{RECIPE_INFO.map((r) => <button key={r.id} aria-pressed={id === r.id} onClick={() => { setId(r.id); setPicked(true); }} className={'card !p-4 text-left grid gap-2 content-start cursor-pointer ' + (id === r.id ? 'outline-4 outline-pop' : '')}><h3>{r.name}</h3><span>{r.what} <span className="text-dim">Lesson {r.lesson + 1}</span></span><Row className="!gap-1.5">{parse(RECIPES[r.id]).map((m, i) => <MoveChip key={i} m={m} />)}</Row></button>)}</div>
      <h2>{info.name}</h2><RecipeDemo key={id} id={id} title={info.name} jump={picked} /></div>
  );
}
export function Words() {
  const pick = (k: string) => only((i) => kindOf(i) === k), layer = (y: number) => only((i) => STICKERS[i].p[1] === y);
  const words = [
    ['Side', 'One flat part of the cube with 9 squares. A cube has 6 sides.', only((i) => STICKERS[i].f === 'F')], ['Centre', 'The middle square of a side. It never leaves its place.', pick('centre')],
    ['Edge', 'A piece with 2 colours. It sits between two corners.', pick('edge')], ['Corner', 'A piece with 3 colours. It sits at the tip.', pick('corner')],
    ['Top layer', 'All the pieces on the top level.', layer(1)], ['Middle layer', 'All the pieces in the middle level.', layer(0)], ['Bottom layer', 'All the pieces on the bottom level.', layer(-1)],
    ['Cross', `Four edges of one colour around a centre, like a plus sign.`, only((i) => STICKERS[i].f === 'U' && kindOf(i) !== 'corner')], ['Mixed up', 'A cube that has been turned many times. Some people say scrambled.', run(SOLVED, parse("R U2 F' L D R' B U F2"))], ['Solved', 'Every side has just one colour. Hooray!', SOLVED],
  ] as const;
  return (
    <div className="wrap py-6 grid gap-5"><h1>Cube words</h1>
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,250px),1fr))' }}>{words.map(([w, t, s]) => <div key={w} className="card grid justify-items-center text-center gap-1 content-start"><MiniCube size={120} label={w} state={s} /><h3>{w}</h3><p>{t}</p></div>)}</div>
      <h2>Every move</h2><div className="card grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,280px),1fr))' }}>{'RLUDFB'.split('').flatMap((f) => [f, f + "'"]).concat('R2', 'y', "y'").map((m) => <div key={m} className="flex items-center gap-3"><span className="shrink-0 w-24"><MoveChip m={m} /></span><span>{moveWords(m).text}</span></div>)}</div></div>
  );
}
export function Badges() {
  const save = useSave(), got = BADGES.filter((b) => b.got(save)).length, done = save.lessons.filter(Boolean).length, [ask, setAsk] = useState(false);
  return (
    <div className="wrap py-6 grid gap-5"><h1>My progress</h1>
      <div className="card grid gap-4"><Row className="justify-between text-[22px]"><b>{done} of 8 lessons</b><Stars n={save.stars} /></Row><Bar value={done / 8} />
        <Row className="!gap-x-8"><span><b>{save.solves}</b> cubes solved with help</span><span><b>{save.daily.length}</b> daily challenges</span><span>Best time: <b>{save.best === null ? 'not yet' : clock(save.best)}</b></span></Row></div>
      <h2>Badges: {got} of {BADGES.length}</h2>
      <div className="grid grid-cols-2 gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(46%,180px),1fr))' }}>{BADGES.map((b) => { const on = b.got(save); return <div key={b.name} className="card !p-4 grid justify-items-center text-center gap-1 content-start" style={{ opacity: on ? 1 : 0.6 }}><Star size={64} on={on} /><b className="text-[18px] leading-tight">{b.name}</b><span className="text-dim leading-tight">{on ? 'You have it!' : b.how}</span></div>; })}</div>
      {ask ? <div className="card grid gap-3"><b>Start over? Your stars, badges, colours and cube will be cleared.</b><Row><button className="btn go" onClick={() => { resetSave(); setAsk(false); }}>Yes, clear everything</button><button className="btn" onClick={() => setAsk(false)}>No, keep it</button></Row></div> : <button className="btn sm justify-self-start" onClick={() => setAsk(true)}>Clear my progress</button>}
      <p className="text-dim">Your progress is saved only in this browser.</p></div>
  );
}
