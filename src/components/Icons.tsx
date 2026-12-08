import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({ width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, ...p });

export const CheckIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M20 6 9 17l-5-5" /></svg>);
export const XIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M18 6 6 18M6 6l12 12" /></svg>);
export const PlayIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)} fill="currentColor" stroke="none"><path d="M8 5v14l11-7z" /></svg>);
export const StarIcon = ({ filled, ...p }: P & { filled?: boolean }) => (<svg viewBox="0 0 24 24" {...base(p)} fill={filled ? 'currentColor' : 'none'}><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /></svg>);
export const SunIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>);
export const MoonIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>);
export const VolumeIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></svg>);
export const MuteIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6" /></svg>);
export const HomeIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>);
export const TestIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M9 11l2 2 4-4" /><rect x="4" y="3" width="16" height="18" rx="2" /></svg>);
export const CardsIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><rect x="3" y="6" width="14" height="14" rx="2" /><path d="M7 3h12a2 2 0 0 1 2 2v12" /></svg>);
export const FlameIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-4 5-4 7-1-1-2-2-2-4-2 2-3 5-3 8 0 5 3 8 7 8z" /></svg>);
export const ShuffleIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>);
export const ArrowLeftIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M19 12H5M12 19l-7-7 7-7" /></svg>);
export const ArrowRightIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M5 12h14M12 5l7 7-7 7" /></svg>);
export const BookIcon = (p: P) => (<svg viewBox="0 0 24 24" {...base(p)}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></svg>);
