import { Suspense } from 'react';
import type { AnalysisResult } from '@/lib/types';
import ResultsView from './ResultsView';
import { parseGitHubUrl, fetchRepoInfo } from '@/lib/analyzers/github';
import { analyze } from '@/lib/scoring/analyze';

interface Props {
  searchParams: Promise<{ url?: string }>;
}

async function runAnalysis(url: string): Promise<AnalysisResult> {
  const parsed = parseGitHubUrl(url);
  if (!parsed) {
    throw new Error('Could not parse URL. Please provide a valid GitHub repository URL (e.g. https://github.com/owner/repo).');
  }
  const repoInfo = await fetchRepoInfo(parsed.owner, parsed.repo);
  return analyze(url, repoInfo);
}

async function AnalysisLoader({ url }: { url: string }) {
  let result: AnalysisResult | null = null;
  let error: string | null = null;

  try {
    result = await runAnalysis(url);
  } catch (e) {
    error = e instanceof Error ? e.message : 'Unknown error';
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
        <div className="bg-white rounded-2xl border border-red-100 p-8 max-w-md w-full text-center shadow-sm">
          <p className="text-red-600 font-semibold mb-2">Analysis failed</p>
          <p className="text-sm text-gray-600">{error}</p>
          <a href="/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
            Try another repository
          </a>
        </div>
      </div>
    );
  }

  return <ResultsView result={result!} />;
}

export default async function ResultsPage({ searchParams }: Props) {
  const { url } = await searchParams;

  if (!url) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">No repository URL provided.</p>
          <a href="/" className="mt-2 inline-block text-sm text-blue-600 hover:underline">
            Go back
          </a>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<LoadingState url={url} />}>
      <AnalysisLoader url={url} />
    </Suspense>
  );
}

function LoadingState({ url }: { url: string }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
      <div className="text-center space-y-3">
        <div className="inline-block w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        <p className="text-gray-600 font-medium">Analysing repository…</p>
        <p className="text-xs text-gray-400 max-w-xs truncate">{url}</p>
      </div>
    </div>
  );
}
