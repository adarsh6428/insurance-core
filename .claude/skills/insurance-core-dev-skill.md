# InsuranceCoreApp Development Skill

> **Extend the system consistently, not reinvent it.** Build as if the original authors are reviewing your PR tomorrow.

---

## 1. File Locations

| Type                | Location                           | Example                                         |
| ------------------- | ---------------------------------- | ----------------------------------------------- |
| Module feature      | `src/modules/<module>/pages/`      | `src/modules/banking/pages/Receipts/`           |
| Module component    | `src/modules/<module>/components/` | `src/modules/banking/components/BlocksManager/` |
| Module hook         | `src/modules/<module>/hooks/`      | `src/modules/banking/hooks/useReceiptDetail.ts` |
| Shared UI           | `src/components/ui/`               | `Button.tsx`, `Modal.tsx`, `Table.tsx`          |
| Shared cross-module | `src/components/shared/`           | `Payment/`, `InstrumentWithDetailsSection.tsx`  |
| Global hook         | `src/hooks/`                       | `useFormHandler.ts`, `useListingFilters.ts`     |
| Query hook          | `src/hooks/queries/`               | `useApplicationsList.ts`                        |
| Mutation hook       | `src/hooks/mutations/`             | `useSaveTermsAndConditions.ts`                  |
| Service             | `src/services/`                    | `receiptService.ts`, `policyService.ts`         |
| Store               | `src/store/`                       | `authStore.ts`, `themeStore.ts`                 |
| Types               | `src/types/`                       | `receipt.types.ts`, `api.types.ts`              |
| Constants           | `src/constants/`                   | `api.ts`, `permissions.ts`                      |
| Top-level pages     | `src/pages/`                       | `Login.tsx`, `ModulePortal.tsx`                 |
| Config              | `src/config/`                      | `environments.ts`, `modules.ts`, `theme.ts`     |
| Navigation          | `src/config/navigation/`           | `banking.ts`, `config.ts`                       |

Do not introduce new top-level folders.

---

## 2. Reuse Before Creating

Check these in order before creating anything new:

**UI Components** (`src/components/ui/index.ts`):

- Button, Card, Badge, Modal, Table, Tabs, Pagination
- SectionCard, SectionHeader, PageHeader, ListingHeader
- FilterPanel, ExportDropdown, SlidePanel, VirtualTable
- StepIndicator, ProgressSummaryCard, BulkActionsToolbar
- DocumentUpload, DocumentUploadSection
- Breadcrumb, Tooltip, ScrollNavigation

**Form Inputs** (`src/components/ui/form-inputs/`):

- Input, Textarea, Checkbox, Radio, Select, Switch
- CurrencyInput, GenderSelector, DatePicker, DateRangePicker
- GenericAutocomplete, UserMasterAutocomplete, CustomerAutocomplete
- SearchableSelect, AutocompleteInput
- FormField, FormSection, TrackedFormSection, FormLayout, InputGroup

**Loading Components** (`src/components/ui/loading/`):

- `PageLoader` — full page loading (detail pages, forms)
- `SectionLoader` — section loading (tables, cards, tabs, modals)
- `LoadingOverlay` — overlay while updating
- `GlobalLoadingBar` — top-of-page progress bar
- Keep `Loader2` only for inline button spinners, status badges, chat indicators

**Access Control** (`src/components/ui/`):

- `AccessControl` — wrapper for permission-gated UI
- `ProtectedRoute` — route-level permission guard

**Global Hooks** (`src/hooks/index.ts`):

- `useFormHandler` — form state, validation, dirty tracking
- `useFormValidation` — schema-based validation
- `useArrayField` — dynamic array fields in forms
- `useListingFilters` — search, filters, pagination, tabs
- `useWizardState` / `useWizardValidation` — multi-step forms
- `useAutoSave` — draft recovery
- `useOptimisticMutation` — optimistic updates
- `usePermission` / `useTemplatePermissions` — access control
- `useBodyScrollLock`, `useDarkMode`, `useDebouncedValue`, `useGoBack`, `useStorage`

**Master Page** (`src/components/ui/MasterPage/`):

- `MasterPageLayout`, `MasterPageHeader`, `MasterDataGrid`
- `MasterSearchBar`, `MasterEmptyState`, `MasterLoadingState`
- Use for master data CRUD pages

