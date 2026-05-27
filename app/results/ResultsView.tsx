'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import type { AnalysisResult, Check } from '@/lib/types';
import ScoreRing from '@/components/ScoreRing';
import CategoryCard from '@/components/CategoryCard';
import IHaveThis from '@/components/IHaveThis';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Star, ExternalLink, GitBranch, AlertTriangle, ArrowLeft, Link2 } from 'lucide-react';

const LEVEL_DESCRIPTIONS = {
  starter:    'This project has shared some files, but key documentation required for true open source hardware is missing. Focus on the "Must have" items first.',
  developing: 'A good foundation is in place. Adding the missing pieces will make this project reproducible by others.',
  established:'This is a solid open source hardware project. A few improvements will move it to exemplary status.',
  exemplary:  'Excellent! This project meets community standards for open source hardware documentation.',
};

function applyOverrides(result: AnalysisResult, overrides: Record<string, string>): AnalysisResult {
  if (Object.keys(overrides).length === 0) return result;

  const categories = result.categories.map(cat => {
    const checks = cat.checks.map(check => {
      const url = overrides[check.id];
      if (!url || check.status === 'present' || check.status === 'na') return check;
      return {
        ...check,
        status: 'present' as const,
        earnedPoints: check.maxPoints,
        detail: 'Confirmed by researcher',
        recommendation: undefined,
      };
    });
    const earnedPoints = checks.reduce((s, c) => s + c.earnedPoints, 0);
    return { ...cat, checks, earnedPoints };
  });

  const totalScore = categories.reduce((s, c) => s + c.earnedPoints, 0);
  const percentage = result.maxScore > 0 ? Math.round((totalScore / result.maxScore) * 100) : 0;
  const level = percentage >= 76 ? 'exemplary' : percentage >= 51 ? 'established' : percentage >= 26 ? 'developing' : 'starter';

  const priorityOrder: Record<string, number> = { must: 0, should: 1, nice: 2 };
  const topRecommendations = categories
    .flatMap(c => c.checks)
    .filter((ch): ch is Check => (ch.status === 'missing' || ch.status === 'partial') && !!ch.recommendation)
    .sort((a, b) => {
      const pd = (priorityOrder[a.priority] ?? 2) - (priorityOrder[b.priority] ?? 2);
      return pd !== 0 ? pd : (b.maxPoints - b.earnedPoints) - (a.maxPoints - a.earnedPoints);
    })
    .slice(0, 6);

  return {
    ...result,
    categories,
    totalScore,
    percentage,
    level: level as AnalysisResult['level'],
    topRecommendations,
  };
}

interface Props {
  result: AnalysisResult;
}

