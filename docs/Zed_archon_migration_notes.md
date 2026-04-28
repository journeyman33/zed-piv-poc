# Zed Editor + Claude Code — Rules System & Archon Migration
**Session date**: 2026-04-28  
**Project**: `journeyman33/zed-piv-poc`  
**Repo**: https://github.com/journeyman33/zed-piv-poc

---

## 1. What We Set Out To Do

Replicate two **Archon** (archon.diy) AI orchestration workflows as native
Claude Code slash commands inside the Zed Editor — eliminating the external
orchestrator entirely.

---

## 2. Key Realisation: You Were Already Using Claude Code ACP

The Zed agent panel is **not** Zed's first-party agent. It is **Claude Code
via ACP (Anthropic Connection Protocol)** — authenticated via your Claude Max
OAuth subscription. Evidence:

- Input bar says "Message Claude Agent" (not "Message Zed Agent")
- "Bypass Permissions" toggle present (Claude Code specific)
- `CLAUDE.md` auto-read at session start
- Flat-fee billing via Claude Max — not per-token API billing
- "Sign In" top-right is for Zed's own account (collab features) — irrelevant

---

## 3. The Claude Code Rules System — Complete Map

### 3.1 The Four Context Levels (cascade order)

```
Level 1: ~/.claude/CLAUDE.md              Global — all projects, always loaded
Level 2: <project>/CLAUDE.md             Project-wide — auto-loaded every session
Level 3: <project>/.claude/rules/*.md    Path-scoped rules (YAML frontmatter)
Level 4: <project>/CLAUDE.local.md       Your machine only — gitignored
```

**Critical**: Keep `CLAUDE.md` under ~60 lines. Beyond that, Claude's attention
degrades and sections get ignored. Offload detail to `.claude/rules/`.

### 3.2 Path-Scoped Rules (`.claude/rules/`)

Rules activate only when editing matching files:

```yaml
---
paths:
  - "src/components/**"
  - "src/app/**/*.tsx"
---
# Component Rules
Always use Tailwind. Never inline styles...
```

No frontmatter = always loaded regardless of file context.

### 3.3 Slash Commands (`.claude/commands/`)

Markdown files become `/command-name` in the agent panel.

```
SCOPE       SOURCE                          VISIBLE IN
user        ~/.claude/commands/*.md         ALL projects
project     ./.claude/commands/*.md         This project only
built-in    Claude Code internals           ALL projects
```

**Project scope is portable** — anyone who clones the repo gets the commands.
**User scope travels with you** — your personal workflow across all repos.

Frontmatter format:
```markdown
---
description: What this command does
argument-hint: [what to pass as $ARGUMENTS]
---
# Command content here
Use $ARGUMENTS for input passed after the slash command name.
```

### 3.4 Context Injection (`@` mentions)

In any thread message, `@filename` injects that file into context on demand:

```
@.claude/PRD.md                    → inject product requirements
@.agents/plans/frontend.md         → inject a specific plan
@src/components/Header.tsx         → inject a file for review
```

### 3.5 Built-in Slash Commands

```
/help     /clear     /compact    /memory
/init     /review    /vim        /doctor
/bug      /bash
```

---

## 4. Archon → Zed: The Complete Conceptual Mapping

### 4.1 What Archon Does

Archon orchestrates AI workflows via a JSON node graph. Each node has a type,
model, context window, and dependencies. The graph routes between nodes
automatically based on signal emissions.

### 4.2 What Replaces Archon in Zed

```
ARCHON                          CLAUDE CODE IN ZED (ACP)
──────────────────────────────  ────────────────────────────────────
Archon = orchestrator           Claude = self-orchestrating agent
Node prompt                     Slash command phase section
context: fresh node             Separate /slash-command OR Task tool
bash node                       tasks.json (create_worktree tag)
Interactive loop + signal       Thread conversation turns + gate phrase
until: PLAN_READY               Human types "ready"
until: PLAN_APPROVED            Human types "approved"
until: VALIDATED                Human types "approved"
fresh_context: true per iter    Task tool (subagent per iteration)
$ARGUMENTS                      $ARGUMENTS (identical)
$LOOP_USER_INPUT                Human's next thread message
$node.output                    State file written to disk, re-read
depends_on: chain               Sequential slash commands / phases
max_iterations: N               Thread depth — human controls
Web UI                          Zed thread panel
Archon worktree manager         git worktree CLI + Zed worktree UI
Web UI diff view                Zed git panel (right sidebar)
```

