---
name: dispatching-parallel-agents
description: Use when multiple independent problems need solving simultaneously to maximize throughput
---

# Dispatching Parallel Agents

## Overview

When you have multiple independent problems to solve, dispatch one agent per problem domain. This maximizes throughput and keeps each agent's context focused.

**Announce at start:** "I'm dispatching parallel agents for [list of tasks]."

## When to Use

- Multiple independent tasks with no dependencies between them
- Tasks that each need significant context but don't share context
- When sequential execution would waste time on independent work

## When NOT to Use

- Tasks that depend on each other's output
- A single task that should stay in one context
- When you need to coordinate state between tasks

## Patterns

### One Agent Per Problem Domain

```
Agent 1: "Implement the API endpoint for user creation"
Agent 2: "Write the database migration for the users table"
Agent 3: "Create the frontend form component"
```

Each agent gets:

- Complete context for its domain
- Clear boundaries on what it owns
- Specific success criteria

### Prompt Structure

Each agent prompt should include:

1. **What to do** — Clear, specific task description
2. **Context** — Everything the agent needs to know (don't make it discover)
3. **Boundaries** — What files/areas it owns vs. should not touch
4. **Success criteria** — How to verify the task is complete
5. **Report format** — What to report back

### Common Mistakes

- **Overlapping ownership** — Two agents editing the same file → merge conflicts
- **Missing context** — Agent has to spend time discovering what you already know
- **Vague boundaries** — "Handle the frontend" is too broad
- **No verification** — Agent reports done but work isn't verified

## Real Examples

### Good: Three agents, clear boundaries

```
Agent 1: "Add the `created_at` column to the orders table migration"
Agent 2: "Update the Order model to include the new timestamp field"
Agent 3: "Add the timestamp display to the order detail component"
```

### Bad: Overlapping scope

```
Agent 1: "Implement the new order feature backend"
Agent 2: "Implement the new order feature frontend"
# Both might touch shared types, API contracts, etc.
```

## Collecting Results

After all agents complete:

1. Review each agent's output
2. Check for conflicts or inconsistencies
3. Run full test suite
4. Integrate if needed

## Integration with Other Skills

- **subagent-driven-development** uses this pattern for task execution
- **requesting-code-review** can dispatch reviewer agents in parallel
- **executing-plans** may dispatch parallel agents for independent tasks
