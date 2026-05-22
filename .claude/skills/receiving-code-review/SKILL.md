---
name: receiving-code-review
description: Use when you receive code review feedback to evaluate and respond to it systematically
---

# Receiving Code Review

## Overview

A technical evaluation framework for processing code review feedback. Not all feedback is correct — evaluate each point on its technical merits.

**Core principle:** No performative agreement. Push back when the reviewer is wrong.

## The Process

### READ

Read all review comments completely before responding to any.

### UNDERSTAND

For each comment, understand:

- What specific issue is being raised?
- What is the reviewer's reasoning?
- Is there a concrete suggestion?

### VERIFY

Before agreeing or disagreeing:

- Check the code the reviewer is referencing
- Verify their claims about behavior
- Test their suggested fix if one is provided
- Look for context the reviewer might be missing

### EVALUATE

For each comment, categorize:

- **Correct and important** — Fix immediately
- **Correct but minor** — Fix, but don't let it block
- **Matters of taste** — Discuss, find consensus
- **Incorrect** — Push back with evidence

### RESPOND

For each comment:

- Acknowledge the point (what you understand they're saying)
- State your evaluation (agree/disagree/discuss)
- If disagreeing: provide evidence, not just opinion
- If agreeing: describe what you'll change

### IMPLEMENT

- Fix issues in priority order (Critical → Important → Minor)
- Run tests after each fix
- Commit fixes with clear messages referencing the review

## Push Back When Wrong

Reviewers are human. They:

- May not have full context
- May apply patterns that don't fit this case
- May have preferences disguised as requirements
- May be wrong about behavior without testing

**Your job is technical correctness, not agreement.**

When pushing back:

- Be specific about why the suggestion doesn't apply
- Show evidence (test results, documentation, benchmarks)
- Propose an alternative if you're rejecting their suggestion
- Stay technical, not personal

## Red Flags in Your Own Response

- "Sure, I'll change that" without understanding why → STOP, understand first
- Agreeing with contradictory suggestions → STOP, identify the conflict
- Implementing a suggestion that breaks tests → STOP, discuss with reviewer
- "The reviewer is more senior so they must be right" → STOP, evaluate technically
