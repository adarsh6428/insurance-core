---
name: subagent-driven-development
description: Use when executing a plan by dispatching fresh subagents for each task with two-stage review
---

# Subagent-Driven Development

## Overview

Execute implementation plans by dispatching a fresh subagent for each task. Each task goes through implementation → spec compliance review → code quality review.

**Announce at start:** "I'm using subagent-driven-development to execute this plan."

## The Process

### For Each Task in the Plan:

1. **Dispatch Implementer** — Fresh subagent with full task context (see implementer-prompt.md)
2. **Spec Compliance Review** — Dispatch reviewer to verify implementation matches spec (see spec-reviewer-prompt.md)
3. **Code Quality Review** — Dispatch reviewer to check code quality (see code-quality-reviewer-prompt.md)
4. **Handle Results** — Act on review findings before moving to next task

### Implementer Statuses

- **DONE** — Task complete, proceed to review
- **DONE_WITH_CONCERNS** — Task complete but agent flagged issues; review concerns before proceeding
- **BLOCKED** — Agent couldn't complete; investigate blocker
- **NEEDS_CONTEXT** — Agent needs more information; provide it and re-dispatch

### Review Flow

```
Implementer → Spec Review → Code Quality Review → Next Task
     ↓              ↓               ↓
  BLOCKED?      ISSUES?         ISSUES?
     ↓              ↓               ↓
  Investigate    Fix & Re-review  Fix & Re-review
```

## Model Selection

- **Implementer**: Use the most capable model available for complex tasks
- **Reviewers**: Can use a faster model since they're evaluating, not creating
- **Simple tasks**: A faster model may suffice for implementation too

## Prompt Templates

- **Implementer**: See `implementer-prompt.md`
- **Spec Reviewer**: See `spec-reviewer-prompt.md`
- **Code Quality Reviewer**: See `code-quality-reviewer-prompt.md`

## Example Workflow

```
Plan has 5 tasks:

Task 1: Database migration
  → Dispatch implementer (implementer-prompt.md template)
  → Implementation complete (DONE)
  → Dispatch spec reviewer → APPROVED
  → Dispatch code quality reviewer → APPROVED
  → ✓ Move to Task 2

Task 2: API endpoint
  → Dispatch implementer
  → Implementation complete (DONE_WITH_CONCERNS: "unsure about error format")
  → Review concern, provide guidance
  → Re-dispatch with clarification
  → DONE → Reviews pass
  → ✓ Move to Task 3

...and so on
```

## Advantages

- Fresh context for each task (no context pollution)
- Two-stage review catches both spec and quality issues
- Each task is independently verifiable
- Easy to re-do a single task without affecting others

## Red Flags

- Skipping reviews to save time → STOP, reviews prevent cascading issues
- Passing session history to subagent → STOP, craft precise prompts
- Not handling BLOCKED/NEEDS_CONTEXT → STOP, investigate before continuing
- Implementing multiple tasks in one agent → STOP, one task per agent

## Integration

- **writing-plans** — Creates the plan this skill executes
- **requesting-code-review** — Used for the review stages
- **finishing-a-development-branch** — Used after all tasks complete
- **dispatching-parallel-agents** — Can parallelize independent tasks
