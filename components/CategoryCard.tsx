'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import IHaveThis from '@/components/IHaveThis';
import type { Category, Check, CheckStatus, Priority } from '@/lib/types';
import {
  Scale, Cpu, Wrench, FileText, Code, Users,
  ChevronDown, ChevronUp, CheckCircle2, AlertCircle, XCircle, MinusCircle, ExternalLink, Link2
} from 'lucide-react';

const ICONS: Record<string, React.ComponentType<{ className?: string; size?: number }>> = {
  Scale, Cpu, Wrench, FileText, Code, Users,
};

const STATUS_CONFIG: Record<CheckStatus, { icon: typeof CheckCircle2; color: string; label: string }> = {
  present: { icon: CheckCircle2, color: 'text-green-600', label: 'Present' },
  partial:  { icon: AlertCircle,  color: 'text-amber-500', label: 'Partial'  },
  missing:  { icon: XCircle,      color: 'text-red-500',   label: 'Missing'  },
  na:       { icon: MinusCircle,  color: 'text-gray-400',  label: 'N/A'      },
};

const PRIORITY_CONFIG: Record<Priority, { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }> = {
  must:  { label: 'Must have',   variant: 'destructive' },
  should:{ label: 'Should have', variant: 'default'     },
  nice:  { label: 'Nice to have',variant: 'secondary'   },
};

interface CheckRowProps {
  check: Check;
  overrideUrl?: string;
  onOverride?: (checkId: string, url: string) => void;
}

function CheckRow({ check, overrideUrl, onOverride }: CheckRowProps) {
  const [expanded, setExpanded] = useState(false);
  const isOverridden = !!overrideUrl && check.status === 'present' && check.detail === 'Confirmed by researcher';
  const status = STATUS_CONFIG[check.status];
  const StatusIcon = status.icon;
  const canOverride = onOverride && (check.status === 'missing' || check.status === 'partial');

  return (
    <div className="border-b border-gray-100 last:border-0">
      <button
        className="w-full flex items-start gap-3 py-3 px-1 text-left hover:bg-gray-50 rounded transition-colors"
        onClick={() => setExpanded(e => !e)}
      >
        <StatusIcon className={`mt-0.5 shrink-0 ${status.color}`} size={16} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-gray-900">{check.name}</span>
            {check.status !== 'na' && (
              <Badge variant={PRIORITY_CONFIG[check.priority].variant} className="text-xs py-0">
                {PRIORITY_CONFIG[check.priority].label}
              </Badge>
            )}
            {check.maxPoints > 0 && check.status !== 'na' && (
              <span className="text-xs text-gray-400 ml-auto shrink-0">
                {check.earnedPoints}/{check.maxPoints} pts
              </span>
            )}
          </div>
          {check.detail && !isOverridden && (
            <p className="text-xs text-gray-500 mt-0.5 truncate">{check.detail}</p>
          )}
          {isOverridden && (
            <a
              href={overrideUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-0.5"
            >
              <Link2 size={10} />
              <span className="truncate max-w-xs">{overrideUrl}</span>
              <ExternalLink size={10} className="shrink-0" />
            </a>
          )}
        </div>
        {(check.recommendation || check.learnMoreUrl) && (
          <span className="shrink-0 text-gray-400 mt-0.5">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </span>
        )}
      </button>

      {expanded && (
        <div className="ml-7 pb-3 pr-1 space-y-2">
          {check.recommendation && (
            <p className="text-sm text-gray-600 bg-blue-50 rounded-lg px-3 py-2">
              {check.recommendation}
            </p>
          )}
          {check.learnMoreUrl && (
            <a
              href={check.learnMoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
            >
              Learn more <ExternalLink size={11} />
            </a>
          )}
          {canOverride && (
            <IHaveThis checkId={check.id} checkName={check.name} onSubmit={onOverride} />
          )}
        </div>
      )}
    </div>
  );
}

interface Props {
  category: Category;
  overrideUrls?: Record<string, string>;
  onOverride?: (checkId: string, url: string) => void;
}

export default function CategoryCard({ category, overrideUrls = {}, onOverride }: Props) {
  const [open, setOpen] = useState(false);
  const Icon = ICONS[category.icon] ?? FileText;

  const isNa = category.checks.every(c => c.status === 'na');
  const pct = isNa ? 0 : category.maxPoints > 0
    ? Math.round((category.earnedPoints / category.maxPoints) * 100)
    : 0;

  const barColor = isNa ? '#d1d5db' : pct >= 75 ? '#22c55e' : pct >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-gray-100">
              <Icon className="text-gray-600" size={16} />
            </div>
            <CardTitle className="text-sm font-semibold">{category.name}</CardTitle>
          </div>
          <span className="text-sm font-bold text-gray-700 shrink-0">
            {isNa ? 'N/A' : `${category.earnedPoints}/${category.maxPoints}`}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${isNa ? 100 : pct}%`, backgroundColor: barColor }}
          />
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <button
          className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 transition-colors"
          onClick={() => setOpen(o => !o)}
        >
          {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {open ? 'Hide' : 'Show'} {category.checks.length} checks
        </button>

        {open && (
          <div className="mt-2">
            {category.checks.map(c => (
              <CheckRow
                key={c.id}
                check={c}
                overrideUrl={overrideUrls[c.id]}
                onOverride={onOverride}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
