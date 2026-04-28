# Learn Zed Editor — Git Workflows, Threads & Worktrees

> A hands-on learning repo: master the Zed Editor's AI-native workflow
> using real git worktrees, Claude Code threads, and Cole Medin's
> Archon-inspired PIV Loop methodology.

---

## What This Repo Is

This is not a throwaway project. It started as a proof-of-concept for
migrating [Archon](https://archon.diy/) AI workflows into the Zed Editor —
and became something more useful: a living, documented example of a modern
AI-assisted git workflow that you can learn from and build on.

Every commit, every PR, every slash command here is real. The documentation
is the curriculum. The workflow is the lesson.

---

## What You Will Learn

- **Zed Editor** — threads, worktrees, the agent panel, slash commands
- **Claude Code via ACP** — how it differs from Zed's own agent, OAuth vs API key
- **The Rules System** — `CLAUDE.md`, `.claude/rules/`, slash commands, `@` injection
- **Git Worktrees** — parallel feature development without branch switching
- **The PIV Loop** — Plan → Implement → Validate, the foundational AI coding methodology
- **Archon → Zed Migration** — replacing a visual orchestrator with native editor primitives

---

## The Two Workflows (migrated from Archon)

### `/implement` — Feature Development (autonomous)

Takes an existing plan file → implements all tasks → commits each → hands off to `/create-pr`.

```
You have a plan → /implement .claude/archon/plans/my-feature.plan.md
Agent implements task by task, commits after each
→ /create-pr   (fresh context, push + draft PR)
```

Migrated from: `archon-feature-development` (2 nodes)

### `/piv` — PIV Loop (guided, human-in-the-loop)

Full Plan → Implement → Validate cycle. You stay in the loop at every phase.

```
/piv Add a contact page with form validation
  ↓
[EXPLORE]   Agent asks questions → you answer → say "ready"
[PLAN]      Agent writes plan → you review → say "approved"
[IMPLEMENT] Agent implements task by task (subagent per task)
[REVIEW]    Agent reviews all changes
[VALIDATE]  You test → give feedback → say "approved"
  ↓
/create-pr
```

Migrated from: `archon-piv-loop` (8 nodes)

---

## Repo Structure

```
.claude/
  commands/
    implement.md        ← /implement slash command
    create-pr.md        ← /create-pr slash command
    piv.md              ← /piv slash command (full PIV loop)
  archon/plans/         ← implementation plan files (.plan.md)
  reference/
    archon-mapping.md   ← Archon → Zed translation reference
.zed/
  tasks.json            ← worktree hooks (replaces Archon bash nodes)
CLAUDE.md               ← project context (auto-read every session)
```

---

## Worktree Workflow

Always create worktrees via the terminal on desktop-wsl:

```bash
# Create a worktree for a new feature
git worktree add ~/projects/worktrees/zed-piv-poc/<feature> -b feature/<name>

# In Zed: Ctrl+Shift+P → "add folder to project" → select worktree path
# New thread → /piv <description>  OR  /implement <plan-file>

# Clean up after merge
git worktree remove ~/projects/worktrees/zed-piv-poc/<feature>
git branch -d feature/<name>
git worktree prune
```

> **Note**: Do not use Zed's GUI to create worktrees when running on WSL2 —
> it constructs broken Windows-style paths. Use the terminal.

---

## Getting Started

```bash
git clone https://github.com/journeyman33/zed-piv-poc.git
cd zed-piv-poc
npm install

# Open in Zed
zed .

# Run the dev server
npm run dev -- --hostname 0.0.0.0
```

---

## Progress

- [x] Scaffold Next.js 15 app
- [x] Deploy `/implement` + `/create-pr` (01-feature-development)
- [x] Deploy `/piv` (02-piv-loop)
- [x] Prove `/implement` end-to-end — hero section feature, PR merged
- [ ] Prove `/piv` end-to-end — contact page feature
- [ ] Redesign as learning site with documentation as content
- [ ] Deploy to Vercel

---

## Credits

- **Cole Medin** — Archon workflow design (archon.diy)
- **Anthropic** — Claude Code, Claude Max
- **Zed Industries** — Zed Editor

---

*Built in Johannesburg, South Africa 🇿🇦*
