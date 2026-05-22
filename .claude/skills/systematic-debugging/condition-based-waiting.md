# Condition-Based Waiting

## The Problem

Arbitrary timeouts (`sleep(2000)`, `setTimeout(5000)`) are:

- **Flaky** — sometimes too short, sometimes too long
- **Slow** — always wait the maximum even when done early
- **Unclear** — what are you waiting for?

## The Solution

Wait for a **condition**, not a duration.

## Implementation Patterns

### Wait for an event

```typescript
async function waitForEvent(emitter, eventName, timeout = 5000) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(
            () => reject(new Error(`Timeout waiting for ${eventName}`)),
            timeout
        )
        emitter.once(eventName, (data) => {
            clearTimeout(timer)
            resolve(data)
        })
    })
}
```

### Wait for a condition

```typescript
async function waitFor(condition, { timeout = 5000, interval = 100 } = {}) {
    const start = Date.now()
    while (Date.now() - start < timeout) {
        if (await condition()) return
        await new Promise((r) => setTimeout(r, interval))
    }
    throw new Error('Timeout waiting for condition')
}
```

### Usage

```typescript
// BAD: arbitrary sleep
await sleep(2000)
expect(element).toBeVisible()

// GOOD: wait for the actual condition
await waitFor(() => element.isVisible())
```

## Common Mistakes

- Setting timeout too low (becomes same problem as sleep)
- Not providing a meaningful error message on timeout
- Polling too frequently (wastes CPU)
- Not cleaning up timers on success

## Real-World Impact

Replacing `sleep(3000)` with condition-based waiting in a test suite:

- Reduced flaky tests from ~15% to <1%
- Reduced total test time by 40%
- Made failures immediately obvious (timeout error says what it was waiting for)
