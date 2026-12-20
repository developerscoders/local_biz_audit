import React from 'react';

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

export function ScoreRing({
  score,
  size = 100,
  strokeWidth = 8,
  label,
  sublabel,
}: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, score));
  const offset = circumference - (clampedScore / 100) * circumference;

  let strokeColor = '#10B981'; // Green
  let textColor = 'text-emerald-600 dark:text-emerald-400';

  if (clampedScore < 50) {
    strokeColor = '#F43F5E'; // Red
    textColor = 'text-rose-600 dark:text-rose-400';
  } else if (clampedScore < 80) {
    strokeColor = '#F59E0B'; // Amber
    textColor = 'text-amber-600 dark:text-amber-400';
  }

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-slate-800/80"
            fill="transparent"
          />
          {/* Animated Value Ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Center Number */}
        <div className="absolute flex flex-col items-center justify-center">
          <span className={`text-2xl font-black font-mono tracking-tight tabular-nums ${textColor}`}>
            {clampedScore}
          </span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono -mt-1">/100</span>
        </div>
      </div>

      {label && (
        <span className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
          {label}
        </span>
      )}
      {sublabel && (
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {sublabel}
        </span>
      )}
    </div>
  );
}
