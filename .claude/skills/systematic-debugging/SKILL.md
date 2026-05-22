---
name: systematic-debugging
description: Use when encountering any bug, test failure, or unexpected behavior, before proposing fixes
---

# Systematic Debugging

## Overview

Random fixes waste time and create new bugs. Quick patches mask underlying issues.

**Core principle:** ALWAYS find root cause before attempting fixes. Symptom fixes are failure.

**Violating the letter of this process is violating the spirit of debugging.**

## The Iron Law

NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST

## The Four Phases

### Phase 1: Root Cause Investigation

1. **Read Error Messages Carefully** — The error message often tells you exactly what's wrong
2. **Reproduce Consistently** — If you can't reproduce it, you can't verify a fix
3. **Check Recent Changes** — `git log`, `git diff` — what changed recently?
4. **Gather Evidence in Multi-Component Systems** — Log at each component boundary
5. **Trace Data Flow** — Follow the data from input to error (see root-cause-tracing.md)

### Phase 2: Pattern Analysis

1. **Find Working Examples** — What similar code works correctly?
2. **Compare Against References** — Read reference implementations COMPLETELY
3. **Identify Differences** — What's different between working and broken?
4. **Understand Dependencies** — What does this code depend on?

### Phase 3: Hypothesis and Testing

1. **Form Single Hypothesis** — "The bug is caused by X because Y"
2. **Test Minimally** — Change ONE variable at a time
3. **Verify Before Continuing** — Did the fix actually work?
4. **When You Don't Know** — Say so. Don't guess.

### Phase 4: Implementation

1. **Create Failing Test Case** — Prove the bug exists with a test
2. **Implement Single Fix** — One fix for one root cause
3. **Verify Fix** — Run the failing test, then the full suite
4. **If Fix Doesn't Work** after 3+ attempts: Question Architecture
5. **Discuss with human partner** before more fixes

## Red Flags

| You're thinking...                              | What to do instead                  |
| ----------------------------------------------- | ----------------------------------- |
| "Let me just try this quick fix"                | STOP. Find root cause first         |
| "I'll add a workaround"                         | STOP. Workarounds hide bugs         |
| "This should work, I don't know why it doesn't" | STOP. Investigate, don't guess      |
| "Let me change multiple things at once"         | STOP. One change at a time          |
| "The error message is misleading"               | STOP. Read it again, carefully      |
| "This worked before so it should still work"    | STOP. Something changed — find what |

## Quick Reference

```
BUG FOUND
  → Read error message (CAREFULLY)
  → Reproduce
  → Check recent changes
  → Trace data flow
  → Find working example
  → Compare
  → Form hypothesis
  → Test ONE thing
  → Verify
  → Write failing test
  → Fix
  → Verify again
```

## Supporting Techniques

- **Root Cause Tracing** — See root-cause-tracing.md
- **Condition-Based Waiting** — See condition-based-waiting.md (replace arbitrary timeouts)
- **Defense in Depth** — See defense-in-depth.md (validate at every layer)
- **Find Polluter** — See find-polluter.sh (bisect which test creates unwanted state)
