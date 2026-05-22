# SOLID & Architecture Checklist

## SRP (Single Responsibility Principle)

> "A module should have one, and only one, reason to change."

### Red Flags
| Pattern | Problem |
|---------|---------|
| File owns HTTP + DB + business logic | Multiple change reasons |
| Component > 200 lines | Too many responsibilities |
| Function with multiple unrelated steps | Orchestration overload |
| God object knowing entire system | Central coupling point |
| React component fetches + renders + validates | UI + logic mixed |

### InsuranceCoreApp Violations
| Pattern | Fix |
|---------|-----|
| Component contains `fetch`/`axios` calls | Extract to `useXxx` hook |
| Component contains business calculations | Extract to hook or util |
| Hook does fetching + caching + transformation | Split into focused hooks |
| Service handles multiple entity types | Split by domain |

### Key Question
"What is the single reason this module would change?"

## OCP (Open/Closed Principle)

> "Open for extension, closed for modification."

### Red Flags
| Pattern | Problem |
|---------|---------|
| Adding behavior requires editing switch/if | Modification over extension |
| Feature flag checks scattered everywhere | Hardcoded conditionals |
| No plugin/strategy/hook points | Can't extend without forking |

### InsuranceCoreApp Violations
| Pattern | Fix |
|---------|-----|
| Client needs different behavior but can't override | Wrap with `overridable()` |
| Adding product type requires editing core switch | Use strategy pattern |
| Module config hardcoded | Use `getEnvironments()` pattern |

### Key Question
"Can I add a new variant without touching existing code?"

## LSP (Liskov Substitution Principle)

> "Subtypes must be substitutable for their base types."

### Red Flags
| Pattern | Problem |
|---------|---------|
| `if (obj instanceof ConcreteType)` | Type checking violates substitution |
| Override throws for base method | Breaks contract |
| Subclass ignores/no-ops parent method | Partial implementation |
| Override strengthens preconditions | Caller assumptions broken |
| Override weakens postconditions | Return guarantees broken |

### Key Question
"Can I substitute any subclass without the caller knowing?"

## ISP (Interface Segregation Principle)

> "Clients should not depend on interfaces they don't use."

### Red Flags
| Pattern | Problem |
|---------|---------|
| Interface with 10+ methods | Fat interface |
| Implementers stub methods with no-op | Forced implementation |
| Props interface with 15 optional props | Kitchen sink props |
| Caller imports large interface for one method | Unnecessary coupling |

### InsuranceCoreApp Violations
| Pattern | Fix |
|---------|-----|
| Massive Props interface | Split into composed interfaces |
| Component accepts unused props | Remove or split component |
| Hook returns 10+ values | Split into focused hooks |

### Key Question
"Do all implementers use all methods? Do all callers need all props?"

## DIP (Dependency Inversion Principle)

> "Depend on abstractions, not concretions."

### Red Flags
| Pattern | Problem |
|---------|---------|
| Component imports concrete service | Can't swap implementation |
| Business logic imports axios/fetch | Infrastructure coupling |
| Module imports another module's internals | Tight coupling |

### InsuranceCoreApp Violations
| Pattern | Fix |
|---------|-----|
| Component imports `apiClient` directly | Use service hook abstraction |
| Business logic imports `localStorage` | Inject storage interface |
| Hard dependency on specific store | Use store hook abstraction |

### Key Question
"Can I swap the implementation without changing business logic?"

## Code Smells

| Smell | Signs | Refactor |
|-------|-------|----------|
| Long Method | >30 lines, deep nesting | Extract methods |
| Long Parameter List | >4 params | Introduce parameter object |
| Feature Envy | Uses other class's data more | Move method to that class |
| Data Clumps | Same params passed repeatedly | Extract class/type |
| Primitive Obsession | Strings for IDs, dates, money | Domain types |
| Shotgun Surgery | One change → edits in 5+ files | Consolidate |
| Divergent Change | One file changes for unrelated reasons | Split by responsibility |
| Parallel Inheritance | Add subclass A, must add subclass B | Collapse hierarchy |
| Dead Code | Unreachable, never called | Delete |
| Speculative Generality | Abstract for "future" use | YAGNI - delete |
| Magic Numbers/Strings | Hardcoded `86400`, `"admin"` | Named constants |
| Comments Explaining Bad Code | `// This is tricky because...` | Refactor code |
| Refused Bequest | Subclass ignores inherited methods | Rethink hierarchy |

## Refactoring Heuristics

1. **Split by responsibility, not size** — Small files can violate SRP
2. **Introduce abstraction only when needed** — Wait for second use case
3. **Keep refactors incremental** — One change at a time
4. **Preserve behavior first** — Test before restructure
5. **Name things by intent** — Difficult naming suggests bad abstraction
6. **Prefer composition over inheritance** — Inheritance creates tight coupling
7. **Make illegal states unrepresentable** — Use types to enforce invariants
8. **Depend on behavior, not data** — Ask objects to do things, don't extract their data

## Architecture Patterns (InsuranceCoreApp)

### Correct Layering
```
Pages (routes) → Components (UI) → Hooks (logic) → Services (API) → apiClient
                                 → Stores (state)
```

### Violations to Flag
| Pattern | Problem |
|---------|---------|
| Page contains business logic | Should be in hook |
| Component calls service directly | Should go through hook |
| Hook mutates store directly without action | Breaks predictability |
| Service imports component | Circular/wrong direction |
| Store imports service | Should be inverted |
