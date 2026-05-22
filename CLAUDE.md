# Claude Rules — InsuranceCoreApp

Shared core library (`@nvest-solutions/insurance-core`) used by client apps (e.g., KIWI). Clients override components via `overridable()` and config via `setEnvironments()`.

---

## Skills (ALWAYS do this first)

**Before ANY task:** Read `.claude/skills/SKILLS-INDEX.md`, then load the relevant skill(s). Skills contain pre-researched patterns, API structures, and gotchas that prevent re-exploration.

| Task                                                       | Skill                         |
| ---------------------------------------------------------- | ----------------------------- |
| New page, component, feature, API, routing, state, hooks   | `insurance-core-dev-skill`    |
| KnowledgeBot, Content Studio                               | `knowledgebot-frontend-skill` |
| Config module (products, keywords, rates, formulas)        | `config-module-skill`         |
| GHI module (workspace, wizard, UW review, plans, workflow) | `ghi-module-skill`            |
| GTL module (workspace, wizard, UW review, portals, claims) | `gtl-module-skill`            |
| Translations, i18n, language, RTL                          | `language-system-skill`       |
| Code review / PR review                                    | `code-review-skill`           |
| Database queries                                           | `database-skill`              |
| Performance, CSS perf, React re-renders, JS optimization   | `frontend-performance-skill`  |

**After completing a task:** If you discovered new patterns or gotchas, update the relevant skill file. Ask user before creating new skill files.

---

## Work Rules

- **Build-before-merge (CRITICAL — NO EXCEPTIONS):** NEVER merge or commit to `develop` without running `npm run build` first and confirming zero errors. Failed build = hard stop — fix all errors, re-run, then commit.
- **Reuse-first (CRITICAL):** Before writing anything new, search for existing functions, components, hooks, utilities. Extend or wrap — never duplicate. Consolidate if you find duplicates.
- **Verification-first:** Before implementing any change, write a brief plan (what to check, what commands to run, what behavior to confirm). Critical for API changes, store modifications, permission updates.
- **Don't over-build:** Don't add features, refactor, or make improvements beyond what was asked. Don't add docstrings, comments, or type annotations to code you didn't change. Don't create new files unless absolutely necessary.

---

## Architecture

### Core/Client Pattern

- This repo is the **core**. Client apps import from `@nvest-solutions/insurance-core`.
- Components overridable via `overridable()` (`src/lib/overridable.tsx`). Clients call `override()` to replace.
- Config overridable via `setEnvironments()` and `initializeClientConfig()`.
- Feature code in `src/modules/<module>/` (banking, product, config, knowledgebot, reinsurance). Each module has `components/`, `hooks/`, `pages/`, `services/`.

### Module Isolation (CRITICAL)

- Modules can ONLY import from shared: `@/components`, `@/hooks`, `@/utils`, `@/constants`, `@/store`, `@/context`, `@/lib`, `@/types`.
- **No cross-module imports.** Cross-module communication via shared stores or URL params.
- If code is needed by 2+ modules, move it to shared.

### Path Aliases

| Alias            | Path               |
| ---------------- | ------------------ |
| `@/*`            | `src/*`            |
| `@core/*`        | `src/core/*`       |
| `@modules/*`     | `src/modules/*`    |
| `@/components/*` | `src/components/*` |
| `@/hooks/*`      | `src/hooks/*`      |
| `@/services/*`   | `src/services/*`   |
| `@/pages/*`      | `src/pages/*`      |
| `@/context/*`    | `src/context/*`    |
| `@/types/*`      | `src/types/*`      |
| `@/lib/*`        | `src/lib/*`        |
| `@/constants/*`  | `src/constants/*`  |

---

## Naming Conventions

| Kind                         | Convention                      | Example                                |
| ---------------------------- | ------------------------------- | -------------------------------------- |
| Interfaces                   | `I` prefix, `interface` keyword | `IUser`, `IApiResponse`                |
| Types (unions/intersections) | `type` keyword                  | `type Status = 'active' \| 'inactive'` |
| Booleans                     | `is`/`has`/`should` prefix      | `isLoading`, `hasError`                |
| Event handlers               | `handle`/`on` prefix            | `handleClick`, `onSubmit`              |
| Constants                    | UPPER_SNAKE_CASE                | `API_ENDPOINTS`, `MAX_RETRY_COUNT`     |
| Components + files           | PascalCase                      | `ReceiptList.tsx`                      |
| Hooks + utils                | camelCase                       | `useFormHandler.ts`                    |