export default function ResultsView({ result }: Props) {
  const [overrides, setOverrides] = useState<Record<string, string>>({});

  function addOverride(checkId: string, url: string) {
    setOverrides(prev => ({ ...prev, [checkId]: url }));
  }

  const adjusted = useMemo(() => applyOverrides(result, overrides), [result, overrides]);

  const { repoInfo, percentage, level, categories, topRecommendations, totalScore, maxScore } = adjusted;
  const hasOverrides = Object.keys(overrides).length > 0;

  const analyzedDate = new Date(result.analyzedAt).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors">
            <ArrowLeft size={14} />
            <span className="font-medium">Open Hardware Score</span>
          </Link>
          <a
            href={result.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-blue-600 transition-colors truncate max-w-sm"
          >
            <span className="truncate">{repoInfo.fullName}</span>
            <ExternalLink size={11} className="shrink-0" />
          </a>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">

        {/* Hero card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-8">
            <ScoreRing
              score={totalScore}
              maxScore={maxScore}
              percentage={percentage}
              level={level}
              size={150}
            />
            <div className="flex-1 space-y-3">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{repoInfo.fullName}</h1>
                {repoInfo.description && (
                  <p className="text-gray-500 text-sm mt-1">{repoInfo.description}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Star size={12} /> {repoInfo.stars} stars
                </span>
                <span className="flex items-center gap-1">
                  <GitBranch size={12} /> {repoInfo.defaultBranch}
                </span>
                {repoInfo.license && (
                  <Badge variant="outline" className="text-xs py-0">{repoInfo.license}</Badge>
                )}
                {repoInfo.topics.slice(0, 4).map(t => (
                  <Badge key={t} variant="secondary" className="text-xs py-0">{t}</Badge>
                ))}
              </div>

              <p className="text-sm text-gray-600 bg-gray-50 rounded-lg px-4 py-3">
                {LEVEL_DESCRIPTIONS[level]}
              </p>

              <p className="text-xs text-gray-400">
                Score: {totalScore}/{maxScore} points · Analysed {analyzedDate}
                {hasOverrides && (
                  <span className="ml-2 text-blue-500">
                    · {Object.keys(overrides).length} item{Object.keys(overrides).length > 1 ? 's' : ''} confirmed by you
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Top recommendations */}
        {topRecommendations.length > 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="text-amber-500" size={16} />
              <h2 className="font-semibold text-gray-900">Top priorities</h2>
              <span className="text-xs text-gray-400 ml-1">
                — click &quot;I have this&quot; if you already have that item somewhere
              </span>
            </div>
            <Separator />
            <ul className="space-y-4">
              {topRecommendations.map(rec => (
                <li key={rec.id} className="flex items-start gap-3">
                  <Badge
                    variant={rec.priority === 'must' ? 'destructive' : rec.priority === 'should' ? 'default' : 'secondary'}
                    className="text-xs py-0 shrink-0 mt-0.5"
                  >
                    {rec.priority === 'must' ? 'Must' : rec.priority === 'should' ? 'Should' : 'Nice'}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{rec.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{rec.recommendation}</p>
                    <IHaveThis
                      checkId={rec.id}
                      checkName={rec.name}
                      onSubmit={addOverride}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : hasOverrides ? (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center">
            <p className="text-green-700 font-semibold">All priorities addressed!</p>
            <p className="text-sm text-green-600 mt-1">
              Every flagged item has been confirmed or resolved. Great work.
            </p>
          </div>
        ) : null}

        {/* Confirmed overrides summary */}
        {hasOverrides && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-3">
            <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Link2 size={14} className="text-blue-500" />
              Links you provided
            </h2>
            <Separator />
            <ul className="space-y-2">
              {Object.entries(overrides).map(([checkId, url]) => {
                const checkName = result.categories
                  .flatMap(c => c.checks)
                  .find(ch => ch.id === checkId)?.name ?? checkId;
                return (
                  <li key={checkId} className="flex items-start gap-3 text-sm">
                    <span className="text-gray-500 shrink-0 min-w-0 flex-1">{checkName}</span>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline truncate max-w-xs flex items-center gap-1"
                    >
                      <span className="truncate">{url}</span>
                      <ExternalLink size={11} className="shrink-0" />
                    </a>
                    <button
                      onClick={() => setOverrides(prev => { const n = { ...prev }; delete n[checkId]; return n; })}
                      className="text-gray-300 hover:text-gray-500 transition-colors shrink-0"
                      aria-label="Remove"
                    >
                      ×
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Category breakdown */}
        <div>
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-4">
            Score breakdown
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categories.map(cat => (
              <CategoryCard
                key={cat.id}
                category={cat}
                overrideUrls={overrides}
                onOverride={addOverride}
              />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-400 pb-8">
          Scoring based on{' '}
          <a href="https://oshwa.org/resources/open-source-hardware-definition/" target="_blank" rel="noopener noreferrer" className="hover:underline">OSHWA</a>,{' '}
          <a href="https://cern-ohl.web.cern.ch/" target="_blank" rel="noopener noreferrer" className="hover:underline">CERN-OHL v2</a>, and{' '}
          <a href="https://github.com/OPEN-NEXT/OKH-LOSH" target="_blank" rel="noopener noreferrer" className="hover:underline">Open Know-How</a>.
          Results reflect publicly available repository content only.
        </div>
      </div>
    </main>
  );
}
