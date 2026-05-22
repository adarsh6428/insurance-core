# Autocomplete Components Usage Guide

## Overview

The autocomplete system consists of three components:

1. **GenericAutocomplete** - Fully generic, works with any data type
2. **UserMasterAutocomplete** - Specialized wrapper for User Master API
3. **AutocompleteInput** - Backwards compatibility export (re-exports UserMasterAutocomplete)

## Architecture

```
GenericAutocomplete<T>        ← Truly generic, works with any data type
    ↑
    └── UserMasterAutocomplete ← Specialized for UserMaster API
            ↑
            └── AutocompleteInput (re-export for backwards compatibility)
```

## 1. UserMasterAutocomplete (Current Use Case)

Used for Agent/Customer/Financier fields in Account Holder forms.

```tsx
import { UserMasterAutocomplete } from '@/components/ui/form-inputs/UserMasterAutocomplete';
import { Hash, User } from 'lucide-react';

// Agent ID field
<UserMasterAutocomplete
  label="Agent ID"
  value={formData.agentid || ''}
  onChange={(value, item) => {
    onFieldChange('agentid', value);
    // Auto-fill name if item selected
    if (item) {
      const fullName = `${item.firstname || ''} ${item.lastname || ''}`.trim();
      onFieldChange('agentname', fullName || item.username || '');
    }
  }}
  searchField="userid"
  valueField="userid"
  roleCode="AGNT"
  placeholder="Enter agent ID"
  icon={<Hash />}
  error={errors.agentid}
  required
  disabled={isEditMode}
  size="md"
/>

// Agent Name field
<UserMasterAutocomplete
  label="Agent Name"
  value={formData.agentname || ''}
  onChange={(value, item) => {
    onFieldChange('agentname', value);
    if (item?.userid) {
      onFieldChange('agentid', item.userid);
    }
  }}
  searchField="username"
  valueField="username"
  roleCode="AGNT"
  placeholder="Enter agent name"
  icon={<User />}
  error={errors.agentname}
  required
  size="md"
/>
```

### Props

| Prop          | Type                                             | Description                            |
| ------------- | ------------------------------------------------ | -------------------------------------- |
| `searchField` | `'userid' \| 'username'`                         | Which field to search by               |
| `valueField`  | `'userid' \| 'username'`                         | Which field to use as value            |
| `roleCode`    | `string`                                         | Filter by role: `AGNT`, `CUST`, `FNCO` |
| `onChange`    | `(value: string, item?: UserMasterItem) => void` | Called on value change or selection    |
| `label`       | `string`                                         | Field label                            |
| `value`       | `string`                                         | Current value                          |
| `placeholder` | `string`                                         | Placeholder text                       |
| `icon`        | `ReactNode`                                      | Icon to display in input               |
| `error`       | `string`                                         | Error message                          |
| `required`    | `boolean`                                        | Mark field as required                 |
| `disabled`    | `boolean`                                        | Disable field                          |
| `readOnly`    | `boolean`                                        | Make field read-only                   |
| `size`        | `'sm' \| 'md' \| 'lg'`                           | Input size                             |

### Display Format

Dropdown shows: **"FirstName LastName (userid)"**

- Example: "Piyush Kumar (0184)"
- Input field shows only the selected field value (ID or Name)

### Role Codes

- **AGNT** - Agents
- **CUST** - Customers
- **FNCO** - Financiers

## 2. GenericAutocomplete (For Custom Data Types)

Use this for any other autocomplete needs (banks, products, locations, etc.).

### Example: Bank Autocomplete

```tsx
import { GenericAutocomplete } from '@/components/ui/form-inputs/GenericAutocomplete'
import {
    useBankMaster,
    type BankMasterItem,
} from '@/hooks/queries/useBankMaster'
import { useCallback } from 'react'

function BankSelector() {
    // Wrap your data hook to match the generic interface
    const useBankData = useCallback(
        (options: { searchTerm: string; enabled: boolean }) => {
            const { banks, isLoading, hasMore, loadMore } = useBankMaster({
                searchTerm: options.searchTerm,
                enabled: options.enabled,
                pageSize: 30,
            })

            return { items: banks, isLoading, hasMore, loadMore }
        },
        []
    )

    // Define how to format each item for display
    const formatBank = useCallback((bank: BankMasterItem) => {
        return `${bank.bankname} - ${bank.branchname} (${bank.ifsccode})`
    }, [])

    return (
        <GenericAutocomplete<BankMasterItem>
            useDataHook={useBankData}
            formatDisplay={formatBank}
            label="Select Bank"
            onChange={(value, item) => {
                setBankName(value)
                if (item) setBankCode(item.ifsccode)
            }}
            placeholder="Search banks..."
            size="md"
        />
    )
}
```