**Utilities** (`src/utils/`):

- `formatters.ts` — currency, date, number formatting
- `financeUtils.ts` — financial calculations
- `exportUtils.ts` — Excel/PDF export
- `colorUtils.ts` — color manipulation
- `logger.ts` — logging (not console.log)
- `toast.ts` — toast notification API
- `secureStorage.ts` — encrypted session storage

---

## 3. Component Pattern

```typescript
// 1. Imports (external → internal → types)
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { PageLoader, SectionLoader, Table } from '@/components/ui';
import { useListingFilters } from '@/hooks';
import type { IReceiptFilter } from '@/types';

// 2. Type definitions
interface IReceiptListProps {
  moduleId?: string;
}

// 3. Component definition
const ReceiptList: React.FC<IReceiptListProps> = ({ moduleId }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isExporting, setIsExporting] = useState(false);
  const filteredData = useMemo(() => { /* ... */ }, [data]);
  const handleRowClick = useCallback((id: string) => {
    navigate(`/banking/receipts/${id}`);
  }, [navigate]);
  return <div>{/* ... */}</div>;
};

// 4. Named export
export { ReceiptList };
```

---

## 4. Hook Pattern

```typescript
// src/hooks/useReceiptDetail.ts
import { useState, useCallback } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { receiptService } from '@/services/receiptService'
import type { IReceiptDetail } from '@/types'

interface IUseReceiptDetailReturn {
    receipt: IReceiptDetail | undefined
    isLoading: boolean
    hasError: boolean
    handleSave: (data: IReceiptDetail) => Promise<void>
}

const useReceiptDetail = (id: string): IUseReceiptDetailReturn => {
    const {
        data: receipt,
        isLoading,
        isError: hasError,
    } = useQuery({
        queryKey: ['receipt', id],
        queryFn: () => receiptService.detail(id),
        enabled: !!id,
    })

    const handleSave = useCallback(
        async (data: IReceiptDetail) => {
            await receiptService.update(id, data)
        },
        [id]
    )

    return { receipt, isLoading, hasError, handleSave }
}

export { useReceiptDetail }
```

Rules: Return object (not array) for multiple values. Type return explicitly. Single-purpose. Prefix with `use`.

---

## 5. Service Pattern

```typescript
// src/services/receiptService.ts
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type { IReceiptDetail, IReceiptFilter, IApiResponse } from '@/types'

export const receiptService = {
    list: (filters: IReceiptFilter): Promise<IApiResponse<IReceiptDetail[]>> =>
        apiClient.post(API_ENDPOINTS.RECEIPTS.LIST, filters),

    detail: (id: string): Promise<IApiResponse<IReceiptDetail>> =>
        apiClient.get(`${API_ENDPOINTS.RECEIPTS.DETAIL}/${id}`),

    save: (
        data: Partial<IReceiptDetail>
    ): Promise<IApiResponse<IReceiptDetail>> =>
        apiClient.post(API_ENDPOINTS.RECEIPTS.SAVE, data),
}
```

`apiClient` auto-adds: `Authorization` (Bearer), `RegCode`, `AppCode`, `companycode` (POST/PUT/PATCH body), user headers (`id`, `userid`, `rolecode`). Use `suppressToast: true` in config to silence error toasts.

---

## 6. State Management

| State Type      | Tool                                   |
| --------------- | -------------------------------------- |
| Server data     | React Query (`useQuery`/`useMutation`) |
| Auth/session    | `useAuthStore`                         |
| Theme           | `useThemeStore`                        |
| UI state        | `useUIStore`                           |
| Permissions     | `useTemplateAccessStore`               |
| User prefs      | `useUIPreferencesStore`                |
| Component state | `useState`                             |
| Form state      | `useFormHandler`                       |
| Listing state   | `useListingFilters`                    |

**React Query cache presets** (`src/lib/queryClient.ts`):

| Preset    | Stale Time | Use For                      |
| --------- | ---------- | ---------------------------- |
| STATIC    | 30 min     | Products, LOBs               |
| STANDARD  | 5 min      | Listings                     |
| FINANCIAL | 2 min      | Financial data               |
| REALTIME  | 30 sec     | Workspace data               |
| DASHBOARD | 30 sec     | Dashboard (refetch on focus) |
| DETAIL    | 10 min     | Detail pages                 |
| LONG      | 30 min     | IFSC lookup                  |

