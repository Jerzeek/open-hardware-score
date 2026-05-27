import type { RepoInfo } from '../types';

const GITHUB_API = 'https://api.github.com';

async function ghFetch(path: string): Promise<Response> {
  return fetch(`${GITHUB_API}${path}`, {
    headers: {
      Accept: 'application/vnd.github.v3+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    next: { revalidate: 300 }, // 5 min cache in Next.js
  });
}

export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  try {
    const u = new URL(url.trim());
    if (!u.hostname.includes('github.com')) return null;
    const parts = u.pathname.replace(/^\//, '').replace(/\/$/, '').split('/');
    if (parts.length < 2) return null;
    return { owner: parts[0], repo: parts[1] };
  } catch {
    return null;
  }
}

export async function fetchRepoInfo(owner: string, repo: string): Promise<RepoInfo> {
  // Parallel: repo metadata, releases, tags, tree
  const [repoRes, releasesRes, tagsRes] = await Promise.all([
    ghFetch(`/repos/${owner}/${repo}`),
    ghFetch(`/repos/${owner}/${repo}/releases?per_page=1`),
    ghFetch(`/repos/${owner}/${repo}/tags?per_page=1`),
  ]);

  if (!repoRes.ok) {
    if (repoRes.status === 404) throw new Error('Repository not found. Make sure the URL is correct and the repository is public.');
    if (repoRes.status === 403) throw new Error('GitHub API rate limit reached. Please wait a minute and try again.');
    throw new Error(`GitHub API error: ${repoRes.status}`);
  }

  const repoData = await repoRes.json();
  const releasesData = releasesRes.ok ? await releasesRes.json() : [];
  const tagsData = tagsRes.ok ? await tagsRes.json() : [];

  // Fetch release count separately if needed
  let releaseCount = 0;
  if (releasesData.length > 0) {
    const allReleasesRes = await ghFetch(`/repos/${owner}/${repo}/releases?per_page=100`);
    const allReleases = allReleasesRes.ok ? await allReleasesRes.json() : [];
    releaseCount = allReleases.length;
  }

  // Fetch README content
  let readmeContent = '';
  const readmeRes = await ghFetch(`/repos/${owner}/${repo}/readme`);
  if (readmeRes.ok) {
    const readmeData = await readmeRes.json();
    readmeContent = Buffer.from(readmeData.content, 'base64').toString('utf-8');
  }

  // Fetch full recursive file tree (one API call for all files)
  const defaultBranch = repoData.default_branch ?? 'main';
  const treeRes = await ghFetch(`/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`);
  let files: string[] = [];
  if (treeRes.ok) {
    const treeData = await treeRes.json();
    // treeData.tree is truncated at 100,000 entries; fine for hardware repos
    files = (treeData.tree ?? [])
      .filter((item: { type: string; path: string }) => item.type === 'blob')
      .map((item: { type: string; path: string }) => item.path.toLowerCase());
  }

  return {
    owner,
    name: repo,
    fullName: repoData.full_name,
    description: repoData.description ?? null,
    homepage: repoData.homepage || null,
    stars: repoData.stargazers_count ?? 0,
    defaultBranch,
    license: repoData.license?.spdx_id ?? repoData.license?.name ?? null,
    topics: repoData.topics ?? [],
    hasIssues: repoData.has_issues ?? false,
    openIssuesCount: repoData.open_issues_count ?? 0,
    files,
    readmeContent,
    hasReleases: releaseCount > 0,
    releaseCount,
    hasTags: tagsData.length > 0,
  };
}