### 4.3 Key Insight

> Archon's loop engine is unnecessary in Zed because the thread conversation
> IS the interactive loop. Thread history IS the state. You saying
> "ready"/"approved" IS the signal emission.

---

## 5. The Two Workflows Migrated

### 5.1 `archon-feature-development` → `/implement` + `/create-pr`

**Archon JSON:**
```json
{
  "nodes": [
    { "id": "implement", "model": "claude-opus-4", "loop": true },
    { "id": "create-pr", "context": "fresh", "model": "sonnet" }
  ]
}
```

**Zed equivalent:**
```
/implement <plan-file>    → autonomous task loop, commits per task
/create-pr                → separate command = fresh context window
```

**Files created:**
```
.claude/commands/implement.md    ← /implement slash command
.claude/commands/create-pr.md    ← /create-pr slash command
.claude/archon/plans/*.plan.md   ← plan files (input to /implement)
.zed/tasks.json                  ← worktree hooks (bash node replacement)
```

**Plan file structure** (`.plan.md`):
```
# Feature: {Title}
## Summary / Mission / Success Criteria / Scope
## Codebase Context (key files table, patterns to follow)
## Architecture (decisions with rationale)
## Task List (### Task N: sections — atomic, verifiable)
## Validation Commands / Risks
```

### 5.2 `archon-piv-loop` → `/piv`

**8 Archon nodes → 8 phases in one slash command:**

```
Phase 1: EXPLORE        ← interactive loop → human says "ready"
Phase 2: CREATE PLAN    ← Task tool subagent (fresh context)
Phase 3: REFINE PLAN    ← interactive loop → human says "approved"
Phase 4: IMPL SETUP     ← tasks.json already fired on worktree create
Phase 5: IMPLEMENT      ← Task tool per task (fresh_context: true)
Phase 6: CODE REVIEW    ← Task tool subagent (fresh context)
Phase 7: FIX FEEDBACK   ← interactive loop → human says "approved"
Phase 8: FINALIZE       ← calls /create-pr
```

**Human gates (do not proceed without these phrases):**
1. After EXPLORE: type **"ready"**
2. After REFINE PLAN: type **"approved"**
3. After FIX FEEDBACK: type **"approved"**

---

## 6. Repository Structure Built

```
~/projects/zed-piv-poc/
├── CLAUDE.md                              ← Project context (always loaded)
├── src/
│   ├── app/page.tsx                       ← Updated by /implement
│   └── components/HeroSection.tsx         ← Created by /implement
├── .claude/
│   ├── commands/
│   │   ├── implement.md                   ← /implement (workflow 01, node 1)
│   │   ├── create-pr.md                   ← /create-pr (workflow 01, node 2)
│   │   └── piv.md                         ← /piv (workflow 02, all 8 phases)
│   ├── archon/
│   │   └── plans/
│   │       └── hero-section.plan.md       ← Sample plan (used in test)
│   └── reference/
│       └── archon-mapping.md              ← Translation reference
└── .zed/
    └── tasks.json                         ← Worktree hooks
```

**GitHub**: https://github.com/journeyman33/zed-piv-poc  
**PR merged**: https://github.com/journeyman33/zed-piv-poc/pull/1

---

## 7. Workflow Proven: `/implement` + `/create-pr`

**Test run against `hero-section.plan.md`:**

