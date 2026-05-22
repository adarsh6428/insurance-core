# Code Removal Plan

## Priority Framework

| Priority | Criteria                                               | Timeline          |
| -------- | ------------------------------------------------------ | ----------------- |
| **P0**   | Security risk, blocking other work, significant cost   | Immediate         |
| **P1**   | No consumers, tests pass without, clear ownership      | This sprint       |
| **P2**   | Has consumers needing migration, external dependencies | Backlog with plan |

## Safe to Remove Now

Use this template for code that can be deleted immediately:

| Field            | Value                                         |
| ---------------- | --------------------------------------------- |
| **Location**     | `file:line` or `path/to/file.ts`              |
| **What**         | Function/component/file description           |
| **Rationale**    | Why it's safe to remove                       |
| **Evidence**     | Grep results, test results, call graph        |
| **Impact**       | None / Low (internal only)                    |
| **Steps**        | 1. Delete code 2. Remove imports 3. Run tests |
| **Verification** | Build passes, tests green, no runtime errors  |

### Evidence Requirements

- [ ] `grep -r "functionName"` returns zero results (excluding definition)
- [ ] No dynamic imports: `import()`, `require()` with variables
- [ ] Not exported from package.json exports
- [ ] Not referenced in config files
- [ ] Tests pass after removal
- [ ] App runs without errors

## Deferred Removal (Migration Required)

Use this template for code requiring coordination:

| Field                  | Value                                                        |
| ---------------------- | ------------------------------------------------------------ |
| **Location**           | `file:line`                                                  |
| **What**               | Description                                                  |
| **Why Defer**          | Has active consumers / External dependency / Breaking change |
| **Consumers**          | List of files/modules using this                             |
| **Migration Path**     | Steps for consumers to migrate                               |
| **Breaking Changes**   | API changes, removed functionality                           |
| **Timeline**           | Target sprint/date                                           |
| **Owner**              | Person responsible                                           |
| **Deprecation Notice** | Added? JSDoc @deprecated?                                    |
| **Metrics**            | How to verify migration complete                             |
| **Rollback**           | Plan if removal causes issues                                |

## Pre-Removal Checklist

### Static Analysis

- [ ] Search all imports: `grep -r "import.*{.*Name" src/`
- [ ] Search direct usage: `grep -r "Name" src/ --include="*.ts" --include="*.tsx"`
- [ ] Check re-exports: `grep -r "export.*Name" src/`
- [ ] Check package.json exports field
- [ ] Check index.ts barrel exports

### Dynamic Analysis

- [ ] No string-based imports: `import(variable)`, `require(variable)`
- [ ] No reflection: `Object.keys()` iterating to find functions
- [ ] No external config references (webpack, vite, etc.)
- [ ] Feature flag telemetry shows zero usage (if flagged)

### Testing

- [ ] Unit tests pass after removal
- [ ] Integration tests pass
- [ ] E2E tests pass
- [ ] Manual smoke test in dev environment
- [ ] No console errors in browser

### Documentation & Communication

- [ ] Remove from README/docs if documented
- [ ] Remove from CHANGELOG if recently added
- [ ] Notify team if others might be affected
- [ ] Update TypeScript types/interfaces

## Detection Patterns

### Find Unused Exports

```bash
# List all exports
grep -rh "export " src/ --include="*.ts" --include="*.tsx" | grep -v "export type" | sort -u

# For each export, verify it's imported somewhere
grep -r "import.*{.*ExportName" src/
```

### Find Orphaned Files

```bash
# Files not imported anywhere
for file in src/**/*.ts; do
  name=$(basename "$file" .ts)
  if ! grep -r "from.*$name" src/ --include="*.ts" -q; then
    echo "Possibly orphaned: $file"
  fi
done
```

### Find Dead Feature Flags

```bash
# Feature flags always false
grep -r "featureFlag\|isEnabled\|FF_" src/ --include="*.ts"
# Then check if any are never enabled in config
```

### Find Commented Code

```bash
# Large comment blocks (potential dead code)
grep -n "^[[:space:]]*//" src/**/*.ts | head -50
# Multi-line comments
grep -n "/\*" src/**/*.ts
```

## InsuranceCoreApp Specific

### Check Module Exports

When removing from a module, verify:

- [ ] Not in `src/modules/<module>/index.ts` exports
- [ ] Not in `package.json` exports map
- [ ] Not in `vite.lib.config.ts` entry points

### Check Overridable Usage

When removing `overridable()` wrapped code:

- [ ] Grep client apps (KIWI, etc.) for overrides
- [ ] Check `setOverrides()` calls in client configs

### Check Permission References

When removing permission-gated features:

- [ ] Remove from `PERMISSIONS` constant
- [ ] Remove from `commonconfig.licencemoduleuimap` DB table
- [ ] Update any `usePermission` or `AccessControl` usages

## Removal Execution

### Order of Operations

1. **Add deprecation notice** (if not immediate removal)

    ```typescript
    /** @deprecated Use NewThing instead. Will be removed in v2.0 */
    export function oldThing() {}
    ```

2. **Remove internal usages** (if any remain)

3. **Remove exports** from index.ts/barrel files

4. **Delete the code**

5. **Remove related tests**

6. **Remove related types** (if now unused)

7. **Run full test suite**

8. **Deploy and monitor** for errors

### Rollback Plan

- Keep git commit hash for easy revert
- Monitor error tracking for 24-48 hours post-deploy
- Have rollback PR ready if needed