---

## Form System (CRITICAL — ALL forms must follow this)

**Stack:** React Hook Form (`useForm` / `useFormContext`) + Zod schemas + `zodResolver` + CRC-based RHF wrapper components. No exceptions.

### Form Architecture Rules

1. **Zod schema first.** Every form starts with a co-located `schema.ts` file. Types are derived via `z.infer<typeof schema>` — never hand-written form interfaces.
2. **`useForm` + `zodResolver(schema)`** in the hook. No manual validation alongside Zod. Zod IS the validation.
3. **RHF wrapper components only.** Use `RHFTextInput`, `RHFDropdown`, `RHFDateInput`, `RHFAutocomplete`, `RHFCheckbox`, `RHFRadio`, `RHFToggle`, `RHFCurrencyInput`, `RHFNumberInput`, `RHFTextarea` from `@/components/ui/form-inputs/rhf`. No raw `<input>`, `<select>`, `<textarea>`, or non-RHF CRC components in forms.
4. **`FormProvider` + `useFormContext`** for multi-component forms. Pass `control` or wrap with `FormProvider` — never pass `value/onChange/error` as props.
5. **`handleSubmit(onValid, onInvalid)()`** for submission. Never `getValues()` + manual validation for submit logic.
6. **No `useFormHandler`** (legacy). No raw `useState<FormData>`. No manual `value/onChange/error` wiring.

### Strict Bans

- **No `watch()` without args.** `watch()` with no arguments re-renders on EVERY keystroke. This is the #1 performance killer.
- **No `any` type.** Not in schemas, not in form types, not in cast workarounds. Use proper Zod inference and generics.
- **No bandaid fixes.** No `as any`, no `// @ts-ignore`, no type assertions to silence form errors. Fix the schema or the types.
- **No static/uncontrolled form elements.** Every form input must be RHF-controlled via the wrapper components.
- **Limited non-RHF components in forms.** If a form needs a component that doesn't have an RHF wrapper, create one following the existing pattern in `src/components/ui/form-inputs/rhf/`. Don't bypass RHF.

### `watch()` Hierarchy (Performance)

| Need                                | Use                                                         | Re-renders?                 |
| ----------------------------------- | ----------------------------------------------------------- | --------------------------- |
| Submit handler / API payload        | `getValues()`                                               | None (on-demand read)       |
| Callback/effect reacting to changes | `watch(callback)` in `useEffect`                            | None (callback only)        |
| Conditional UI (show/hide)          | `watch('fieldName')` or `watch(['a', 'b'])`                 | Only those fields           |
| Summary / live preview              | `useWatch({ control, name: [...] })` in consuming component | Only listed fields          |
| **NEVER**                           | `watch()` (no args) or `const formData = watch()`           | Everything, every keystroke |

### Form File Structure

```
src/modules/<module>/pages/<Feature>/
├── schemas/
│   └── <entity>.schema.ts          ← Zod schema + inferred type export
├── hooks/
│   └── use<Feature>Form.ts         ← useForm + zodResolver + API calls
├── components/
│   └── <Feature>Form.tsx           ← UI only, uses RHF wrappers + useFormContext
├── types.ts                        ← Re-exports from schema, API types
└── index.tsx                       ← Page entry (FormProvider wrap if needed)
```

### Migration Checklist (per form)

1. Create Zod schema (`schema.ts`) — types derived, not duplicated
2. `useForm({ resolver: zodResolver(schema) })` in hook
3. Replace all raw/non-RHF inputs → RHF wrapper components
4. Wire `handleSubmit(onValid, onInvalid)()` — remove manual validation
5. Audit `watch()` — targeted only, never blanket
6. Remove legacy `useFormHandler`, `useState<FormData>`, manual wiring
7. Verify build passes

### Reference: Available RHF Components

Located at `src/components/ui/form-inputs/rhf/`:
`RHFTextInput`, `RHFNumberInput`, `RHFCurrencyInput`, `RHFTextarea`, `RHFDropdown`, `RHFAutocomplete`, `RHFDateInput`, `RHFCheckbox`, `RHFRadio`, `RHFToggle`

