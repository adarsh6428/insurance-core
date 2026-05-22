# Skill: Common UI Components Reference

> **When to load:** Before writing ANY UI code — components, pages, modals, forms, tables, or layouts. Always check here first to reuse existing components instead of building new ones.

---

## Layout & Containers

| Component         | Import                                    | Purpose                                     | Key Props                                                                   |
| ----------------- | ----------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------- | --------- | -------------------------- | ---------- | -------------------------- | --------- | ----------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ----- |
| `Card`            | `@/components/ui/Card`                    | Generic card container                      | `padding: 'none'                                                            | 'sm'      | 'md'                       | 'lg'       | 'xl'`, `variant: 'default' | 'glass'   | 'elevated'                          | 'bordered' | 'gradient'                                                                                                                       | 'preference'`, `hover?`, `animate?` |
| `CardHeader`      | `@/components/ui/Card`                    | Card header with icon                       | `title`, `subtitle?`, `icon?`, `action?`, `iconBgColor?`, `iconColor?`      |
| `StatCard`        | `@/components/ui/Card`                    | Stat display card                           | `label`, `value`, `icon`, `trend?`, `trendDirection: 'up'                   | 'down'    | 'neutral'`                 |
| `ActionCard`      | `@/components/ui/Card`                    | Clickable action card                       | `title`, `description?`, `icon`, `onClick?`, `href?`, `accentColor: 'amber' | 'teal'    | 'rose'                     | 'slate'    | 'emerald'`                 |
| `SectionCard`     | `@/components/ui/SectionCard`             | Titled card with icon, counter, collapsible | `title`, `icon: LucideIcon`, `variant: 'blue'                               | 'emerald' | 'amber'                    | 'purple'   | 'rose'                     | 'primary' | 'secondary'                         | 'teal'     | 'slate'`, `selectedCount?`, `totalCount?`, `collapsible?`, `actionLabel?`, `onAction?`, `headerAction?`, `loading?`, `size: 'sm' | 'md'                                | 'lg'` |
| `PageHeader`      | `@/components/ui/PageHeader`              | Full-width gradient page banner             | `title`, `subtitle?`, `label?`, `icon?: LucideIcon`, `gradient: 'primary'   | 'emerald' | 'amber'                    | 'violet'   | 'rose'`, `actions?`        |
| `SectionHeader`   | `@/components/ui/SectionHeader`           | Section heading with icon                   | `icon`, `title`, `subtitle?`, `action?`, `badge?`, `size: 'sm'              | 'md'      | 'lg'`, `variant: 'default' | 'gradient' | 'minimal'`                 |
| `FormLayout`      | `@/components/ui/form-inputs/FormLayout`  | Grid-based form layout                      | `columns: 1                                                                 | 2         | 3                          | 4          | 6`, `gap: 'none'           | 'xs'      | 'sm'                                | 'md'       | 'lg'                                                                                                                             | 'xl'`                               |
| `FormLayout.Item` | (same)                                    | Column span control                         | `span: 1                                                                    | 2         | 3                          | 4          | 5                          | 6         | 'full'`                             |
| `FormSection`     | `@/components/ui/form-inputs/FormSection` | Titled form section with watermark          | `step?`, `icon`, `title?`, `subtitle?`, `theme: 'blue'                      | 'emerald' | 'amber'                    | 'violet'   | 'rose'                     | 'primary' | 'secondary'`, `action?`, `compact?` |

---

## Modals & Overlays

