import type { Plot, PlotsDataset } from '../model';
import { CFG, weatherEffect } from './config';
import { clip, mean, median } from './math';
import { yearStatus } from './signature';

export type Cause = 'drought' | 'human' | 'mixed' | 'none';
export type Confidence = 'low' | 'medium' | 'high';
export type Supports = 'drought' | 'human' | 'neutral';

export interface Evidence { id: string; label: string; detail: string; supports: Supports; strength: number }
export interface Attribution {
  cause: Cause;
  confidence: Confidence;
  scores: { drought: number; human: number };
  evidence: Evidence[];
  anomaly: number;
  significant: boolean;
}

const fmt = (n: number, d = 2) => n.toFixed(d).replace('.', ',').replace('-', '−');
const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Вклад признака: d — в пользу засухи, h — в пользу человека (оба 0..1, в сумме 1). */
interface Contribution { id: string; label: string; weight: number; h: number; detail: string }

/**
 * Вероятная причина снижения: сравниваем две гипотезы, каждый признак даёт доказательство «за» одну из них.
 * Это правила для демонстрации; на реальных данных веса калибруются (PLAN_4_IDEI.md, раздел 4).
 */
export function attribute(ds: PlotsDataset, plot: Plot, year: number): Attribution | null {
  const st = yearStatus(plot, year, ds.plots);
  if (!st) return null;
  const W = CFG.attribution.weights, A = CFG.attribution;
  const significant = st.anomaly <= -A.minDrop || st.belowDates >= 2;
  const drop = -st.anomaly;
  const items: Contribution[] = [];

  // 1. Погода: какая доля снижения объясняется осадками и жарой
  const w = ds.weather.find((x) => x.year === year);
  if (w && drop > 0) {
    // Относительно типичной погоды в годах, по которым построена норма (иначе средний год считался бы «засухой»)
    const typical = mean(ds.weather.filter((x) => st.signature.years.includes(x.year)).map((x) => weatherEffect(x.precipIndex, x.tempAnomaly)));
    const expected = Math.max(0, -(weatherEffect(w.precipIndex, w.tempAnomaly) - (Number.isFinite(typical) ? typical : 0)) * st.summerNorm);
    const share = clip(expected / drop);
    items.push({ id: 'weather', label: 'Погода года', weight: W.weather, h: 1 - share,
      detail: `Осадки ${w.precipIndex > 0 ? '+' : '−'}${Math.abs(w.precipIndex)}% от нормы, жара ${w.tempAnomaly > 0 ? '+' : '−'}${fmt(Math.abs(w.tempAnomaly), 1)} °C: погода объясняет около ${pct(share)} снижения.` });
  }

  // 2. Синхронность: снизились ли соседние участки
  const others = ds.plots.filter((p) => p.id !== plot.id).map((p) => yearStatus(p, year, ds.plots)).filter((s): s is NonNullable<typeof s> => !!s);
  if (others.length) {
    const sync = others.filter((o) => o.anomaly <= -A.syncDrop).length / others.length;
    items.push({ id: 'sync', label: 'Снизились ли соседи', weight: W.sync, h: 1 - sync,
      detail: `Ниже своей нормы ${Math.round(sync * others.length)} из ${others.length} других участков (${pct(sync)}).` });

    // 3. Локальность: насколько этот участок хуже медианы остальных
    const diff = median(others.map((o) => o.anomaly)) - st.anomaly;
    items.push({ id: 'local', label: 'Участок хуже остальных', weight: W.local, h: clip(diff / A.localScale),
      detail: `Отклонение от нормы ${fmt(st.anomaly)} против ${fmt(median(others.map((o) => o.anomaly)))} у остальных (медиана).` });
  }

  // 4. Резкость: самый резкий спад между датами сверх обычного сезона
  const { observed } = st, norm = st.signature.norm;
  let step = 0;
  for (let d = 1; d < observed.length; d++) step = Math.max(step, -((observed[d] - observed[d - 1]) - (norm[d] - norm[d - 1])));
  items.push({ id: 'abrupt', label: 'Резкость снижения', weight: W.abrupt, h: clip(step / A.abruptScale),
    detail: step > 0.05 ? `Между соседними датами индекс упал на ${fmt(step)} сильнее обычного: резкий спад.` : 'Снижение плавное, без резких спадов сверх обычного сезона.' });

  // 5. Граница участка: только для последнего сезона (контраст считается по свежим снимкам)
  if (year === Math.max(...ds.years)) {
    items.push({ id: 'boundary', label: 'Граница участка', weight: W.boundary, h: clip(plot.contrast / A.boundaryScale),
      detail: plot.contrast > 0.05 ? `Снаружи участка индекс растёт, внутри падает (разрыв ${fmt(plot.contrast)}): изменение совпадает с границей.` : 'Изменение не совпадает с границей участка.' });
  }

  // 6. Выпас: изменение нагрузки относительно прошлых лет
  const graz = plot.grazing.find((g) => g.year === year)?.value;
  const prev = plot.grazing.filter((g) => g.year < year).slice(-3).map((g) => g.value);
  if (graz !== undefined && prev.length) {
    const change = graz - mean(prev);
    items.push({ id: 'grazing', label: 'Нагрузка выпаса', weight: W.grazing, h: change > 0 ? clip(change / A.grazingScale) : 0,
      detail: change > 0.05 ? `Нагрузка выросла с ${fmt(mean(prev))} до ${fmt(graz)} (шкала 0–1).` : `Нагрузка выпаса не менялась (${fmt(graz)}).` });
  }

  const total = items.reduce((s, i) => s + i.weight, 0) || 1;
  const human = items.reduce((s, i) => s + (i.weight * i.h) / total, 0);
  const drought = items.reduce((s, i) => s + (i.weight * (1 - i.h)) / total, 0);
  const margin = Math.abs(human - drought);

  const evidence: Evidence[] = items.map((i) => {
    const m = Math.abs(i.h - 0.5) * 2;
    return { id: i.id, label: i.label, detail: i.detail, supports: m < 0.25 ? 'neutral' : i.h > 0.5 ? 'human' : 'drought', strength: +m.toFixed(2) };
  });

  const cause: Cause = !significant ? 'none' : margin < A.mixedMargin ? 'mixed' : human > drought ? 'human' : 'drought';
  const confidence: Confidence = cause === 'none' ? 'high' : margin >= A.high ? 'high' : margin >= A.medium ? 'medium' : 'low';
  return { cause, confidence, scores: { drought: +drought.toFixed(2), human: +human.toFixed(2) }, evidence, anomaly: st.anomaly, significant };
}
