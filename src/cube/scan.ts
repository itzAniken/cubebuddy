import { cellIndex, SOLVED, type Face, type State } from './model';

export type RGB = [number, number, number];
export const ORDER: Face[] = ['F', 'R', 'B', 'L', 'U', 'D'];
const lab = ([r, g, b]: RGB) => {
  const f = (v: number) => ((v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92), [R, G, B] = [f(r), f(g), f(b)];
  const h = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = h((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = h(0.2126 * R + 0.7152 * G + 0.0722 * B), z = h((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
/** Matches each sticker to the closest centre, with nine of each colour. Lightness counts less, as rooms are uneven. */
export function readColours(shots: Record<Face, RGB[]>): State {
  const out = [...SOLVED] as State, ref = ORDER.map((f) => ({ f, c: lab(shots[f][4]) })), pairs: { d: number; i: number; f: Face }[] = [];
  for (const f of ORDER) shots[f].forEach((rgb, k) => { if (k === 4) return; const c = lab(rgb); for (const r of ref) pairs.push({ i: cellIndex(f, (k / 3) | 0, k % 3), f: r.f, d: Math.hypot((c[0] - r.c[0]) * 0.55, c[1] - r.c[1], c[2] - r.c[2]) }); });
  const left: Record<string, number> = Object.fromEntries(ORDER.map((f) => [f, 8])), used = new Set<number>();
  for (const p of pairs.sort((a, b) => a.d - b.d)) if (!used.has(p.i) && left[p.f]) { used.add(p.i); left[p.f]--; out[p.i] = p.f; }
  return out;
}