> Legacy wrappers (`RHFInput`, `RHFSelect`, `RHFSwitch`, `RHFDatePicker`) exist but should NOT be used in new code.

---

## Coding Rules

### Must Do

- Named exports only (no default exports)
- Import order: React/external libs → internal components → hooks/utils → types → styles
- Components under 200 lines; components = UI only, all logic in hooks
- Use `React.FC<Props>` for component typing; use `unknown` instead of `any`
- Use `getEnvironments()` / `getDefaultEnvironment()` (not the static `ENVIRONMENTS` constant)
- When adding package exports: update BOTH `package.json` exports AND `vite.lib.config.ts`
- Handle loading and error states in all UI components (using shared loading components)
- Use `logger` utility (not `console.log`); use `secureStorage` for sensitive data (not localStorage directly)
- Proper folder structure: `components/`, `hooks/`, `types/`, `schemas/` — logic separated from UI, schemas co-located with features

### Must Not

- No `any` type; no direct state mutation — use Zustand `set()` or immer
- No cross-module imports; no data fetching in components — use hooks
- No inline styles for complex styling — use Tailwind; no nested ternary operators — use early returns
- No array index as key; no hardcoded API URLs — use `API_ENDPOINTS.*`; no hardcoded permission strings — use `PERMISSIONS.*`
- No `watch()` without arguments; no raw form elements in RHF forms; no `useFormHandler` in new code

---

## State Stores

| Store                    | Purpose                                              |
| ------------------------ | ---------------------------------------------------- |
| `useAuthStore`           | Auth, tokens, user, selected environment (persisted) |
| `useModuleStore`         | Active module                                        |
| `useThemeStore`          | Theme/branding                                       |
| `useTemplateAccessStore` | Licence-based UI visibility                          |
| `useAccessControlStore`  | Role-based access control                            |
| `useFeatureFlagsStore`   | Feature flags                                        |
| `useUiPreferencesStore`  | User preferences (date format, loader style)         |
| `useLoaderStore`         | Global loading state & messages                      |
| `useUiStore`             | General UI state (sidebar, modals)                   |
| `useFeedbackModalStore`  | Feedback modal state                                 |

Use **React Query** (`@tanstack/react-query`) for server state. Keep state as close to where it's used as possible.

---

## Database

```bash
PGPASSWORD="$POSSDB_PASS" "/c/Program Files/PostgreSQL/17/bin/psql.exe" -h 15.207.48.230 -p 5432 -d coreservicesdb -U "$POSSDB_USER" -c "YOUR_QUERY"
```

**Schemas:** `productconfig`, `commonconfig`, `uiconfig`, `apiconfig`, `buyselltransaction`, `usermanagement`
**Always filter:** `WHERE (isdeleted IS NULL OR isdeleted = false)`
**addedby/updatedby:** Run `echo $POSSDB_USER` first, then use `cl_<actual_username>` format.

---

## Feature File Structure

Every feature/page MUST follow this directory structure. Break code into focused files — no monolithic components.

```
modules/<module>/pages/<Feature>/
├── index.ts                    # Barrel export: export * from "./FeaturePage"
├── FeaturePage.tsx             # Main page component (thin — delegates to sub-components)
├── Components/
│   ├── index.ts                # Barrel export for all components
│   ├── FeatureEditModal.tsx    # Form modal for create/edit
│   ├── FeatureViewModal.tsx    # Read-only view modal
│   ├── FeatureDeleteModal.tsx  # Delete confirmation
│   ├── FeatureRow.tsx          # Table row component
│   └── types.ts                # Component-local types & interfaces
├── hooks/
│   └── useFeature.tsx          # All business logic, state, API calls
└── schemas/
    └── feature.schema.ts       # Zod validation schemas + inferred types
```

### Rules for File Organization

- **Components = UI only.** All state management, API calls, data transforms, and handlers go in hooks.
- **Components under 200 lines.** If exceeding, break into sub-components (e.g., `BasicInfoSection`, `AddressSection`).
- **One concern per file.** Don't mix unrelated types, schemas, or components in the same file.
- **Barrel exports** (`index.ts`) at each folder level. Import from the folder, not individual files.
- **Co-locate** types, schemas, and hooks with the feature they belong to. Only move to shared (`@/types`, `@/hooks`) when used by 2+ features.

