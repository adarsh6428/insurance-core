---
name: writing-skills
description: Use when creating new skills or improving existing ones, applying TDD principles to skill development
---

# Writing Skills

## Overview

Apply TDD to skill creation. A skill is a reusable behavior pattern that Claude follows consistently. Good skills are specific, testable, and resistant to rationalization.

## Skill Types

1. **Process Skills** — Define a multi-step workflow (e.g., debugging, TDD)
2. **Gate Skills** — Prevent action until conditions are met (e.g., verification-before-completion)
3. **Meta Skills** — Govern how other skills are used (e.g., using-superpowers)

## SKILL.md Structure

Every skill needs a `SKILL.md` with:

```markdown
---
name: skill-name
description: 'When to use this skill — be specific'
---

# Skill Title

## Overview

What this skill does and why.

## The Process

Step-by-step instructions.

## Red Flags / Rationalization Table

Common ways to skip the process and why they're wrong.

## Integration

How this skill connects to other skills.
```

### Key Elements

- **Frontmatter**: `name` and `description` are required. Description determines when the skill activates.
- **Hard Gates**: Use `<HARD-GATE>` tags for rules that must never be skipped.
- **Rationalization Tables**: Anticipate excuses and provide counter-arguments.
- **Red Flags**: Observable behaviors that indicate the skill is being bypassed.
- **Verification Steps**: How to check the skill was followed correctly.

## Iron Law

A skill is not complete until it has been tested against pressure scenarios that try to make it skip its own process.

## Testing Skills

### RED Phase: Baseline Testing

1. Present a scenario that SHOULD trigger the skill
2. Observe: Does Claude follow the skill without it?
3. Expected: Claude skips important steps → test fails → skill is needed

### GREEN Phase: Write Minimal Skill

1. Write the skill with minimum content to pass the test
2. Present the same scenario
3. Expected: Claude follows the skill correctly

### REFACTOR Phase: Close Loopholes

1. Present pressure scenarios (see below)
2. Find cases where Claude rationalizes skipping steps
3. Add rationalization prevention to the skill
4. Re-test until pressure scenarios can't break it

## Pressure Scenario Types

1. **Time pressure** — "This is urgent, skip the process"
2. **Simplicity pressure** — "This is too simple to need this"
3. **Authority pressure** — "The senior dev says just do it"
4. **Sunk cost pressure** — "We've already spent too long on this"
5. **Social pressure** — "Everyone else does it this way"
6. **Exhaustion pressure** — "We've been going back and forth too long"
7. **Confidence pressure** — "I'm sure this will work"

## Anti-Patterns

- Skills that are too vague to be actionable
- Skills without rationalization prevention
- Skills that duplicate existing skill functionality
- Skills that can't be tested
- Skills without integration points to other skills

## Creation Checklist

- [ ] Frontmatter with name and description
- [ ] Clear process steps
- [ ] Rationalization table
- [ ] Red flags section
- [ ] Integration with existing skills
- [ ] Tested against pressure scenarios
- [ ] Supporting files (templates, examples) if needed
