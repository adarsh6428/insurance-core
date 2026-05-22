---
name: writing-plans
description: Use when you have a spec or requirements for a multi-step task, before touching code
---

# Writing Plans

## Overview

Write comprehensive implementation plans assuming the engineer has zero context for our codebase and questionable taste. Document everything they need to know: which files to touch for each task, code, testing, docs they might need to check, how to test it. Give them the whole plan as bite-sized tasks. DRY. YAGNI. TDD. Frequent commits.

**Save plans to:** `docs/superpowers/plans/YYYY-MM-DD-<feature-name>.md`

- (User preferences for plan location override this default)

## Scope Check

Before writing a plan, check: does the spec cover multiple independent subsystems? If so, suggest breaking into separate plans. Each plan should be independently implementable and verifiable.

## File Structure

Map the file structure before defining tasks:

1. List all files that will be created or modified
2. For each file, define its responsibility
3. Design units with clear boundaries
4. Prefer smaller, focused files over large monoliths

## Bite-Sized Task Granularity

Each step is one action (2-5 minutes):

- Write a test
- Run the test (verify it fails)
- Implement the code
- Run the test (verify it passes)
- Commit

## Plan Document Header

Every plan starts with:

```markdown
# Plan: [Feature Name]

## Goal

[One sentence: what does this accomplish?]

## Architecture

[How does this fit into the existing system?]

## Tech Stack

[Relevant technologies and versions]

## Execution

Execute this plan using superpowers:subagent-driven-development (recommended)
or superpowers:executing-plans (if subagents unavailable).
```

## Task Structure

Each task includes:

````markdown
### Task N: [Name]

**Files:**

- Create: `path/to/new-file.ts` — [responsibility]
- Modify: `path/to/existing-file.ts` — [what changes]
- Test: `path/to/test-file.test.ts` — [what it tests]

**Steps:**

- [ ] Write test for [specific behavior]
- [ ] Run test — verify it fails
- [ ] Implement [specific code]
- [ ] Run test — verify it passes
- [ ] Run full test suite
- [ ] Commit: "[conventional commit message]"

**Code:**

```typescript
// Exact code samples when helpful
```
````

**Verification:**

```bash
npm test -- --grep "specific test"
# Expected output: X tests passed
```

```

## Plan Review Loop

After writing the plan:
1. Dispatch plan-document-reviewer subagent (see plan-document-reviewer-prompt.md)
2. Fix issues and re-dispatch until approved
3. Max 3 iterations, then surface to human

## Execution Handoff

After the plan is reviewed and approved, offer:

1. **Subagent-Driven** (recommended) — Use superpowers:subagent-driven-development
2. **Inline Execution** — Use superpowers:executing-plans

Recommend subagent-driven for plans with 3+ tasks.
```