---

## Forms — React Hook Form + Zod (CRITICAL)

All forms MUST use **React Hook Form (RHF)** with **Zod** schema validation. No exceptions.

### Form Architecture Flow

```
1. Schema (*.schema.ts)    → Defines shape + validation with Zod
2. Type (z.infer)          → Infer TypeScript type from schema (single source of truth)
3. Hook (useFeature.tsx)   → Manages form submission, API calls, state
4. Component (Modal.tsx)   → Renders FormProvider + RHF wrapper components
```

### Step 1: Define the Zod Schema

```typescript
// schemas/feature.schema.ts
import { z } from 'zod'
import { panSchema, gstSchema } from '../../../../schemas/common' // Reuse shared validators

export const featureSchema = z
    .object({
        code: z
            .string()
            .trim()
            .min(1, 'Code is required')
            .max(10, 'Max 10 characters'),
        name: z
            .string()
            .trim()
            .min(1, 'Name is required')
            .max(100, 'Max 100 characters'),
        type: z.string().min(1, 'Type is required'),
        amount: z.coerce.number().min(0, 'Must be positive'),
        isActive: z.boolean(),
        startDate: z.string(), // Dates as YYYY-MM-DD strings
        endDate: z.string(),
        remarks: z.string(), // Optional: no .min() constraint
        panNo: panSchema, // Reuse shared validator
    })
    .refine(
        (data) => {
            if (data.startDate && data.endDate) {
                return data.endDate >= data.startDate
            }
            return true
        },
        {
            message: 'End date must be on or after start date',
            path: ['endDate'],
        }
    )

// ALWAYS infer the type from the schema — single source of truth
export type FeatureFormData = z.infer<typeof featureSchema>
```

**Schema Rules:**

- Required fields: use `.min(1, 'message')` — NOT `.nonempty()`
- Optional fields: just `z.string()` with no min constraint
- Dates: use `z.string()` (stored as `YYYY-MM-DD` strings for API payloads)
- Numbers: use `z.coerce.number()` when input comes from text fields
- Booleans: use `z.boolean()`
- Cross-field validation: use `.refine()` with `path` targeting the error field
- Reuse shared validators from `modules/<module>/schemas/common.ts` (e.g., `panSchema`, `gstSchema`, `emailSchema`, `mobileSchema`)
- Schema naming: `featureSchema` → Type naming: `FeatureFormData`

### Step 2: Create the Form Component

```typescript
// Components/FeatureEditModal.tsx
import { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import {
    RHFTextInput,
    RHFDropdown,
    RHFDateInput,
    RHFCheckbox,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { useLanguage } from '@/context/LanguageContext'
import { featureSchema, type FeatureFormData } from '../schemas/feature.schema'

const DEFAULT_VALUES: FeatureFormData = {
    code: '',
    name: '',
    type: '',
    amount: 0,
    isActive: true,
    startDate: '',
    endDate: '',
    remarks: '',
    panNo: '',
}

interface FeatureEditModalProps {
    isOpen: boolean
    item: Feature | null
    isSaving: boolean
    onClose: () => void
    onSave: (data: FeatureFormData) => Promise<void>
}

export const FeatureEditModal = ({ isOpen, item, isSaving, onClose, onSave }: FeatureEditModalProps) => {
    const { t } = useLanguage()
    const isEditMode = !!item

    const form = useForm<FeatureFormData>({
        resolver: zodResolver(featureSchema),
        defaultValues: DEFAULT_VALUES,
    })

    // Reset form when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            form.reset(item ? mapItemToFormData(item) : DEFAULT_VALUES)
        }
    }, [isOpen, item, form])

    const onValid = async (data: FeatureFormData) => {
        await onSave(data)
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={isEditMode ? t('feature.edit', 'Edit Feature') : t('feature.add', 'Add Feature')}
            footer={
                <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose} disabled={isSaving}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button variant="primary" onClick={form.handleSubmit(onValid)} loading={isSaving}>
                        {isEditMode ? t('common.update', 'Update') : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-6">
                    <BasicInfoSection isEditMode={isEditMode} />
                    <DateSection />
                </div>
            </FormProvider>
        </Modal>
    )
}

// --- FORM SECTIONS (break large forms into focused sub-components) ---

const BasicInfoSection = ({ isEditMode }: { isEditMode: boolean }) => (
    <div className="space-y-4">
        <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">
            Basic Information
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <RHFTextInput name="code" label="Code" required disabled={isEditMode} transform={(v) => v.toUpperCase()} />
            <RHFTextInput name="name" label="Name" required />
            <RHFDropdown name="type" label="Type" options={typeOptions} required />
            <RHFCheckbox name="isActive" label="Active" />
            <div className="sm:col-span-2">
                <RHFTextarea name="remarks" label="Remarks" rows={2} />
            </div>
        </div>
    </div>
)

const DateSection = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <RHFDateInput name="startDate" label="Start Date" storeAsString required />
        <RHFDateInput name="endDate" label="End Date" storeAsString />
    </div>
)
```

