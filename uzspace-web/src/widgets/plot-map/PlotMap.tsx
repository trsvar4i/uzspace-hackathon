import type { BBox } from '@/entities/territory/model';
import type { Assessment } from '@/entities/plot/analytics';
import { cn } from '@/shared/lib/cn';
import { actionLabel } from '../plot-detail/labels';

interface Props {
  image: string;
  bbox: BBox;
  items: Assessment[];
  fundedIds: Set<string>;
  selectedId: string;
  onSelect: (id: string) => void;
}

/** Карта участков поверх снимка. Цвет — решение: вложить (коралловый), подождать (голубой), норма (без заливки). */
export function PlotMap({ image, bbox, items, fundedIds, selectedId, onSelect }: Props) {
  const [w, s, e, n] = bbox;
  const pt = ([x, y]: number[]) => `${(((x - w) / (e - w)) * 100).toFixed(2)},${(((n - y) / (n - s)) * 100).toFixed(2)}`;
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-bg-1 shadow-float">
      <img src={image} alt="" width={800} height={800} className="absolute inset-0 size-full object-fill opacity-90" draggable={false} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" role="group" aria-label="Карта участков">
        {items.map((a) => {
          const pts = a.plot.geometry.coordinates[0].map(pt).join(' ');
          const sel = a.plot.id === selectedId, funded = fundedIds.has(a.plot.id);
          const fill = a.action === 'invest' ? (funded ? 'rgb(255 107 87 / 0.38)' : 'rgb(255 107 87 / 0.1)') : a.action === 'wait' ? 'rgb(124 196 250 / 0.28)' : 'rgb(255 255 255 / 0.03)';
          const stroke = a.action === 'invest' ? '#ff6b57' : a.action === 'wait' ? '#7cc4fa' : 'rgb(255 255 255 / 0.55)';
          const cx = a.plot.geometry.coordinates[0].reduce((t, p) => t + p[0], 0) / a.plot.geometry.coordinates[0].length, cy = a.plot.geometry.coordinates[0].reduce((t, p) => t + p[1], 0) / a.plot.geometry.coordinates[0].length;
          const [lx, ly] = pt([cx, cy]).split(',').map(Number);
          return (
            <g key={a.plot.id} role="button" tabIndex={0} aria-label={`${a.plot.name}: ${actionLabel[a.action]}${funded ? ', вложения запланированы' : ''}`} aria-pressed={sel}
              onClick={() => onSelect(a.plot.id)} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelect(a.plot.id); } }}
              className="cursor-pointer outline-none [&:focus-visible_polygon]:stroke-white">
              <polygon points={pts} fill={fill} stroke={sel ? '#ffffff' : stroke} strokeWidth={sel ? 2.6 : 1.4} strokeDasharray={a.action === 'invest' && !funded ? '3 2' : undefined} vectorEffect="non-scaling-stroke" />
              <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="4.2" fontWeight="600" fill="#fff" stroke="rgb(0 0 0 / 0.65)" strokeWidth="0.7" paintOrder="stroke" pointerEvents="none">{a.plot.name.replace('Участок ', '')}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function PlotMapLegend() {
  const row = (cls: string, text: string) => <span className="flex items-center gap-1.5"><i className={cn('inline-block h-3 w-5 rounded-sm border', cls)} />{text}</span>;
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-2">
      {row('border-alert bg-alert/40', 'вложения запланированы')}
      {row('border-dashed border-alert bg-alert/10', 'нужны, но не хватает бюджета')}
      {row('border-[#7cc4fa] bg-[#7cc4fa]/30', 'подождать (засуха)')}
      {row('border-white/50', 'норма')}
    </div>
  );
}
