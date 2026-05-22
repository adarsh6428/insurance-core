# Code Quality Checklist

## Error Handling

### Anti-Patterns
| Pattern | Problem | Fix |
|---------|---------|-----|
| Empty catch `catch {}` | Error swallowed silently | Log + handle or rethrow |
| Catch with only `console.log` | Error not handled | Add recovery or propagate |
| `catch (e: any)` | Loses type info | `catch (e: unknown)` + type guard |
| Catch base `Error` | Too broad | Catch specific error types |
| Missing try-catch on I/O | Unhandled failures | Wrap network/file/parse ops |
| Unhandled promise rejection | Silent async failure | Add `.catch()` or try-catch |
| No error boundary | React crash propagates | Wrap with ErrorBoundary |
| Throwing strings | No stack trace | Throw Error objects |

### Best Practices
| Practice | Implementation |
|----------|----------------|
| Catch at boundaries | API layer, event handlers, component roots |
| User-friendly messages | Map internal errors to user text |
| Structured logging | `logger.error({ error, context, userId })` |
| Async error propagation | Return error state from hooks |
| Fallback UI | Show error state, not blank screen |
| Retry logic | Exponential backoff for transient failures |

### Questions
- What happens when this operation fails?
- Will the caller know something went wrong?
- Is there enough context to debug this error?
- Does the user see a helpful message?

## Performance

### React-Specific
| Issue | Impact | Fix |
|-------|--------|-----|
| Missing `useMemo` | Recomputes every render | Memoize expensive values |
| Missing `useCallback` | New function ref every render | Memoize handlers passed as props |
| Inline object in JSX `style={{}}` | New object every render | Extract to const or useMemo |
| Inline array in JSX `items={[]}` | New array every render | Extract to const or useMemo |
| No `React.memo` on pure component | Re-renders on parent change | Wrap with React.memo |
| No `React.lazy` for heavy component | Large initial bundle | Code split with lazy + Suspense |
| Large list without virtualization | DOM overload | Use react-window/virtuoso |

### CPU-Intensive
| Issue | Impact | Fix |
|-------|--------|-----|
| Regex compilation in loop | O(n) compilation | Compile once outside loop |
| JSON.parse/stringify in render | CPU on every render | Memoize or move outside |
| Sort/filter in render | O(n log n) every render | useMemo the result |
| Heavy computation in component | Blocks main thread | Web worker or useDeferredValue |

### Data Fetching
| Issue | Impact | Fix |
|-------|--------|-----|
| N+1 queries | n+1 round trips | Batch fetch, use DataLoader |
| Fetch in loop | Sequential requests | Promise.all for parallel |
| No caching | Refetch same data | React Query, SWR |
| Over-fetching | Wasted bandwidth | Request only needed fields |
| No pagination | Memory overload | Paginate or infinite scroll |
| No debounce on search | Request per keystroke | Debounce input |

### Memory
| Issue | Impact | Fix |
|-------|--------|-----|
| Unbounded array in state | Memory grows forever | Limit size or paginate |
| Missing useEffect cleanup | Memory leak | Return cleanup function |
| Event listener not removed | Leak on unmount | Remove in cleanup |
| Large object in closure | Retained reference | Minimize closure scope |
| String concat in loop | O(n²) memory | Use array.join() |

### Questions
- What's the time complexity of this operation?
- How does this behave with 10x/100x data?
- Is this result cacheable? Should it be?
- Can this be batched instead of one-by-one?
- What renders when this state changes?

## Boundary Conditions

### Null/Undefined
| Issue | Example | Fix |
|-------|---------|-----|
| Property access on null | `user.profile.name` | `user?.profile?.name` or guard |
| Method call on undefined | `arr.map(...)` | Check `arr &&` or `arr?.map` |
| Destructure from null | `const { x } = obj` | Default `const { x } = obj ?? {}` |
| Truthy check excludes 0/"" | `if (value)` | `if (value !== undefined)` |
| Optional chain overuse | `a?.b?.c?.d?.e` | Validate structure at boundary |

