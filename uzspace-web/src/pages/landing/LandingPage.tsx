import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';
import { useWorkspace } from '@/features/workspace/store';
import { SettingsMenu } from '@/features/quality-switch/SettingsMenu';
import { hasWebGL } from '@/shared/hooks/useWebGL';
import { Badge } from '@/shared/ui/Badge';
import { Logo } from '@/shared/ui/Logo';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { createCtl } from '@/scenes/orbit/ctl';
import { HeroFallback } from './HeroFallback';
import { LiveCompare } from './LiveCompare';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { CauseIcon, CompareIcon, NormIcon, PriorityIcon, RecoveryIcon, ZoneIcon } from './FeatureIcons';

gsap.registerPlugin(ScrollTrigger, useGSAP);
const OrbitScene = lazy(() => import('@/scenes/orbit/OrbitScene'));
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const cards = [
  { Icon: CompareIcon, to: '/workspace?from=2025-06-10&to=2025-08-05&run=1', title: 'Два снимка на одном месте', text: 'Шторка «До / После» и режим мигания показывают, что изменилось, без ручного сопоставления.' },
  { Icon: ZoneIcon, to: '/workspace?from=2025-06-10&to=2025-08-05&run=1', title: 'Участок для проверки', text: 'Среднее по территории скрывает локальные проблемы. UZSPACE выделяет участок и называет число, на которое он просел.' },
  { Icon: NormIcon, to: '/plots?plot=plot-6&tab=norm', title: 'Своя норма у каждого участка', text: 'Скудное, но здоровое для своей почвы пастбище не попадает в «плохие», а тихая деградация густого участка не остаётся незамеченной.' },
  { Icon: CauseIcon, to: '/plots?plot=plot-1&tab=cause', title: 'Засуха или человек', text: 'Вывод с доказательствами: погода, соседи, резкость спада, граница участка, нагрузка выпаса. С уровнем уверенности.' },
  { Icon: RecoveryIcon, to: '/plots?plot=plot-5&tab=recovery', title: 'Сработала ли мера', text: 'Сравнение с участками без мер отделяет эффект восстановления от погоды: получилось, частично или нет.' },
  { Icon: PriorityIcon, to: '/plots', title: 'Куда направить деньги', text: 'Очередь участков и бюджет: вкладываем туда, где вложение вернётся, и не тратим деньги на засуху.' },
];

