interface Props {
  percent: number;
  barClass?: string;
  label: string;
}

export function ProgressBar({ percent, barClass = 'bg-indigo-600 dark:bg-indigo-400', label }: Props) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={p}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
    >
      <div className={`h-full rounded-full transition-all duration-500 ${barClass}`} style={{ width: `${p}%` }} />
    </div>
  );
}
