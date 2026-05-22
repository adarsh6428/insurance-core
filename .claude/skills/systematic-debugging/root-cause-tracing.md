# Root Cause Tracing

## The Technique

Trace backward through the call chain to find the original trigger of a bug. Don't stop at the first error — find where the bad data originated.

## Process

1. **Start at the error** — What line threw the exception / produced wrong output?
2. **Identify the bad value** — What variable/state is wrong at that point?
3. **Trace backward** — Where did that value come from? Follow the call chain.
4. **At each step, verify** — Is the value correct here? If yes, the bug is between this point and the next.
5. **Find the origin** — The bug is where correct data first becomes incorrect.

## Stack Trace Instrumentation

When the call chain is complex, add temporary logging:

```javascript
// Add at each boundary
console.log('[TRACE] functionName:', { input, output, state })
```

Remove after debugging.

## Find Polluter Script

For test pollution (one test creating state that affects another), use `find-polluter.sh`:

```bash
./find-polluter.sh '.git' 'src/**/*.test.ts'
```

This bisects through test files to find which one creates unwanted state.

## Real Example

**Symptom:** `projectDir is empty string`

**Tracing:**

1. Error at line 42: `projectDir === ""`
2. `projectDir` comes from `getConfig().projectDir`
3. `getConfig()` reads from `config.json`
4. `config.json` has `projectDir: ""`
5. `config.json` is written by `setupProject()`
6. `setupProject()` calls `path.resolve("")` when no arg passed
7. **Root cause:** `setupProject()` not validating its input

**Fix:** Add validation in `setupProject()`, not at the error site.
