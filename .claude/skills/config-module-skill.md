# Config Module Skill

Product configuration module for managing insurance products, keywords, rate tables, formulas, and validation rules.

## Path

`src/modules/config/`

## Structure

```
components/
  FormulaEditor/         # Formula builder UI
  ProductWizard/         # Multi-step product creation
  ValidationRuleEditor/  # Rule configuration UI

pages/
  ConfigDashboard.tsx    # Module landing page
  ProductList.tsx        # Product management
  KeywordList.tsx        # Field definitions
  RateTableList.tsx      # Premium rate tables
  FormulaList.tsx        # Calculation formulas
  ValidationRuleList.tsx # Business rules
  SuitabilityList.tsx    # Suggestion/suitability rules

hooks/
  useProducts.ts         # Product CRUD
  useKeywords.ts         # Keyword management
  useRateTables.ts       # Rate table operations
  useFormulas.ts         # Formula operations
  useValidationRules.ts  # Validation rule operations

types/
  index.ts               # Module TypeScript interfaces
```

## Navigation Configuration

**Location:** `src/config/navigation/config.ts`

```typescript
export const configNavGroups: ModuleNavGroup[] = [
    {
        id: 'groupId',
        titleKey: 'config.nav.groups.groupName',
        icon: IconComponent,
        defaultExpanded: true,
        items: [
            {
                id: 'itemId', // Must match DB licencemoduleuimap
                path: '/config/route',
                translationKey: 'config.nav.itemName',
                icon: IconComponent,
            },
        ],
    },
]
```

### Current Groups

1. **Overview** - Dashboard, Engagements
2. **Products** - Product list
3. **Configuration** - Keywords, Coverages, Rate Tables, Formulas, Validation Rules, Suitability
4. **Tools** - Testing, Version History
5. **Administration** - Cache Management, Settings

## Adding a New Navigation Tab

### 1. Update Navigation Config (`src/config/navigation/config.ts`)

```typescript
import { YourIcon } from 'lucide-react';
// Add to appropriate group:
{ id: 'yourFeature', path: '/config/your-feature', translationKey: 'config.nav.yourFeature', icon: YourIcon }
```

### 2. Add Translation (`src/i18n/locales/en.json`)

```json
{ "config": { "nav": { "yourFeature": "Your Feature Name" } } }
```

### 3. Create Page (`src/modules/config/pages/YourFeatureList.tsx`)

```typescript
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { YourIcon, Search, Plus } from 'lucide-react';
import { PageLoader } from '@/components/ui';

export default function YourFeatureList() {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <YourIcon className="w-6 h-6 text-primary-500" />
          {t('config.nav.yourFeature', 'Your Feature')}
        </h1>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg">
          <Plus className="w-4 h-4" /> {t('common.add', 'Add')}
        </button>
      </div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('common.search', 'Search')}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800" />
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-8">
        {/* Your content here */}
      </div>
    </div>
  );
}
```

### 4. Export (`src/modules/config/pages/index.ts`)

```typescript
export { default as YourFeatureList } from './YourFeatureList'
```

### 5. Add Route (`src/App.tsx`)

```typescript
// Lazy import (~line 695):
const ConfigYourFeatureList = lazy(() =>
    import('@modules/config/pages/YourFeatureList').then((m) => ({ default: m.default }))
)
// Route (~line 3100, inside config routes):
<Route path="your-feature" element={<Suspense fallback={<PageLoader />}><ConfigYourFeatureList /></Suspense>} />
```

### 6. Database Setup

```sql
INSERT INTO commonconfig.licencemoduleuimap (id, moduleid, description, ...)
VALUES ('yourFeature', 'config', 'Your Feature', ...);
```

## Component Patterns

### Product Selection Dropdown

```typescript
import { useProductList } from '../hooks/useProducts'
const { data: productsData, isLoading } = useProductList({
    page: 1,
    pageSize: 100,
    status: 'ACTV',
})
const products = productsData?.data || []
```

### Editor Modal Pattern

```typescript
const [showEditor, setShowEditor] = useState(false);
const [editingItem, setEditingItem] = useState<Item | null>(null);

// Open for create
<button onClick={() => { setEditingItem(null); setShowEditor(true); }}>Add New</button>
// Open for edit
<button onClick={() => { setEditingItem(item); setShowEditor(true); }}>Edit</button>
// Modal
{showEditor && (
  <YourEditor item={editingItem}
    onSave={(item) => { /* save logic */ setShowEditor(false); }}
    onClose={() => setShowEditor(false)} />
)}
```