### Example: Custom Product Autocomplete

```tsx
interface Product {
    productcode: string
    productname: string
    lob: string
}

function ProductSelector() {
    const useProductData = useCallback(
        (options: { searchTerm: string; enabled: boolean }) => {
            const [products, setProducts] = useState<Product[]>([])
            const [isLoading, setIsLoading] = useState(false)

            useEffect(() => {
                if (!options.enabled || !options.searchTerm) return
                setIsLoading(true)
                apiClient
                    .post('/products/search', { query: options.searchTerm })
                    .then((res) => setProducts(res.data.products))
                    .finally(() => setIsLoading(false))
            }, [options.searchTerm, options.enabled])

            return {
                items: products,
                isLoading,
                hasMore: false,
                loadMore: () => {},
            }
        },
        []
    )

    return (
        <GenericAutocomplete<Product>
            useDataHook={useProductData}
            formatDisplay={(p) => `${p.productname} (${p.productcode})`}
            onChange={(value, item) => setProduct(item)}
            label="Product"
            placeholder="Search products..."
        />
    )
}
```

### Hook Interface

Your custom hook must return:

```typescript
{
  items: TItem[];       // Array of items to display
  isLoading: boolean;   // Loading state
  hasMore: boolean;     // Whether more items can be loaded
  loadMore: () => void; // Function to load next page
}
```

## 3. AutocompleteInput (Backwards Compatibility)

Existing code continues to work unchanged:

```tsx
import { AutocompleteInput } from '@/components/ui/form-inputs/AutocompleteInput'
;<AutocompleteInput
    searchField="userid"
    valueField="userid"
    roleCode="AGNT"
    value={formData.agentid}
    onChange={(value, item) => onFieldChange('agentid', value)}
/>
```

This is a re-export of `UserMasterAutocomplete` for backwards compatibility.

## Features

### Debounced Search

- 300ms delay to avoid excessive API calls
- Automatically fetches on input change

### Infinite Scroll

- Loads 10-20 records at a time (configurable via hook)
- Scroll to bottom to load more
- Shows "Loading more..." indicator

### Auto-fill

- Selecting from ID field automatically fills Name field
- Selecting from Name field automatically fills ID field
- Passes full item object to onChange callback

### Loading States

- Initial loading spinner
- "Loading more..." for pagination
- "No results found" for empty results

### Click Outside Detection

- Dropdown closes when clicking outside
- Escape key closes dropdown

### Keyboard Support

- Escape to close
- Focus management

### Portal Rendering

- Dropdown rendered via portal to avoid z-index issues
- Dynamically positioned below input field
- Follows input on scroll/resize

## Best Practices

1. **Always use `useCallback` for hook wrappers** to prevent unnecessary re-renders
2. **Always use `useCallback` for format functions** for performance
3. **Keep format functions simple** - just return a string
4. **Use TypeScript generics** for type safety
5. **Reuse hooks** across multiple components when possible
6. **Set appropriate pageSize** in your hook (10-50 items)

## Migration Path

### Immediate (Zero Breaking Changes)

All existing code continues working via re-exports.

### Short-term (New Features)

Use `GenericAutocomplete` for new autocomplete needs.

### Long-term (Optional)

Update existing code to use `UserMasterAutocomplete` explicitly for clarity.

## File Structure

```
src/components/ui/form-inputs/
├── GenericAutocomplete.tsx          (280 lines - generic component)
├── UserMasterAutocomplete.tsx       (70 lines - UserMaster wrapper)
├── AutocompleteInput.tsx            (5 lines - backwards compat)
└── index.ts                         (exports all three)
```

## Testing

```bash
# Type check
npm run typecheck

# Build
npm run build
```

## Examples in Codebase

See `AccountHolderWithDetailsSection.tsx` for complete working examples:

- Agent ID/Name autocomplete
- Customer ID/Name autocomplete
- Financier ID/Name autocomplete
