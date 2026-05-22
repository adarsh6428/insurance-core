---
name: test-driven-development
description: Use when writing new code or fixing bugs to ensure correctness through test-first development
---

# Test-Driven Development

## Overview

Write tests first, then make them pass. No exceptions.

**Iron Law:** No production code without a failing test first.

## The Cycle: Red-Green-Refactor

### RED: Write a Failing Test

1. Write a test that describes the desired behavior
2. Run it — it MUST fail
3. Verify it fails for the RIGHT reason (not a syntax error)

### GREEN: Make It Pass

1. Write the MINIMUM code to make the test pass
2. Run the test — it MUST pass
3. Run ALL tests — nothing else should break

### REFACTOR: Clean Up

1. Improve code quality (names, structure, duplication)
2. Run ALL tests after each change — they MUST still pass
3. If tests break during refactoring, undo and try smaller steps

## Verification Steps

After EACH phase:

- **RED:** "Test fails? For the right reason?" → If yes, proceed
- **GREEN:** "Test passes? All tests pass?" → If yes, proceed
- **REFACTOR:** "All tests still pass? Code is cleaner?" → If yes, proceed

## Good Tests

```typescript
// GOOD: Describes behavior, clear expectation
it('returns empty array when no users match the filter', () => {
    const result = filterUsers(users, { role: 'nonexistent' })
    expect(result).toEqual([])
})

// BAD: Tests implementation, not behavior
it('calls Array.filter with the right callback', () => {
    // This breaks when you refactor
})
```

## Bad Tests

- Testing mock behavior instead of real behavior
- Adding test-only methods to production code
- Mocking without understanding what you're mocking
- Incomplete mocks that hide bugs
- Skipping integration tests

See `testing-anti-patterns.md` for detailed examples.

## Rationalization Table

| You're thinking...                       | What to do instead                     |
| ---------------------------------------- | -------------------------------------- |
| "This is too simple to test"             | Write the test. It takes 30 seconds.   |
| "I'll write tests after"                 | You won't. Write them now.             |
| "The test is obvious"                    | Then it's easy to write. Do it.        |
| "I need to see the implementation first" | No. The test IS the spec.              |
| "This is just a refactor"                | Refactors can break things. Run tests. |

## Red Flags

- Writing code before a test exists → STOP
- Test passes on first run → Suspect (verify it can fail)
- Changing test to match implementation → STOP (test defines behavior, not code)
- Skipping refactor phase → Tech debt accumulates

## Integration with Debugging

When fixing a bug:

1. Write a test that reproduces the bug (RED)
2. Fix the bug (GREEN)
3. Clean up (REFACTOR)

The test ensures the bug never returns.
