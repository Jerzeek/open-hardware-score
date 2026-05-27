import type { RepoInfo, AnalysisResult, ScoreLevel, Check } from '../types';
import { scoreRepo } from './rubric';

function getLevel(pct: number): ScoreLevel {
  if (pct >= 76) return 'exemplary';
  if (pct >= 51) return 'established';
  if (pct >= 26) return 'developing';
  return 'starter';
}

export function analyze(repoUrl: string, repo: RepoInfo): AnalysisResult {
  const categories = scoreRepo(repo);

  // Total score excludes N/A checks from the denominator
  const totalScore = categories.reduce((s, c) => s + c.earnedPoints, 0);
  const maxScore = categories.reduce((s, c) => {
    // For firmware category, only count towards max if firmware was detected
    const hasNa = c.checks.every(ch => ch.status === 'na');
    return hasNa ? s : s + c.maxPoints;
  }, 0);
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  // Top recommendations: missing/partial checks, sorted by priority then points
  const priorityOrder: Record<Check['priority'], number> = { must: 0, should: 1, nice: 2 };
  const topRecommendations = categories
    .flatMap(c => c.checks)
    .filter(ch => (ch.status === 'missing' || ch.status === 'partial') && ch.recommendation)
    .sort((a, b) => {
      const pd = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (pd !== 0) return pd;
      return (b.maxPoints - b.earnedPoints) - (a.maxPoints - a.earnedPoints);
    })
    .slice(0, 6);

  return {
    repoUrl,
    repoInfo: repo,
    totalScore,
    maxScore,
    percentage,
    level: getLevel(percentage),
    categories,
    topRecommendations,
    analyzedAt: new Date().toISOString(),
  };
}
