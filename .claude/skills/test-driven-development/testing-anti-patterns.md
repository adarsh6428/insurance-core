# Testing Anti-Patterns

## 1. Testing Mock Behavior

**Anti-pattern:** Your test passes because the mock returns what you told it to, not because the code works.

```typescript
// BAD
const mockDb = { getUser: jest.fn().mockReturnValue({ name: 'Alice' }) }
const result = await getUser(mockDb, 'alice')
expect(result.name).toBe('Alice')
// This test can never fail! The mock guarantees the result.
```

**Gate:** Before using a mock, ask: "If the real implementation changed behavior, would this test catch it?" If no, the test is worthless.

## 2. Test-Only Methods in Production

**Anti-pattern:** Adding methods/properties to production code solely for testing.

```typescript
// BAD: Production code has test-only method
class PaymentProcessor {
    _testGetInternalState() {
        return this.state
    } // Only used in tests
}
```

**Gate:** If you need to expose internals for testing, your design needs work. Test through public interfaces.

## 3. Mocking Without Understanding

**Anti-pattern:** Mocking a dependency without understanding what it actually does.

```typescript
// BAD: Mock everything, understand nothing
jest.mock('./emailService')
jest.mock('./database')
jest.mock('./logger')
jest.mock('./config')
// The test runs in a fantasy world
```

**Gate:** For each mock, write one sentence explaining what real behavior you're replacing and why.

## 4. Incomplete Mocks

**Anti-pattern:** Mocks that don't replicate error conditions, edge cases, or side effects.

```typescript
// BAD: Mock only handles happy path
const mockApi = {
    fetch: jest.fn().mockResolvedValue({ status: 200, data: [] }),
}
// Never tests: network errors, 404s, 500s, malformed responses, timeouts
```

**Gate:** Your mock should be able to simulate at least: success, failure, and edge cases that the real dependency can produce.

## 5. Integration Tests as Afterthought

**Anti-pattern:** Writing only unit tests and treating integration tests as optional.

**Gate:** If your feature involves multiple components working together (API → service → database), you need integration tests that exercise the real chain.
