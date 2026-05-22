# Dead Code Removal Plan

Framework for identifying and safely removing dead code during code review.

---

## Priority Framework

| Priority | Type                                                          | Action             |
| -------- | ------------------------------------------------------------- | ------------------ |
| **P0**   | Security-relevant dead code (old auth paths, disabled checks) | Remove immediately |
| **P1**   | Unused exports imported by 0 files                            | Remove in PR       |
| **P2**   | Commented-out code blocks, TODO-removed code                  | Remove in PR       |
| **P3**   | Orphaned files, speculative utilities                         | Flag for follow-up |

---

## Detection Patterns

### Unused Exports

```bash
# Find exported symbols with no imports elsewhere
grep -r "export.*YourSymbol" src/ --include="*.ts" --include="*.tsx"
grep -r "import.*YourSymbol" src/ --include="*.ts" --include="*.tsx"
# If only the export file shows up → dead export
```

**Red flags:**

- Named export exists but `grep` finds zero import sites
- Re-export in barrel `index.ts` for symbol nobody uses
- Type exported but never referenced in other types or components

### Feature-Flagged Always-Off Code

```typescript
// BAD — flag hardcoded to false, code never runs
if (false) {
    doSomething()
}
if (FEATURE_FLAGS.EXPERIMENTAL_FEATURE && false) {
    /* ... */
}

// BAD — env var that no deployment sets
if (process.env.ENABLE_LEGACY_FLOW === 'true') {
    /* always skipped */
}
```

**Check:** Grep for `if (false)`, disabled feature flag constants, env vars not set in any `.env` file.

### Commented-Out Code Blocks

```typescript
// BAD patterns:
// const oldHandler = () => { ... }   ← dead code disguised as comment
// await legacyService.call(id);       ← replaced but not removed
/* Old implementation kept for reference:
   ... 20 lines of code ...
*/
```

**Rule:** Comments explaining _why_ are fine. Comments containing _code_ are dead code.

### Orphaned Files

- Component files not referenced in any route, index, or import
- Service files whose functions are never called
- Hook files with zero import sites
- Type files whose interfaces are never used

```bash
# Find files with no imports (check manually — some are entry points)
grep -rl "import.*from.*YourFile" src/
```

### Deprecated Aliases & Re-exports

```typescript
// BAD — kept "for backward compat" but no external consumers
export { GHIStore } from './store/ghiStore' // in src/store/index.ts — but removed from GHI self-containment
export type { OldTypeName } from './types' // renamed, old name kept
```

---

## InsuranceCoreApp-Specific Checks

| Area                   | What to Look For                                                 |
| ---------------------- | ---------------------------------------------------------------- |
| `src/store/index.ts`   | GHI/GTL stores that were moved to self-contained modules         |
| `src/services/`        | Service files that were migrated into module `services/` folders |
| `src/types/`           | Type files that were moved into module `types/` folders          |
| `src/constants/`       | Constants migrated into module `constants/` folders              |
| `src/App.tsx`          | Routes pointing to moved/deleted pages                           |
| `package.json` exports | Entries pointing to removed/renamed files                        |
| `vite.lib.config.ts`   | Entry points for removed exports                                 |

---

## Safe Removal Process

1. **Confirm zero usages** — grep for the symbol/file name across `src/`. Check `package.json` exports.
2. **Check git blame** — understand why it exists. Recent addition = ask the author.
3. **Remove in isolation** — one dead symbol per commit, not bulk deletions.
4. **Run build** — `npm run build` must pass with zero errors after removal.
5. **Check for runtime-only references** — some things are used via `window.*`, dynamic imports, or string-based lookups that grep won't find.

---

## Questions to Ask

- Is this reachable by any code path? (Including dynamic imports, string refs, window properties)
- Was this intentionally disabled or accidentally forgotten?
- Does any external client app (KIWI) import this from `@nvest-solutions/insurance-core`?
- Is this referenced in `package.json` exports or `vite.lib.config.ts`?
