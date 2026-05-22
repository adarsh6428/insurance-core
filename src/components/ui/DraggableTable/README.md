# DraggableTable

A feature-rich, reusable table component with drag-and-drop reordering, pagination, search, mobile card view, and more.

---

## Table of Contents

1. [Quick Start](#1-quick-start)
2. [Import](#2-import)
3. [Basic Table](#3-basic-table)
4. [Columns](#4-columns)
    - [Text Column](#41-text-column)
    - [Chip Column](#42-chip-column)
    - [Input Column](#43-input-column)
    - [Select Column](#44-select-column)
    - [Actions Column](#45-actions-column)
    - [Custom Render Column](#46-custom-render-column)
    - [Formula Column](#47-formula-column)
    - [Number Formatting](#48-number-formatting)
5. [Config Options](#5-config-options)
6. [Drag & Drop Reordering](#6-drag--drop-reordering)
7. [Arrow Reordering](#7-arrow-reordering)
8. [Sequence Input](#8-sequence-input)
9. [Search](#9-search)
10. [Pagination](#10-pagination)
11. [Upload / Download / Save](#11-upload--download--save)
12. [Add & Delete Rows](#12-add--delete-rows)
13. [Expandable Rows](#13-expandable-rows)
14. [Mobile Card View](#14-mobile-card-view)
15. [Toolbar Extra](#15-toolbar-extra)
16. [Loading & Empty States](#16-loading--empty-states)
17. [Row Styling](#17-row-styling)
18. [Full Props Reference](#18-full-props-reference)
19. [Types Reference](#19-types-reference)

---

## 1. Quick Start

```tsx
import { DraggableTable } from '@/components/ui/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'

interface IProduct {
  id: string
  name: string
  price: number
}

const columns: IDraggableColumn<IProduct>[] = [
  { key: 'name', header: 'Product Name' },
  { key: 'price', header: 'Price', format: 'currency' },
]

const data: IProduct[] = [
  { id: '1', name: 'Widget A', price: 29.99 },
  { id: '2', name: 'Widget B', price: 49.99 },
]

<DraggableTable
  columns={columns}
  data={data}
  keyExtractor={(item) => item.id}
/>
```

That's it! You get a table with drag-and-drop enabled by default.

---

## 2. Import

Everything is exported from a single path:

```tsx
// Component
import { DraggableTable } from '@/components/ui/DraggableTable'

// Types (use 'import type' for interfaces)
import type {
    IDraggableColumn,
    IDraggableTableConfig,
    IDraggableTableProps,
    IDraggablePaginationConfig,
    IMobileConfig,
    IMobileAction,
    IChipVariant,
    ISelectOption,
    IPaginationType,
} from '@/components/ui/DraggableTable'

// Constants
import {
    DEFAULT_CONFIG,
    CHIP_STYLES,
    PAGINATION_TYPE_DEFAULTS,
} from '@/components/ui/DraggableTable'
```

---

## 3. Basic Table

### Controlled Data (parent manages state)

Use `data` when you manage the data array yourself:

```tsx
const [items, setItems] = useState<IProduct[]>(initialProducts)

<DraggableTable
  columns={columns}
  data={items}
  keyExtractor={(item) => item.id}
  onReorder={(reordered) => setItems(reordered)}
/>
```

### Uncontrolled Data (table manages state internally)

Use `defaultData` when you just want to pass initial data and let the table handle ordering:

```tsx
<DraggableTable
    columns={columns}
    defaultData={initialProducts}
    keyExtractor={(item) => item.id}
/>
```

> **Rule:** Use either `data` or `defaultData`, not both.

---

## 4. Columns

Columns define what data to show and how to display it. Each column needs a `key` (matches the data field) and a `header` (displayed in the table header).

### 4.1 Text Column

The default. Just set `key` and `header`:

```tsx
const columns: IDraggableColumn<IProduct>[] = [
    { key: 'name', header: 'Product Name' },
    { key: 'description', header: 'Description' },
]
```

### 4.2 Chip Column

Displays values as colored badges/chips:

```tsx
{
  key: 'status',
  header: 'Status',
  cellType: 'chip',
  // Static variant — all chips same color
  chipVariant: 'success',
}
```

Dynamic chip color based on value:

```tsx
{
  key: 'status',
  header: 'Status',
  cellType: 'chip',
  chipVariant: (value) => {
    if (value === 'Active') return 'success'
    if (value === 'Pending') return 'warning'
    if (value === 'Inactive') return 'danger'
    return 'default'
  },
}
```

Available chip variants: `'default'` | `'primary'` | `'success'` | `'warning'` | `'danger'` | `'info'`

### 4.3 Input Column

Makes the cell an editable text or number input:

```tsx
{
  key: 'quantity',
  header: 'Qty',
  cellType: 'input',
  inputType: 'number',        // 'text' or 'number'
  placeholder: 'Enter qty',
  onCellChange: (item, key, newValue) => {
    // Handle the change
    updateItem(item.id, { [key]: newValue })
  },
}
```

### 4.4 Select Column

Makes the cell a dropdown selector:

```tsx
{
  key: 'category',
  header: 'Category',
  cellType: 'select',
  options: [
    { value: 'electronics', label: 'Electronics' },
    { value: 'clothing', label: 'Clothing' },
    { value: 'food', label: 'Food' },
  ],
  onCellChange: (item, key, newValue) => {
    updateItem(item.id, { [key]: newValue })
  },
}
```

### 4.5 Actions Column

For columns that contain action buttons (Edit, Delete, etc.). These are **automatically hidden** from the mobile card view — actions appear in the overflow menu instead.

```tsx
{
  key: 'actions',
  header: 'Actions',
  cellType: 'actions',
  render: (item) => (
    <div className="flex items-center gap-2">
      <IconButton
        variant="ghost"
        size="xs"
        icon={<Pencil />}
        onClick={() => handleEdit(item)}
        aria-label="Edit"
      />
      <IconButton
        variant="ghost"
        size="xs"
        icon={<Trash2 />}
        onClick={() => handleDelete(item)}
        aria-label="Delete"
      />
    </div>
  ),
}
```

> **Important:** `cellType: 'actions'` ensures this column is excluded from the mobile card field grid. On mobile, use `mobileConfig.actions` to define what appears in the overflow menu (see [Mobile Card View](#13-mobile-card-view)).

### 4.6 Custom Render Column

Use `render` to fully control what a cell displays:

```tsx
{
  key: 'user',
  header: 'User',
  render: (item) => (
    <div className="flex items-center gap-2">
      <img src={item.avatar} className="w-6 h-6 rounded-full" />
      <span>{item.name}</span>
    </div>
  ),
}
```

### 4.7 Formula Column

Compute a value from the row data (or all rows). The computed value is passed to `render` as the third argument:

```tsx
{
  key: 'total',
  header: 'Total',
  formula: (item) => item.quantity * item.unitPrice,
  format: 'currency',
}
```

Using formula with custom render:

```tsx
{
  key: 'percentOfTotal',
  header: '% of Total',
  formula: (item, allItems) => {
    const grandTotal = allItems.reduce((sum, i) => sum + i.amount, 0)
    return grandTotal > 0 ? (item.amount / grandTotal) * 100 : 0
  },
  render: (_item, _index, computedValue) => (
    <span>{(computedValue as number).toFixed(1)}%</span>
  ),
}
```

### 4.8 Number Formatting

Format numbers as currency, percentage, etc.:

```tsx
// Currency
{ key: 'price', header: 'Price', format: 'currency', formatOptions: { currency: 'USD' } }

// Percentage
{ key: 'rate', header: 'Rate', format: 'percentage' }

// Number with decimals
{ key: 'weight', header: 'Weight', format: 'decimal', formatOptions: { decimals: 2, suffix: ' kg' } }

// Plain number
{ key: 'count', header: 'Count', format: 'number' }
```

### Column Sizing

```tsx
{
  key: 'name',
  header: 'Name',
  width: '200px',       // CSS width
  minWidth: '150px',    // CSS min-width
  colWidth: 3,          // Proportional width (used with table-layout: fixed)
  align: 'center',      // 'left' | 'center' | 'right'
  className: 'font-bold', // Extra CSS classes on the cell
  hideOnMobile: true,   // Hidden in desktop table on small screens (via CSS)
}
```

---

## 5. Config Options

The `config` prop controls which features are enabled. All are **optional** and default to `false` (except `enableDragDrop` which defaults to `true`).

```tsx
<DraggableTable
    columns={columns}
    data={data}
    keyExtractor={(item) => item.id}
    config={{
        enableDragDrop: true, // Drag handle for reordering (default: true)
        enableArrowReorder: false, // Up/down arrow buttons
        enableSequenceInput: false, // Editable sequence number input
        enableSearch: false, // Search bar in toolbar
        enableUpload: false, // Upload button in toolbar (built-in Excel or custom)
        enableDownload: false, // Download button in toolbar (built-in Excel or custom)
        enableSave: false, // Save button in toolbar
        enableAddRow: false, // "Add Row" button in toolbar
        enableDeleteRow: false, // Delete icon column on each row
        enablePagination: false, // Pagination bar below table
        enableExpandableRows: false, // Allow rows to expand/collapse
        expandIconPosition: null, // 'start' | 'end' | null
        enableSort: false, // Column header click-to-sort
    }}
/>
```

### Config Combinations

| Use Case                                | Config                                                                                                                       |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Simple static table (no reorder)        | `{ enableDragDrop: false }`                                                                                                  |
| Drag-only reorder                       | `{}` (defaults are fine)                                                                                                     |
| Arrow-only reorder                      | `{ enableDragDrop: false, enableArrowReorder: true }`                                                                        |
| Full reorder (drag + arrows + sequence) | `{ enableArrowReorder: true, enableSequenceInput: true }`                                                                    |
| Searchable table                        | `{ enableSearch: true }`                                                                                                     |
| Paginated + searchable                  | `{ enableSearch: true, enablePagination: true }`                                                                             |
| Full toolbar                            | `{ enableSearch: true, enableUpload: true, enableDownload: true, enableSave: true }`                                         |
| Editable table with add/delete          | `{ enableAddRow: true, enableDeleteRow: true }` + `onDataChange`                                                             |
| Full CRUD with Excel I/O                | `{ enableAddRow: true, enableDeleteRow: true, enableUpload: true, enableDownload: true, enableSave: true }` + `onDataChange` |

---

## 6. Drag & Drop Reordering

Enabled by default. Users can drag rows using the grip handle on the left.

```tsx
const [items, setItems] = useState(initialData)

<DraggableTable
  columns={columns}
  data={items}
  keyExtractor={(item) => item.id}
  onReorder={(reordered) => setItems(reordered)}
/>
```

To **disable** drag-and-drop:

```tsx
config={{ enableDragDrop: false }}
```

To **temporarily disable** (e.g. while saving):

```tsx
<DraggableTable disabled={isSaving} ... />
```

> **Note:** Drag reordering is automatically disabled when search is active (filtered results can't be meaningfully reordered).

---

## 7. Arrow Reordering

Shows up/down arrow buttons on each row:

```tsx
<DraggableTable
    columns={columns}
    data={items}
    keyExtractor={(item) => item.id}
    onReorder={setItems}
    config={{ enableArrowReorder: true }}
/>
```

You can combine with drag-and-drop or use alone:

```tsx
// Arrows only, no drag handle
config={{ enableDragDrop: false, enableArrowReorder: true }}
```

---

## 8. Sequence Input

Shows an editable number input that lets users jump a row to a specific position:

```tsx
config={{ enableSequenceInput: true }}
```

When the user types `5` and presses Enter, the row moves to position 5.

Without `enableSequenceInput`, a plain row number is shown instead.

---

## 9. Search

Adds a search bar to the toolbar:

```tsx
<DraggableTable
    columns={columns}
    data={items}
    keyExtractor={(item) => item.id}
    config={{ enableSearch: true }}
    searchPlaceholder="Search products..."
    searchKeys={['name', 'category']} // Which fields to search (optional)
/>
```

### Controlled Search

If you want to manage the search value externally:

```tsx
const [search, setSearch] = useState('')

<DraggableTable
  config={{ enableSearch: true }}
  searchTerm={search}
  onSearchChange={setSearch}
  ...
/>
```

> If `searchKeys` is not provided, all column keys are searched by default.

---

## 10. Pagination

Enable pagination and choose a visual style:

### Arrow Pagination

Minimal — just prev/next arrows with "2 / 10" text:

```tsx
<DraggableTable
  config={{ enablePagination: true }}
  pagination={{ type: 'arrow', pageSize: 10 }}
  ...
/>
```

### Page Number Pagination

Prev/next + clickable page numbers:

```tsx
pagination={{ type: 'page', pageSize: 25 }}
```

### Arrow + Page (default)

Combines arrows with page numbers:

```tsx
pagination={{ type: 'arrowpage', pageSize: 10 }}
```

### Formatted Pagination

Custom text template:

```tsx
pagination={{
  type: 'formatted',
  pageSize: 10,
  format: 'Showing {startRow}-{endRow} of {totalItems} items (Page {currentPage}/{totalPages})',
}}
```

Available tokens: `{currentPage}`, `{totalPages}`, `{startRow}`, `{endRow}`, `{totalItems}`

### Pagination Options

```tsx
pagination={{
  type: 'arrowpage',
  pageSize: 25,                          // Items per page (default: 10)
  pageSizeOptions: [10, 25, 50, 100],    // Dropdown options
  showPageSize: true,                    // Show "Items Per Page" dropdown
}}
```

| Type        | Arrows | Page Numbers | Page Size Dropdown | Custom Format |
| ----------- | ------ | ------------ | ------------------ | ------------- |
| `arrow`     | Yes    | No           | No                 | No            |
| `page`      | Yes    | Yes          | Yes                | No            |
| `arrowpage` | Yes    | Yes          | Yes                | No            |
| `formatted` | Yes    | No           | Yes                | Yes           |

---

## 11. Upload / Download / Save

There are two ways to use upload, download, and save:

### Option A: Custom handlers (you manage everything)

Pass your own `onUpload`, `onDownload`, and `onSave` callbacks:

```tsx
<DraggableTable
  config={{
    enableUpload: true,
    enableDownload: true,
    enableSave: true,
  }}
  onUpload={(file) => {
    // file is a File object from the browser
    console.log('Uploaded:', file.name)
  }}
  uploadAccept=".csv,.xlsx"              // File type filter (default: .xlsx,.xls)
  onDownload={() => {
    exportToExcel(items)
  }}
  onSave={(currentItems) => {
    saveToServer(currentItems)
  }}
  isDirty={hasChanges}                   // Highlights the Save button when true
  ...
/>
```

### Option B: Built-in Excel handling (table manages it automatically)

When you use `onDataChange` with config flags, the table handles upload/download/add/delete internally using **ExcelJS**. No need to pass `onUpload`, `onDownload`, `onAddRow`, or `onDeleteRow` — the table wires them up automatically.

```tsx
const [data, setData] = useState<IRow[]>(initialData)

<DraggableTable
  columns={columns}
  defaultData={data}
  keyExtractor={(item) => item._id}
  config={{
    enableUpload: true,     // Built-in Excel upload (parses .xlsx and replaces table data)
    enableDownload: true,   // Built-in Excel download (exports current data as .xlsx)
    enableSave: true,       // Save button in toolbar
    enableAddRow: true,     // "Add Row" button appends an empty row
    enableDeleteRow: true,  // Delete icon on each row (clears content if last row)
  }}
  onDataChange={(newData) => setData(newData)}  // Notified on any internal data change
  onSave={(currentItems) => saveToServer(currentItems)}
  downloadFileName="my-table.xlsx"              // Custom download file name (default: 'table-data.xlsx')
/>
```

#### How built-in upload works

1. User clicks the upload button and selects an `.xlsx` or `.xls` file.
2. The file is parsed using ExcelJS. The first row is treated as headers.
3. Headers are matched (case-insensitive) to column `key` values.
4. Each subsequent row becomes a data entry with a unique `_id` field.
5. The table data is replaced with the parsed rows and `onDataChange` is called.

#### How built-in download works

1. User clicks the download button.
2. An Excel workbook is created with column keys as headers.
3. All current table data is written as rows.
4. The file is downloaded as `.xlsx` with the name from `downloadFileName`.

#### How add/delete row works

- **Add Row:** Appends a new empty row with a unique `_id` and empty values for all column keys.
- **Delete Row:** Removes the row by `_id`. If it's the last remaining row, the row content is cleared instead of removing it (the row stays with empty values).

#### Auto-wired cell editing

When any of `enableAddRow`, `enableDeleteRow`, `enableUpload`, or `enableDownload` config flags are on, the table automatically wires `onCellChange` for `input` and `select` columns that don't already have their own `onCellChange`. This means editable cells just work — no extra wiring needed.

### Toolbar Extra

Add custom buttons or content next to the toolbar actions:

```tsx
<DraggableTable
  toolbarExtra={
    <Button variant="outline" size="sm" onClick={handleCustomAction}>
      Custom Action
    </Button>
  }
  ...
/>
```

---

## 12. Add & Delete Rows

Add and remove rows directly from the table. Works with the built-in internal state via `onDataChange`.

### Built-in (config flags)

Enable via config — the table handles add/delete automatically:

```tsx
<DraggableTable
    columns={columns}
    defaultData={data}
    keyExtractor={(item) => item._id}
    config={{
        enableAddRow: true, // Adds "+" button to toolbar
        enableDeleteRow: true, // Adds trash icon column to each row
    }}
    onDataChange={(newData) => setData(newData)}
/>
```

- **Add:** Appends a row with empty values and a unique `_id`.
- **Delete:** Removes the row. If it's the last row, clears content instead of removing.
- Cell editing is auto-wired for `input` and `select` columns.

### Custom handlers

For full control, pass `onAddRow` and `onDeleteRow` directly (these override the built-in behavior):

```tsx
<DraggableTable
    columns={columns}
    data={items}
    keyExtractor={(item) => item.id}
    onAddRow={() => {
        setItems([...items, createEmptyItem()])
    }}
    onDeleteRow={(item) => {
        setItems(items.filter((i) => i.id !== item.id))
    }}
/>
```

> **Note:** `onAddRow` and `onDeleteRow` props take precedence over the config-flag-based built-in handlers.

---

## 13. Expandable Rows

Allow rows to expand and show additional content below them.

### Option A: Expand via dedicated icon

Add an expand icon at the start or end of each row:

```tsx
<DraggableTable
    columns={columns}
    data={items}
    keyExtractor={(item) => item.id}
    config={{
        enableExpandableRows: true,
        expandIconPosition: 'end', // 'start' | 'end'
    }}
    renderExpandedRow={(item, index, columnKey) => (
        <div className="p-4">
            <h4 className="font-semibold mb-2">Details for {item.name}</h4>
            <p>{item.description}</p>
        </div>
    )}
/>
```

### Option B: Expand via column click

Mark specific columns as expandable — clicking the cell toggles the expanded row:

```tsx
const columns: IDraggableColumn<IProduct>[] = [
  {
    key: 'name',
    header: 'Product Name',
    expandable: true,          // Clicking this cell toggles expansion
  },
  { key: 'price', header: 'Price' },
]

<DraggableTable
  config={{ enableExpandableRows: true }}
  renderExpandedRow={(item, index, columnKey) => {
    // columnKey tells you WHAT was clicked
    // '__icon__' = the dedicated expand icon
    // 'name'    = the name column cell
    return <div>Expanded content for {item.name}</div>
  }}
  ...
/>
```

> **Tip:** The `columnKey` parameter lets you render different content based on which column was clicked.

---

## 14. Mobile Card View

When you pass `mobileConfig`, the table automatically switches to a card layout on small screens.

```tsx
import { Edit, Trash2 } from 'lucide-react'
;<DraggableTable
    columns={columns}
    data={items}
    keyExtractor={(item) => item.id}
    mobileConfig={{
        titleKey: 'name', // Column key for card title
        subtitleKey: 'category', // Column key for subtitle (optional)
        visibleKeys: ['price', 'status'], // Which fields to show on the card (optional)
        breakpoint: 768, // Switch to cards below this width (default: 768)
        actions: (item, index) => [
            // Actions inside the overflow menu
            {
                key: 'edit',
                label: 'Edit',
                icon: Edit,
                onClick: () => handleEdit(item),
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: Trash2,
                onClick: () => handleDelete(item),
                disabled: !canDelete,
            },
        ],
    }}
/>
```

### How Mobile Cards Work

```
+------------------------------------------+
| [arrows]  Title Text        [... menu]   |
|           Subtitle Text                  |
|------------------------------------------|
| Field 1        | Field 2                 |
| value          | value                   |
| Field 3        | Field 4                 |
| value          | value                   |
+------------------------------------------+
```

- **Title** = value from `titleKey` column
- **Subtitle** = value from `subtitleKey` column (optional)
- **Fields** = all other columns shown as label:value pairs in a 2-column grid
- **Overflow menu** (vertical dots icon) = contains your custom actions + "View Details"
- **Arrows** = shown if `enableArrowReorder` is true in config

### Hiding Columns from Mobile Cards

Two ways to exclude columns from the mobile field grid:

```tsx
// Option 1: Mark as actions column
{ key: 'actions', header: 'Actions', cellType: 'actions', render: ... }

// Option 2: Hide on mobile
{ key: 'internalId', header: 'ID', hideOnMobile: true }
```

### Mobile Field Picker

Users can toggle which fields are visible on each card using the "Fields" button at the top. The `visibleKeys` prop sets the initial selection — if not provided, all non-excluded columns are shown.

### Mobile Expandable Content

If `renderExpandedRow` is provided and a column has `expandable: true`, tapping the title/subtitle on mobile opens a slide panel with the expanded content.

---

## 15. Toolbar Extra

Inject custom content into the toolbar's right side:

```tsx
<DraggableTable
  config={{ enableSearch: true }}
  toolbarExtra={
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" onClick={handleFilter}>
        Filter
      </Button>
      <Badge variant="primary">{selectedCount} selected</Badge>
    </div>
  }
  ...
/>
```

---

## 15. Loading & Empty States

### Loading

```tsx
<DraggableTable
  loading={isLoading}       // Shows skeleton rows
  ...
/>
```

### Empty State

```tsx
<DraggableTable
  data={[]}
  emptyMessage="No products found"
  emptyIcon={<PackageOpen className="w-12 h-12 text-slate-300" />}
  ...
/>
```

---

## 17. Row Styling

Apply conditional classes to rows:

```tsx
<DraggableTable
  rowClassName={(item) => {
    if (item.status === 'error') return 'bg-red-50'
    if (item.isHighlighted) return 'bg-yellow-50'
    return ''
  }}
  ...
/>
```

---

## 18. Full Props Reference

| Prop                | Type                                    | Default              | Description                     |
| ------------------- | --------------------------------------- | -------------------- | ------------------------------- |
| `columns`           | `IDraggableColumn<T>[]`                 | **required**         | Column definitions              |
| `data`              | `T[]`                                   | —                    | Controlled data array           |
| `defaultData`       | `T[]`                                   | —                    | Uncontrolled initial data       |
| `keyExtractor`      | `(item: T) => string`                   | **required**         | Unique key for each row         |
| `onReorder`         | `(items: T[]) => void`                  | —                    | Called when rows are reordered  |
| `config`            | `IDraggableTableConfig`                 | see defaults         | Feature flags                   |
| `searchTerm`        | `string`                                | —                    | Controlled search value         |
| `onSearchChange`    | `(term: string) => void`                | —                    | Controlled search handler       |
| `searchPlaceholder` | `string`                                | `'Search...'`        | Search input placeholder        |
| `searchKeys`        | `(keyof T)[]`                           | all columns          | Fields to search                |
| `onUpload`          | `(file: File) => void`                  | —                    | File upload handler             |
| `uploadAccept`      | `string`                                | `'.csv,.xlsx,.xls'`  | Accepted file types             |
| `onDownload`        | `() => void`                            | —                    | Download button handler         |
| `onSave`            | `(items: T[]) => void`                  | —                    | Save button handler             |
| `isDirty`           | `boolean`                               | —                    | Highlights Save button          |
| `loading`           | `boolean`                               | `false`              | Shows skeleton state            |
| `emptyMessage`      | `string`                                | `'No results found'` | Empty state text                |
| `emptyIcon`         | `ReactNode`                             | `<Inbox />`          | Empty state icon                |
| `className`         | `string`                                | —                    | Extra classes on wrapper        |
| `rowClassName`      | `(item: T) => string`                   | —                    | Per-row class function          |
| `stickyHeader`      | `boolean`                               | `false`              | Sticky table header             |
| `disabled`          | `boolean`                               | `false`              | Disables all reordering         |
| `toolbarExtra`      | `ReactNode`                             | —                    | Custom toolbar content          |
| `pagination`        | `IDraggablePaginationConfig`            | —                    | Pagination settings             |
| `renderExpandedRow` | `(item, index, columnKey) => ReactNode` | —                    | Expanded row renderer           |
| `mobileConfig`      | `IMobileConfig<T>`                      | —                    | Enables mobile card view        |
| `onAddRow`          | `() => void`                            | —                    | Custom add-row handler          |
| `onDeleteRow`       | `(item: T) => void`                     | —                    | Custom delete-row handler       |
| `onDataChange`      | `(newData: T[]) => void`                | —                    | Called on internal data changes |
| `downloadFileName`  | `string`                                | `'table-data.xlsx'`  | Excel download file name        |
| `showTableHeader`   | `boolean`                               | `true`               | Show/hide the table header      |

---

## 19. Types Reference

### IDraggableColumn\<T\>

```tsx
interface IDraggableColumn<T> {
    key: string // Data field key
    header: string | ReactNode // Column header
    render?: (item: T, index: number, computedValue?: unknown) => ReactNode
    formula?: (item: T, allItems: T[]) => unknown
    className?: string // Cell CSS classes
    align?: 'left' | 'center' | 'right'
    width?: string // CSS width
    minWidth?: string // CSS min-width
    colWidth?: number // Proportional width (table-layout: fixed)
    hideOnMobile?: boolean // Hide in mobile card grid
    cellType?: 'text' | 'chip' | 'input' | 'select' | 'actions'
    chipVariant?: IChipVariant | ((value, item) => IChipVariant)
    inputType?: 'text' | 'number'
    placeholder?: string
    options?: ISelectOption[] // For cellType: 'select'
    onCellChange?: (item: T, key: string, newValue: string) => void
    format?: 'number' | 'currency' | 'percentage' | 'decimal'
    formatOptions?: { locale?; currency?; decimals?; prefix?; suffix? }
    expandable?: boolean // Click cell to expand row
}
```

### IDraggableTableConfig

```tsx
interface IDraggableTableConfig {
    enableDragDrop?: boolean // default: false
    enableArrowReorder?: boolean // default: false
    enableSequenceInput?: boolean // default: false
    enableSearch?: boolean // default: false
    enableUpload?: boolean // default: false
    enableDownload?: boolean // default: false
    enableSave?: boolean // default: false
    enableAddRow?: boolean // default: false
    enableDeleteRow?: boolean // default: false
    enablePagination?: boolean // default: false
    enableExpandableRows?: boolean // default: false
    expandIconPosition?: 'start' | 'end' | null // default: null
    enableSort?: boolean // default: false
}
```

### IDraggablePaginationConfig

```tsx
interface IDraggablePaginationConfig {
    type?: 'arrow' | 'page' | 'formatted' | 'arrowpage' // default: 'arrowpage'
    pageSize?: number // default: 10
    pageSizeOptions?: number[] // default: [10, 25, 50, 100]
    showPageSize?: boolean // Show page size dropdown
    format?: string // Template for 'formatted' type
}
```

### IMobileConfig\<T\>

```tsx
interface IMobileConfig<T> {
    titleKey: string // Column key for card title
    subtitleKey?: string // Column key for subtitle
    visibleKeys?: string[] // Fields to show on card
    actions?: (item: T, index: number) => IMobileAction[]
    breakpoint?: number // Mobile breakpoint (default: 768)
}

interface IMobileAction {
    key: string
    label: string
    icon: ComponentType<{ className?: string }>
    onClick: () => void
    disabled?: boolean
}
```

### IChipVariant

```tsx
type IChipVariant =
    | 'default'
    | 'primary'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info'
```

---

## Full Example

A complete example with most features enabled:

```tsx
import React, { useState } from 'react'
import { Edit, Trash2, Download } from 'lucide-react'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type {
    IDraggableColumn,
    IMobileConfig,
} from '@/components/ui/DraggableTable'

interface IEmployee {
    id: string
    name: string
    department: string
    role: string
    salary: number
    status: 'active' | 'inactive' | 'on_leave'
}

const EmployeeTable: React.FC = () => {
    const [employees, setEmployees] = useState<IEmployee[]>([
        {
            id: '1',
            name: 'Alice Johnson',
            department: 'Engineering',
            role: 'Senior Dev',
            salary: 95000,
            status: 'active',
        },
        {
            id: '2',
            name: 'Bob Smith',
            department: 'Design',
            role: 'UI Designer',
            salary: 82000,
            status: 'active',
        },
        {
            id: '3',
            name: 'Carol White',
            department: 'Engineering',
            role: 'Tech Lead',
            salary: 120000,
            status: 'on_leave',
        },
    ])

    const handleEdit = (item: IEmployee) => {
        /* open edit modal */
    }
    const handleDelete = (item: IEmployee) => {
        /* confirm and delete */
    }

    const columns: IDraggableColumn<IEmployee>[] = [
        { key: 'name', header: 'Name', expandable: true },
        { key: 'department', header: 'Department' },
        { key: 'role', header: 'Role', hideOnMobile: true },
        {
            key: 'salary',
            header: 'Salary',
            format: 'currency',
            formatOptions: { currency: 'USD' },
            align: 'right',
        },
        {
            key: 'status',
            header: 'Status',
            cellType: 'chip',
            chipVariant: (value) => {
                if (value === 'active') return 'success'
                if (value === 'on_leave') return 'warning'
                return 'danger'
            },
        },
        {
            key: 'actions',
            header: 'Actions',
            cellType: 'actions',
            align: 'center',
            render: (item) => (
                <div className="flex items-center gap-1">
                    <IconButton
                        variant="ghost"
                        size="xs"
                        icon={<Edit />}
                        onClick={() => handleEdit(item)}
                    />
                    <IconButton
                        variant="ghost"
                        size="xs"
                        icon={<Trash2 />}
                        onClick={() => handleDelete(item)}
                    />
                </div>
            ),
        },
    ]

    const mobileConfig: IMobileConfig<IEmployee> = {
        titleKey: 'name',
        subtitleKey: 'department',
        visibleKeys: ['role', 'salary', 'status'],
        actions: (item) => [
            {
                key: 'edit',
                label: 'Edit',
                icon: Edit,
                onClick: () => handleEdit(item),
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: Trash2,
                onClick: () => handleDelete(item),
            },
        ],
    }

    return (
        <DraggableTable
            columns={columns}
            data={employees}
            keyExtractor={(item) => item.id}
            onReorder={setEmployees}
            config={{
                enableDragDrop: true,
                enableArrowReorder: true,
                enableSearch: true,
                enablePagination: true,
                enableDownload: true,
                enableExpandableRows: true,
                expandIconPosition: 'end',
            }}
            pagination={{ type: 'arrowpage', pageSize: 10 }}
            searchPlaceholder="Search employees..."
            searchKeys={['name', 'department', 'role']}
            onDownload={() => exportToExcel(employees)}
            renderExpandedRow={(item) => (
                <div className="p-4 text-sm text-slate-600">
                    <p>
                        Full details for <strong>{item.name}</strong>
                    </p>
                    <p>
                        Department: {item.department} | Role: {item.role}
                    </p>
                </div>
            )}
            mobileConfig={mobileConfig}
            loading={false}
            emptyMessage="No employees found"
        />
    )
}
```
