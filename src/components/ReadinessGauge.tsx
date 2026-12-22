import { getGapBandLabel } from '../utils/gapMath';

interface ReadinessGaugeProps {
  gapScore: number;
  size?: number;
}

export function ReadinessGauge({ gapScore, size = 180 }: ReadinessGaugeProps) {
  const clampedGap = Math.min(1, Math.max(0, gapScore));
  const readinessPct = Math.round((1 - clampedGap) * 100);
  const gapPct = (clampedGap * 100).toFixed(1);
  const band = getGapBandLabel(clampedGap);

  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75; // 270-degree gauge arc
  const dashOffset = arcLength * (1 - (1 - clampedGap));

  const strokeColor =
    band.tone === 'emerald' ? '#10b981' : band.tone === 'amber' ? '#f59e0b' : '#f43f5e';
  const textToneClass =
    band.tone === 'emerald'
      ? 'text-emerald-700'
      : band.tone === 'amber'
        ? 'text-amber-700'
        : 'text-rose-700';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size * 0.86 }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
          role="img"
          aria-label={`Readiness score ${readinessPct}% with gap score ${clampedGap.toFixed(2)}`}
        >
          <g transform={`rotate(135 ${size / 2} ${size / 2})`}>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth={strokeWidth}
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeLinecap="round"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
          <span className="font-mono text-4xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {readinessPct}%
          </span>
          <span className="mt-0.5 text-xs font-medium text-slate-500">Readiness (1 − G)</span>
          <span className={`mt-1 text-xs font-semibold ${textToneClass}`}>
            {band.label} · G = {clampedGap.toFixed(2)} ({gapPct}%)
          </span>
        </div>
      </div>
    </div>
  );
}
