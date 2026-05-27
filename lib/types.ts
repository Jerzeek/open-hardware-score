export type CheckStatus = 'present' | 'partial' | 'missing' | 'na';
export type Priority = 'must' | 'should' | 'nice';

export interface Check {
  id: string;
  name: string;
  description: string;
  priority: Priority;
  maxPoints: number;
  earnedPoints: number;
  status: CheckStatus;
  detail?: string;
  recommendation?: string;
  learnMoreUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  description: string;
  maxPoints: number;
  earnedPoints: number;
  checks: Check[];
}

export interface RepoInfo {
  owner: string;
  name: string;
  fullName: string;
  description: string | null;
  homepage: string | null;
  stars: number;
  defaultBranch: string;
  license: string | null;
  topics: string[];
  hasIssues: boolean;
  openIssuesCount: number;
  files: string[];        // all file paths in repo
  readmeContent: string;  // raw README text
  hasReleases: boolean;
  releaseCount: number;
  hasTags: boolean;
}

export interface AnalysisResult {
  repoUrl: string;
  repoInfo: RepoInfo;
  totalScore: number;
  maxScore: number;
  percentage: number;
  level: ScoreLevel;
  categories: Category[];
  topRecommendations: Check[];
  analyzedAt: string;
  error?: string;
}

export type ScoreLevel =
  | 'starter'    // 0-25
  | 'developing' // 26-50
  | 'established'// 51-75
  | 'exemplary'; // 76-100