### Empty Collections
| Issue | Example | Fix |
|-------|---------|-----|
| Access first element | `items[0].name` | `items[0]?.name` or length check |
| Access last element | `items[items.length-1]` | Guard or `at(-1)` |
| Reduce without initial | `arr.reduce((a,b) => a+b)` | Provide initial value |
| Map on possibly undefined | `data.items.map()` | `data?.items?.map() ?? []` |
| Assume array has items | `const [first] = items` | Check length or provide default |

### Numeric
| Issue | Example | Fix |
|-------|---------|-----|
| Division by zero | `total / count` | Guard `count !== 0` |
| Integer overflow | `id * 1000000000` | BigInt or check bounds |
| Float comparison | `0.1 + 0.2 === 0.3` | Epsilon: `Math.abs(a-b) < 0.0001` |
| Negative index | `arr[userInput]` | Validate `>= 0` |
| Off-by-one | `for (i <= length)` | Use `< length` |
| NaN propagation | `parseInt("abc")` | Check `isNaN()` after parse |

### String
| Issue | Example | Fix |
|-------|---------|-----|
| Empty string not handled | `name.split(' ')[0]` | Check `name.length > 0` |
| Whitespace only | `"   ".trim() === ""` | Trim before truthy check |
| No length limit | User input → state | Validate max length |
| Unicode edge cases | `"👨‍👩‍👧".length === 8` | Use `[...str].length` for chars |
| Locale-sensitive compare | `"a" < "B"` | Use `localeCompare()` |

### Questions
- What if this is null/undefined?
- What if this collection is empty?
- What if this number is 0, negative, or very large?
- What happens at the boundaries?

## React-Specific Quality

### Hooks
| Issue | Impact | Fix |
|-------|--------|-----|
| Conditional hook call | Breaks rules of hooks | Move condition inside hook |
| Hook in loop | Inconsistent call count | Extract to child component |
| Missing dependency | Stale closure | Add to dependency array |
| Extra dependency | Unnecessary re-runs | Remove or memoize |
| No cleanup in useEffect | Memory leak | Return cleanup function |
| Async in useEffect body | Race conditions | Use flag or abort controller |

### State
| Issue | Impact | Fix |
|-------|--------|-----|
| Direct mutation | No re-render, stale UI | Use setState with new ref |
| Object mutation | `state.x = y` | `setState({...state, x: y})` |
| Array mutation | `state.push(x)` | `setState([...state, x])` |
| Derived state | Duplicate source of truth | Compute in render or useMemo |
| Too much state | Complex updates | Reducer or extract to hook |
| State update race | Lost updates | Use functional update `s => s+1` |

### Components
| Issue | Impact | Fix |
|-------|--------|-----|
| Index as key | Wrong element updates | Use stable unique ID |
| Missing key | React warning, perf | Add unique key |
| Prop drilling > 3 levels | Maintenance burden | Context or composition |
| Nested ternary | Unreadable | Early return or switch |
| Logic in render | Hard to test | Extract to hook |
| Inline handler in loop | New function per item | useCallback with item param |

## TypeScript Quality

### Types
| Issue | Impact | Fix |
|-------|--------|-----|
| `any` type | No type safety | `unknown` + type guard |
| Implicit `any` | Hidden type holes | Enable `noImplicitAny` |
| Missing return type | Inference may be wrong | Explicit return type |
| Overly broad `object`, `{}` | Accepts anything | Define shape interface |
| Type assertion `as X` | Bypasses checking | Validate or use type guard |
| Non-null assertion `!` | Runtime crash risk | Handle null case |

### InsuranceCoreApp Conventions
| Rule | Example |
|------|---------|
| Interface prefix | `IUser`, `IApiResponse` |
| Boolean prefix | `isLoading`, `hasError`, `shouldFetch` |
| Handler prefix | `handleClick`, `onSubmit` |
| Constants case | `API_ENDPOINTS`, `MAX_RETRY` |
| Named exports | `export { UserCard }` not `export default` |

### Questions
- Is this type as narrow as it can be?
- What happens if the API returns unexpected shape?
- Are all edge cases in the union type?
- Is this assertion actually safe?