---

## 7. Routing

Adding a new route:

1. **Create the page** in `src/modules/<module>/pages/YourPage.tsx`

2. **Add lazy import** in `src/App.tsx`:

```typescript
const YourPage = lazy(() =>
    import('@modules/<module>/pages/YourPage').then((m) => ({
        default: m.default,
    }))
)
```

3. **Add route** inside the module's route group in `src/App.tsx`:

```typescript
<Route path="your-page" element={<Suspense fallback={<PageLoader />}><YourPage /></Suspense>} />
```

4. **Add navigation** in `src/config/navigation/<module>.ts`:

```typescript
{ id: 'yourPage', path: '/<module>/your-page', translationKey: '<module>.nav.yourPage', icon: YourIcon }
```

5. **Add translation** in `src/i18n/locales/en.json`

6. **Add permission** (if needed) in `src/constants/permissions.ts` and DB `licencemoduleuimap`

---

## 8. Access Control

Always use `PERMISSIONS.*` constants, never hardcoded strings.

```typescript
import { PERMISSIONS } from '@/constants/permissions';

// 1. Component prop (preferred for tabs/buttons)
<TabButton accessId={PERMISSIONS.BANKING.COLLECTIONS.RECEIPTS} label="Receipts" />

// 2. Hook (for conditional logic)
const canEdit = usePermission(PERMISSIONS.BANKING.COLLECTIONS.RECEIPTS);

// 3. Wrapper (for any component)
<AccessControl accessId={PERMISSIONS.BANKING.SETTINGS}><AdminPanel /></AccessControl>

// 4. Route guard
<ProtectedRoute permission={PERMISSIONS.BANKING.COLLECTIONS.RECEIPTS}><ReceiptList /></ProtectedRoute>

// 5. Multiple permissions
const hasAccess = usePermission([PERMISSIONS.BANKING.COLLECTIONS.RECEIPTS, PERMISSIONS.BANKING.SETTINGS], 'any');
```

**Add new permission:** 1) Add to `PERMISSIONS` in `permissions.ts` 2) Add DB row to `commonconfig.licencemoduleuimap`

---

## 9. Form Development

```typescript
const {
    formData,
    errors,
    isDirty,
    updateField,
    updateFields,
    handleSubmit,
    reset,
} = useFormHandler({
    initialData: { name: '', status: 'ACTV' },
    validate: (data) => {
        const errors: Record<string, string> = {}
        if (!data.name) errors.name = 'Name is required'
        return errors
    },
    onSubmit: async (data) => {
        await myService.save(data)
    },
    formName: 'MyForm',
})
```

**Listing with filters:**

```typescript
const {
    searchTerm,
    debouncedSearch,
    setSearchTerm,
    filters,
    setFilter,
    activeTab,
    setActiveTab,
    currentPage,
    setCurrentPage,
    pageSize,
    resetAll,
} = useListingFilters({
    debounceMs: 300,
    initialFilters: { status: '', dateFrom: '' },
    initialTab: 'all',
    pageSize: 25,
    persistToUrl: true,
})
```

---

## 10. Overridable Components

```typescript
import { overridable } from '@/lib/overridable';

export const ReceiptForm = overridable('ReceiptForm', (props: IReceiptFormProps) => {
  return <form>{/* default implementation */}</form>;
});

// Memoized variant
export const ExpensiveList = overridable.memo('ExpensiveList', (props) => <div>{/* ... */}</div>);

// With ref forwarding
export const FocusableInput = overridable.forwardRef('FocusableInput', (props, ref) => <input ref={ref} />);
```

When adding overridable exports: update both `package.json` exports and `vite.lib.config.ts` entry points.

---

## 11. Module System

**Available modules** (`src/config/modules.ts`):

| Module       | Path            | Icon      |
| ------------ | --------------- | --------- |
| product      | `/product`      | Shield    |
| banking      | `/banking`      | Building2 |
| reinsurance  | `/reinsurance`  | GitBranch |
| config       | `/config`       | Settings  |
| knowledgehub | `/knowledgehub` | BookOpen  |

