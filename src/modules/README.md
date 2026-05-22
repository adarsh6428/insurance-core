# Module Architecture

This directory contains domain-specific modules. Each module is a self-contained unit with its own pages, components, hooks, services, and types.

## Structure

```
src/modules/
├── banking/          # Finance & Banking domain
│   ├── components/   # Banking-specific components
│   ├── hooks/        # Banking query/mutation hooks
│   ├── pages/        # Banking pages (Receipts, Payouts, etc.)
│   ├── services/     # Banking API services
│   └── types/        # Banking TypeScript types
│
├── product/          # Product & Policy domain
│   ├── components/   # Product-specific components
│   ├── hooks/        # Product query/mutation hooks
│   ├── pages/        # Product pages (Quote, Policies, etc.)
│   ├── services/     # Product API services
│   └── types/        # Product TypeScript types
│
└── reinsurance/      # Reinsurance domain
    ├── components/   # Reinsurance-specific components
    ├── hooks/        # Reinsurance query/mutation hooks
    ├── pages/        # Reinsurance pages (Masters, Treaties, etc.)
    ├── services/     # Reinsurance API services
    └── types/        # Reinsurance TypeScript types
```

## Rules

### 1. Module Isolation
- Modules can ONLY import from `@shared/*`
- Modules CANNOT import from other modules
- Cross-module communication should go through shared stores or URL parameters

```typescript
// ✅ ALLOWED
import { Button } from '@shared/components/ui/Button';
import { useFormHandler } from '@shared/hooks';
import { apiClient } from '@shared/utils/apiClient';

// ❌ NOT ALLOWED
import { ReceiptDetail } from '@modules/banking/pages/Receipts';
import { useBankingQuery } from '@modules/banking/hooks';
```

### 2. Shared Code
If code is needed by 2+ modules, it belongs in `@shared/*`:
- `@shared/components/` - Reusable UI components
- `@shared/hooks/` - Common hooks (useFormHandler, useGoBack, etc.)
- `@shared/utils/` - Utility functions
- `@shared/types/` - Shared TypeScript types
- `@shared/store/` - Global Zustand stores
- `@shared/constants/` - API endpoints, date formats, etc.

### 3. Module-Specific Code
Code used only within one module stays in that module:
- Domain-specific components
- Domain-specific hooks/queries
- Domain-specific API services
- Domain-specific types

## Adding a New Module

1. Create directory structure:
```bash
mkdir -p src/modules/{module-name}/{components,hooks,pages,services,types}
```

2. Create barrel exports:
```typescript
// src/modules/{module-name}/components/index.ts
export * from './MyComponent';

// src/modules/{module-name}/pages/index.ts
export * from './Dashboard';
```

3. Add routes in `src/App.tsx`:
```typescript
const MyModuleDashboard = lazy(() =>
  import('@modules/{module-name}/pages/Dashboard')
);
```

4. Add to vite.config.ts for code splitting:
```typescript
if (id.includes('/modules/{module-name}/')) {
  return 'module-{module-name}';
}
```

## Path Aliases

| Alias | Path | Usage |
|-------|------|-------|
| `@modules/*` | `src/modules/*` | Module-specific code |
| `@shared/*` | `src/shared/*` | Shared code (canonical) |
| `@core/*` | `src/core/*` | App shell (layout, routing) |
| `@/*` | `src/*` | General src imports |

## Code Splitting

Each module is code-split into its own chunk:
- `module-banking.js` - Banking module (~829 kB)
- `module-product.js` - Product module (~571 kB)
- `module-reinsurance.js` - Reinsurance module (~386 kB)

Modules are lazy-loaded on navigation, improving initial load time.
