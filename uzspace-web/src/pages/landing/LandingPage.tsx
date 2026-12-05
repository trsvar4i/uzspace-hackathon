import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { Link, useNavigate } from 'react-router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';
import { SettingsMenu } from '@/features/quality-switch/SettingsMenu';
import { hasWebGL } from '@/shared/hooks/useWebGL';
import { Badge } from '@/shared/ui/Badge';
import { Logo } from '@/shared/ui/Logo';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { createCtl } from '@/scenes/orbit/ctl';
import { LiveCompare } from './LiveCompare';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { CauseIcon, CompareIcon, NormIcon, PriorityIcon, RecoveryIcon, ZoneIcon } from './FeatureIcons';
import { Eyebrow, HudFrame } from './Cosmos';
import { useT } from '@/shared/i18n';

gsap.registerPlugin(ScrollTrigger, useGSAP);
// Чанк сцены начинает грузиться сразу при открытии страницы, а не после первого рендера.
const orbitChunk = typeof window !== 'undefined' && hasWebGL() ? import('@/scenes/orbit/OrbitScene') : null;
const OrbitScene = lazy(() => orbitChunk ?? import('@/scenes/orbit/OrbitScene'));
/** Когда страница простаивает, подгружаем рабочую область: переход по кнопке становится мгновенным. */
const prefetchWorkspace = () => {
  void import('@/pages/workspace/WorkspacePage');
  void import('@/widgets/map-view/MapView');
  for (const d of ['2025-06-10', '2025-08-05']) new Image().src = `/demo/ndvi-${d}.webp`;
};
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const steps = [1, 2, 3, 4].map((i) => ({ n: `0${i}`, title: `landing.st${i}`, text: `landing.st${i}Text` }));

const cards = [
  { Icon: CompareIcon, to: '/workspace?from=2025-06-10&to=2025-08-05&run=1', k: 'landing.m1' },
  { Icon: ZoneIcon, to: '/workspace?from=2025-06-10&to=2025-08-05&run=1', k: 'landing.m2' },
  { Icon: NormIcon, to: '/plots?plot=plot-6&tab=norm', k: 'landing.m3' },
  { Icon: CauseIcon, to: '/plots?plot=plot-1&tab=cause', k: 'landing.m4' },
  { Icon: RecoveryIcon, to: '/plots?plot=plot-5&tab=recovery', k: 'landing.m5' },
  { Icon: PriorityIcon, to: '/plots', k: 'landing.m6' },
];

