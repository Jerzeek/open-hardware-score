import { NextRequest, NextResponse } from 'next/server';
import { parseGitHubUrl, fetchRepoInfo } from '@/lib/analyzers/github';
import { analyze } from '@/lib/scoring/analyze';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url');

  if (!url) {
    return NextResponse.json({ error: 'Missing ?url= parameter' }, { status: 400 });
  }

  const parsed = parseGitHubUrl(url);
  if (!parsed) {
    return NextResponse.json(
      { error: 'Could not parse URL. Please provide a valid GitHub repository URL (e.g. https://github.com/owner/repo).' },
      { status: 400 }
    );
  }

  try {
    const repoInfo = await fetchRepoInfo(parsed.owner, parsed.repo);
    const result = analyze(url, repoInfo);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