| Component            | Import                               | Purpose                           | Key Props                                                                                                  |
| -------------------- | ------------------------------------ | --------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------- | ----- | ----- | ------ | -------------------------- | ---------------------------------- | ------- | ---------------------------------------------------------------------- |
| `Modal`              | `@/components/ui/Modal`              | Full-featured modal               | `isOpen`, `onClose`, `title?`, `subtitle?`, `icon?`, `footer?`, `size: 'sm'                                | 'md'       | 'lg'                                                                               | 'xl'  | '2xl' | '3xl'  | 'full'                     | 'fullscreen'`, `variant: 'default' | 'glass' | 'elevated'`, `stickyHeader?`, `stickyFooter?`, `closeOnBackdropClick?` |
| `ConfirmModal`       | `@/components/ui/Modal`              | Confirmation dialog               | `isOpen`, `onClose`, `onConfirm`, `title`, `message`, `variant: 'danger'                                   | 'warning'  | 'info'`, `loading?`                                                                |
| `DeleteConfirmModal` | `@/components/ui/DeleteConfirmModal` | Delete confirmation               | `isOpen`, `onClose`, `onConfirm`, `isDeleting`, `title?`, `message?`, `details?`                           |
| `ActionResultModal`  | `@/components/ui/ActionResultModal`  | Post-action result with countdown | `isOpen`, `resultType: 'success'                                                                           | 'rejected' | 'referred'`, `title?`, `message?`, `references?`, `redirectTo?`, `countdownDelay?` |
| `SelectModal`        | `@/components/ui/SelectModal`        | Option picker with search         | `isOpen`, `onClose`, `onSubmit`, `title`, `options: SelectOption[]`, `isMulti?`, `creatable?`, `size: 'sm' | 'md'       | 'lg'                                                                               | 'xl'` |
| `SlidePanel`         | `@/components/ui/SlidePanel`         | Side panel overlay                | `isOpen`, `onClose`, `title?`, `subtitle?`, `footer?`, `size: 'sm'                                         | 'md'       | 'lg'                                                                               | 'xl'  | '2xl' | 'wide' | 'full'`, `position: 'left' | 'right'`                           |

---

## Data Display

| Component           | Import                              | Purpose                                           | Key Props                                                                                                               |
| ------------------- | ----------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ----------- | --------- | --------- | -------- | ------ | --------- | ----------------------- | ---- | ---- | -------------------------------------------------------------------------------- |
| `Table`             | `@/components/ui/Table`             | Full table with sort/pagination/select/export     | `data[]`, `columns[]`, `keyExtractor`, pagination controls, selection, loading, empty states                            |
| `DraggableTable`    | `@/components/ui/DraggableTable`    | Drag-reorder grid with inline editing             | `columns`, `data?`, `keyExtractor`, `onReorder?`, `onDataChange?`, `pagination?`, `renderExpandedRow?`, `mobileConfig?` |
| `VirtualTable`      | `@/components/ui/VirtualTable`      | Virtualized table for large datasets              | —                                                                                                                       |
| `InfoItem`          | `@/components/ui/InfoItem`          | Stacked label/value display                       | `label`, `value`, `icon?`                                                                                               |
| `InfoRow`           | `@/components/ui/InfoRow`           | Horizontal label/value row                        | `label`, `value`, `icon?`, `size: 'sm'                                                                                  | 'md'`, `border?`, `copyable?` |
| `Badge`             | `@/components/ui/Badge`             | Label badge                                       | `variant: 'default'                                                                                                     | 'primary'                     | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'premium' | 'outline'`, `size: 'xs' | 'sm' | 'md' | 'lg'`, `icon?`, `dot?`, `pulse?`, `removable?`, `backgroundColor?`, `textColor?` |
| `StatusBadge`       | `@/components/ui/Badge`             | Status badge with built-in code map               | `status?` (DRAFT/ACTV/INACTV/PEND/APPR/REJT/ISSU/EXPD/CNCL/etc), `label?`, `showDot?`, `pulse?`                         |
| `CountBadge`        | `@/components/ui/Badge`             | Numeric count badge                               | `count`, `max?`, `variant?`, `size?`                                                                                    |
| `Pagination`        | `@/components/ui/Pagination`        | Full pagination                                   | `currentPage`, `pageSize`, `totalCount?`, `onPageChange`, `onPageSizeChange?`                                           |
| `CompactPagination` | `@/components/ui/CompactPagination` | Minimal prev/next                                 | —                                                                                                                       |
| `RelativeDate`      | `@/components/ui/RelativeDate`      | "3 days ago" display                              | —                                                                                                                       |
| `TableCells`        | `@/components/ui/TableCells`        | Pre-built cell renderers (status, date, currency) | —                                                                                                                       |

---

## MasterPage Components

