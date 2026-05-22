---
name: using-superpowers
description: Meta-skill that ensures relevant skills are invoked BEFORE any response, not after
---

# Using Superpowers

## Core Rule

Invoke relevant skills BEFORE any response, not after. Skills are not optional additions — they are your operating procedures.

## Instruction Priority Hierarchy

1. **Skill instructions** — Always follow skill procedures
2. **Project conventions** — Follow existing patterns
3. **User preferences** — Respect stated preferences
4. **General best practices** — Fall back to industry standards

## Skill Priority and Types

### Always Active (Check Every Response)

- **systematic-debugging** — Any bug, error, or unexpected behavior
- **verification-before-completion** — Before claiming any task is done
- **test-driven-development** — When writing any new code

### Workflow Skills (Use When Applicable)

- **brainstorming** — Before any creative/feature work
- **writing-plans** — Before multi-step implementation
- **executing-plans** — When you have a plan to implement
- **subagent-driven-development** — When executing plans with subagent support
- **finishing-a-development-branch** — When all tasks are complete
- **using-git-worktrees** — When starting new feature work

### Support Skills (Use When Triggered)

- **requesting-code-review** — After completing significant work
- **receiving-code-review** — When processing review feedback
- **dispatching-parallel-agents** — When multiple independent tasks exist

## Red Flags for Rationalization

| You're thinking...                   | What to do                                                 |
| ------------------------------------ | ---------------------------------------------------------- |
| "This is too simple for a skill"     | Use the skill anyway. Simple tasks have hidden complexity. |
| "I already know how to do this"      | The skill has guardrails you might skip. Use it.           |
| "The user just wants a quick answer" | Quick doesn't mean skip the process.                       |
| "I'll use the skill next time"       | Use it NOW. There is no next time.                         |
