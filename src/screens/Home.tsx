import { getSave, useSave } from '../lib/store';
import { Cubby, Row, Stars, Bar } from '../ui/bits';
import { MiniCube } from '../ui/pictures';
import { run, parse, SOLVED } from '../cube/model';
import { LessonMap } from './Learn';

const MIXED = run(SOLVED, parse("R U2 F' L D R' B U F2 L'"));
export function Home() {
  const save = useSave(), done = save.lessons.filter(Boolean).length, next = Math.max(0, getSave().lessons.findIndex((d) => !d));
  return (
    <>
      <section className="overflow-hidden relative">
        <div className="wrap grid sm:grid-cols-[1.1fr_1fr] gap-6 items-center pt-8 pb-20">
          <div className="grid gap-4"><h1 className="!text-[clamp(38px,6.6vw,66px)]">You can solve this cube!</h1><p className="text-[21px] max-w-[34ch]">I am Cubby. I will show you how, one little turn at a time.</p>
            <Row><a className="btn go !min-h-[60px] !text-[22px] !px-7" href={save.schemeSet ? `#learn-${next + 1}` : '#start'}>{done ? 'Keep learning' : 'Start learning'}</a><a className="btn !min-h-[60px] !text-[20px]" href="#solve">Solve my cube</a></Row></div>
          <div className="relative grid justify-items-center"><div className="w-[min(74vw,330px)]"><Cubby mood="cheer" size="100%" /></div>
            <div className="absolute left-0 bottom-0 w-[24%] rotate-[-9deg]"><MiniCube state={MIXED} size="100%" label="" /></div><div className="absolute right-0 bottom-2 w-[20%] rotate-[8deg]"><MiniCube size="100%" label="" /></div></div>
        </div>
        <svg className="absolute bottom-0 left-0 w-full h-16 -z-0" viewBox="0 0 1200 64" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40Q200-8 420 30T820 26T1200 18V64H0z" fill="var(--deep)" /></svg>
      </section>
      <section className="bg-deep pb-10"><div className="wrap grid gap-5"><Row className="justify-between"><h2>Your path</h2><Stars n={save.stars} /></Row><Bar value={done / 8} /><LessonMap /></div></section>
      <section className="wrap py-9 grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,240px),1fr))' }}>
        {[['#play', 'Free play', 'Turn, mix and race the clock.'], ['#games', 'Games', 'Six games and a new challenge every day.'], ['#recipes', 'Move recipes', 'All seven recipes, in slow motion.'], ['#words', 'Cube words', 'What is an edge? Look it up here.']].map(([h, t, d]) => <a key={h} href={h} className="card no-underline"><h2>{t}</h2><p>{d}</p></a>)}
      </section>
    </>
  );
}