| Component            | Import                                          | Purpose                                                 |
| -------------------- | ----------------------------------------------- | ------------------------------------------------------- |
| `MasterPageLayout`   | `@/components/ui/MasterPage/MasterPageLayout`   | Wraps master data pages                                 |
| `MasterPageHeader`   | `@/components/ui/MasterPage/MasterPageHeader`   | Header with title, icon, action button                  |
| `MasterSearchBar`    | `@/components/ui/MasterPage/MasterSearchBar`    | Search input for master pages                           |
| `MasterDataGrid`     | `@/components/ui/MasterPage/MasterDataGrid`     | Responsive card grid, columns: `{ sm?, md?, lg?, xl? }` |
| `MasterLoadingState` | `@/components/ui/MasterPage/MasterLoadingState` | Skeleton loading                                        |
| `MasterEmptyState`   | `@/components/ui/MasterPage/MasterEmptyState`   | Empty state display                                     |

---

## Navigation & Tabs

| Component                     | Import                             | Purpose                       | Key Props                                                   |
| ----------------------------- | ---------------------------------- | ----------------------------- | ----------------------------------------------------------- | ------- | ----------- | --------------------- | ---- | ------------------- |
| `Tabs`                        | `@/components/ui/Tabs`             | Tab navigation                | `tabs: Tab[]`, `activeTab`, `onChange`, `variant: 'default' | 'pills' | 'underline' | 'boxed'`, `size: 'sm' | 'md' | 'lg'`, `fullWidth?` |
| `TabPanel`                    | `@/components/ui/Tabs`             | Tab content panel             | `tabId`, `activeTab`, `keepMounted?`                        |
| `ScrollableTabBar`            | `@/components/ui/ScrollableTabBar` | Horizontally scrollable tabs  | —                                                           |
| `Breadcrumb`                  | `@/components/ui/Breadcrumb`       | Breadcrumb navigation         | —                                                           |
| `StepIndicator`               | `@/components/ui/StepIndicator`    | Step wizard (line/bar/card)   | `steps[]`, `currentStep`, `viewMode: 'default'              | 'bar'   | 'card'`     |
| `Accordion` / `AccordionItem` | `@/components/ui/Accordion`        | Collapsible sections          | `defaultOpen?`, `multiple?`                                 |
| `ScrollNavigation`            | `@/components/ui/ScrollNavigation` | Scroll section nav sidebar    | —                                                           |
| `ScrollToTop`                 | `@/components/ui/ScrollToTop`      | Floating scroll-to-top button | —                                                           |

---

## Feedback & State

| Component                                 | Import                                   | Purpose                                    | Key Props                                                                                         |
| ----------------------------------------- | ---------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------- | --------- | ----------------------------------- | ------------------------------------------------- | --------- | ------------ | ------ | -------- |
| `QueryState`                              | `@/components/ui/QueryState`             | Auto loading/error/empty for useQuery      | `query`, `children: (data) => ReactNode`, `emptyMessage?`, `emptyIcon?`, `skeleton?`, `size: 'sm' | 'md'      | 'lg'`                               |
| `Loader`                                  | `@/components/ui/Loader`                 | Theme-aware spinner                        | `size: 'sm'                                                                                       | 'md'      | 'lg'`, `style: 'spinner'            | 'pulse'                                           | 'dots'    | 'bars'       | 'ring' | 'orbit'` |
| `PageLoader`                              | `@/components/ui/loading/PageLoader`     | Full-page loading                          | `message?`, `minHeight: 'screen'                                                                  | 'content' | 'auto'`, `skeletonLayout: 'default' | 'card'                                            | 'form'    | 'table'`     |
| `SectionLoader`                           | `@/components/ui/loading/SectionLoader`  | Section-level loading                      | `size: 'sm'                                                                                       | 'md'      | 'lg'`, `padding: 'sm'               | 'md'                                              | 'lg'      | 'none'`      |
| `LoadingOverlay`                          | `@/components/ui/loading/LoadingOverlay` | Overlay while loading                      | `isLoading`, `children`, `message?`, `blur?`                                                      |
| `Tooltip`                                 | `@/components/ui/Tooltip`                | Auto-positioned tooltip                    | `content`, `position: 'top'                                                                       | 'bottom'  | 'left'                              | 'right'`, `delay?`, `arrow?`, `variant: 'default' | 'primary' | 'secondary'` |
| `TooltipIconButton`                       | `@/components/ui/Tooltip`                | Icon button with tooltip                   | `tooltip`, `icon`, + button props                                                                 |
| `ErrorBoundary`                           | `@/components/ui/ErrorBoundary`          | Error boundary                             | `fallback?`, `onError?`, `label?`                                                                 |
| `FeedbackProvider` / `useFeedbackContext` | `@/components/ui/feedback`               | Success/error/warning/info modals & toasts | `showSuccess()`, `showError()`, `showWarning()`, `showInfo()`                                     |
| `DataEmptyState`                          | `@/components/ui/DataEmptyState`         | Standalone empty state                     | —                                                                                                 |

