import { useEffect, useRef, useState } from 'react';
import type { Face, State } from '../cube/model';
import { ORDER, readColours, type RGB } from '../cube/scan';
import { say } from '../lib/store';
import { Row, Says } from '../ui/bits';

/** Takes one picture per side, live or from a photo. Pictures never leave the device. */
export function Scan({ onDone, onClose }: { onDone: (s: State) => void; onClose: () => void }) {
  const [k, setK] = useState(0), [mode, setMode] = useState<'pick' | 'live' | 'photo'>('pick'), [msg, setMsg] = useState(''), [shot, setShot] = useState<RGB[] | null>(null), [zoom, setZoom] = useState(1);
  const shots = useRef({} as Record<Face, RGB[]>), video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null), stream = useRef<MediaStream | null>(null), photo = useRef<ImageBitmap | null>(null), pan = useRef({ x: 0, y: 0 }), grab = useRef<{ x: number; y: number } | null>(null);
  const face = ORDER[k], top = say('U'), front = say('F'), name = say(face);
  const guide = face === 'U' ? `Hold the ${front} side in front. Now tip the cube so the ${top} side faces the camera. The ${front} side points down.` : face === 'D' ? `Hold the ${front} side in front, with ${top} on top. Now tip the cube so the ${name} side faces the camera. The ${front} side points up.`
    : face === 'F' ? `Show me the side with the ${name} centre. Keep the ${top} side on top.` : `Turn the whole cube to the next side, with the ${name} centre. Keep the ${top} side on top.`;
  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => stop, []);
  const live = async () => {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
      setMode('live'); setMsg('');
    } catch { setMode('pick'); setMsg('The camera is not available here. You can use a photo of each side, or tap the colours in.'); }
  };
  useEffect(() => { if (mode === 'live' && video.current && stream.current) { video.current.srcObject = stream.current; void video.current.play(); } }, [mode]);
  const paint = () => {
    const c = canvas.current, p = photo.current; if (!c || !p) return;
    const g = c.getContext('2d')!, s = Math.max(480 / p.width, 480 / p.height) * zoom, w = p.width * s, h = p.height * s, lim = (v: number, m: number) => Math.max(-m, Math.min(m, v));
    pan.current = { x: lim(pan.current.x, (w - 480) / 2), y: lim(pan.current.y, (h - 480) / 2) };
    g.drawImage(p, 240 - w / 2 + pan.current.x, 240 - h / 2 + pan.current.y, w, h);
  };
  useEffect(paint, [zoom, mode]);
  const load = async (f?: File) => { if (!f) return; try { photo.current = await createImageBitmap(f, { imageOrientation: 'from-image' }); pan.current = { x: 0, y: 0 }; setZoom(1); setShot(null); setMode('photo'); setMsg('Drag and zoom until the cube fills the grid.'); requestAnimationFrame(paint); } catch { setMsg('I could not open that picture. Try a different one.'); } };
  const read = () => {
    const c = document.createElement('canvas'); c.width = c.height = 480; const g = c.getContext('2d', { willReadFrequently: true })!;
    if (mode === 'live') { const v = video.current!, s = Math.min(v.videoWidth, v.videoHeight); if (!s) return; g.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, 480, 480); } else g.drawImage(canvas.current!, 0, 0);
    setShot([...Array(9)].map((_, i) => { // middle value of a patch, so glare and lines do not matter
      const d = g.getImageData(48 + (i % 3) * 128 + 42, 48 + ((i / 3) | 0) * 128 + 42, 44, 44).data, ch: number[][] = [[], [], []];
      for (let j = 0; j < d.length; j += 16) for (let q = 0; q < 3; q++) ch[q].push(d[j + q]);
      return ch.map((v) => v.sort((a, b) => a - b)[v.length >> 1]) as RGB;
    }));
  };
  const keep = () => {
    shots.current[face] = shot!; setShot(null);
    if (k < 5) { setK(k + 1); if (mode === 'photo') { photo.current = null; setMode('pick'); setMsg(''); } } else { stop(); onDone(readColours(shots.current)); }
  };
  return (
    <div className="card grid gap-4">
      <Row className="justify-between"><h2>Side {k + 1} of 6: {name}</h2><button className="btn sm" onClick={() => { stop(); onClose(); }}>Close</button></Row>
      <Says>{msg && mode === 'pick' ? msg : guide}</Says>
      <div className="two">
        <div className="relative w-full max-w-[440px] aspect-square rounded-3xl overflow-hidden bg-[#17131f] justify-self-center">
          {mode === 'live' && <video ref={video} playsInline muted className="absolute inset-0 w-full h-full object-cover" />}
          {mode === 'photo' && <canvas ref={canvas} width={480} height={480} className="absolute inset-0 w-full h-full touch-none cursor-grab"
            onPointerDown={(e) => { grab.current = { x: e.clientX - pan.current.x, y: e.clientY - pan.current.y }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { if (grab.current) { pan.current = { x: e.clientX - grab.current.x, y: e.clientY - grab.current.y }; paint(); } }} onPointerUp={() => (grab.current = null)} />}
          <div className="absolute inset-[10%] grid grid-cols-3 pointer-events-none">{[...Array(9)].map((_, i) => <div key={i} className="border-2 border-white/80 grid place-items-center">{shot && <i className="w-1/2 h-1/2 rounded-full border-4 border-white" style={{ background: `rgb(${shot[i]})` }} />}</div>)}</div>
        </div>
        <div className="grid gap-3 content-start justify-items-start">
          {mode === 'pick' && <><button className="btn go" onClick={live}>Use the camera</button><label className="btn cursor-pointer">Use a photo<input id="scan-photo" type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} /></label></>}
          {mode === 'photo' && !shot && <label className="w-full font-bold" htmlFor="scan-zoom">Zoom<input id="scan-zoom" type="range" min="1" max="4" step=".05" value={zoom} onChange={(e) => setZoom(+e.target.value)} /></label>}
          {mode !== 'pick' && (shot ? <><p className="font-bold">Do the dots match your cube?</p><Row><button className="btn go" onClick={keep}>{k < 5 ? 'Yes, next side' : 'Yes, finish'}</button><button className="btn" onClick={() => setShot(null)}>Try again</button></Row></> : <><p>Fit the cube’s squares into the grid.</p><Row><button className="btn go" onClick={read}>{mode === 'live' ? 'Take picture' : 'Read colours'}</button>{mode === 'photo' && <button className="btn" onClick={() => setMode('pick')}>Other photo</button>}</Row></>)}
          <p className="text-dim">Bright daylight works best. Pictures stay on this device. You can fix any colour afterwards.</p>
        </div>
      </div>
    </div>
  );
}