```
✅ Plan loaded from .claude/archon/plans/hero-section.plan.md
✅ Task 1: CREATE src/components/HeroSection.tsx
          commit: 54e6ff7 feat: add HeroSection component
✅ Task 2: UPDATE src/app/page.tsx
          commit: ef0c1fc feat: replace boilerplate homepage with HeroSection
✅ Agent fixed real bugs autonomously:
          - NODE_ENV=production blocked devDependency install
          - next lint removed in Next.js 16 → switched to eslint directly
          commit: ce4e9cb fix: update validate script for Next.js 16
✅ Validation: PASS (type-check + lint + build)
✅ /create-pr: pushed branch, opened draft PR
✅ PR merged via GitHub UI
✅ Worktree cleaned up
```

---

## 8. Worktree Workflow — Lessons Learned

### Always create worktrees via CLI on desktop-wsl

```bash
# CORRECT — CLI on WSL
git worktree add ~/projects/worktrees/<repo>/<feature> -b feature/<name>

# WRONG — Zed GUI on WSL creates broken paths with backslashes
# Zed passes Windows-style paths to WSL git → literal backslash dirs
```

### Full worktree lifecycle

```bash
# Create
git worktree add ~/projects/worktrees/zed-piv-poc/my-feature -b feature/my-feature

# Verify
git worktree list

# Open in Zed (from inside Zed)
# Ctrl+Shift+P → "workspace: add folder to project"
# Navigate to ~/projects/worktrees/zed-piv-poc/my-feature

# Clean up after merge
git checkout main
git pull origin main
git worktree remove ~/projects/worktrees/zed-piv-poc/my-feature
git branch -d feature/my-feature
git worktree prune    # cleans stale registrations
```

### Broken worktree cleanup

```bash
git worktree prune
git worktree remove --force "<broken-path>"
git worktree list    # verify clean
```

---

## 9. Auth & Environment Notes

```bash
# GitHub CLI auth conflict
unset GITHUB_TOKEN    # always run before gh CLI commands
                      # GITHUB_TOKEN env var (set by other tools) 
                      # overrides stored gh credentials with bad token

# gh auth status
gh auth status        # should show: journeyman33, ~/.config/gh/hosts.yml

# Zed agent model
# Bottom bar shows: Default (recommended) | High
# This is Claude Sonnet 4.6 via Claude Code ACP (OAuth, flat-fee)
# NOT Zed Pro (separate subscription) 
# NOT BYOK API key (per-token billing)
```

---

## 10. Next Session: Test `/piv`

```bash
# Setup
cd ~/projects/zed-piv-poc
git checkout main && git pull origin main
git worktree add ~/projects/worktrees/zed-piv-poc/contact-page \
  -b feature/contact-page

# In Zed: Ctrl+Shift+P → add folder to project
# → ~/projects/worktrees/zed-piv-poc/contact-page

# New thread → type:
/piv Add a contact page with name, email, message fields and form validation
```

**What to expect:**
1. Agent explores codebase, asks 4-6 questions about scope/approach
2. You answer in thread turns
3. You say **"ready"** → agent writes plan to `.claude/archon/plans/`
4. You review plan → give feedback or say **"approved"**
5. Agent implements task-by-task (subagent per task)
6. Agent runs code review, presents findings
7. You test → say **"approved"**
8. Run `/create-pr`

---

## 11. Cheatsheet: Daily Zed + Claude Code Workflow

```
NEW FEATURE SESSION
───────────────────
1. cd ~/projects/<repo>
2. git worktree add ~/projects/worktrees/<repo>/<feature> -b feature/<name>
3. In Zed: Ctrl+Shift+P → "add folder to project" → select worktree path
4. New thread under the worktree project
5. /piv <description>          ← guided: explore → plan → implement → review
   OR
   /implement <plan-file>      ← autonomous: implement existing plan directly
6. Human gates: "ready" and "approved" at each phase
7. /create-pr                  ← push + open draft PR
8. Review diff in Zed git panel (right sidebar) → merge on GitHub
9. git worktree remove + git branch -d + git worktree prune

USEFUL COMMANDS
───────────────
unset GITHUB_TOKEN              # before any gh CLI command
git worktree list               # see all worktrees
git worktree prune              # clean stale registrations
/commit                         # quick conventional commit (user command)
/create-prd <filename>          # generate PRD from conversation (user command)
```