---

## Buttons & Actions

| Component             | Import                                | Purpose                      | Key Props                                                                 |
| --------------------- | ------------------------------------- | ---------------------------- | ------------------------------------------------------------------------- |
| `Button`              | `@/components/ui/Button`              | Primary button (CRC wrapper) | All CRC ButtonProps                                                       |
| `IconButton`          | `@/components/ui/Button`              | Icon-only button             | `icon` prop (not children)                                                |
| `ButtonGroup`         | `@/components/ui/Button`              | Grouped buttons              | —                                                                         |
| `OverflowActionsMenu` | `@/components/ui/OverflowActionsMenu` | Three-dot dropdown menu      | `actions: IOverflowAction[]` (`{ key, label, icon, onClick, disabled? }`) |
| `PopoverMenu`         | `@/components/ui/PopoverMenu`         | Floating dropdown on trigger | `trigger`, `items: IPopoverMenuItem[]`, `placement?`                      |
| `ExportDropdown`      | `@/components/ui/ExportDropdown`      | CSV/Excel export button      | —                                                                         |
| `BulkActionsToolbar`  | `@/components/ui/BulkActionsToolbar`  | Toolbar for bulk row actions | —                                                                         |
| `FilterPanel`         | `@/components/ui/FilterPanel`         | Collapsible filter panel     | `fields: FilterField[]`, `values`, `onChange`, `onClear`                  |
| `CopyButton`          | `@/components/ui/CopyButton`          | Copy to clipboard            | —                                                                         |

---

## Standalone Form Inputs (non-RHF — for filters, search bars)

| Component                | Import                                               | Key Props                                                                                                    |
| ------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----- | -------------------------- | -------- | ------------------------------------ |
| `Input`                  | `@/components/ui/form-inputs/Input`                  | `label?`, `error?`, `helperText?`, `leftIcon?`, `rightIcon?`, `size: 'sm'                                    | 'md'  | 'lg'`, `variant: 'default' | 'filled' | 'outlined'`, `showCount?`, `locked?` |
| `Select`                 | `@/components/ui/form-inputs/Select`                 | `value`, `onChange`, `options[]`, `searchable?`, `clearable?`, `multiSelect?`, `allowFreeText?`, `size: 'sm' | 'md'` |
| `CurrencyInput`          | `@/components/ui/form-inputs/CurrencyInput`          | `currency?`, `value`, `onChange`, `maxDecimals?`, `alignRight?`, `locked?`                                   |
| `DatePicker`             | `@/components/ui/form-inputs/DatePicker`             | Standalone date picker                                                                                       |
| `DateRangePicker`        | `@/components/ui/form-inputs/DateRangePicker`        | Two-field date range                                                                                         |
| `Textarea`               | `@/components/ui/form-inputs/Textarea`               | Multi-line text                                                                                              |
| `Checkbox`               | `@/components/ui/form-inputs/Checkbox`               | Standalone checkbox                                                                                          |
| `Radio`                  | `@/components/ui/form-inputs/Radio`                  | Standalone radio group                                                                                       |
| `Switch`                 | `@/components/ui/form-inputs/Switch`                 | Toggle switch                                                                                                |
| `GenericAutocomplete`    | `@/components/ui/form-inputs/GenericAutocomplete`    | Server-side paginated search: `items[]`, `isLoading`, `hasMore`, `loadMore`, `formatDisplay`, `onChange`     |
| `SearchableSelect`       | `@/components/ui/form-inputs/SearchableSelect`       | Searchable dropdown                                                                                          |
| `ColorPicker`            | `@/components/ui/ColorPicker`                        | Hex color picker                                                                                             |
| `CodeEditor`             | `@/components/ui/CodeEditor`                         | Monaco-based code editor                                                                                     |
| `MetadataEditor`         | `@/components/ui/form-inputs/MetadataEditor`         | Key-value metadata editor                                                                                    |
| `SuggestionInput`        | `@/components/ui/form-inputs/SuggestionInput`        | Input with suggestion chips                                                                                  |
| `UserMasterAutocomplete` | `@/components/ui/form-inputs/UserMasterAutocomplete` | Pre-wired user search                                                                                        |
| `CustomerAutocomplete`   | `@/components/ui/form-inputs/CustomerAutocomplete`   | Pre-wired customer search                                                                                    |

