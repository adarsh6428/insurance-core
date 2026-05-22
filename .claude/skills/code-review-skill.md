# Code Review Skill

Senior engineer code review: SOLID, security, performance, error handling, boundary conditions.

## Severity

| Level  | Action                                            |
| ------ | ------------------------------------------------- |
| **P0** | Block merge (security, data loss, correctness)    |
| **P1** | Fix before merge (logic errors, major violations) |
| **P2** | Fix in PR or follow-up (smells, maintainability)  |
| **P3** | Optional (style, naming)                          |

## Workflow

### 1. Preflight

```bash
git diff --stat && git diff --name-only && git diff HEAD
```

Flag critical paths: auth, payments, data writes, API endpoints.

### 2. SOLID + Architecture

Load: `references/solid-checklist.md`

InsuranceCoreApp checks:

- Components > 200 lines → split
- Logic in components → extract to hooks
- Missing `overridable()` for client-customizable code
- Direct API calls → use service hooks

### 3. Dead Code + Removal

Load: `references/removal-plan.md`

Flag: unused exports, feature-flagged always-off, commented blocks, orphaned files.

### 4. Security

Load: `references/security-checklist.md`

InsuranceCoreApp checks:

- Missing `RegCode` header
- Cross-tenant data leakage
- IDOR vulnerabilities
- Missing permission checks (`usePermission`, `AccessControl`)

### 5. Code Quality

Load: `references/code-quality-checklist.md`

InsuranceCoreApp checks:

- Missing loading states (`PageLoader`, `SectionLoader`)
- `any` type usage
- Console.log in production
- Array index as key
- Constants (DEFAULT_VALUES, config objects, option arrays, magic strings/numbers) defined inline in components → extract to a separate `constants.ts` file
- Raw HTML elements (`<button>`, `<input>`, `<select>`) used instead of shared UI components (`Button`, `Input`, `Select`, RHF wrappers) — always prefer the project's component library
- `undefined` in JSX ternaries → use `null` (e.g., `condition ? <Foo /> : null` not `: undefined`)
- Hardcoded English strings in JSX → must use `t()` translation function
- Inline types/interfaces/constants in component files → extract to separate `types.ts`, `constants.ts` files when non-trivial
- Duplicated utility logic across files → extract to shared hooks or utils
- Custom modal markup (`<div className="fixed inset-0 ...">`) → use shared `Modal` component
- `type="submit" form="id"` on buttons rendered outside `<form>` (e.g., in Modal footer) → use `onClick={form.handleSubmit(onValid)}` instead for cross-browser safety

### 6. Report

```markdown
## P0 - Critical

- **[file:line]** Issue → Impact → Fix

## P1 - High

...

## Summary

Files: X | Issues: Y | Recommendation: APPROVE|REQUEST_CHANGES
```

### 7. Confirm

**Do NOT auto-fix.** Ask: "Which issues should I fix?"

## Critical Files

- `src/utils/apiClient.ts` - interceptors, auth
- `src/store/authStore.ts` - tokens
- `**/services/**` - API integrations
- `**/hooks/use*.ts` - business logic
