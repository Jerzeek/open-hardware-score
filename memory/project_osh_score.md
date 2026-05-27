---
name: project-osh-score
description: Open Hardware Score — web tool that scores OSH GitHub repos against OSHWA/CERN-OHL/OKH standards
metadata:
  type: project
---

Open Hardware Score is a Next.js 15 web app for Dutch academic researchers to evaluate how "open" their hardware project is.

**Why:** Researchers need to know what documentation to add before sharing an OSH project. There's no single tool that checks against OSHWA, CERN-OHL v2, and OKH standards simultaneously.

**How to apply:** When continuing this project, pick up from the roadmap below. The scoring rubric is the core — improve that first.

## Stack
- Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- GitHub REST API (unauthenticated, public repos, 60 req/hr limit)
- No database — stateless analysis on demand
- Dev server: `npm run dev` on port 3000

## File structure
- `lib/types.ts` — all shared types (Check, Category, RepoInfo, AnalysisResult, ScoreLevel)
- `lib/analyzers/github.ts` — GitHub API client (parseGitHubUrl, fetchRepoInfo)
- `lib/scoring/rubric.ts` — 6-pillar scoring engine (the main logic)
- `lib/scoring/analyze.ts` — calls rubric, computes totals, top recommendations
- `app/api/analyze/route.ts` — REST API endpoint (GET /api/analyze?url=...)
- `app/page.tsx` — landing page with UrlInput component
- `app/results/page.tsx` — server component, calls rubric directly (no internal HTTP)
- `app/results/ResultsView.tsx` — client component, renders results
- `components/ScoreRing.tsx` — SVG circular score indicator
- `components/CategoryCard.tsx` — expandable per-pillar card with check items
- `components/UrlInput.tsx` — URL input form with example repos

## Scoring: 6 pillars (100 pts total)
1. Legal & Licensing (20 pts) — license file, OSH-appropriate license, scope, SPDX headers
2. Source Design Files (25 pts) — native CAD, exports, BOM, versioned releases
3. Manufacturing & Reproducibility (20 pts) — Gerbers/STL/Gcode, assembly instructions, photos
4. Project Documentation (20 pts) — README quality, description, getting started, changelog, OKH manifest
5. Software & Firmware (10 pts) — firmware source, open license, flashing instructions (auto-skips if no firmware)
6. Community & Findability (5 pts) — CONTRIBUTING, community channels, website

## Score levels
- 0-25%: Starter | 26-50%: Developing | 51-75%: Established | 76-100%: Exemplary

## Day 1 status (2026-05-27): DONE
- Full app built and tested with watterott/CO2-Ampel (48%, "Developing")
- Scoring is accurate and recommendations are actionable

## Roadmap (next iterations)
- Week 1: GitLab URL support (`lib/analyzers/gitlab.ts`), OKH manifest auto-generator, PDF report export
- Week 2: Self-assessment form (for non-repo aspects), project website scraping
- Month 1: Claude API integration for README quality analysis, shareable permalink with cached results, NWO/SURF alignment
- Future: AI documentation writing assistant, project history tracking, OSHWA certification pathway guide

## Known limitations
- GitHub unauthenticated API: 60 req/hr per IP. Add `GITHUB_TOKEN` env var to the GitHub fetch headers for higher limits.
- GitLab not yet supported (planned week 1)
- No AI content analysis yet (planned month 1, needs Claude API key)