---

## RHF Wrappers (inside `<FormProvider>` only)

All from `@/components/ui/form-inputs/rhf`. Common props: `name`, `label?`, `required?`, `disabled?`, `size: 'sm'|'md'|'lg'`, `rules?`, `helperText?`.

| Component             | Extra Props                                                      | Notes                                                    |
| --------------------- | ---------------------------------------------------------------- | -------------------------------------------------------- | ----------- |
| `RHFTextInput`        | `transform?: (v) => string`                                      | Primary text input                                       |
| `RHFInput`            | Same as RHFTextInput                                             | Legacy alias                                             |
| `RHFNumberInput`      | `min?`, `max?`, `step?`, `integer?`, `maxDecimals?`              | Numeric input                                            |
| `RHFCurrencyInput`    | `currency?`, `alignRight?`, `maxDecimals?`                       | Currency input                                           |
| `RHFTextarea`         | `transform?`, `rows?`, `autoResize?`, `showCount?`, `maxLength?` | Multi-line                                               |
| `RHFDropdown`         | `options`, `placeholder`                                         | **Primary** select                                       |
| `RHFAutocomplete`     | `options`, `placeholder`, `noResultsText`                        | Static options, client-side filter                       |
| `RHFSearchableSelect` | `options`, `searchable?`, `clearable?`, `multiSelect?`           | Searchable select                                        |
| `RHFDateInput`        | `storeAsString?: boolean`                                        | **Primary** date — use `storeAsString` with `z.string()` |
| `RHFCheckbox`         | `label`                                                          | Boolean checkbox                                         |
| `RHFRadio`            | `options: [{value, label}]`, `orientation: 'horizontal'          | 'vertical'`                                              | Radio group |
| `RHFToggle`           | `label`, `description`                                           | **Primary** toggle                                       |
| `RHFSelect`           | `options`                                                        | **Legacy** — use RHFDropdown                             |
| `RHFSwitch`           | `label`                                                          | **Legacy** — use RHFToggle                               |
| `RHFDatePicker`       | —                                                                | **Legacy** — use RHFDateInput                            |

---

## Documents & Uploads

| Component                 | Import                                  | Purpose                              |
| ------------------------- | --------------------------------------- | ------------------------------------ |
| `DocumentUpload`          | `@/components/ui/DocumentUpload`        | Drag-drop upload with preview & OCR  |
| `DocumentUploadSection`   | `@/components/ui/DocumentUploadSection` | Section wrapper for multiple uploads |
| `DocumentValidationPanel` | `@/components/ui/document-validation`   | Document validation UI               |

---

## Specialized

| Component                                | Import                                | Purpose                           |
| ---------------------------------------- | ------------------------------------- | --------------------------------- |
| `AccessControl` / `ProtectedRoute`       | `@/components/ui/AccessControl`       | Role-based rendering              |
| `Captcha` (HCaptcha/ReCaptcha/Turnstile) | `@/components/ui/Captcha`             | Captcha verification              |
| `SessionExpiredModal`                    | `@/components/ui/SessionExpiredModal` | Session expiry modal              |
| `EditModeBanner`                         | `@/components/ui/EditModeBanner`      | Sticky edit mode indicator        |
| `GlobalLoadingBar`                       | `@/components/ui/GlobalLoadingBar`    | Top progress bar                  |
| `LazyImage`                              | `@/components/ui/LazyImage`           | Lazy-loaded image with fallback   |
| `ProgressSummaryCard`                    | `@/components/ui/ProgressSummaryCard` | Progress indicator card           |
| `ListingHeader` / `ListingToolbar`       | `@/components/ui/ListingHeader`       | List page header/toolbar          |
| `InformationSidebar`                     | `@/components/ui/InformationSidebar`  | Contextual info side panel        |
| `PanelFooterActions`                     | `@/components/ui/PanelFooterActions`  | Sticky footer with action buttons |

---

