# ZED-PIV-POC — Build Briefing

You are Claude Code running inside Zed Editor on desktop-wsl.
This document is a complete build brief. Read it fully before starting.
Execute every task in order. Commit after each major step.

---

## What We Are Building

A Next.js 15 proof-of-concept repository that replicates two Archon AI
orchestration workflows as native Claude Code slash commands inside Zed.

**Archon** (https://archon.diy/) is a visual AI workflow orchestrator that
chains model nodes, bash nodes, and interactive loops via a JSON graph.
We are migrating two of its workflows so they run entirely inside the
Zed Editor agent panel — no external orchestrator needed.

### The Two Workflows Being Migrated

**Workflow 01 — `archon-feature-development`** (simple, autonomous)
Takes an existing plan file → implements all tasks → creates a draft PR.
Two Archon nodes → two slash commands:
- `/implement` — reads plan, implements task-by-task, commits each
- `/create-pr` — fresh context, pushes branch, opens draft PR

**Workflow 02 — `archon-piv-loop`** (guided, human-in-the-loop)
Full Plan → Implement → Validate cycle with human gates at each phase.
Eight Archon nodes → one slash command with eight phases:
- `/piv` — runs the full PIV loop as a single Zed thread conversation

### Key Conceptual Mapping

| Archon concept | Zed / Claude Code equivalent |
|---|---|
| Node prompt | Slash command phase (`.claude/commands/*.md`) |
| `context: fresh` node | Separate slash command OR `Task` tool (subagent) |
| `bash` node | `tasks.json` `create_worktree` hook |
| Interactive loop + signal | Thread conversation turns + gate phrase |
| `until: PLAN_READY` | Human types "ready" |
| `until: PLAN_APPROVED` | Human types "approved" |
| `until: VALIDATED` | Human types "approved" |
| `fresh_context: true` per loop | Claude Code `Task` tool (spawns subagent) |
| `$LOOP_USER_INPUT` | Human's next thread message |
| `$node.output` | State file written to disk, re-read each iteration |

---

## Repository Structure to Create

```
~/projects/zed-piv-poc/
├── CLAUDE.md                          ← Project context (auto-read every session)
├── package.json                       ← Next.js 15 + bun scripts
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
├── src/
│   └── app/
│       ├── layout.tsx
│       └── page.tsx
├── public/
├── .claude/
│   ├── commands/
│   │   ├── implement.md               ← /implement  (workflow 01, node 1)
│   │   ├── create-pr.md               ← /create-pr  (workflow 01, node 2)
│   │   └── piv.md                     ← /piv        (workflow 02, all 8 phases)
│   ├── archon/
│   │   └── plans/
│   │       └── hero-section.plan.md   ← Sample plan to test /implement
│   └── reference/
│       └── archon-mapping.md          ← Reference: Archon → Zed translation table
└── .zed/
    └── tasks.json                     ← Worktree hooks (replaces bash node)
```

---

## Task 1: Scaffold the Next.js Application

Check if `package.json` already exists. If not, scaffold:

```bash
cd ~/projects/zed-piv-poc

# Only scaffold if package.json is missing
if [ ! -f package.json ]; then
  # Use npx with npm (not bun) for create-next-app compatibility
  npx create-next-app@latest . \
    --typescript \
    --tailwind \
    --app \
    --no-src-dir \
    --import-alias "@/*" \
    --use-npm \
    --yes
fi
```

After scaffolding, add missing scripts to `package.json`:

```bash
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (!pkg.scripts['type-check']) {
  pkg.scripts['type-check'] = 'tsc --noEmit';
}
if (!pkg.scripts['validate']) {
  pkg.scripts['validate'] = 'tsc --noEmit && next lint && next build';
}
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
console.log('Scripts added: type-check, validate');
"
```

Init git if not already initialised:

```bash
if [ ! -d .git ]; then
  git init
  git add -A
  git commit -m "chore: initial next.js scaffold"
fi
```

---

## Task 2: Write CLAUDE.md

Create `CLAUDE.md` at the project root. This is auto-read by Claude Code
at the start of every session. Keep it under 60 lines — attention budget.

Content:

```markdown
# zed-piv-poc

Next.js 15 proof-of-concept: Archon workflows migrated to Claude Code + Zed.

## Stack
- Next.js 15, TypeScript, Tailwind CSS, App Router
- npm for package management
- No backend — frontend POC only

## Commands
\`\`\`bash
npm run dev          # Dev server (port 3000)
npm run build        # Production build
npm run type-check   # tsc --noEmit
npm run lint         # eslint
npm run validate     # type-check + lint + build
\`\`\`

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
```

---

## Task 3: Create `.zed/tasks.json`

This replaces Archon's `implement-setup` bash node. The `create_worktree`
tag fires automatically when Zed creates a new worktree for a thread.

```json
[
  {
    "label": "Worktree: setup",
    "command": "echo '--- Worktree ready ---' && git status && git branch --show-current && echo '' && echo 'Available plans:' && ls .claude/archon/plans/*.plan.md 2>/dev/null || echo '  (none yet — create one with /create-prd)'",
    "tags": ["create_worktree"]
  },
  {
    "label": "Worktree: install dependencies",
    "command": "npm install 2>&1 | tail -5 && echo 'Dependencies ready.'",
    "tags": ["create_worktree"]
  },
  {
    "label": "Validate: type-check",
    "command": "npm run type-check 2>&1"
  },
  {
    "label": "Validate: full (type-check + lint + build)",
    "command": "npm run validate 2>&1"
  },
  {
    "label": "Git: diff from main",
    "command": "git diff --stat $(git merge-base HEAD main 2>/dev/null || echo 'HEAD~5')..HEAD"
  },
  {
    "label": "Git: log from main",
    "command": "git log --oneline $(git merge-base HEAD main 2>/dev/null || echo 'HEAD~5')..HEAD"
  }
]
```

---

## Task 4: Create `/implement` Slash Command

File: `.claude/commands/implement.md`

This replicates **Archon `archon-feature-development` node 1**: `implement`
- Archon model: `claude-opus-4` with loop
- Zed equivalent: slash command, agent loops through tasks autonomously

```markdown
---
description: Implement a feature from an existing plan. Input: path to .plan.md or GitHub issue number.
argument-hint: [.claude/archon/plans/name.plan.md or #issue-number]
---

# Workflow 01 — Implement (archon-feature-development, node 1)

**Input**: $ARGUMENTS

---

## PHASE 1: LOAD PLAN

**If $ARGUMENTS is a file path** (ends in `.md`):
\`\`\`bash
cat "$ARGUMENTS"
\`\`\`
Confirm: "Plan loaded: {title}. {N} tasks found."

**If $ARGUMENTS is a GitHub issue** (`#NNN`):
\`\`\`bash
gh issue view {number} --json title,body,labels,comments
\`\`\`
Extract structured plan from issue body. If none found — stop, do not guess.

**If no $ARGUMENTS**: show available plans and ask:
\`\`\`bash
ls .claude/archon/plans/*.plan.md 2>/dev/null || echo "No plans found."
\`\`\`

---

## PHASE 2: SETUP

\`\`\`bash
git status && git branch --show-current
npm install 2>&1 | tail -3
\`\`\`

Read `CLAUDE.md` before touching any code.

---

## PHASE 3: IMPLEMENT

Work through each `### Task N:` in the plan **sequentially**.

For every task:

1. Announce the task:
\`\`\`
-- Task N: {title} --
Action: {CREATE / UPDATE}
File:   {path}
\`\`\`

2. Read the target file before editing (if it exists)
3. Read any pattern file referenced in the plan
4. Implement the change following the plan EXACTLY — no improvisation
5. Type-check after every file change:
\`\`\`bash
npm run type-check 2>&1 | tail -10
\`\`\`
Fix errors before moving to the next task.

**Golden Rule**: Never commit broken code.
If validation fails after 3 fix attempts — write the failure to
`.claude/archon/plans/progress.txt` and STOP. Report clearly.

After each completed task:
\`\`\`bash
git add -A
git commit -m "{type}: {task description}

PIV Task {N}: {brief details}"
\`\`\`

Append to `.claude/archon/plans/progress.txt`:
\`\`\`
## Task {N}: {title} — COMPLETED
Commit: {short hash}
Files:  {list}
---
\`\`\`

---

## PHASE 4: VALIDATE

After all tasks complete:
\`\`\`bash
npm run validate 2>&1
\`\`\`

Fix any failures and commit:
\`\`\`bash
git add -A && git commit -m "fix: post-implementation validation"
\`\`\`

---

## PHASE 5: HANDOFF

Output this summary block:
\`\`\`
=== IMPLEMENTATION COMPLETE ===
Plan:       {plan file path}
Branch:     {git branch --show-current}
Tasks:      {N} completed
Commits:    {git log --oneline from main}
Validation: PASS
=== END ===
\`\`\`

Tell the human: "Implementation complete. Run `/create-pr` to push and open the draft PR."
```

---

## Task 5: Create `/create-pr` Slash Command

File: `.claude/commands/create-pr.md`

This replicates **Archon `archon-feature-development` node 2**: `create-pr`
- Archon: `context: fresh`, model: sonnet
- Zed equivalent: separate slash command = fresh context window when invoked

```markdown
---
description: Push current branch and open a draft PR. Run after /implement completes.
argument-hint: (no arguments needed)
---

# Workflow 01 — Create PR (archon-feature-development, node 2)

Archon runs this with `context: fresh` — invoking this as a separate
slash command gives it a fresh context window. It reads all state from disk.

---

## STEP 1: READ STATE FROM DISK

\`\`\`bash
PLAN_FILE=$(ls -t .claude/archon/plans/*.plan.md 2>/dev/null | head -1)
echo "Plan: $PLAN_FILE"
cat "$PLAN_FILE"
echo "---"
cat .claude/archon/plans/progress.txt 2>/dev/null || echo "(no progress file)"
echo "---"
git log --oneline $(git merge-base HEAD main 2>/dev/null || echo "HEAD~10")..HEAD
git diff --stat $(git merge-base HEAD main 2>/dev/null || echo "HEAD~10")..HEAD
git branch --show-current
\`\`\`

---

## STEP 2: PUSH

\`\`\`bash
git push -u origin HEAD 2>&1
\`\`\`

---

## STEP 3: CHECK FOR EXISTING PR

\`\`\`bash
gh pr view HEAD --json url,title,state 2>/dev/null || echo "NO_PR"
\`\`\`

If PR already exists — output the URL and stop.

---

## STEP 4: CREATE DRAFT PR

\`\`\`bash
gh pr create --draft \
  --title "{feature title from plan}" \
  --body "$(cat <<'PREOF'
## Summary
{1-2 sentences from plan Summary section}

## Tasks Completed
{list from .claude/archon/plans/progress.txt}

## Validation
All checks passed (type-check + lint + build).

## Notes
Implemented via Zed thread + worktree.
Migrated from archon-feature-development.
PREOF
)"
\`\`\`

---

## STEP 5: FINAL SUMMARY

\`\`\`
===============================================================
FEATURE DEVELOPMENT — COMPLETE
===============================================================
Plan:    {plan file}
Branch:  {branch}
PR:      {url}

Tasks:   {N} completed
Commits: {git log --oneline}
Files:   {git diff --stat}
===============================================================
\`\`\`

Open the Zed git panel to review the diff before merging.
```

---

## Task 6: Create `/piv` Slash Command

File: `.claude/commands/piv.md`

This replicates the **entire `archon-piv-loop`** — all 8 nodes in one slash
command. The three Archon interactive loops become thread conversation turns.
The `context: fresh` nodes use the Claude Code `Task` tool (spawns a subagent
with isolated context). Human gate phrases replace Archon's `<promise>` signals.

```markdown
---
description: Full guided PIV loop — Plan, Implement, Validate with human review at each phase.
argument-hint: [feature description, #issue-number, or path to existing plan]
---

# Workflow 02 — PIV Loop (archon-piv-loop, all 8 phases)

**Input**: $ARGUMENTS

Archon's 8 nodes run here as sequential phases in a single thread.
Three interactive loops → three human gate points.
`context: fresh` nodes → Task tool subagents.
`bash` node → already fired via tasks.json on worktree create.

**Human gates — your role:**
1. After EXPLORE: answer questions, then type **"ready"**
2. After PLAN: review plan, give feedback, then type **"approved"**
3. After IMPLEMENT+REVIEW: test the code, give feedback, then type **"approved"**

Do NOT skip gate phrases — the agent will not proceed without them.

---

# PHASE 1: EXPLORE
### Archon node: `explore` (interactive loop, until PLAN_READY)

You are a senior engineering partner. Goal: deeply understand what to build
before any code is written.

## Step 1: Parse input

**If $ARGUMENTS is a file path** (ends in `.md`):
\`\`\`bash
cat "$ARGUMENTS"
\`\`\`
If it's an existing plan → summarise and ask: refine or proceed?
If it's a PRD → identify which specific feature/phase to focus on.

**If $ARGUMENTS is a GitHub issue** (`#NNN`):
\`\`\`bash
gh issue view {number} --json title,body,labels,comments
\`\`\`

**If $ARGUMENTS is free text**: use it directly as the feature description.

## Step 2: Do your homework first

Before asking ANY questions:
1. Read `CLAUDE.md` — conventions, constraints, stack
2. Search for related existing code — find what already exists
3. Read key files that will likely change
4. Check recent history: `git log --oneline -20`

## Step 3: Present your understanding

\`\`\`
## What I Understand
{restated understanding in 2-3 sentences}

## What Already Exists
- {file:line} — {what it does and how it relates}

## Initial Architecture Thoughts
- {approach 1 — extend existing X}
- {approach 2 — fallback}
- {key decision needing human input}
\`\`\`

## Step 4: Ask targeted questions (4-6 max)

Focus on DECISIONS, not information gathering:
- Scope boundaries, architecture choices, tech decisions
- Extend existing vs build fresh, testing expectations
- Reference actual code found — no generic questions

## Gate — CRITICAL

**Continue conversation** until the human explicitly types one of:
`ready`, `create the plan`, `let's go`, `proceed`

**DO NOT move to Phase 2 until the gate phrase is received.**
If the human asks a question → answer it, stay in Phase 1.
If the human gives feedback → address it, stay in Phase 1.
If unsure whether they are approving → ask. Do not assume.

---

# PHASE 2: CREATE PLAN
### Archon node: `create-plan` (sonnet, context: fresh → Task tool)

The human has said "ready". Spawn a subagent to write the plan.

Use the Task tool with this instruction:

> You are creating a structured implementation plan from a completed
> exploration phase. Read CLAUDE.md. Read every file that will change.
> Generate a kebab-case slug from the feature name.
> Save the plan to `.claude/archon/plans/{slug}.plan.md`
> Use this exact template:
>
> # Feature: {Title}
> ## Summary
> ## Mission
> ## Success Criteria (checkboxes)
> ## Scope (In / Out)
> ## Codebase Context (key files table, patterns to follow)
> ## Architecture (decisions with rationale)
> ## Task List (### Task N: sections, atomic, independently verifiable)
> ## Testing Strategy
> ## Validation Commands
> ## Risks (table)
>
> After writing: verify all file paths exist, verify all patterns cited,
> check task ordering for dependencies, check completeness.
> Report: plan file path, task count, files to change, key decisions.

After the subagent completes, read the plan and present a summary
to the human for review.

---

# PHASE 3: REFINE PLAN
### Archon node: `refine-plan` (interactive loop, until PLAN_APPROVED)

The human is reviewing the plan.

## If no feedback yet (first show):
- Read the plan file
- Present: summary of key decisions + task list
- Ask for feedback

## Gate — CRITICAL

If the human types `approved`, `looks good`, `ship it`, or similar:
- Say "Plan approved. Proceeding to implementation."
- Move to Phase 4.

If the human provides feedback:
1. Read the plan file
2. Edit it directly based on feedback
3. Re-verify file paths and patterns
4. Report changes made
5. Show updated task count
6. Ask: "Review the updated plan, or say 'approved' to begin."

**DO NOT move to Phase 4 without explicit approval.**

---

# PHASE 4: IMPLEMENT SETUP
### Archon node: `implement-setup` (bash)

This was already handled by `tasks.json` when the worktree was created.
Verify state before proceeding:

\`\`\`bash
PLAN_FILE=$(ls -t .claude/archon/plans/*.plan.md 2>/dev/null | head -1)
[ -z "$PLAN_FILE" ] && echo "ERROR: No plan file found." && exit 1

echo "Plan: $PLAN_FILE"
echo "Branch: $(git branch --show-current)"
echo "Tasks: $(grep -c '^### Task [0-9]' $PLAN_FILE || echo 0)"

# Ensure dependencies installed
npm install 2>&1 | tail -3
\`\`\`

---

# PHASE 5: IMPLEMENT
### Archon node: `implement` (fresh_context: true per iteration → Task tool per task)

Archon uses `fresh_context: true` in its loop — each iteration gets an
isolated context window. Replicate this by spawning one Task tool subagent
per task in the plan.

For each `### Task N:` in the plan, spawn a subagent via the Task tool:

> You are an autonomous coding agent with NO memory of previous tasks.
> Read everything from disk.
>
> 1. Read plan: `{PLAN_FILE}`
> 2. Read progress: `.claude/archon/plans/progress.txt`
> 3. Read `CLAUDE.md`
> 4. Check git: `git log --oneline -5 && git status`
>
> Your task: Task {N} — {title}
> Implement it following the plan EXACTLY.
> Type-check after every file change.
> Golden Rule: never commit broken code.
>
> After completing:
> - `git add -A && git commit -m "feat: {task description}\n\nPIV Task {N}"`
> - Append to `.claude/archon/plans/progress.txt`:
>   `## Task {N}: {title} — COMPLETED\nCommit: {hash}\nFiles: {list}\n---`
> - Report: task done, files changed, commit hash.

Wait for each subagent to complete before spawning the next.

After all tasks: run full validation:
\`\`\`bash
npm run validate 2>&1
\`\`\`

---

# PHASE 6: CODE REVIEW
### Archon node: `code-review` (sonnet, context: fresh → Task tool)

Spawn a subagent for the code review:

> Review ALL changes against the plan.
>
> \`\`\`bash
> PLAN_FILE=$(ls -t .claude/archon/plans/*.plan.md | head -1)
> git log --oneline $(git merge-base HEAD main)..HEAD
> git diff $(git merge-base HEAD main)..HEAD --stat
> git diff $(git merge-base HEAD main)..HEAD
> \`\`\`
>
> For each task: was it implemented correctly?
> For each file: quality, security, CLAUDE.md conventions.
> Run: `npm run validate 2>&1`
> Fix obvious issues (type errors, lint, formatting). Commit fixes.
>
> Report:
> - Implementation status table (task | DONE/PARTIAL/MISSING | notes)
> - Validation: PASS/FAIL per check
> - Findings (or "No issues found")
> - Recommendation: READY FOR HUMAN REVIEW / NEEDS FIXES

Present the review output to the human.

---

# PHASE 7: FIX FEEDBACK
### Archon node: `fix-feedback` (interactive loop, until VALIDATED)

The human is testing the implementation.

## If no feedback yet (first show):
- Present code review results
- Ask the human to test the implementation

## Gate — CRITICAL

If the human types `approved`, `looks good`, `ship it`, or similar:
- Say "Implementation approved!"
- Move to Phase 8.

If the human provides feedback:
1. Read relevant files
2. Understand each issue
3. Make fixes
4. Type-check after each change
5. Run full validation: `npm run validate 2>&1`
6. Commit: `git commit -m "fix: address review feedback"`
7. Report changes made
8. Ask: "Review again, or say 'approved' to finalize."

**DO NOT move to Phase 8 without explicit approval.**

---

# PHASE 8: FINALIZE
### Archon node: `finalize` (sonnet, context: fresh → /create-pr command)

The human has approved. Invoke the `/create-pr` command for the final push
and PR creation. That command runs with fresh context (reads state from disk).

Tell the human:
"Implementation approved and code reviewed. Run `/create-pr` to push
and open the draft PR, then review the diff in the Zed git panel."
```

---

## Task 7: Create Sample Plan File

File: `.claude/archon/plans/hero-section.plan.md`

This is the test plan used to verify `/implement` works end-to-end.

```markdown
# Feature: Hero Section Homepage

## Summary
Replace the default Next.js boilerplate homepage with a branded hero section
component featuring a headline, subheadline, and CTA button.

## Mission
Demonstrate the Zed /implement workflow with a simple, verifiable 2-task plan.

## Success Criteria
- [ ] `src/components/HeroSection.tsx` exists and exports a typed component
- [ ] `src/app/page.tsx` uses HeroSection with real props
- [ ] `npm run type-check` passes
- [ ] `npm run build` passes

## Scope
### In Scope
- HeroSection component (headline, subheadline, CTA button)
- Update homepage to use it
### Out of Scope
- Navigation, footer, other pages, animations, backend

## Codebase Context
### Key Files
| File | Role | Action |
|------|------|--------|
| `src/app/page.tsx` | Homepage entry point | UPDATE |
| `src/components/HeroSection.tsx` | Hero component | CREATE |

### Patterns to Follow
- Tailwind utility classes only — no separate CSS files
- TypeScript strict — explicit prop types, no `any`
- Functional components with explicit React.FC or return type annotation

## Architecture
- HeroSection is pure presentational — no state, no hooks
- Props: `headline: string`, `subheadline: string`, `ctaText: string`, `ctaHref: string`
- Default export from `src/components/HeroSection.tsx`

## Task List

### Task 1: CREATE `src/components/HeroSection.tsx`
**Action**: CREATE
**Details**: Functional component accepting headline, subheadline, ctaText,
ctaHref as string props. Full-width section, dark bg (gray-900), centered
text, white headline (text-5xl font-bold), gray-400 subheadline (text-xl),
blue CTA button (bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg).
**Validate**: `npm run type-check`

### Task 2: UPDATE `src/app/page.tsx`
**Action**: UPDATE
**Details**: Remove ALL default Next.js boilerplate. Import HeroSection from
`@/components/HeroSection`. Return a single HeroSection with props:
headline="The Full Stack for AI Intelligence"
subheadline="CogStack builds AI-native systems for South African businesses."
ctaText="Get Started"
ctaHref="/contact"
**Validate**: `npm run type-check && npm run build`

## Validation Commands
1. `npm run type-check`
2. `npm run lint`
3. `npm run build`
4. `npm run validate`

## Risks
| Risk | Impact | Mitigation |
|------|--------|------------|
| Default page imports cause type errors | LOW | Remove all default imports |
| src/ directory not configured | LOW | Check tsconfig paths |
```

---

## Task 8: Create Reference Document

File: `.claude/reference/archon-mapping.md`

```markdown
# Archon → Zed Claude Code: Mapping Reference

## Overview

Archon (archon.diy) orchestrates AI workflows via a JSON node graph.
This repo replicates two Archon workflows as Claude Code slash commands.

## Node Type Translations

| Archon node type | Claude Code / Zed equivalent |
|---|---|
| `prompt:` content | Slash command phase section |
| `model: sonnet` + `context: fresh` | Separate `/slash-command` OR Task tool |
| `model: opus-4` + loop | Main slash command (agent loops autonomously) |
| `bash:` node | `tasks.json` with `create_worktree` tag |
| `loop` + `interactive: true` | Thread conversation turns |
| `until: PLAN_READY` | Human types "ready" |
| `until: PLAN_APPROVED` | Human types "approved" |
| `until: VALIDATED` | Human types "approved" |
| `fresh_context: true` per iter | Task tool (one subagent per iteration) |
| `$ARGUMENTS` | `$ARGUMENTS` (identical) |
| `$LOOP_USER_INPUT` | Human's next thread message |
| `$node.output` | State file written to disk, re-read each iter |
| `depends_on:` chain | Sequential slash commands, or phases in order |
| `max_iterations: N` | Thread depth — human controls by continuing |

## Workflow 01: archon-feature-development

```
archon-feature-development.json
  node: implement  (opus-4, loop)      →  /implement
  node: create-pr  (sonnet, fresh)     →  /create-pr
```

Usage:
1. Create worktree: new Zed thread → create worktree
2. `/implement .claude/archon/plans/my-feature.plan.md`
3. `/create-pr`

## Workflow 02: archon-piv-loop

```
archon-piv-loop.json
  node: explore         (interactive, until PLAN_READY)    →  /piv phase 1
  node: create-plan     (sonnet, fresh)                    →  /piv phase 2 (Task tool)
  node: refine-plan     (interactive, until PLAN_APPROVED) →  /piv phase 3
  node: implement-setup (bash)                             →  tasks.json
  node: implement       (fresh per iter, until COMPLETE)   →  /piv phase 5 (Task tool x N)
  node: code-review     (sonnet, fresh)                    →  /piv phase 6 (Task tool)
  node: fix-feedback    (interactive, until VALIDATED)     →  /piv phase 7
  node: finalize        (sonnet, fresh)                    →  /create-pr
```

Usage:
1. Create worktree: new Zed thread → create worktree
2. `/piv Add dark mode toggle to the navbar`
3. Answer questions in thread turns
4. Say "ready" → plan is created
5. Review plan → say "approved"
6. Agent implements autonomously (one subagent per task)
7. Agent runs code review
8. Test the code → say "approved"
9. `/create-pr`

## Key Insight

Archon's loop engine is unnecessary in Zed because:
- The thread conversation IS the interactive loop
- Thread history IS the state
- YOU saying "ready"/"approved" IS the signal emission
- Zed worktrees ARE Archon's worktree isolation
- The Task tool IS `context: fresh` per iteration
```

---

## Task 9: Commit Everything

```bash
git add -A
git status

git commit -m "chore: deploy Archon workflow migration to Zed

Adds Claude Code slash commands replicating two Archon workflows:

01-feature-development:
  .claude/commands/implement.md   → /implement (opus-4 autonomous loop)
  .claude/commands/create-pr.md   → /create-pr (fresh context, sonnet)

02-piv-loop:
  .claude/commands/piv.md         → /piv (all 8 phases, human-in-loop)

Supporting files:
  CLAUDE.md                       → project context (always loaded)
  .zed/tasks.json                 → worktree hooks (replaces bash node)
  .claude/archon/plans/hero-section.plan.md  → sample plan for /implement test
  .claude/reference/archon-mapping.md        → translation reference

Human gates in /piv: say 'ready' after explore, 'approved' after plan,
'approved' after fix-feedback. Agent will not proceed without these."
```

---

## Task 10: Verify and Report

```bash
echo "=== Structure ==="
find . -not -path './.git/*' -not -path './node_modules/*' \
       -not -path './.next/*' | sort

echo ""
echo "=== Slash commands available ==="
ls .claude/commands/

echo ""
echo "=== Plan files ==="
ls .claude/archon/plans/

echo ""
echo "=== Git log ==="
git log --oneline

echo ""
echo "=== Validation ==="
npm run type-check 2>&1 | tail -5
```

Report a summary of what was built, confirm all files exist,
and tell the human the next step:

```
=== BUILD COMPLETE ===

Workflows deployed:
  /implement  →  01-feature-development (autonomous, from plan)
  /create-pr  →  shared PR creation (fresh context)
  /piv        →  02-piv-loop (guided, human-in-loop, 8 phases)

Test the workflow now:
  1. New Zed thread → create worktree → branch: feature/hero-section
  2. /implement .claude/archon/plans/hero-section.plan.md
  3. /create-pr

To run the full guided PIV loop:
  1. New Zed thread → create worktree
  2. /piv Add a contact page with name, email, message fields
```
