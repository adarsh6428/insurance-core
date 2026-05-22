# Folder & File Structure Skill

## Top-Level `src/` Layout

```
src/
├── components/    # Shared UI (ui/, shared/, layout/, Dashboard/, workspace/)
├── config/        # App configuration
├── constants/     # Global constants — api.ts, permissions.ts, currency.ts
├── context/       # React Context providers
├── hooks/         # Shared hooks (queries/, mutations/, workflows/)
├── i18n/          # Internationalization (locales/<lang>.json)
├── lib/           # Core libs — overridable.tsx, queryClient.ts
├── modules/       # Feature modules (banking, config, product, knowledgebot, reinsurance, ghi)
├── pages/         # Top-level pages
├── routes/        # Route definitions
├── services/      # Shared API services — flat files (applicationService.ts, policyService.ts, etc.)
├── store/         # Zustand stores — flat files (authStore.ts, uiStore.ts, etc.)
├── styles/        # Global styles
├── types/         # Global types — flat files (api.types.ts, customer.types.ts, etc.)
└── utils/         # Utilities — flat files (apiClient.ts, logger.ts, formatters.ts, etc.)
```

**Rule:** Shared directories (`services/`, `store/`, `types/`, `utils/`) use **flat files only** — no subdirectories.

---

## Module Structure (`src/modules/<name>/`)

Every module follows this template (folders created as needed):

```
modules/<name>/
├── components/    # Module-specific components
├── hooks/         # Module-specific hooks
├── pages/         # Module pages/views (ALWAYS present)
├── services/      # Module API services
├── types/         # Module TypeScript types
├── constants/     # Module constants (optional)
├── store/         # Module Zustand store (optional)
├── utils/         # Module utilities (optional)
└── index.ts       # Barrel export (pages, hooks, store, types, services)
```

Only `pages/` is guaranteed. Other folders scale with module complexity:

- **Full:** config (all folders)
- **Medium:** banking (components, hooks, pages, services, utils)
- **Light:** reinsurance (hooks, pages only)

---

## Component Patterns

### Complex Component → Folder

```
components/<ComponentName>/
├── <ComponentName>.tsx      # Main component
├── <SubComponent>.tsx       # Related sub-components
├── types.ts                 # Component-specific types (optional)
├── constants.ts             # Component constants (optional)
└── index.ts                 # Barrel export
```

Examples: `ProductWizard/`, `BlocksManager/`, `AddNewInputDrawer/`, `DraggableTable/`

### Simple Component → Single File

```
components/
├── SuggestionKeywordEditor.tsx
├── MethodCard.tsx
└── GridsPanel.tsx
```

**When to use folder vs file:** Use folder when component has 2+ related sub-components or needs its own types/constants.

---

## Shared UI Components (`src/components/ui/`)

```
components/ui/
├── Button.tsx               # Atomic — flat file
├── Card.tsx
├── Modal.tsx
├── Table.tsx
├── Breadcrumb.tsx
├── form-inputs/             # Grouped subdirectory
│   ├── Input.tsx
│   ├── Select.tsx
│   ├── Checkbox.tsx
│   ├── Textarea.tsx
│   ├── DatePicker.tsx
│   ├── SearchableSelect.tsx
│   ├── rhf/                 # React Hook Form wrappers
│   └── index.ts
├── loading/                 # Grouped subdirectory
│   ├── PageLoader.tsx
│   ├── SectionLoader.tsx
│   ├── LoadingOverlay.tsx
│   └── index.ts
├── feedback/                # Grouped subdirectory
├── DraggableTable/          # Feature component folder
├── MasterPage/              # Feature component folder
└── index.ts                 # Main barrel — exports everything
```

---

## Hooks Organization

### Module hooks — grouped by feature area:

```
modules/config/hooks/
├── useFormulas.ts              # Standalone hooks
├── useBulkUploadFlow.ts
├── RateTable/                  # Feature-area subdirectory
│   ├── useRateTableActions.ts
│   ├── useRateTableFilters.ts
│   └── useRateTables.ts
├── ProductGenericSetup/
├── LobSetup/
└── index.ts
```

### Shared hooks — flat with logical grouping:

```
hooks/
├── useFormHandler.ts           # Standalone
├── usePermission.ts
├── useArrayField.ts
├── queries/                    # React Query hooks
│   ├── useApplicationsList.ts
│   └── useProductsList.ts
├── mutations/                  # React Query mutations
├── workflows/                  # Workflow hooks
└── index.ts
```

**Key:** Logic lives in hooks folder, NOT co-located with components.

---

## Naming Conventions

| Kind                     | Convention                     | Example                                      |
| ------------------------ | ------------------------------ | -------------------------------------------- |
| Component files          | PascalCase                     | `ReceiptList.tsx`, `KeywordEditor.tsx`       |
| Component folders        | PascalCase                     | `ProductWizard/`, `BlocksManager/`           |
| Hook files               | camelCase, `use` prefix        | `useFormHandler.ts`, `useKeywords.ts`        |
| Service files            | camelCase                      | `keywordService.ts`, `applicationService.ts` |
| Type files               | camelCase with `.types` suffix | `suggestion.types.ts`, `api.types.ts`        |
| Constants files          | camelCase                      | `api.ts`, `permissions.ts`                   |
| Barrel files             | Always `index.ts`              | Every directory has one                      |
| Feature subdirs in hooks | PascalCase                     | `hooks/RateTable/`, `hooks/LobSetup/`        |

---

## Barrel Files (`index.ts`)

**Every directory has a barrel file.** Pattern:

```typescript
// Module root — re-exports from subdirs
export * from './pages'
export * from './hooks'
export * from './types'
export * from './services'

// Component folder — named exports
export { BlocksManager } from './BlocksManager'
export type { BlocksManagerProps } from './BlocksManager'

// UI index — export everything
export * from './Button'
export * from './Card'
export * from './form-inputs'
```

---

## Where to Put New Code

| What you're creating             | Where it goes                                       |
| -------------------------------- | --------------------------------------------------- |
| New page/view                    | `modules/<name>/pages/`                             |
| Module-specific component        | `modules/<name>/components/`                        |
| Module-specific hook             | `modules/<name>/hooks/` (or `hooks/<FeatureArea>/`) |
| Module-specific API service      | `modules/<name>/services/`                          |
| Module-specific types            | `modules/<name>/types/`                             |
| Reusable UI component            | `components/ui/`                                    |
| Shared hook (2+ modules need it) | `hooks/` (or `hooks/queries/` for React Query)      |
| Shared API service               | `services/` (flat file)                             |
| Global types                     | `types/` (flat file, `*.types.ts`)                  |
| Global constants                 | `constants/`                                        |
| Zustand store                    | `store/` (flat file)                                |
| Utility function                 | `utils/` (flat file)                                |

---

## Rules

1. **Module isolation** — modules import only from shared dirs (`@/components`, `@/hooks`, `@/utils`, `@/constants`, `@/store`, `@/context`, `@/lib`, `@/types`). Never cross-module imports.
2. **Flat shared dirs** — `services/`, `store/`, `types/`, `utils/` at top level are flat files, no nesting.
3. **Barrel everything** — every directory gets an `index.ts`.
4. **Logic in hooks** — components are UI only, all logic lives in dedicated hook files.
5. **Scale as needed** — don't create empty folders. Add `services/`, `types/`, `store/` only when the module actually needs them.
6. **Component size** — if a component exceeds ~200 lines or has 2+ sub-components, promote it to a folder.