export default function LandingPage() {
  usePageTitle();
  const nav = useNavigate();
  const quality = useWorkspace((s) => s.quality);
  const root = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const ctl = useMemo(createCtl, []);
  const [lowFps, setLowFps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const noMotion = typeof window !== 'undefined' && reduced();
  const use3d = quality !== '2d' && hasWebGL() && !noMotion && !(quality === 'auto' && lowFps);


  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Единый вход: заголовок, текст, секторы и кнопка появляются друг за другом
      gsap.from('[data-intro]', { opacity: 0, y: 22, duration: 0.8, ease: 'power3.out', stagger: 0.09, delay: 0.15 });
      // Прокрутка первого экрана ведёт камеру к карте и убирает текст
      ScrollTrigger.create({ trigger: wrap.current, start: 'top top', end: 'bottom bottom', scrub: 0.7, onUpdate: (self) => { ctl.scroll = self.progress; } });
      gsap.to(hero.current, { opacity: 0, y: -70, ease: 'none', scrollTrigger: { trigger: wrap.current, start: 'top top', end: '32% top', scrub: true } });
      gsap.from('[data-card]', { opacity: 0, y: 36, duration: 0.7, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '[data-cards]', start: 'top 82%' } });
      gsap.from('[data-demo]', { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out', stagger: 0.14, scrollTrigger: { trigger: '[data-demo-wrap]', start: 'top 78%' } });
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [use3d] });

  const start = () => {
    if (busy) return;
    setBusy(true);
    if (reduced()) { nav('/workspace'); return; }
    const tl = gsap.timeline({ onComplete: () => nav('/workspace') });
    if (use3d) {
      // Луч вспыхивает на цели, затем камера подлетает к ней
      tl.fromTo(ctl, { scanPulse: 0 }, { scanPulse: 1, duration: 0.45, ease: 'power2.out' });
      tl.to(ctl, { scanPulse: 0, duration: 0.5 }, '>');
      tl.to(ctl, { dive: 1, duration: 1.8, ease: 'power2.inOut' }, '-=0.5');
      tl.to(veil.current, { opacity: 1, duration: 0.55, ease: 'power2.in' }, '-=0.6');
    } else {
      tl.to(veil.current, { opacity: 1, duration: 0.35 });
    }
  };

  const setLabel = (el: HTMLDivElement | null) => { ctl.labels.tashkent = el; };

  return (
    <div ref={root} className="bg-[#04070d] text-[#f1f5f9]">
      <div ref={wrap} className="relative h-[185vh]">
        <div className="sticky top-0 h-dvh overflow-hidden">
          {/* Сцена */}
          <div className="absolute inset-0">
            {use3d ? (
              <ErrorBoundary fallback={() => <HeroFallback animated />}>
                <Suspense fallback={<HeroFallback animated />}>
                  <OrbitScene ctl={ctl} onLowFps={() => setLowFps(true)} onReady={() => setSceneReady(true)} />
                </Suspense>
              </ErrorBoundary>
            ) : <HeroFallback animated={!noMotion} />}
          </div>
          <div aria-hidden className="orbital-grid pointer-events-none absolute inset-0" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[min(70%,820px)] bg-gradient-to-r from-[#04070d]/85 via-[#04070d]/40 to-transparent max-md:hidden" aria-hidden />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-[#04070d]/90 via-[#04070d]/55 to-transparent md:hidden" aria-hidden />

          {/* Подписи маяков (позиции обновляет сцена) */}
          {use3d && (
            <div ref={setLabel} aria-hidden className="pointer-events-none absolute top-0 left-0 z-10 whitespace-nowrap rounded-sm bg-[#04070d]/70 px-2.5 py-1 opacity-0">
              <span className="block text-[13px] font-semibold text-white">Ташкент</span>
              <span className="block text-[11px] text-slate-300">демонстрационная территория</span>
            </div>
          )}

          {/* Шапка */}
          <header data-intro className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 md:px-10">
            <Logo />
            <div className="ml-auto flex items-center gap-4 text-sm text-slate-300">
              <Badge tone="demo">Демонстрационные данные</Badge>
              <Link to="/about" className="whitespace-nowrap hover:text-white max-sm:hidden">О проекте</Link>
              <SettingsMenu />
            </div>
          </header>

          {/* Текст первого экрана */}
          <main id="main" ref={hero} className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col px-5 pt-24 md:px-10 lg:pt-28">
            <div className="max-w-xl space-y-5 sm:space-y-6">
              <h1 data-intro className="text-[clamp(2.2rem,5.2vw,4.1rem)] leading-[1.06] font-semibold tracking-[-0.03em]">Спутниковый контроль растительности по участкам</h1>
              <p data-intro className="max-w-lg text-base leading-relaxed text-slate-300 lg:text-lg">Сравните снимки территории за две даты. UZSPACE покажет, где индекс упал, даже если в среднем он вырос.</p>
              <div data-intro className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
                <button onClick={start} disabled={busy} className="group inline-flex cursor-pointer items-center gap-3 rounded-xl bg-white px-8 py-3.5 text-sm font-semibold text-[#04070d] transition-[background-color,transform] duration-150 hover:bg-slate-100 active:scale-[0.97] disabled:opacity-70 sm:px-9 sm:text-base">
                  <span aria-hidden className="size-2 rounded-full bg-[#dc2626] transition-transform duration-200 group-hover:scale-125" />
                  Открыть рабочий экран
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <span aria-live="polite" className="text-xs text-slate-400">{use3d ? 'Перетащите спутник — луч следит за территорией' : 'Демонстрационная территория — окрестности Ташкента'}</span>
              </div>
            </div>
          </main>

          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-5 z-10 text-center text-xs text-slate-500">Прокрутите вниз</div>
          {use3d && !sceneReady && <div aria-hidden className="pointer-events-none absolute inset-0 z-0 bg-[#04070d]" />}
          <div ref={veil} aria-hidden className="pointer-events-none absolute inset-0 z-30 bg-[#0d130f] opacity-0" />
        </div>
      </div>

      {/* Живой пример */}
      <section className="relative z-20 border-t border-white/10 bg-[#04070d] py-20 sm:py-28">
        <div data-demo-wrap className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:px-10 lg:grid-cols-[1fr_minmax(0,min(52vh,500px))] lg:gap-20">
          <div>
            <h2 data-demo className="max-w-[16ch] text-[clamp(1.9rem,4vw,3rem)] leading-[1.08] font-semibold tracking-[-0.03em]">Среднее растёт. Один участок — нет.</h2>
            <p data-demo className="mt-5 max-w-[46ch] text-lg leading-relaxed text-slate-300">Общий показатель по территории легко скрывает локальную проблему. Поэтому на карте участок выделен отдельно, а в выводе названо число, на которое он просел.</p>
            <Link data-demo to="/about" className="mt-6 inline-block text-slate-300 underline decoration-white/25 underline-offset-4 transition-colors duration-150 hover:text-white">Как читать результат</Link>
          </div>
          <div data-demo><LiveCompare /></div>
        </div>
      </section>

      {/* Что покажет продукт */}
      <section id="features" className="relative z-20 border-t border-white/10 bg-[#04070d] py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 md:px-10">
          <h2 className="max-w-[24ch] text-[clamp(1.6rem,3vw,2.3rem)] leading-tight font-semibold tracking-[-0.02em]">От «где изменилось» до «куда вложить деньги»</h2>
          <div data-cards className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ Icon, to, title, text }) => (
              <Link data-card key={title} to={to} className="group block rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors duration-200 hover:border-[#7cc4fa]/40">
                <Icon />
                <h3 className="mt-5 flex items-center gap-2 text-base font-semibold">{title}<ArrowRight aria-hidden className="size-4 -translate-x-1 text-slate-400 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100" /></h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative z-20 border-t border-white/10 bg-[#03060a] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 text-xs text-slate-400 sm:flex-row md:px-10">
          <div className="flex items-center gap-3"><Logo className="text-white" markClassName="size-6" /><span>прототип, все данные демонстрационные</span></div>
          <div className="text-slate-400">Демонстрационная территория: окрестности Ташкента</div>
        </div>
      </footer>
    </div>
  );
}