### RHF Wrapper Components — ALWAYS Use These

Import from `@/components/ui/form-inputs/rhf`. These auto-connect to the nearest `<FormProvider>` via `useFormContext` + `useController`.

| Component          | Use For                              | Key Props                                             |
| ------------------ | ------------------------------------ | ----------------------------------------------------- |
| `RHFTextInput`     | Text fields (primary choice)         | `name`, `label`, `required`, `transform`, `maxLength` |
| `RHFInput`         | Text fields (identical API)          | Same as RHFTextInput                                  |
| `RHFTextarea`      | Multi-line text                      | `name`, `label`, `rows`, `maxLength`, `showCount`     |
| `RHFDropdown`      | Select from options (primary)        | `name`, `label`, `options`, `required`, `placeholder` |
| `RHFSelect`        | Select (legacy — prefer RHFDropdown) | `name`, `label`, `options`                            |
| `RHFAutocomplete`  | Searchable select (static options)   | `name`, `label`, `options`, `placeholder`             |
| `RHFDateInput`     | Date picker (primary)                | `name`, `label`, `storeAsString`, `required`          |
| `RHFDatePicker`    | Date picker (legacy)                 | `name`, `label`, `storeAsString`                      |
| `RHFCheckbox`      | Boolean checkbox                     | `name`, `label`                                       |
| `RHFToggle`        | Boolean toggle switch (CRC)          | `name`, `label`, `description`                        |
| `RHFSwitch`        | Boolean switch (legacy)              | `name`, `label`                                       |
| `RHFRadio`         | Radio button group                   | `name`, `label`, `options`, `orientation`             |
| `RHFCurrencyInput` | Currency/money input                 | `name`, `label`, `currency`, `required`               |

**Prefer primary over legacy:** `RHFDropdown` over `RHFSelect`, `RHFDateInput` over `RHFDatePicker`, `RHFToggle` over `RHFSwitch`.

**Common props all RHF components accept:**

- `name: FieldPath<T>` — must match a key in the Zod schema
- `rules?: RegisterOptions<T>` — additional validation (prefer Zod schema-level)
- `defaultValue?` — per-field default
- `disabled?: boolean`
- `size?: 'sm' | 'md' | 'lg'` — defaults to `'md'`

**Transform prop** (on `RHFTextInput`, `RHFTextarea`): Transform input on every keystroke.

```typescript
<RHFTextInput name="code" transform={(v) => v.toUpperCase()} />
<RHFTextInput name="pinCode" transform={(v) => v.replace(/\D/g, '').slice(0, 6)} />
<RHFTextInput name="pan" transform={(v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)} />
```

### HARD RULES for Forms

1. **NEVER use `any` type** — use `FeatureFormData` (inferred from Zod schema) everywhere
2. **NEVER use `watch()` or `useWatch()`** — causes unnecessary re-renders. Use `getValues()` in event handlers or restructure into sections
3. **NEVER write raw `<input>`, `<select>`, `<textarea>`** in forms — always use RHF wrapper components
4. **NEVER use `Controller` directly** — use the pre-built RHF wrappers which handle `useController` internally
5. **ALWAYS wrap forms in `<FormProvider {...form}>`** — RHF wrappers rely on `useFormContext`
6. **ALWAYS define `DEFAULT_VALUES`** as a const matching the full schema shape — never leave fields undefined
7. **ALWAYS use `zodResolver(schema)`** — no manual validation logic
8. **ALWAYS reset form on modal open** via `useEffect` watching `isOpen` + the data prop
9. **ALWAYS use `form.handleSubmit(onValid)`** on the save button — never manually call `onSave` without validation
10. **ALWAYS use `storeAsString`** on `RHFDateInput` when the schema field is `z.string()`

