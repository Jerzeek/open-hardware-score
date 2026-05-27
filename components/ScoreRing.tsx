'use client';

import type { ScoreLevel } from '@/lib/types';

const LEVEL_CONFIG: Record<ScoreLevel, { label: string; color: string; bg: string; ring: string }> = {
  starter:    { label: 'Starter',    color: 'text-red-600',    bg: 'bg-red-50',    ring: '#dc2626' },
  developing: { label: 'Developing', color: 'text-amber-600',  bg: 'bg-amber-50',  ring: '#d97706' },
  established:{ label: 'Established',color: 'text-blue-600',   bg: 'bg-blue-50',   ring: '#2563eb' },
  exemplary:  { label: 'Exemplary',  color: 'text-green-600',  bg: 'bg-green-50',  ring: '#16a34a' },
};

interface Props {
  score: number;
  maxScore: number;
  percentage: number;
  level: ScoreLevel;
  size?: number;
}

export default function ScoreRing({ percentage, level, size = 140 }: Props) {
  const cfg = LEVEL_CONFIG[level];
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke="#e5e7eb" strokeWidth={10}
          />
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none"
            stroke={cfg.ring}
            strokeWidth={10}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold ${cfg.color}`}>{percentage}%</span>
        </div>
      </div>
      <span className={`text-sm font-semibold px-3 py-1 rounded-full ${cfg.color} ${cfg.bg}`}>
        {cfg.label}
      </span>
    </div>
  );
}