### List with Search & Filter

```typescript
const filteredItems = useMemo(() => {
    let filtered = items
    if (searchTerm) {
        const term = searchTerm.toLowerCase()
        filtered = filtered.filter(
            (item) =>
                item.name.toLowerCase().includes(term) ||
                item.code.toLowerCase().includes(term)
        )
    }
    if (selectedProduct)
        filtered = filtered.filter(
            (item) => item.productid === selectedProduct.productid
        )
    return filtered
}, [items, searchTerm, selectedProduct])
```

## Key Types

```typescript
interface ProductMaster {
    productid: number
    productname: string
    productcode: string
    lob: string
    status: string
}
interface Keyword {
    keywordid: number
    keywordname: string
    keywordcode: string
    datatype: string
    productid: number
}
interface RateTable {
    ratetableid: number
    ratetablename: string
    ratetablecode: string
    productid: number
}
interface ValidationRule {
    ruleid: number
    rulename: string
    rulecode: string
    keyword: string
    conditiontype: string
    productid: number
}
```

## Access Control

- Each navigation item `id` must exist in `commonconfig.licencemoduleuimap`
- `useHasTemplateAccess` hook checks user permissions — items without access auto-hidden
- Use `PERMISSIONS.CONFIG.*` constants for programmatic checks

---

## Suitability/Suggestion Configuration

**Location:** `src/modules/config/pages/SuitabilityList.tsx`, `KeywordDetailsConfig.tsx`

Product suggestion and suitability recommendation engine configuration.

### Architecture (hierarchical)

1. **Methods** - Top-level suggestion strategies (PACKAGE, SUITABILITY, TARGETBASED)
2. **Grids** - Map methods to setcodes with metadata filters
3. **Dependencies** - Keyword dependencies for filtering (managed inline from method rows)
4. **Sets** - Map setcodes to specific products with suggestion codes (managed inline from grid rows)
5. **Keyword Details** - Configure keyword values/formulas per set (managed inline from set rows)

### Workflow

1. Select **LOB/Sub-LOB** from selection grid
2. Select **Method** (filtered by LOB/Sub-LOB)
3. Click **Link icon** on method row → manage **Dependencies**
4. Configure **Grids** to map setcodes
5. Click **Package icon** on grid row → manage **Suggestion Sets** (inline)
6. Click **Settings icon** on set row → configure **Keyword Details**

### Database Tables

| Table                   | Key Fields                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `prodsuggestmethod`     | `prodsuggestmethodid`, `lob`, `sublob`, `suggestionmethod`, `metadata` (JSON), `dependency`                |
| `prodsuggestgrid`       | `prodsuggestgridid`, `prodsuggestmethodid` (FK), `setcode`, `metadata` (JSON array)                        |
| `prodsuggestset`        | `prodsuggestsetid`, `setcode`, `productid`, `suggestcode`, `suggestname`, `sequenceno`                     |
| `prodsuggestdetail`     | `prodsuggestdetailid`, `keyword`, `keywordvalue`, `keywordtype`, `isformula`, `sequenceno`                 |
| `prodsuggestdependency` | `prodsuggestdependencyid`, `prodsuggestmethodid` (FK), `dependencykeyword`, `comparer` (EQ/BET/CONT/GT/LT) |

### Usage Pattern

```typescript
const [configuringKeywordsForSet, setConfiguringKeywordsForSet] = useState<ISuggestionSet | null>(null);

// Settings button on set row:
<button onClick={() => setConfiguringKeywordsForSet(set)}><Settings className="w-4 h-4" /></button>

// Render keyword configuration modal:
{configuringKeywordsForSet && (
  <KeywordDetailsConfig set={configuringKeywordsForSet} onClose={() => setConfiguringKeywordsForSet(null)} />
)}
```

### Formula System

- **Static:** `keywordvalue: "10"`, `isformula: false`
- **Formula:** `keywordvalue: "@VEHICLE_VALUE * 1.2"`, `isformula: true`
- Uses `@KEYWORD` syntax to reference other keywords; supports JavaScript expressions

### Key Rules

- **Inline management only** — no separate tabs for Dependencies/Sets/Details; everything via inline icons
- `isreplace='Y'` replaces section, `'N'` merges — use `'Y'` for coverage attributes
- `usepackageconfigonly` flag restricts keywords to package configs
- Sequence numbers control display/evaluation order
