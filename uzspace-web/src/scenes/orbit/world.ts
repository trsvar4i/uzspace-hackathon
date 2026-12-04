import * as THREE from 'three';
import { feature, mesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Geometry } from 'geojson';
import world50 from 'world-atlas/countries-50m.json';
import { CITIES, REGION } from './geo';

// Natural Earth через пакет world-atlas (общественное достояние): реальные континенты и границы стран.
const topo = world50 as unknown as Topology;
const countries = topo.objects.countries as GeometryCollection;
const land = feature(topo, topo.objects.land as GeometryCollection) as unknown as FeatureCollection | Feature;
const countryFeatures = (feature(topo, countries) as unknown as FeatureCollection<Polygon | MultiPolygon, { name: string }>).features;
const borders = mesh(topo, countries, (a, b) => a !== b);

type Proj = (lon: number, lat: number) => [number, number];

function tracePolygons(ctx: CanvasRenderingContext2D, g: Geometry, p: Proj) {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : g.type === 'GeometryCollection' ? [] : [];
  for (const poly of polys) for (const ring of poly) {
    ring.forEach(([lon, lat], i) => { const [x, y] = p(lon, lat); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.closePath();
  }
}
const geomsOf = (f: FeatureCollection | Feature): Geometry[] => ('features' in f ? f.features.map((x) => x.geometry) : [f.geometry]);
const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, ctx: c.getContext('2d')! }; };
const texture = (c: HTMLCanvasElement, srgb: boolean) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};