**Module anatomy:**

```
src/modules/<module>/
├── pages/       # Route-level page components
├── components/  # Module-specific UI
├── hooks/       # Module-specific hooks
├── services/    # Module-specific API services (optional)
├── types/       # Module-specific types (optional)
├── constants/   # Module-specific constants (optional)
├── store/       # Module-specific store (optional)
└── overrides.ts # Export override points for clients (optional)
```

---

## 12. Visual Consistency

**Spacing:** `space-y-4`, `gap-2`, `p-4`, `p-6`. Page padding: `p-6`. Card padding: `p-4` or `p-6`.

**Typography:**

- Page title: `text-2xl font-bold text-gray-900 dark:text-gray-100`
- Subtitle: `text-sm text-gray-600 dark:text-gray-400`
- Section header: `text-lg font-semibold`
- Label: `text-sm font-medium text-gray-700 dark:text-gray-300`

**Colors:** Primary actions: `bg-primary-600 hover:bg-primary-700 text-white`. Always include `dark:` variants.

**Responsiveness (mandatory):** All UI must work on desktop/tablet/mobile. Use `sm:`, `md:`, `lg:`, `xl:` breakpoints. Avoid fixed widths.

**Icons:** Use `lucide-react` exclusively. Sizes: `w-4 h-4` (inline), `w-5 h-5` (buttons), `w-6 h-6` (headers).

---

## 13. Page Templates

### Listing Page

```typescript
const MyList: React.FC = () => {
  const { t } = useTranslation();
  const { searchTerm, setSearchTerm, filters, setFilter, currentPage, setCurrentPage, pageSize } =
    useListingFilters({ initialFilters: { status: '' }, pageSize: 25 });
  const { data, isLoading } = useQuery({ /* ... */ });

  if (isLoading) return <PageLoader />;
  return (
    <div className="space-y-4">
      <ListingHeader /* ... */ />
      <Table columns={columns} data={data?.data || []} />
      <Pagination currentPage={currentPage} totalPages={data?.totalPages || 1} onPageChange={setCurrentPage} />
    </div>
  );
};
```

### Detail/Save Page

```typescript
const MyDetail: React.FC = () => {
  const { id } = useParams();
  const { formData, errors, isDirty, updateField, handleSubmit } = useFormHandler({
    initialData: defaultValues, validate: myValidation,
    onSubmit: async (data) => { await myService.save(data); },
  });
  return (
    <div className="space-y-6">
      <PageHeader title={t('module.feature.title')} />
      <SectionCard title={t('module.feature.details')}>
        <FormLayout>
          <FormField label={t('common.name')} error={errors.name}>
            <Input value={formData.name} onChange={(val) => updateField('name', val)} />
          </FormField>
        </FormLayout>
      </SectionCard>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={handleCancel}>{t('common.cancel')}</Button>
        <Button onClick={handleSubmit} disabled={!isDirty}>{t('common.save')}</Button>
      </div>
    </div>
  );
};
```

### Master Data Page

```typescript
import { MasterPageLayout, MasterPageHeader, MasterDataGrid,
  MasterSearchBar, MasterEmptyState, MasterLoadingState } from '@/components/ui/MasterPage';

const MyMasterPage: React.FC = () => (
  <MasterPageLayout>
    <MasterPageHeader icon={MyIcon} title={t('module.master.title')}
      themeColor="primary" actions={<Button><Plus /> {t('common.add')}</Button>} />
    <MasterSearchBar value={search} onChange={setSearch} placeholder={t('common.search')} />
    {isLoading ? <MasterLoadingState /> :
     data.length === 0 ? <MasterEmptyState /> :
     <MasterDataGrid>{/* rows */}</MasterDataGrid>}
  </MasterPageLayout>
);
```

---

## 14. Anti-Patterns (unique reminders beyond CLAUDE.md)

- Don't call APIs directly in components — always through services then hooks
- Don't call hooks conditionally or in loops
- Don't use array index as key — use stable unique IDs
- Don't use nested ternaries — use early returns or separate conditionals
- Don't store sensitive data in localStorage — use `secureStorage`
- Don't hardcode API URLs — use `API_ENDPOINTS.*`
- Don't introduce new Tailwind spacing/font/color scales
- Don't mix business logic with UI components