## Decision Guide: Which Component to Use?

| Need                               | Use                                            | NOT                             |
| ---------------------------------- | ---------------------------------------------- | ------------------------------- |
| Card container                     | `Card`                                         | Raw `<div>` with manual styling |
| Titled section with icon           | `SectionCard`                                  | Manual card + header            |
| Page title bar                     | `PageHeader`                                   | Custom header div               |
| Modal dialog                       | `Modal`                                        | Custom portal + overlay         |
| Delete confirmation                | `DeleteConfirmModal`                           | Custom confirm modal            |
| Side panel                         | `SlidePanel`                                   | Custom slide-in div             |
| Data table                         | `Table` or `DraggableTable`                    | Raw `<table>`                   |
| Master data list page              | `MasterPageLayout` + `MasterDataGrid`          | Custom grid layout              |
| Loading state for query            | `QueryState` wrapping useQuery                 | Manual isLoading/isError checks |
| Full page loading                  | `PageLoader`                                   | Custom spinner div              |
| Section loading                    | `SectionLoader`                                | Custom small spinner            |
| Status label                       | `StatusBadge`                                  | Custom colored span             |
| Three-dot menu                     | `OverflowActionsMenu`                          | Custom dropdown                 |
| Form text field (in RHF)           | `RHFTextInput`                                 | Raw `<input>` or `Input`        |
| Form select (in RHF)               | `RHFDropdown`                                  | `RHFSelect` (legacy)            |
| Form date (in RHF)                 | `RHFDateInput` with `storeAsString`            | `RHFDatePicker` (legacy)        |
| Form toggle (in RHF)               | `RHFToggle`                                    | `RHFSwitch` (legacy)            |
| Filter/search input (outside form) | `Input`, `Select` standalone                   | RHF wrappers                    |
| Server-side autocomplete           | `GenericAutocomplete`                          | Manual fetch + dropdown         |
| Static option search               | `RHFAutocomplete` (in form)                    | GenericAutocomplete             |
| Step wizard                        | `StepIndicator`                                | Custom step UI                  |
| Collapsible sections               | `Accordion`                                    | Custom toggle div               |
| Key-value display                  | `InfoItem` (stacked) or `InfoRow` (horizontal) | Manual label/value div          |
| Tabs                               | `Tabs` + `TabPanel`                            | Custom tab implementation       |
| Form grid layout                   | `FormLayout` or Tailwind grid                  | Manual flex/grid                |
| User feedback                      | `useFeedbackContext().showSuccess/Error/etc`   | Custom toast/alert              |
| File upload                        | `DocumentUpload`                               | Custom file input               |

---

## Common Patterns

### QueryState with Table

```tsx
<QueryState query={query} emptyMessage="No items found">
    {(data) => (
        <Table data={data} columns={columns} keyExtractor={(item) => item.id} />
    )}
</QueryState>
```

### Modal with Form

```tsx
<Modal
    isOpen={isOpen}
    onClose={onClose}
    title="Add Item"
    size="lg"
    footer={
        <>
            <Button variant="outline" onClick={onClose}>
                Cancel
            </Button>
            <Button onClick={form.handleSubmit(onValid)} loading={saving}>
                Save
            </Button>
        </>
    }
>
    <FormProvider {...form}>
        <FormLayout columns={2}>
            <RHFTextInput name="code" label="Code" required />
            <RHFDropdown name="type" label="Type" options={options} required />
        </FormLayout>
    </FormProvider>
</Modal>
```

### Master Data Page

```tsx
<MasterPageLayout>
    <MasterPageHeader
        title="Items"
        icon={Package}
        onAction={() => setModalOpen(true)}
        actionLabel="Add"
    />
    <MasterSearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search items..."
    />
    <QueryState query={query}>
        {(data) => (
            <MasterDataGrid>
                {data.map((item) => (
                    <ItemCard key={item.id} item={item} />
                ))}
            </MasterDataGrid>
        )}
    </QueryState>
</MasterPageLayout>
```

### SectionCard with items

```tsx
<SectionCard
    title="Coverage"
    icon={Shield}
    variant="blue"
    totalCount={items.length}
    actionLabel="Add"
    onAction={handleAdd}
>
    {items.map((item) => (
        <CoverageRow key={item.id} item={item} />
    ))}
</SectionCard>
```
