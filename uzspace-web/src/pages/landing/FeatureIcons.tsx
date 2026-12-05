/** Небольшие анимированные иконки для карточек. Анимация отключается при prefers-reduced-motion (глобально). */
export function CompareIcon() {
  return (
    <svg viewBox="0 0 64 48" className="h-12 w-16" aria-hidden>
      <rect x="2" y="4" width="60" height="40" rx="5" fill="#10204a" stroke="#2a4a85" />
      <path d="M2 30 Q 16 20 30 28 T 62 24 V44 H2 Z" fill="#2f6b3a" opacity=".7" />
      <g style={{ animation: 'icon-scan 4s var(--ease-in-out) infinite' }}>
        <rect x="31" y="4" width="2" height="40" fill="#F4EFE9" />
        <circle cx="32" cy="24" r="6" fill="#F4EFE9" />
      </g>
    </svg>
  );
}
export function ZoneIcon() {
  return (
    <svg viewBox="0 0 64 48" className="h-12 w-16" aria-hidden>
      <rect x="2" y="4" width="60" height="40" rx="5" fill="#10204a" stroke="#2a4a85" />
      <ellipse cx="38" cy="26" rx="11" ry="8" fill="rgba(255,107,87,.18)" stroke="#E5675C" strokeWidth="2" />
      <ellipse cx="38" cy="26" rx="11" ry="8" fill="none" stroke="#E5675C" style={{ transformOrigin: '38px 26px', animation: 'icon-ring 2.4s var(--ease-out) infinite' }} />
      <circle cx="38" cy="26" r="2.4" fill="#E5675C" />
    </svg>
  );
}
export function ReliefIcon() {
  return (
    <svg viewBox="0 0 64 48" className="h-12 w-16" aria-hidden>
      <g style={{ animation: 'icon-rise 4.5s ease-in-out infinite' }}>
        <path d="M4 34 L22 22 L34 30 L46 16 L60 28 L60 34 L32 44 Z" fill="#2f6b3a" stroke="#7cc055" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M22 22 L32 44 M34 30 L32 44 M46 16 L32 44" stroke="#7cc055" strokeOpacity=".5" />
        <path d="M30 31 L38 29 L36 36 Z" fill="#E5675C" />
      </g>
    </svg>
  );
}

const Frame = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 64 48" className="h-12 w-16" aria-hidden>
    <rect x="2" y="4" width="60" height="40" rx="5" fill="#10204a" stroke="#2a4a85" />
    {children}
  </svg>
);
/** Своя норма: коридор и линия факта, которая выходит из него вниз. */
export function NormIcon() {
  return <Frame><path d="M6 28 Q 22 18 34 22 T 58 20 V 30 Q 44 32 34 30 T 6 36 Z" fill="rgba(124,192,85,.25)" /><path d="M6 32 Q 22 24 34 26 T 58 25" fill="none" stroke="#C9D3D2" strokeDasharray="3 2" /><path d="M6 31 L 22 25 L 34 27 L 46 36 L 58 40" fill="none" stroke="#E5675C" strokeWidth="2" strokeLinejoin="round" style={{ strokeDasharray: 90, animation: 'icon-draw 4s var(--ease-in-out) infinite' }} /></Frame>;
}
/** Причина: капля (засуха) и фигура (человек) на весах. */
export function CauseIcon() {
  return <Frame><path d="M22 14 Q 14 24 22 30 Q 30 24 22 14 Z" fill="#DA7B93" opacity=".9" /><circle cx="43" cy="18" r="4" fill="#E5675C" /><path d="M36 32 Q 43 22 50 32 Z" fill="#E5675C" /><path d="M12 38 H 52" stroke="#C9D3D2" strokeWidth="1.5" /><circle cx="32" cy="38" r="2.4" fill="#F4EFE9" style={{ transformOrigin: '32px 38px', animation: 'icon-scan 4s var(--ease-in-out) infinite' }} /></Frame>;
}
/** Эффект меры: участок догоняет контроль. */
export function RecoveryIcon() {
  return <Frame><path d="M6 20 L 22 22 L 36 20 L 58 21" fill="none" stroke="#C9D3D2" strokeWidth="1.6" /><path d="M6 36 L 22 38 L 36 32 L 58 22" fill="none" stroke="#e6d25a" strokeWidth="2" strokeLinejoin="round" style={{ strokeDasharray: 80, animation: 'icon-draw 4s var(--ease-in-out) infinite' }} /><path d="M30 10 V 42" stroke="#C9D3D2" strokeDasharray="2 2" /></Frame>;
}
/** Куда вложить: очередь из столбцов убывающей высоты. */
export function PriorityIcon() {
  return <Frame>{[[10, 30], [22, 22], [34, 14], [46, 8]].map(([x, y], i) => <rect key={x} x={x} y={y} width="8" height={40 - y} rx="1.5" fill={i === 3 ? '#E5675C' : '#6fb34a'} opacity={i === 3 ? 1 : 0.8} style={{ transformOrigin: `${x + 4}px 40px`, animation: `icon-rise-bar 3.2s var(--ease-out) ${i * 0.15}s infinite alternate` }} />)}</Frame>;
}
