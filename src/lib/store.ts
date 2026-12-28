import { useSyncExternalStore } from 'react';
import { PRESETS, paint, schemeOk, type Scheme } from '../cube/colours';
import type { Move, State } from '../cube/model';

/** Everything CubeBuddy remembers. It stays in this browser; no sign-up. */
export interface Save {
  scheme: Scheme;
  schemeSet: boolean;
  theme: '' | 'light' | 'dark';
  voice: boolean;
  slow: boolean;
  names: boolean;
  lessons: boolean[]; // finished lessons 0..7
  open: number; // highest lesson unlocked
  stars: number;
  games: Record<string, number>; // levels cleared
  best: number | null; // fastest solve, ms
  solves: number;
  scans: number;
  daily: string[]; // local dates
  paint: string; // the learner's real cube, 54 letters
  session: { start: string; quick: Move[] | null; pos: number; manual: boolean } | null;
  play: string;
}
const fresh = (): Save => ({
  scheme: PRESETS[0].scheme, schemeSet: false, theme: '', voice: false, slow: false, names: true, lessons: Array(8).fill(false), open: 0, stars: 0,
  games: {}, best: null, solves: 0, scans: 0, daily: [], paint: '', session: null, play: '',
});
const NAME = 'cubebuddy-1';
let data = fresh();
try { const old = JSON.parse(localStorage.getItem(NAME) ?? '{}'); data = { ...data, ...old }; if (!schemeOk(data.scheme)) data.scheme = PRESETS[0].scheme; } catch { /* storage is optional */ }
const subs = new Set<() => void>();
export const getSave = () => data;
export function setSave(patch: Partial<Save> | ((s: Save) => Partial<Save>)) {
  data = { ...data, ...(typeof patch === 'function' ? patch(data) : patch) };
  try { localStorage.setItem(NAME, JSON.stringify(data)); } catch { /* fine */ }
  subs.forEach((f) => f());
}
export const resetSave = () => setSave(fresh());
export const useSave = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getSave);

export const say = (face: string) => (face === '.' ? 'empty' : paint(data.scheme[face as keyof Scheme]).name);
export const hexOf = (scheme: Scheme) => (face: string) => (face === '.' ? '#8fa3a8' : paint(scheme[face as keyof Scheme]).hex);
export const pack = (s: State) => s.join('');
export const unpack = (t: string): State | null => (/^[UDLRFB.]{54}$/.test(t) ? ([...t] as State) : null);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const BADGES: { name: string; how: string; got: (s: Save) => boolean }[] = [
  { name: 'Cube explorer', how: 'Finish lesson 1', got: (s) => s.lessons[0] },
  { name: 'Cross builder', how: 'Finish lesson 2', got: (s) => s.lessons[1] },
  { name: 'First layer hero', how: 'Finish lesson 3', got: (s) => s.lessons[2] },
  { name: 'Middle master', how: 'Finish lesson 4', got: (s) => s.lessons[3] },
  { name: 'Top cross star', how: 'Finish lesson 5', got: (s) => s.lessons[4] },
  { name: 'Fish friend', how: 'Finish lesson 6', got: (s) => s.lessons[5] },
  { name: 'Twin finder', how: 'Finish lesson 7', got: (s) => s.lessons[6] },
  { name: 'Cube champion', how: 'Finish lesson 8', got: (s) => s.lessons[7] },
  { name: 'Real solver', how: 'Solve your own cube with help', got: (s) => s.solves > 0 },
  { name: 'Game fan', how: 'Clear 5 game levels', got: (s) => Object.values(s.games).reduce((a, b) => a + b, 0) >= 5 },
  { name: 'Three days', how: 'Do 3 daily challenges', got: (s) => s.daily.length >= 3 },
  { name: 'Quick hands', how: 'Solve a mixed cube with the timer', got: (s) => s.best !== null },
];