export default function LandingPage() {
  usePageTitle();
  const { t, locale } = useT();
  const nav = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const ctl = useMemo(createCtl, []);
  const [busy, setBusy] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const use3d = hasWebGL();


  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Единый вход: заголовок, текст, секторы и кнопка появляются друг за другом
      gsap.from('[data-intro]', { opacity: 0, y: 22, duration: 0.8, ease: 'power3.out', stagger: 0.09, delay: 0.15 });
      // Прокрутка первого экрана ведёт камеру к карте и убирает текст
      ScrollTrigger.create({ trigger: wrap.current, start: 'top top', end: 'bottom bottom', scrub: 0.7, onUpdate: (self) => { ctl.scroll = self.progress; } });
      gsap.to(hero.current, { opacity: 0, y: -70, ease: 'none', scrollTrigger: { trigger: wrap.current, start: 'top top', end: '32% top', scrub: true } });
      gsap.from('[data-card]', { opacity: 0, y: 36, duration: 0.7, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '[data-cards]', start: 'top 82%' } });
      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        gsap.to(el, { y: () => parseFloat(el.dataset.parallax ?? '0') * 3, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      gsap.from('[data-step]', { opacity: 0, y: 28, duration: 0.7, ease: 'power3.out', stagger: 0.14, scrollTrigger: { trigger: '[data-steps]', start: 'top 82%' } });
      gsap.from('[data-step-line]', { scaleX: 0, transformOrigin: 'left center', duration: 1.4, ease: 'power2.out', scrollTrigger: { trigger: '[data-steps]', start: 'top 82%' } });
      gsap.from('[data-cta]', { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '[data-cta-wrap]', start: 'top 80%' } });
      gsap.from('[data-demo]', { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out', stagger: 0.14, scrollTrigger: { trigger: '[data-demo-wrap]', start: 'top 78%' } });
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [use3d] });

  // Плавная прокрутка (Lenis) в связке с ScrollTrigger: без рывков на колесе и трекпаде
  useEffect(() => {
    if (reduced()) return;
    const lenis = new Lenis({ lerp: 0.12 });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); };
  }, []);
  useEffect(() => {
    if (!sceneReady && use3d) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const id = idle(prefetchWorkspace);
    return () => { window.cancelIdleCallback?.(id as number); };
  }, [sceneReady, use3d]);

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

  ctl.onSelect = start;
  const setLabel = (el: HTMLDivElement | null) => { ctl.labels.tashkent = el; };

  return (
    <div ref={root} className="bg-[#1C3334] text-[#f1f5f9]">
      <div ref={wrap} className="relative h-[185vh]">
        <div className="sticky top-0 h-dvh overflow-hidden">
          {/* Сцена */}
          <div className="absolute inset-0">
            {use3d ? (
              <ErrorBoundary fallback={() => null}>
                <Suspense fallback={null}>
                  <OrbitScene key={locale} ctl={ctl} lite={false} onReady={() => setSceneReady(true)} />
                </Suspense>
              </ErrorBoundary>
            ) : null}
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[min(70%,820px)] bg-gradient-to-r from-[#1C3334]/85 via-[#1C3334]/40 to-transparent max-md:hidden" aria-hidden />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-[#1C3334]/90 via-[#1C3334]/55 to-transparent md:hidden" aria-hidden />

          {/* Подписи маяков (позиции обновляет сцена) */}
          {use3d && (
            <div ref={setLabel} aria-hidden className="pointer-events-none absolute top-0 left-0 z-10 whitespace-nowrap rounded-sm bg-[#1C3334]/70 px-2.5 py-1 opacity-0">
              <span className="block text-[13px] font-semibold text-white">{t('landing.targetName')}</span>
              <span className="block text-[11px] text-fg-2">{t('landing.targetSub')}</span>
            </div>
          )}

          {/* Шапка */}
          <header data-intro className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 md:px-10">
            <Logo />
            <div className="ml-auto flex items-center gap-4 text-sm text-fg-2">
              <Badge tone="demo">{t('common.demoData')}</Badge>
              <Link to="/about" className="whitespace-nowrap hover:text-white max-sm:hidden">{t('common.navAbout')}</Link>
              <SettingsMenu />
            </div>
          </header>

          {/* Текст первого экрана */}
          <main id="main" ref={hero} className="pointer-events-none relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col px-5 pt-24 md:px-10 lg:pt-28">
            <div className="pointer-events-auto max-w-xl space-y-5 sm:space-y-6">
              <h1 data-intro className="text-[clamp(2.2rem,5.2vw,4.1rem)] leading-[1.06] font-semibold tracking-[-0.03em]">{t('landing.h1')}</h1>
              <p data-intro className="max-w-lg text-base leading-relaxed text-fg-2 lg:text-lg">{t('landing.lead')}</p>
              <div data-intro className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
                <button onClick={start} disabled={busy} className="group inline-flex cursor-pointer items-center gap-3 rounded-md bg-accent px-8 py-3.5 text-sm font-semibold text-bg-1 transition-[background-color,transform] duration-150 hover:bg-accent-lt active:scale-[0.97] disabled:opacity-70 sm:px-9 sm:text-base">
                  <span aria-hidden className="size-2 rounded-full bg-[#1C3334] transition-transform duration-200 group-hover:scale-125" />
                  {t('landing.cta')}
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <span aria-live="polite" className="text-xs text-fg-3">{use3d ? t('landing.hintDrag') : t('landing.hintStatic')}</span>
              </div>
            </div>
          </main>

          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-5 z-10 text-center text-xs text-slate-500">{t('landing.scrollDown')}</div>
          {use3d && (
            <div aria-hidden className={`pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0f1c1d] transition-opacity duration-700 ${sceneReady ? 'opacity-0' : 'opacity-100'}`}>
              <div className="absolute -bottom-[42%] left-1/2 aspect-square w-[130%] -translate-x-1/2 rounded-full bg-[#1c3334] shadow-[0_0_0_1px_rgb(111_179_176/0.35),0_-18px_60px_rgb(111_179_176/0.18)]" />
            </div>
          )}
          <div ref={veil} aria-hidden className="pointer-events-none absolute inset-0 z-30 bg-[#2F4454] opacity-0" />
        </div>
      </div>

      <div className="relative">
        

        {/* Живой пример: светлее первого экрана, отдельная полоса */}
        <section className="relative z-10 bg-bg-0 py-20 sm:py-28">
          <div data-demo-wrap className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:px-10 lg:grid-cols-[1fr_minmax(0,min(52vh,520px))] lg:gap-20">
            <div>
              <div data-demo><Eyebrow n="01">{t('landing.s1')}</Eyebrow></div>
              <h2 data-demo className="max-w-[16ch] text-[clamp(1.9rem,4vw,3rem)] leading-[1.08] font-semibold tracking-[-0.03em]">{t('landing.s1Title')}</h2>
              <p data-demo className="mt-5 max-w-[46ch] text-lg leading-relaxed text-fg-1/85">{t('landing.s1Text')}</p>
              <Link data-demo to="/about" className="mt-6 inline-flex items-center gap-2 text-accent-lt underline decoration-accent/40 underline-offset-4 transition-colors duration-150 hover:text-white">{t('landing.s1Link')} <ArrowRight aria-hidden className="size-4" /></Link>
            </div>
            <div data-demo className="relative">
              <HudFrame label={t('landing.frameLabel')} meta={t('landing.frameMeta')} className="relative bg-bg-1 shadow-float"><LiveCompare /></HudFrame>
            </div>
          </div>
        </section>

        {/* Как это работает: бордовая полоса, вертикальный ход с крупными номерами */}
        <section className="relative z-10 bg-deep py-20 sm:py-28">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 md:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <Eyebrow n="02">{t('landing.s2')}</Eyebrow>
              <h2 className="max-w-[18ch] text-[clamp(1.8rem,3.4vw,2.7rem)] leading-[1.1] font-semibold tracking-[-0.02em]">{t('landing.s2Title')}</h2>
            </div>
            <ol data-steps className="divide-y divide-white/10">
              {steps.map((st) => (
                <li data-step key={st.n} className="grid grid-cols-[4.5rem_1fr] items-baseline gap-5 py-7 first:pt-0 last:pb-0 sm:grid-cols-[6rem_1fr]">
                  <span className="text-[clamp(2.6rem,6vw,4rem)] leading-none font-semibold tracking-[-0.04em] text-accent">{st.n}</span>
                  <div>
                    <h3 className="text-lg font-semibold">{t(st.title)}</h3>
                    <p className="mt-2 max-w-[44ch] text-sm leading-relaxed text-fg-2">{t(st.text)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Что покажет продукт: мозаика разных по размеру плиток */}
        <section id="features" className="relative z-10 bg-bg-1 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 md:px-10">
            <Eyebrow n="03">{t('landing.s3')}</Eyebrow>
            <h2 className="max-w-[24ch] text-[clamp(1.7rem,3.2vw,2.5rem)] leading-tight font-semibold tracking-[-0.02em]">{t('landing.s3Title')}</h2>
            <div data-cards className="mt-10 grid auto-rows-[minmax(11rem,auto)] gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map(({ Icon, to, k }, i) => {
                const tone = ['bg-teal text-fg-1 hover:bg-teal/90', 'bg-bg-2 hover:bg-bg-2/80', 'bg-deep hover:bg-deep/80', 'bg-bg-2 hover:bg-bg-2/80', 'bg-bg-0 hover:bg-bg-0/80', 'bg-accent text-bg-1 hover:bg-accent-lt'][i];
                const span = ['lg:col-span-2 lg:row-span-2', '', '', 'lg:col-span-2', '', 'lg:col-span-2'][i];
                const big = i === 0;
                const onAccent = i === 5;
                return (
                  <Link data-card key={k} to={to} className={`group flex flex-col justify-between rounded-lg p-6 transition-colors duration-150 ${tone} ${span} ${big ? 'sm:p-8' : ''}`}>
                    <div className="flex items-start justify-between"><span className={big ? 'scale-125 origin-top-left' : ''}><Icon /></span><span aria-hidden className={`text-[11px] tracking-[0.2em] ${onAccent ? 'text-bg-1/70' : 'text-fg-3'}`}>0{i + 1}</span></div>
                    <div className="mt-8">
                      <h3 className={`flex items-center gap-2 font-semibold ${big ? 'text-2xl' : 'text-base'}`}>{t(k)}<ArrowRight aria-hidden className="size-4 -translate-x-1 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100" /></h3>
                      <p className={`mt-2 max-w-[40ch] text-sm leading-relaxed ${onAccent ? 'text-bg-1/80' : big ? 'text-fg-1/85' : 'text-fg-2'}`}>{t(`${k}Text`)}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Финальный призыв: бирюзовая полоса */}
        <section data-cta-wrap className="relative z-10 overflow-hidden bg-teal py-24 sm:py-32">
          <div className="relative z-10 mx-auto max-w-3xl px-5 text-center">
            <div data-cta className="flex justify-center"><Eyebrow n="04" className="text-fg-1">{t('landing.s4')}</Eyebrow></div>
            <h2 data-cta className="text-[clamp(1.9rem,4.4vw,3.2rem)] leading-[1.08] font-semibold tracking-[-0.03em]">{t('landing.s4Title')}</h2>
            <p data-cta className="mx-auto mt-5 max-w-[48ch] text-lg leading-relaxed text-fg-1/90">{t('landing.s4Text')}</p>
            <div data-cta className="mt-8">
              <Link to="/workspace?from=2025-06-10&to=2025-08-05&run=1" className="group inline-flex items-center gap-3 rounded-md bg-bg-1 px-8 py-3.5 text-base font-semibold text-fg-1 transition-[background-color,transform] duration-150 hover:bg-deep active:scale-[0.97]">
                {t('landing.cta')} <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </section>

        <footer className="relative z-10 bg-bg-1 py-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 text-xs text-fg-3 sm:flex-row md:px-10">
            <div className="flex items-center gap-3"><Logo className="text-white" markClassName="size-6" /><span>{t('landing.footerNote')}</span></div>
            <div className="text-fg-3">{t('landing.footerArea')}</div>
          </div>
        </footer>
      </div>
    </div>
  );
}