/** Мировая маска для шейдера Земли: R — суша, G — границы стран. */
export function makeWorldTexture(): THREE.CanvasTexture {
  const W = 4096, H = 2048, { c, ctx } = mk(W, H);
  const p: Proj = (lon, lat) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ff0000';
  ctx.beginPath(); for (const g of geomsOf(land)) tracePolygons(ctx, g, p); ctx.fill('evenodd');
  ctx.strokeStyle = '#00ff00'; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const line of borders.type === 'MultiLineString' ? borders.coordinates : []) line.forEach(([lon, lat], i) => { const [x, y] = p(lon, lat); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
  return texture(c, false);
}

const LABELS: { text: string; lat: number; lon: number; size: number; spacing: number; alpha: number }[] = [
  { text: 'УЗБЕКИСТАН', lat: 41.9, lon: 63.9, size: 104, spacing: 22, alpha: 0.7 },
  { text: 'КАЗАХСТАН', lat: 46.2, lon: 66.0, size: 84, spacing: 26, alpha: 0.34 },
  { text: 'ТУРКМЕНИСТАН', lat: 38.9, lon: 58.4, size: 64, spacing: 18, alpha: 0.34 },
  { text: 'КЫРГЫЗСТАН', lat: 41.6, lon: 75.1, size: 58, spacing: 14, alpha: 0.34 },
  { text: 'ТАДЖИКИСТАН', lat: 38.7, lon: 71.2, size: 58, spacing: 14, alpha: 0.34 },
  { text: 'АФГАНИСТАН', lat: 35.9, lon: 66.0, size: 64, spacing: 18, alpha: 0.34 },
  { text: 'ИРАН', lat: 35.5, lon: 56.6, size: 60, spacing: 22, alpha: 0.3 },
  { text: 'КАСПИЙСКОЕ МОРЕ', lat: 41.4, lon: 52.3, size: 0, spacing: 0, alpha: 0 },
];

/** Подробная карта региона: настоящие границы, береговые линии, города и подписи. */
export function makeRegionTexture(): THREE.CanvasTexture {
  const W = 3072, H = Math.round((W * (REGION.latN - REGION.latS)) / (REGION.lonE - REGION.lonW)), { c, ctx } = mk(W, H);
  const p: Proj = (lon, lat) => [((lon - REGION.lonW) / (REGION.lonE - REGION.lonW)) * W, ((REGION.latN - lat) / (REGION.latN - REGION.latS)) * H];
  const spacing = (px: number) => { (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`; };

  // Вода и суша берутся из шейдера Земли под фрагментом: здесь только карто­графический слой поверх, без сплошной заливки.
  // Лёгкое затемнение суши повышает контраст подписей
  ctx.fillStyle = 'rgba(8, 20, 28, 0.38)';
  ctx.beginPath(); for (const g of geomsOf(land)) tracePolygons(ctx, g, p); ctx.fill('evenodd');
  // Соседи светлее, чтобы читались отдельно
  const tints: Record<string, string> = { Kazakhstan: 'rgba(124,196,250,0.05)', Turkmenistan: 'rgba(255,255,255,0.06)', Kyrgyzstan: 'rgba(255,255,255,0.075)', Tajikistan: 'rgba(124,196,250,0.07)', Afghanistan: 'rgba(255,255,255,0.045)', Iran: 'rgba(255,255,255,0.035)', China: 'rgba(255,255,255,0.04)' };
  for (const f of countryFeatures) {
    const t = tints[f.properties.name]; if (!t) continue;
    ctx.fillStyle = t; ctx.beginPath(); tracePolygons(ctx, f.geometry, p); ctx.fill('evenodd');
  }
  // Береговая линия
  ctx.strokeStyle = 'rgba(160, 215, 255, 0.5)'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath(); for (const g of geomsOf(land)) tracePolygons(ctx, g, p); ctx.stroke();
  // Границы
  ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 4;
  ctx.beginPath();
  for (const line of borders.type === 'MultiLineString' ? borders.coordinates : []) line.forEach(([lon, lat], i) => { const [x, y] = p(lon, lat); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();

  // Узбекистан: заливка и светящийся контур
  const uz = countryFeatures.find((f) => f.properties.name === 'Uzbekistan');
  if (uz) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(124,196,250,0.34)'); g.addColorStop(0.6, 'rgba(56,163,219,0.24)'); g.addColorStop(1, 'rgba(186,230,253,0.18)');
    ctx.fillStyle = g; ctx.beginPath(); tracePolygons(ctx, uz.geometry, p); ctx.fill('evenodd');
    ctx.save(); ctx.shadowColor = 'rgba(124,196,250,0.95)'; ctx.shadowBlur = 34; ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
    ctx.beginPath(); tracePolygons(ctx, uz.geometry, p); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); tracePolygons(ctx, uz.geometry, p); ctx.stroke();
  }

  // Подписи стран
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of LABELS) {
    if (!l.size) continue;
    const [x, y] = p(l.lon, l.lat);
    ctx.font = `500 ${l.size}px "Onest Variable", sans-serif`; spacing(l.spacing);
    ctx.fillStyle = `rgba(255,255,255,${l.alpha})`; ctx.fillText(l.text, x, y);
  }
  // Города
  spacing(0);
  for (const city of CITIES) {
    const [x, y] = p(city.lon, city.lat);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(124,196,250,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 17, 0, 6.283); ctx.stroke();
    if (city.label) { ctx.textAlign = 'left'; ctx.font = '500 46px "Onest Variable", sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.fillText(city.name, x + 26, y - 2); }
  }
  // Каспий / Арал подписи
  ctx.textAlign = 'center'; ctx.font = 'italic 400 44px "Onest Variable", sans-serif'; ctx.fillStyle = 'rgba(160,210,255,0.55)';
  ctx.fillText('Каспийское море', ...p(51.0 < REGION.lonW ? REGION.lonW + 1.6 : 51.0, 40.6));
  ctx.fillText('Аральское море', ...p(59.6, 45.0));

  // Плавное затухание по краям прямоугольника, чтобы фрагмент растворялся в Земле
  ctx.globalCompositeOperation = 'destination-in';
  const fadeX = ctx.createLinearGradient(0, 0, W, 0);
  fadeX.addColorStop(0, 'rgba(0,0,0,0)'); fadeX.addColorStop(0.08, 'rgba(0,0,0,1)'); fadeX.addColorStop(0.92, 'rgba(0,0,0,1)'); fadeX.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fadeX; ctx.fillRect(0, 0, W, H);
  const fadeY = ctx.createLinearGradient(0, 0, 0, H);
  fadeY.addColorStop(0, 'rgba(0,0,0,0)'); fadeY.addColorStop(0.1, 'rgba(0,0,0,1)'); fadeY.addColorStop(0.9, 'rgba(0,0,0,1)'); fadeY.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fadeY; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';

  return texture(c, true);
}
