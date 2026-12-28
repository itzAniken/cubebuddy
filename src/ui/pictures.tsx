import { cellIndex, kindOf, SOLVED, STICKERS, type Face, type State, type Sticker } from '../cube/model';
import { hexOf, say, useSave } from '../lib/store';
import { paint } from '../cube/colours';
import { SIDE } from '../cube/words';

const C = 0.866;
/** Small drawing of a cube from the front right. `flip` shows it upside down. */
export function MiniCube({ state = SOLVED, flip = false, size = 150, label }: { state?: State; flip?: boolean; size?: number | string; label?: string }) {
  const hex = hexOf(useSave().scheme);
  const pick = (f: Face, r: number, c: number) => state[flip ? cellIndex(f, 2 - r, 2 - c) : cellIndex(f, r, c)];
  const tiles: { d: string; v: Sticker }[] = [], g = 0.07;
  const quad = (ox: number, oy: number, a: [number, number], b: [number, number], f: Face) => {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const at = (u: number, v: number) => `${(ox + a[0] * u + b[0] * v).toFixed(3)} ${(oy + a[1] * u + b[1] * v).toFixed(3)}`;
      tiles.push({ d: `M${at(c + g, r + g)}L${at(c + 1 - g, r + g)}L${at(c + 1 - g, r + 1 - g)}L${at(c + g, r + 1 - g)}Z`, v: pick(f, r, c) });
    }
  };
  quad(0, 0, [C, 0.5], [-C, 0.5], flip ? 'D' : 'U');
  quad(-3 * C, 1.5, [C, 0.5], [0, 1], 'F');
  quad(0, 3, [C, -0.5], [0, 1], flip ? 'L' : 'R');
  return (
    <svg viewBox="-2.75 -0.15 5.5 6.3" width={size} style={{ maxWidth: '100%' }} role="img" aria-label={label ?? 'Picture of a cube'}>
      <path d={`M0 0L${3 * C} 1.5V4.5L0 6L${-3 * C} 4.5V1.5Z`} fill="#17131f" stroke="#17131f" strokeWidth=".22" strokeLinejoin="round" />
      {tiles.map((t, i) => <path key={i} d={t.d} fill={t.v === '.' ? '#5d5a70' : hex(t.v)} stroke={t.v === '.' ? '#5d5a70' : hex(t.v)} strokeWidth=".07" strokeLinejoin="round" />)}
    </svg>
  );
}
/** Grey out every sticker that `keep` rejects. */
export const only = (keep: (i: number) => boolean, s: State = SOLVED): State => s.map((v, i) => (keep(i) ? v : '.'));
const y = (i: number) => STICKERS[i].p[1];
export const GOALS: State[] = [
  SOLVED,
  only((i) => (y(i) < 1 && kindOf(i) === 'centre') || (y(i) === -1 && kindOf(i) === 'edge')),
  only((i) => y(i) === -1 || (y(i) === 0 && kindOf(i) === 'centre')),
  only((i) => y(i) < 1),
  only((i) => y(i) < 1 || (STICKERS[i].f === 'U' && kindOf(i) !== 'corner')),
  only((i) => y(i) < 1 || STICKERS[i].f === 'U'),
  only((i) => y(i) < 1 || STICKERS[i].f === 'U' || kindOf(i) === 'corner'),
  SOLVED,
];

/** The top seen from above, with the front at the bottom of the picture. */
export function TopView({ top, l = '...', r = '...', b = '...', f = '...' }: { top: string; l?: string; r?: string; b?: string; f?: string }) {
  const hex = hexOf(useSave().scheme), fill = (v: string) => (v === '.' ? '#5d5a70' : hex(v));
  return (
    <svg viewBox="-0.75 -0.75 4.5 5.2" width="124" role="img" aria-label="The top of the cube, seen from above">
      <rect x="-.08" y="-.08" width="3.16" height="3.16" rx=".25" fill="#17131f" />
      {[...top].map((v, i) => <rect key={i} x={(i % 3) + 0.06} y={((i / 3) | 0) + 0.06} width=".88" height=".88" rx=".16" fill={fill(v)} />)}
      {[0, 1, 2].map((i) => <g key={i}>
        <rect x={i + 0.08} y="-.5" width=".84" height=".3" rx=".1" fill={fill(b[i])} /><rect x={i + 0.08} y="3.2" width=".84" height=".3" rx=".1" fill={fill(f[i])} />
        <rect y={i + 0.08} x="-.5" height=".84" width=".3" rx=".1" fill={fill(l[i])} /><rect y={i + 0.08} x="3.2" height=".84" width=".3" rx=".1" fill={fill(r[i])} />
      </g>)}
      <text x="1.5" y="4.2" textAnchor="middle" fontSize=".56" fontWeight="700" fill="currentColor">front</text>
    </svg>
  );
}

const PLACE: Record<Face, [number, number]> = { U: [0, 3], L: [3, 0], F: [3, 3], R: [3, 6], B: [3, 9], D: [6, 3] };
/** The cube unfolded. With onPaint it becomes the colouring-in screen. */
export function FaceNet({ state, onPaint }: { state: State; onPaint?: (i: number) => void }) {
  const { scheme } = useSave(), hex = hexOf(scheme);
  return (
    <div className="grid w-full max-w-[640px] mx-auto gap-[3px]" style={{ gridTemplateColumns: 'repeat(12,minmax(0,1fr))' }}>
      {(Object.keys(PLACE) as Face[]).flatMap((f) => [...Array(9)].map((_, k) => {
        const i = cellIndex(f, (k / 3) | 0, k % 3), v = state[i], mid = k === 4;
        const style = { gridArea: `${PLACE[f][0] + ((k / 3) | 0) + 1}/${PLACE[f][1] + (k % 3) + 1}`, background: hex(v), color: v === '.' ? '#241640' : paint(scheme[v as Face]).ink, boxShadow: 'inset 0 0 0 2px #24164055' };
        const text = mid ? <span className="text-[clamp(8px,1.7vw,13px)] font-bold leading-none">{SIDE[f]}</span> : null;
        return onPaint && !mid
          ? <button key={i} style={style} className="aspect-square rounded-[18%] cursor-pointer" aria-label={`${SIDE[f]} side, row ${((k / 3) | 0) + 1}, square ${(k % 3) + 1}: ${say(v)}`} onClick={() => onPaint(i)} />
          : <div key={i} style={style} className="aspect-square rounded-[18%] grid place-items-center">{text}</div>;
      }))}
    </div>
  );
}
