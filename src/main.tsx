import { useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { setSave, useSave } from './lib/store';
import { canSpeak, hush, speak } from './lib/voice';
import { Confetti, Stars } from './ui/bits';
import { Home } from './screens/Home';
import { Start } from './screens/Start';
import { Learn } from './screens/Learn';
import { Setup } from './screens/Setup';
import { Solve } from './screens/Solve';
import { Play } from './screens/Play';
import { Games } from './screens/Games';
import { Badges, Recipes, Words } from './screens/More';

const NAV = [['learn', 'Learn'], ['cube', 'My cube'], ['solve', 'Solve'], ['play', 'Play'], ['games', 'Games'], ['recipes', 'Recipes'], ['words', 'Words'], ['badges', 'Badges']];
function Page({ name, arg }: { name: string; arg: string }): ReactNode {
  switch (name) {
    case 'start': return <Start />;
    case 'learn': { const n = parseInt(arg); return <Learn key={arg} n={n >= 1 && n <= 8 ? n - 1 : null} />; }
    case 'cube': return <Setup />;
    case 'solve': return <Solve />;
    case 'play': return <Play />;
    case 'games': return <Games key={arg} id={arg || null} />;
    case 'recipes': return <Recipes />;
    case 'words': return <Words />;
    case 'badges': return <Badges />;
    default: return <Home />;
  }
}
const read = () => location.hash.slice(1);
function App() {
  const save = useSave(), [hash, setHash] = useState(read), [name, arg = ''] = hash.split('-');
  useEffect(() => { const f = () => { hush(); setHash(read()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { const a = document.querySelector<HTMLElement>('nav [aria-current]'), n = a?.parentElement; if (a && n) n.scrollLeft = a.offsetLeft - n.offsetLeft - 40; }, [name]);
  const [base] = useState(() => document.documentElement.dataset.theme ?? '');
  useEffect(() => { const t = save.theme || base; if (t) document.documentElement.dataset.theme = t; }, [save.theme]);
  const dark = save.theme ? save.theme === 'dark' : base ? base === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="bg-deep"><div className="wrap flex flex-wrap items-center gap-x-2 sm:gap-x-4 gap-y-1 py-2">
        <a href="#home" className="text-[23px] sm:text-[27px] font-extrabold no-underline leading-none mr-auto lg:mr-4">CubeBuddy</a>
        <div className="flex items-center gap-1.5 sm:gap-2 lg:order-3 [&_.btn]:!px-2.5 sm:[&_.btn]:!px-4"><a href="#badges" className="no-underline" aria-label={`${save.stars} stars`}><Stars n={save.stars} /></a>
          {canSpeak() && <button className={'btn sm ' + (save.voice ? 'on' : '')} aria-pressed={save.voice} onClick={() => { const v = !save.voice; setSave({ voice: v }); if (v) speak('Hello! I will read to you.', true); else hush(); }}>Voice</button>}
          <button className="btn sm" onClick={() => setSave({ theme: dark ? 'light' : 'dark' })}>{dark ? 'Day' : 'Night'}</button></div>
        <nav className="scrollx lg:grow gap-1 w-full lg:w-auto lg:order-2 -mx-1" aria-label="Main">{NAV.map(([h, t]) => <a key={h} href={'#' + h} aria-current={name === h ? 'page' : undefined} className={'no-underline font-bold px-3 min-h-[44px] flex items-center rounded-xl ' + (name === h ? 'bg-card' : '')}>{t}</a>)}</nav>
      </div></header>
      <main className="grow"><Page name={name} arg={arg} /></main>
      <Confetti />
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
