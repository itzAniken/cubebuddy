import { PRESETS, paint } from '../cube/colours';
import { setSave, useSave } from '../lib/store';
import { SIDE } from '../cube/words';
import type { Face } from '../cube/model';
import { Row, Says } from '../ui/bits';
/** One quick question before the first lesson. */
export function Start() {
  const { scheme } = useSave();
  return <div className="wrap py-6 grid gap-5"><h1>Is this your cube?</h1><div className="card grid gap-5"><Says>Look at the middle square on each side of your cube. Do you have these six colours?</Says>
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">{(['U', 'D', 'F', 'B', 'R', 'L'] as Face[]).map((f) => <div key={f} className="grid justify-items-center gap-1"><i className="w-full aspect-square rounded-2xl border-4 border-[#17131f]" style={{ background: paint(scheme[f]).hex }} /><b>{SIDE[f]}</b><span className="text-dim">{paint(scheme[f]).name}</span></div>)}</div>
    <Row><a className="btn go" href="#learn-1" onClick={() => setSave({ schemeSet: true })}>Yes, let’s start!</a><a className="btn" href="#cube">No, mine is different</a><a className="btn" href="#learn-1" onClick={() => setSave({ schemeSet: true, scheme: PRESETS[0].scheme })}>I don’t have a cube</a></Row></div></div>;
}
