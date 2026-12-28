import { useEffect, useState, type ReactNode } from 'react';
import { hexOf, useSave } from '../lib/store';
import { moveWords, SIDE } from '../cube/words';
import type { Move } from '../cube/model';
import { speak } from '../lib/voice';

export type Mood = 'happy' | 'think' | 'cheer';
/** Cubby, the mascot. Wears the learner's own cube colours. */
export function Cubby({ mood = 'happy', size = 120 }: { mood?: Mood; size?: number | string }) {
  const hex = hexOf(useSave().scheme), up = mood === 'cheer', tiles = 'FRUUFLLUF';
  return (
    <svg viewBox="0 0 160 176" width={size} className="bob" style={{ maxWidth: '100%' }} role="img" aria-label="Cubby the cube">
      <ellipse cx="80" cy="169" rx="46" ry="6" fill="#24164033" />
      <g stroke="#17131f" strokeWidth="9" strokeLinecap="round" fill="none">
        <path d="M60 134v24M100 134v24" /><path d={up ? 'M28 84Q8 66 14 42' : 'M28 90Q8 102 16 122'} /><path d={up ? 'M132 84Q152 66 146 42' : mood === 'think' ? 'M132 92Q152 104 122 116' : 'M132 90Q154 82 148 58'} />
      </g>
      <path d="M44 163q2-13 20-9v9zM116 163q-2-13-20-9v9z" fill="#e5248c" />
      <circle cx="14" cy={up ? 40 : 124} r="9" fill="#fff" stroke="#17131f" strokeWidth="4" /><circle cx={mood === 'think' ? 120 : 147} cy={up ? 40 : mood === 'think' ? 116 : 56} r="9" fill="#fff" stroke="#17131f" strokeWidth="4" />
      <rect x="24" y="24" width="112" height="112" rx="22" fill="#17131f" />
      {[...tiles].map((v, i) => <rect key={i} x={31 + (i % 3) * 33.5} y={31 + ((i / 3) | 0) * 33.5} width="31" height="31" rx="8" fill={hex(v)} />)}
      <ellipse cx="59" cy="70" rx="16" ry="18" fill="#fff" stroke="#17131f" strokeWidth="4" /><ellipse cx="101" cy="70" rx="16" ry="18" fill="#fff" stroke="#17131f" strokeWidth="4" />
      <circle cx={mood === 'think' ? 64 : 61} cy={mood === 'think' ? 62 : 72} r="7.5" fill="#17131f" /><circle cx={mood === 'think' ? 106 : 99} cy={mood === 'think' ? 62 : 72} r="7.5" fill="#17131f" />
      <circle cx="64" cy="68" r="2.6" fill="#fff" /><circle cx="102" cy="68" r="2.6" fill="#fff" />
      {mood === 'think' ? <path d="M68 103q12 9 26-2" stroke="#17131f" strokeWidth="6" fill="none" strokeLinecap="round" /> : <path d={up ? 'M58 98q22 34 44 0z' : 'M62 100q18 20 36 0z'} fill="#7a0f36" stroke="#17131f" strokeWidth="4" strokeLinejoin="round" />}
    </svg>
  );
}
/** Cubby saying something. Reads it aloud when the voice is on. */
export function Says({ children, mood, read = true }: { children: string; mood?: Mood; read?: boolean }) {
  useEffect(() => { if (read) speak(children); }, [children, read]);
  return (
    <div className="flex items-center gap-3">
      <div className="shrink-0 w-[72px]"><Cubby mood={mood} size={72} /></div>
      <p className="relative rounded-2xl bg-soft px-4 py-3 font-semibold grow" aria-live="polite">{children}</p>
    </div>
  );
}
/** One move: its letter plus an arrow that shows which way. */
export function MoveChip({ m, state = '', onClick }: { m: Move; state?: '' | 'now' | 'done'; onClick?: () => void }) {
  const w = moveWords(m), cls = `inline-flex items-center gap-1 rounded-xl px-3 min-h-[44px] text-[19px] font-extrabold ${state === 'now' ? 'bg-pop text-white' : 'bg-soft'} ${state === 'done' ? 'opacity-40' : ''}`;
  const inner = <><span>{m[0] === 'y' ? 'Cube' : m[0] + (m[1] === "'" ? '’' : '')}</span><span aria-hidden="true">{w.arrow}</span>{w.two && <span className="text-[15px]">×2</span>}</>;
  return onClick ? <button className={cls + ' cursor-pointer'} title={w.text} aria-label={w.text} onClick={onClick}>{inner}</button> : <span className={cls} title={w.text}>{inner}</span>;
}
/** Buttons for every side, both ways, plus keyboard control. */
export function MovePad({ onMove, only }: { onMove: (m: Move) => void; only?: string }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      const k = e.key.toUpperCase();
      if (/^[URFDLB]$/.test(k) && (!only || only.includes(k))) onMove(k + (e.shiftKey ? "'" : ''));
      if (!only && e.key === 'ArrowLeft') { e.preventDefault(); onMove('y'); }
      if (!only && e.key === 'ArrowRight') { e.preventDefault(); onMove("y'"); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  return (
    <div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${only ? Math.min(only.length, 3) : 3},minmax(0,1fr))` }}>
        {[...(only ?? 'URFDLB')].map((f) => (
          <div key={f} className="rounded-2xl bg-soft p-2 text-center">
            <div className="text-[15px] font-bold mb-1">{SIDE[f]} <span className="text-dim">({f})</span></div>
            <div className="grid grid-cols-2 gap-1.5">
              {[f, f + "'"].map((m) => <button key={m} className="btn sm !px-0 text-[24px]" aria-label={moveWords(m).text} title={moveWords(m).text} onClick={() => onMove(m)}>{moveWords(m).arrow}</button>)}
            </div>
          </div>
        ))}
      </div>
      {!only && <div className="mt-2 grid grid-cols-2 gap-2">
        <button className="btn sm" onClick={() => onMove('y')}>⟵ Turn whole cube</button><button className="btn sm" onClick={() => onMove("y'")}>Turn whole cube ⟶</button>
      </div>}
    </div>
  );
}
export function Stars({ n }: { n: number }) {
  return <span className="inline-flex items-center gap-1.5 font-extrabold"><Star />{n}</span>;
}
export const Star = ({ on = true, size = 24 }: { on?: boolean; size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d="M12 2.2l3 6.3 6.9.9-5 4.8 1.2 6.9L12 17.8 5.9 21.1l1.2-6.9-5-4.8 6.9-.9z" fill={on ? '#ffd60a' : 'transparent'} stroke={on ? '#241640' : 'currentColor'} strokeWidth="1.8" strokeLinejoin="round" /></svg>;

let pop: (() => void) | null = null;
export const celebrate = () => pop?.();
export function Confetti() {
  const hex = hexOf(useSave().scheme), [run, setRun] = useState(0);
  useEffect(() => { pop = () => setRun((n) => n + 1); return () => { pop = null; }; }, []);
  useEffect(() => { if (!run) return; const t = setTimeout(() => setRun(0), 4200); return () => clearTimeout(t); }, [run]);
  if (!run) return null;
  return <div className="confetti" key={run} aria-hidden="true">{[...Array(70)].map((_, i) => <i key={i} style={{ left: `${(i * 37) % 100}vw`, background: hex('URFDLB'[i % 6]), animationDelay: `${(i % 14) * 0.07}s`, ['--dx' as string]: `${((i * 53) % 160) - 80}px`, ['--r' as string]: `${(i * 97) % 900}deg`, ['--t' as string]: `${2.2 + (i % 7) * 0.2}s` }} />)}</div>;
}
export const Bar = ({ value }: { value: number }) => <div className="h-4 rounded-full bg-soft overflow-hidden" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-pop transition-[width]" style={{ width: `${value * 100}%` }} /></div>;
export const Row = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={'flex flex-wrap items-center gap-2.5 ' + className}>{children}</div>;
