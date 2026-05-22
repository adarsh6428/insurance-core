# Defense in Depth

## Principle

Validate at EVERY layer, not just the entry point. Each component should verify its own assumptions.

## Layers

### 1. Entry Point Validation

```typescript
function handleRequest(req) {
    // Validate user input
    if (!req.body.userId) throw new BadRequest('userId required')
    if (typeof req.body.amount !== 'number')
        throw new BadRequest('amount must be number')
}
```

### 2. Business Logic Guards

```typescript
function processPayment(userId, amount) {
    // Don't assume caller validated — verify
    assert(userId, 'processPayment requires userId')
    assert(amount > 0, 'processPayment requires positive amount')
}
```

### 3. Environment Guards

```typescript
function connectToDatabase() {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL not set')
    // Don't proceed with undefined connection string
}
```

### 4. Debug Instrumentation

```typescript
function transformData(input) {
    const result = complexTransform(input)
    // Verify postconditions in development
    if (process.env.NODE_ENV === 'development') {
        assert(result.length === input.length, 'Transform changed array length')
    }
    return result
}
```

## Why This Matters for Debugging

When each layer validates its inputs:

- Errors surface **close to the cause**, not far downstream
- Error messages tell you **which layer** failed and **what was wrong**
- You can trace the exact boundary where good data became bad data

## Anti-Pattern

```typescript
// Only validates at the top
function handleRequest(req) {
    validate(req)
    // Everything below trusts the data blindly
    processPayment(req.body.userId, req.body.amount)
    // If validate() has a bug, processPayment gets bad data
    // and produces a confusing error 5 layers deep
}
```
