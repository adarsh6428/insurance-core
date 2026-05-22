# Security Checklist

## Input/Output Safety

### XSS (Cross-Site Scripting)
| Pattern | Risk |
|---------|------|
| `dangerouslySetInnerHTML` without DOMPurify | Script injection |
| innerHTML, outerHTML assignment | Script injection |
| Unescaped template interpolation | Script injection |
| User input in `href`, `src`, `onClick` | URL/event injection |
| `javascript:` URLs not blocked | Script execution |

### Injection
| Pattern | Risk |
|---------|------|
| String concat in SQL queries | SQL injection |
| String concat in GraphQL | GraphQL injection |
| User input in shell commands | Command injection |
| `eval()`, `new Function()`, `setTimeout(string)` | Code injection |

### SSRF (Server-Side Request Forgery)
| Pattern | Risk |
|---------|------|
| User-controlled URLs without allowlist | Internal network access |
| URL parsing before validation | Bypass via URL tricks |
| Redirect following without validation | SSRF via redirect |

### Path Traversal
| Pattern | Risk |
|---------|------|
| User input in file paths | `../` escapes directory |
| Missing path canonicalization | Symlink attacks |
| User-controlled file extensions | Type confusion |

### Prototype Pollution (JS)
| Pattern | Risk |
|---------|------|
| `Object.assign({}, userInput)` | Pollute Object.prototype |
| Spread with user input `{...userInput}` | Pollute prototype chain |
| Deep merge without prototype check | Property injection |

## Authentication

### Session Management
| Pattern | Risk |
|---------|------|
| Session ID in URL | Session leakage via referrer |
| Missing session rotation on login | Session fixation |
| No session timeout | Stale session hijack |
| Session stored in localStorage | XSS can steal session |

### JWT Security
| Pattern | Risk |
|---------|------|
| Accepting `alg: none` | Signature bypass |
| `HS256` when expecting `RS256` | Algorithm confusion |
| Missing `exp` validation | Token never expires |
| Missing `iss`/`aud` validation | Token reuse across apps |
| Sensitive data in payload | JWT is base64, not encrypted |
| Weak/hardcoded secret | Brute force signing |

### Auth Guards
| Pattern | Risk |
|---------|------|
| New endpoint without auth middleware | Unauthenticated access |
| Auth check only on frontend | Bypassed via direct API |
| Role check trusts client-provided value | Privilege escalation |

## Authorization

### IDOR (Insecure Direct Object Reference)
| Pattern | Risk |
|---------|------|
| `/api/user/{id}` without ownership check | Access other users' data |
| Trusting client-provided IDs in body | Data manipulation |
| Missing tenant filter in queries | Cross-tenant access |

### InsuranceCoreApp Multi-Tenant
| Pattern | Risk |
|---------|------|
| Missing `RegCode` header in request | Wrong tenant context |
| Query without tenant WHERE clause | Cross-tenant data leak |
| Shared cache without tenant key | Cache poisoning |
| Missing `usePermission` check | Unauthorized UI access |
| Missing `AccessControl` wrapper | Feature exposure |

## Secrets & PII

### Secrets in Code
| Pattern | Risk |
|---------|------|
| API keys in source files | Credential exposure |
| Tokens in git history | Historical leak |
| `.env` committed to repo | Secret exposure |
| Secrets in client bundle | Browser exposure |
| Hardcoded passwords | Easy extraction |

### PII Exposure
| Pattern | Risk |
|---------|------|
| `console.log` with user data | Log file exposure |
| Stack traces to users | Internal path leak |
| Verbose error messages | System info leak |
| PII in URLs/query params | Log/referrer leak |

## Supply Chain

| Pattern | Risk |
|---------|------|
| Unpinned dependencies (`^`, `~`) | Malicious update |
| Dependency confusion (private name) | Package hijack |
| CDN without integrity hash | CDN compromise |
| Outdated deps with known CVEs | Known exploits |

## CORS & Headers

### CORS
| Pattern | Risk |
|---------|------|
| `Access-Control-Allow-Origin: *` with credentials | Credential theft |
| Reflecting Origin without validation | Any site access |
| Missing preflight for sensitive ops | CSRF-like attacks |

### Security Headers
| Missing Header | Risk |
|----------------|------|
| `Content-Security-Policy` | XSS execution |
| `X-Frame-Options` | Clickjacking |
| `X-Content-Type-Options` | MIME sniffing |
| `Strict-Transport-Security` | Downgrade attacks |

## Runtime Risks

### Resource Exhaustion
| Pattern | Risk |
|---------|------|
| Unbounded loops | CPU exhaustion |
| Recursive calls without limit | Stack overflow |
| Large in-memory buffers | Memory exhaustion |
| Missing timeouts on external calls | Thread blocking |
| No rate limiting on endpoints | DoS |

### ReDoS (Regex DoS)
| Pattern | Risk |
|---------|------|
| Nested quantifiers `(a+)+` | Catastrophic backtracking |
| Overlapping alternations `(a|a)+` | Exponential time |
| User input in regex | Crafted ReDoS payload |

## Cryptography

| Pattern | Risk |
|---------|------|
| MD5, SHA1 for security | Collision attacks |
| ECB mode encryption | Pattern leakage |
| Hardcoded IV/salt | Rainbow tables |
| Missing HMAC with encryption | Tampering |
| Short key length (<2048 RSA, <256 AES) | Brute force |

## Race Conditions

### Check-Then-Act (TOCTOU)
```typescript
// BAD
if (user.balance >= amount) {
  user.balance -= amount; // Race between check and act
}

// GOOD - Atomic operation
await db.query(
  'UPDATE users SET balance = balance - $1 WHERE id = $2 AND balance >= $1',
  [amount, userId]
);
```

### Shared State
| Pattern | Risk |
|---------|------|
| Global variable modified by async | Interleaved updates |
| Lazy init without lock | Double initialization |
| Non-thread-safe collection in async | Corrupt state |

### Database Concurrency
| Pattern | Risk |
|---------|------|
| Read-modify-write without transaction | Lost update |
| Missing `SELECT FOR UPDATE` | Concurrent modification |
| Counter without atomic increment | Lost counts |
| Missing optimistic lock (`version` column) | Silent overwrite |

### Distributed Systems
| Pattern | Risk |
|---------|------|
| Missing distributed lock | Concurrent resource access |
| Cache invalidation after DB write | Stale read window |
| Event ordering assumptions | Out-of-order processing |

## Data Integrity

| Pattern | Risk |
|---------|------|
| No transaction around multi-step write | Partial state |
| Missing idempotency key | Duplicate processing |
| Weak validation before persist | Type coercion bugs |
| No foreign key constraints | Orphaned records |

## Questions to Ask

1. What if an attacker controls this input?
2. Is this user allowed to access this specific resource?
3. Is tenant isolation enforced at every layer?
4. What happens if two requests hit this simultaneously?
5. What's exposed in error messages?
6. Can this operation be safely retried?
