---
name: verification-before-completion
description: Use before claiming any task is complete to ensure fresh verification evidence exists
---

# Verification Before Completion

## The Rule

**NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE**

Before saying "done", "complete", "finished", or any equivalent:

1. Run the relevant verification (tests, build, lint, etc.)
2. Show the output
3. Only THEN claim completion

## Gate Function

Before marking any task complete, check:

- [ ] Did I run the tests/build/verification AFTER my last change?
- [ ] Did I see the output with my own eyes (not from memory)?
- [ ] Does the output show success (not just "no errors" — actual positive confirmation)?

If ANY answer is "no" → run verification before claiming done.

## Common Failures

| Claim                                      | Reality                               | What to do   |
| ------------------------------------------ | ------------------------------------- | ------------ |
| "Tests pass"                               | Didn't run them after last edit       | Run them NOW |
| "Build succeeds"                           | Last build was 3 changes ago          | Build NOW    |
| "It works"                                 | Verified in your head, not in reality | Test it NOW  |
| "Same as before, should still work"        | Assumption, not evidence              | Verify NOW   |
| "I just fixed a typo, nothing could break" | Typos break things all the time       | Verify NOW   |

## Red Flags

- "I'm confident this works" without running it → STOP, run it
- "This is a minor change" → STOP, minor changes cause major bugs
- "The tests passed earlier" → STOP, run them AFTER your changes
- "I verified this mentally" → STOP, mental verification is not verification

## Rationalization Prevention

Your brain will tell you:

- "Running tests again is wasteful" → It takes seconds. Bugs take hours.
- "I know this works" → You thought that last time too. Verify.
- "The user is waiting" → They'd rather wait 30 seconds than get broken code.

## Integration

This skill is ALWAYS active. Check it before:

- Marking any TodoWrite task as completed
- Reporting task completion to user
- Moving to the next task in a plan
- Claiming a bug is fixed
- Saying a feature is implemented
