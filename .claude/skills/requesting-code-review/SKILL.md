---
name: requesting-code-review
description: Use when completing tasks, implementing major features, or before merging to verify work meets requirements
---

# Requesting Code Review

Dispatch superpowers:code-reviewer subagent to catch issues before they cascade. The reviewer gets precisely crafted context for evaluation — never your session's history.

**Core principle:** Review early, review often.

## When to Request Review

**Mandatory:**

- After each task in subagent-driven development
- After completing major feature
- Before merge to main

**Optional but valuable:**

- When stuck (fresh perspective)
- Before refactoring (baseline check)
- After fixing complex bug

## How to Request

**1. Get git SHAs**

```bash
git log --oneline -5
```

**2. Dispatch code-reviewer subagent** (fill template at code-reviewer.md)

**3. Act on feedback:**

- Fix Critical immediately
- Important before proceeding
- Minor later
- Push back if wrong (use receiving-code-review skill)

## Example Workflow

```
# After completing a task
git add -A && git commit -m "feat: implement user authentication"

# Get the commit range
git log --oneline -3

# Dispatch reviewer with the commit range
# (Use code-reviewer.md template)
```

## Integration

- **subagent-driven-development** — triggers review after each task
- **receiving-code-review** — use when processing review feedback
- **finishing-a-development-branch** — review before merge
