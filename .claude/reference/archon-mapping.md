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
