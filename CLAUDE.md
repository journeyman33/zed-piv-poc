# zed-piv-poc

Next.js 15 proof-of-concept: Archon workflows migrated to Claude Code + Zed.

## Stack
- Next.js 15, TypeScript, Tailwind CSS, App Router
- npm for package management
- No backend — frontend POC only

## Commands
```bash
npm run dev          # Dev server (port 3000)
npm run build        # Production build
npm run type-check   # tsc --noEmit
npm run lint         # eslint
npm run validate     # type-check + lint + build
```

## Structure
- `src/app/`              — Next.js App Router pages
- `src/components/`       — Shared React components
- `.claude/commands/`     — Slash commands (workflow phases)
- `.claude/archon/plans/` — Implementation plan files (.plan.md)
- `.zed/tasks.json`       — Worktree hooks

## Conventions
- Conventional commits: feat/fix/chore/docs/refactor
- TypeScript strict — no `any`
- Tailwind only — no separate CSS files
- Every feature gets its own git worktree + branch
- Branch naming: feature/<slug>

## Workflows (migrated from Archon)
- `/implement <plan-file>` — implement plan autonomously → hand off to /create-pr
- `/create-pr`             — push branch + open draft PR (fresh context)
- `/piv <description>`     — full guided PIV loop (plan → implement → validate)

## Plans
Plan files live in `.claude/archon/plans/*.plan.md`
Reference: `.claude/reference/archon-mapping.md`