---

## Common UI Components

All shared components live in `src/components/ui/`. Always check here before building anything new.

### Layout & Structure

| Component         | Import Path                               | Purpose                                    |
| ----------------- | ----------------------------------------- | ------------------------------------------ |
| `Card`            | `@/components/ui/Card`                    | Generic card container with variants       |
| `SectionCard`     | `@/components/ui/SectionCard`             | Titled section with icon, counter, actions |
| `FormLayout`      | `@/components/ui/form-inputs/FormLayout`  | Grid-based form layout (1-6 columns)       |
| `FormLayout.Item` | (same)                                    | Column span control within FormLayout      |
| `FormSection`     | `@/components/ui/form-inputs/FormSection` | Titled form section with border            |
| `Modal`           | `@/components/ui/Modal`                   | Modal dialog (sm/md/lg/xl/2xl/3xl/full)    |
| `SlidePanel`      | `@/components/ui/SlidePanel`              | Side panel overlay                         |
| `PageHeader`      | `@/components/ui/PageHeader`              | Page title + breadcrumbs + actions         |
| `SectionHeader`   | `@/components/ui/SectionHeader`           | Section heading within a page              |
| `Tabs`            | `@/components/ui/Tabs`                    | Tab navigation                             |

### Data Display

| Component             | Import Path                                   | Purpose                        |
| --------------------- | --------------------------------------------- | ------------------------------ |
| `Table`               | `@/components/ui/Table`                       | Basic table                    |
| `MasterDataGrid`      | `@/components/ui/MasterPage/MasterDataGrid`   | Data grid with pagination      |
| `MasterPageLayout`    | `@/components/ui/MasterPage/MasterPageLayout` | Master page with search + grid |
| `InfoItem`            | `@/components/ui/InfoItem`                    | Key-value display pair         |
| `InfoRow`             | `@/components/ui/InfoRow`                     | Horizontal key-value row       |
| `Badge`/`StatusBadge` | `@/components/ui/Badge`                       | Status/label badges            |
| `Pagination`          | `@/components/ui/Pagination`                  | Page navigation                |
| `RelativeDate`        | `@/components/ui/RelativeDate`                | Relative time display          |

### Feedback & State

| Component            | Import Path                             | Purpose                               |
| -------------------- | --------------------------------------- | ------------------------------------- |
| `Button`             | `@/components/ui/Button`                | Primary button (from CRC lib)         |
| `IconButton`         | `@/components/ui/Button`                | Icon-only button                      |
| `QueryState`         | `@/components/ui/QueryState`            | Auto loading/error/empty for useQuery |
| `Loader`             | `@/components/ui/Loader`                | Spinner/loading indicator             |
| `PageLoader`         | `@/components/ui/loading/PageLoader`    | Full-page loading state               |
| `SectionLoader`      | `@/components/ui/loading/SectionLoader` | Section-level loading                 |
| `DeleteConfirmModal` | `@/components/ui/DeleteConfirmModal`    | Reusable delete confirmation          |
| `ErrorBoundary`      | `@/components/ui/ErrorBoundary`         | Error boundary wrapper                |
| `DocumentUpload`     | `@/components/ui/DocumentUpload`        | File upload with drag-drop & preview  |

### Standalone Form Inputs (for non-RHF contexts: filters, search bars)

| Component             | Import Path                                       | Purpose                      |
| --------------------- | ------------------------------------------------- | ---------------------------- |
| `Input`               | `@/components/ui/form-inputs/Input`               | Text input with validation   |
| `Select`              | `@/components/ui/form-inputs/Select`              | Dropdown select              |
| `DatePicker`          | `@/components/ui/form-inputs/DatePicker`          | Date picker                  |
| `Textarea`            | `@/components/ui/form-inputs/Textarea`            | Multi-line text              |
| `SearchableSelect`    | `@/components/ui/form-inputs/SearchableSelect`    | Searchable dropdown          |
| `CurrencyInput`       | `@/components/ui/form-inputs/CurrencyInput`       | Currency amount input        |
| `GenericAutocomplete` | `@/components/ui/form-inputs/GenericAutocomplete` | Server-side paginated search |

