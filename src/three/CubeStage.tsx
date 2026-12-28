import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Ref, useImperativeHandle } from 'react';
import { CubeScene } from './scene';
import { hexOf, useSave } from '../lib/store';
import type { Move, State } from '../cube/model';
import { FaceNet } from '../ui/pictures';

export interface StageHandle { turn(m: Move, after: State, ms?: number): Promise<boolean>; look(theta: number, phi: number): void; home(): void }
interface Props { state: State; focus?: number[]; next?: Move | null; onMove?: (m: Move) => void; onPick?: (sticker: number) => void; names?: boolean; ref?: Ref<StageHandle> }

/** The 3D cube with zoom and view buttons. Drag to look around; pinch to zoom. */
export function CubeStage({ state, focus = [], next = null, onMove, onPick, names, ref }: Props) {
  const host = useRef<HTMLDivElement>(null), scene = useRef<CubeScene | null>(null), save = useSave(), [flat, setFlat] = useState(false);
  const hex = useCallback(hexOf(save.scheme), [save.scheme]), live = useRef({ onMove, onPick, hex, slow: save.slow });
  live.current = { onMove, onPick, hex, slow: save.slow };
  useLayoutEffect(() => {
    let s: CubeScene;
    try { s = new CubeScene(host.current!); } catch { setFlat(true); return; }
    scene.current = s;
    return () => { s.dispose(); scene.current = null; };
  }, []);
  useLayoutEffect(() => { scene.current?.paint(state, hex); }, [state, hex]);
  useLayoutEffect(() => { scene.current?.setFocus(focus); }, [focus.join()]);
  useLayoutEffect(() => { scene.current?.setNext(next); }, [next]);
  useEffect(() => { scene.current?.setNames(names ?? save.names); }, [names, save.names]);
  useEffect(() => { const s = scene.current; if (s) { s.onMove = onMove && ((m) => live.current.onMove?.(m)); s.onPick = (i) => live.current.onPick?.(i); } }, [!!onMove]);
  useImperativeHandle(ref, () => ({
    turn: (m, after, ms) => scene.current ? scene.current.turn(m, ms ?? (live.current.slow ? 1500 : 520), after, live.current.hex) : Promise.resolve(true),
    look: (a, b) => scene.current?.look(a, b), home: () => scene.current?.home(),
  }), []);
  return (
    <div className="stage3d">
      <div ref={host} className="absolute inset-0" role="img" aria-label="3D cube. Drag to look around it." />
      {flat && <div className="absolute inset-0 grid place-items-center p-6"><div className="w-full"><FaceNet state={state} /><p className="mt-3 text-center">This device can’t show 3D, so here is your cube laid flat.</p></div></div>}
      {!flat && <div className="absolute bottom-3 right-3 flex gap-2">
        <button className="btn sm" aria-label="Zoom out" onClick={() => scene.current?.zoom(1.18)}>−</button>
        <button className="btn sm" aria-label="Zoom in" onClick={() => scene.current?.zoom(0.85)}>+</button>
        <button className="btn sm" onClick={() => scene.current?.home()}>Front view</button>
      </div>}
    </div>
  );
}