**Rule:** Inside a `<FormProvider>`, ALWAYS use the `RHF*` variants. Use standalone components only for filters, search bars, and other non-form contexts.

### QueryState Usage

```typescript
const query = useQuery({ queryKey: [...], queryFn: fetchData })

<QueryState query={query} emptyMessage="No items found">
    {(data) => data.map(item => <ItemCard key={item.id} {...item} />)}
</QueryState>
```

### FormLayout Usage

```typescript
<FormLayout columns={3} gap="md">
    <FormLayout.Item>
        <RHFTextInput name="code" label="Code" required />
    </FormLayout.Item>
    <FormLayout.Item span="full">
        <RHFTextarea name="remarks" label="Remarks" />
    </FormLayout.Item>
</FormLayout>
```

Or use raw Tailwind grid (also common):

```typescript
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <RHFTextInput name="code" label="Code" required />
    <div className="sm:col-span-2">
        <RHFTextInput name="name" label="Name" required />
    </div>
</div>
```

---

## Code Quality Standards

### Readability

- Descriptive variable names: `selectedBroker` not `sb`, `isLoading` not `loading`
- Group related state/logic with section comments: `// ============ LIST STATE ============`
- Extract complex conditions into named booleans: `const isEditMode = !!broker`
- Use early returns instead of nested conditionals
- One blank line between logical sections

### Scalability

- Every piece of logic that might grow should be in its own hook
- Forms: schema → type inference → hook → component (each in its own file)
- Shared validators in `schemas/common.ts` (e.g., `panSchema`, `gstSchema`, `emailSchema`)
- Use React Query with `queryKeys` from `@/lib/queryClient`
- Use `select` option in `useQuery` for client-side filtering/sorting

### Working Code Checklist

Before considering any feature complete:

1. Types compile without errors (no `any`, all props typed)
2. Form validates correctly (required fields, format validation, cross-field rules)
3. Form resets properly on modal open/close
4. Loading states shown during API calls
5. Error states handled gracefully
6. Edit mode populates form with existing data
7. Create mode starts with clean DEFAULT_VALUES
8. All user-facing strings use `t()` for translation
9. Icons from `lucide-react`
10. `npm run build` passes with zero errors

---

## DatePicker — Date + Time Selection (`enableTime` & `timeFormat`)

The `DatePicker` and `RHFDateInput` components support optional time selection. No new components — just add props.

### When to use

Use `enableTime` when a form or filter needs **both date and time** — e.g. scheduling, log filtering, audit date ranges, deployment windows.

### Quick Reference

```tsx
// Date + Time (24-hour — default)
<RHFDateInput name="startDate" label="Start Date & Time" storeAsString enableTime />

// Date + Time (12-hour with AM/PM)
<RHFDateInput name="startDate" label="Start Date & Time" storeAsString enableTime timeFormat="12h" />

// Standalone (outside RHF forms)
<DatePicker value={date} onChange={setDate} enableTime />
<DatePicker value={date} onChange={setDate} enableTime timeFormat="12h" />
```

### Props

| Prop         | Type             | Default | Description                                             |
| ------------ | ---------------- | ------- | ------------------------------------------------------- |
| `enableTime` | `boolean`        | `false` | Enables time selection panel after date pick            |
| `timeFormat` | `'24h' \| '12h'` | `'24h'` | Display format only. Backend **always** gets 24h format |

### Output format

- With `enableTime`: `"YYYY-MM-DD HH:mm:ss"` (e.g. `"2026-04-01 14:30:00"`) — always 24h regardless of `timeFormat`
- Without `enableTime`: `"YYYY-MM-DD"` — unchanged, no breaking change

### Rules

- `timeFormat` is **display-only** — the stored/API value is always `"YYYY-MM-DD HH:mm:ss"` in 24h
- Zod schema stays `z.string()` — the value is just a longer string when time is included
- When using `enableTime` with `minDate`/`maxDate`, extract the date portion: `new Date(value.split(' ')[0] + 'T00:00:00')`
- For full details, load the `datepicker-time-skill`
