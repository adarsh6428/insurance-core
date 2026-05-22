# Reinsurance Masters - Technical Documentation

**Version:** 1.0
**Last Updated:** February 3, 2026
**Technology Stack:** React 18, TypeScript, Vite, TanStack Query

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Directory Structure](#directory-structure)
3. [Technology Stack](#technology-stack)
4. [Component Architecture](#component-architecture)
5. [State Management](#state-management)
6. [API Integration](#api-integration)
7. [Routing Configuration](#routing-configuration)
8. [Shared Components](#shared-components)
9. [Hooks and Services](#hooks-and-services)
10. [Type Definitions](#type-definitions)
11. [Performance Optimizations](#performance-optimizations)
12. [Error Handling](#error-handling)
13. [Internationalization](#internationalization)
14. [Build and Deployment](#build-and-deployment)
15. [Testing Strategy](#testing-strategy)
16. [Code Standards](#code-standards)

---

## Architecture Overview

### System Architecture

The Reinsurance Masters module follows a **Component-Service-Hook** architecture pattern:

```
┌─────────────────────────────────────────┐
│         Presentation Layer              │
│  (React Components - UI Only)           │
└────────────┬────────────────────────────┘
             │
┌────────────▼────────────────────────────┐
│         Business Logic Layer            │
│  (Custom Hooks - useReinsurers, etc.)   │
└────────────┬────────────────────────────┘
             │
┌────────────▼────────────────────────────┐
│         Data Access Layer               │
│  (Services - API calls via apiClient)   │
└────────────┬────────────────────────────┘
             │
┌────────────▼────────────────────────────┐
│         Backend API                     │
│  (REST endpoints)                       │
└─────────────────────────────────────────┘
```

### Design Principles

1. **Separation of Concerns:** UI components are pure presentational; business logic resides in hooks
2. **Single Responsibility:** Each component/hook has one clear purpose
3. **DRY (Don't Repeat Yourself):** Shared functionality extracted to reusable hooks and components
4. **Type Safety:** Full TypeScript coverage with strict mode
5. **Performance First:** React Query for caching, code splitting, memoization

---

## Directory Structure

```
src/modules/reinsurance/pages/Masters/
│
├── AccountingYears.tsx              # Accounting years master
├── Countries.tsx                    # Countries master
├── PiGnpi.tsx                       # PI/GNPI configuration
├── PMLConfig.tsx                    # PML configuration
├── Products.tsx                     # Products master
│
├── Currencies/
│   ├── Currencies.tsx               # Main component
│   ├── Components/
│   │   ├── CurrencyCard.tsx         # Currency display card
│   │   ├── CurrencyEditModal.tsx    # Edit modal
│   │   └── index.ts
│   └── hooks/
│       └── useCurrencies.ts         # Currencies business logic
│
├── Reinsurers/
│   ├── Reinsurers.tsx               # Main table component
│   ├── Components/
│   │   ├── ReinsurerEditModal.tsx   # Add/Edit modal
│   │   ├── ReinsurerViewModal.tsx   # View modal
│   │   ├── BankAccountModal.tsx     # Bank account CRUD
│   │   ├── ContactModal.tsx         # Contact CRUD
│   │   └── index.ts
│   └── hooks/
│       └── useReinsurers.ts         # Reinsurers business logic
│
├── RatingAgencies/
│   ├── RatingAgencies.tsx           # Main component
│   ├── Components/
│   │   ├── RatingAgencyRow.tsx      # Expandable row
│   │   ├── RatingCodeModal.tsx      # Rating code CRUD
│   │   └── index.ts
│   └── hooks/
│       └── useRatingAgencies.ts
│
├── ReinsurerRatings/
│   ├── ReinsurerRatings.tsx
│   ├── Components/
│   │   ├── RatingEditModal.tsx
│   │   └── index.ts
│   └── hooks/
│       └── useReinsurerRatings.ts
│
├── FRN/
│   ├── FRN.tsx
│   ├── Components/
│   │   └── FilingDetailModal.tsx
│   └── hooks/
│       └── useFRN.ts
│
├── Brokers/
│   ├── Brokers.tsx
│   ├── Components/
│   │   ├── BrokerEditModal.tsx
│   │   ├── BrokerViewModal.tsx
│   │   ├── BankAccountModal.tsx
│   │   ├── ContactModal.tsx
│   │   └── index.ts
│   └── hooks/
│       └── useBrokers.ts
│
├── RiGroup/
│   ├── RiGroups.tsx
│   ├── Components/
│   │   ├── RiGroupEditModal.tsx
│   │   ├── RiGroupFilters.tsx
│   │   └── index.ts
│   └── hooks/
│       └── useRiGroups.ts
│
├── RICoverageGroup/
│   ├── RICoverageGroup.tsx
│   ├── Components/
│   │   ├── CoverageGroupModal.tsx
│   │   ├── ProductCoverageMappingModal.tsx
│   │   └── index.ts
│   └── hooks/
│       └── useRICoverageGroup.ts
│
└── ProductRiGroupMapping/
    ├── ProductRiGroupMapping.tsx
    ├── Components/
    │   ├── MapRiGroupToProductModal.tsx
    │   ├── CoverageGroupDisplay.tsx
    │   ├── SelectedGroupsSection.tsx
    │   ├── UnmappedCoveragesWarning.tsx
    │   └── index.ts
    └── hooks/
        ├── useProductRiGroupMapping.ts
        ├── useCoverageMapping.ts
        └── useRiGroupSelection.ts
```

---

## Technology Stack

### Core Technologies

| Technology          | Version | Purpose                 |
| ------------------- | ------- | ----------------------- |
| **React**           | 18.2.0  | UI framework            |
| **TypeScript**      | 5.2.2   | Type safety             |
| **Vite**            | 7.3.1   | Build tool              |
| **TanStack Query**  | 5.90.12 | Server state management |
| **React Router**    | 6.20.0  | Routing                 |
| **Zustand**         | 4.4.7   | Client state management |
| **Axios**           | 1.13.2  | HTTP client             |
| **React Hook Form** | 7.69.0  | Form management         |
| **i18next**         | 25.7.3  | Internationalization    |
| **Lucide React**    | 0.294.0 | Icons                   |
| **Tailwind CSS**    | 3.3.5   | Styling                 |

### Development Tools

- **ESLint:** Code linting
- **Prettier:** Code formatting
- **TypeScript Compiler:** Type checking

---

## Component Architecture

### Component Patterns

#### 1. Page Components (Container Components)

**Responsibility:** Layout, data fetching orchestration, routing

**Example:** `Reinsurers.tsx`

```typescript
export const Reinsurers: React.FC = () => {
  const {
    reinsurers,
    isLoading,
    handleAdd,
    handleEdit,
    handleDelete,
    filters,
    setFilters,
    pagination
  } = useReinsurers();

  return (
    <div className="reinsurers-page">
      <RiPageHeader
        title="Reinsurers"
        onAdd={handleAdd}
        searchValue={filters.search}
        onSearchChange={(val) => setFilters({ search: val })}
      />

      <RiDataTable
        data={reinsurers}
        columns={columns}
        isLoading={isLoading}
        pagination={pagination}
      />

      {/* Modals */}
    </div>
  );
};
```

**Key Characteristics:**

- No business logic (delegated to hooks)
- Minimal local state (only UI state like modal open/close)
- Uses custom hooks for all data operations
- Composition of shared components

#### 2. Feature Components (Smart Components)

**Responsibility:** Feature-specific logic, modal management, form handling

**Example:** `ReinsurerEditModal.tsx`

```typescript
interface IReinsurerEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  reinsurer?: IReinsurer;
  onSave: (data: IReinsurer) => Promise<void>;
}

export const ReinsurerEditModal: React.FC<IReinsurerEditModalProps> = ({
  isOpen,
  onClose,
  reinsurer,
  onSave
}) => {
  const { register, handleSubmit, formState: { errors } } = useForm<IReinsurer>({
    defaultValues: reinsurer
  });

  const onSubmit = async (data: IReinsurer) => {
    await onSave(data);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Form fields */}
      </form>
    </Modal>
  );
};
```

#### 3. Presentational Components (Dumb Components)

**Responsibility:** Pure UI rendering, no side effects

**Example:** `CurrencyCard.tsx`

```typescript
interface ICurrencyCardProps {
  currency: ICurrency;
  onEdit: (currency: ICurrency) => void;
  onDelete: (id: string) => void;
}

export const CurrencyCard: React.FC<ICurrencyCardProps> = ({
  currency,
  onEdit,
  onDelete
}) => {
  return (
    <div className="currency-card">
      <h3>{currency.code}</h3>
      <p>{currency.name}</p>
      <div className="actions">
        <button onClick={() => onEdit(currency)}>Edit</button>
        <button onClick={() => onDelete(currency.id)}>Delete</button>
      </div>
    </div>
  );
};
```

### Component Lifecycle

```
1. Component Mount
   ↓
2. Hook executes useQuery (TanStack Query)
   ↓
3. API call via service layer
   ↓
4. Data cached in React Query
   ↓
5. Component renders with data
   ↓
6. User interaction triggers mutation
   ↓
7. useMutation executes
   ↓
8. Cache invalidated
   ↓
9. Automatic refetch
   ↓
10. Re-render with fresh data
```

---

## State Management

### 1. Server State (TanStack Query)

**Used for:** All data from backend APIs

**Configuration:**

```typescript
// queryClient.ts
import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 5 * 60 * 1000, // 5 minutes
            cacheTime: 10 * 60 * 1000, // 10 minutes
            refetchOnWindowFocus: false,
            retry: 1,
        },
    },
})
```

**Query Example:**

```typescript
// useReinsurers.ts
export const useReinsurers = () => {
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['reinsurers', filters],
        queryFn: () => reinsurerService.getAll(filters),
        staleTime: 5 * 60 * 1000,
    })

    return { reinsurers: data, isLoading, error, refetch }
}
```

**Mutation Example:**

```typescript
const { mutateAsync: addReinsurer } = useMutation({
    mutationFn: (data: IReinsurer) => reinsurerService.create(data),
    onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['reinsurers'] })
        toast.success('Reinsurer added successfully')
    },
    onError: (error) => {
        toast.error(error.message)
    },
})
```

### 2. Client State (Zustand)

**Used for:** Authentication, theme, module access

**Store Example:**

```typescript
// useAuthStore.ts
interface IAuthState {
    user: IUser | null
    token: string | null
    login: (credentials: ICredentials) => Promise<void>
    logout: () => void
}

export const useAuthStore = create<IAuthState>()(
    persist(
        (set) => ({
            user: null,
            token: null,
            login: async (credentials) => {
                const response = await authService.login(credentials)
                set({ user: response.user, token: response.token })
            },
            logout: () => set({ user: null, token: null }),
        }),
        {
            name: 'auth-storage',
        }
    )
)
```

### 3. Local UI State (useState)

**Used for:** Modal open/close, form state, UI toggles

```typescript
const [isModalOpen, setIsModalOpen] = useState(false)
const [selectedRow, setSelectedRow] = useState<IReinsurer | null>(null)
```

---

## API Integration

### API Client Setup

**File:** `src/utils/apiClient.ts`

```typescript
import axios, { AxiosInstance } from 'axios'
import { useAuthStore } from '@/store/authStore'
import { getDefaultEnvironment } from '@/config/environments'

const apiClient: AxiosInstance = axios.create({
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
})

// Request Interceptor
apiClient.interceptors.request.use((config) => {
    const { token, selectedEnvironment } = useAuthStore.getState()
    const env = selectedEnvironment || getDefaultEnvironment()

    config.baseURL = env.apiUrl

    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    // Add RegCode header
    config.headers['RegCode'] = env.regCode

    // Add companycode to POST/PUT/PATCH bodies
    if (['post', 'put', 'patch'].includes(config.method || '')) {
        config.data = {
            ...config.data,
            companycode: env.companyCode,
        }
    }

    return config
})

// Response Interceptor
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            useAuthStore.getState().logout()
        }
        return Promise.reject(error)
    }
)

export default apiClient
```

### Service Layer Pattern

**File:** `src/services/reinsurance/reinsurerService.ts`

```typescript
import apiClient from '@/utils/apiClient'
import { IReinsurer, IReinsurerFilters } from '@/types/reinsurance'

export const reinsurerService = {
    getAll: async (filters?: IReinsurerFilters): Promise<IReinsurer[]> => {
        const { data } = await apiClient.get('/reinsurance/reinsurers', {
            params: filters,
        })
        return data
    },

    getById: async (id: string): Promise<IReinsurer> => {
        const { data } = await apiClient.get(`/reinsurance/reinsurers/${id}`)
        return data
    },

    create: async (reinsurer: Omit<IReinsurer, 'id'>): Promise<IReinsurer> => {
        const { data } = await apiClient.post(
            '/reinsurance/reinsurers',
            reinsurer
        )
        return data
    },

    update: async (
        id: string,
        reinsurer: Partial<IReinsurer>
    ): Promise<IReinsurer> => {
        const { data } = await apiClient.put(
            `/reinsurance/reinsurers/${id}`,
            reinsurer
        )
        return data
    },

    delete: async (id: string): Promise<void> => {
        await apiClient.delete(`/reinsurance/reinsurers/${id}`)
    },
}
```

### API Endpoints

| Endpoint                                    | Method                 | Description             |
| ------------------------------------------- | ---------------------- | ----------------------- |
| `/reinsurance/countries`                    | GET                    | Get all countries       |
| `/reinsurance/currencies`                   | GET, POST, PUT, DELETE | CRUD currencies         |
| `/reinsurance/reinsurers`                   | GET, POST, PUT, DELETE | CRUD reinsurers         |
| `/reinsurance/reinsurers/:id/bank-accounts` | GET, POST, PUT, DELETE | Manage bank accounts    |
| `/reinsurance/reinsurers/:id/contacts`      | GET, POST, PUT, DELETE | Manage contacts         |
| `/reinsurance/rating-agencies`              | GET, POST, PUT, DELETE | CRUD rating agencies    |
| `/reinsurance/rating-agencies/:id/codes`    | GET, POST, PUT, DELETE | Manage rating codes     |
| `/reinsurance/reinsurer-ratings`            | GET, POST, PUT, DELETE | CRUD reinsurer ratings  |
| `/reinsurance/frn`                          | GET, POST, PUT, DELETE | CRUD FRN                |
| `/reinsurance/brokers`                      | GET, POST, PUT, DELETE | CRUD brokers            |
| `/reinsurance/accounting-years`             | GET                    | Get accounting years    |
| `/reinsurance/pi-gnpi`                      | GET                    | Get PI/GNPI data        |
| `/reinsurance/products`                     | GET                    | Get products            |
| `/reinsurance/ri-groups`                    | GET, POST, PUT, DELETE | CRUD RI Groups          |
| `/reinsurance/ri-coverage-groups`           | GET, POST, PUT, DELETE | CRUD Coverage Groups    |
| `/reinsurance/product-ri-mapping`           | GET, POST, PUT, DELETE | Manage product mappings |
| `/reinsurance/pml-config`                   | GET, POST, PUT, DELETE | CRUD PML config         |

---

## Routing Configuration

**File:** `src/modules/reinsurance/routes.tsx`

```typescript
import { lazy } from 'react';
import { RouteObject } from 'react-router-dom';

const Countries = lazy(() => import('./pages/Masters/Countries'));
const Currencies = lazy(() => import('./pages/Masters/Currencies/Currencies'));
const Reinsurers = lazy(() => import('./pages/Masters/Reinsurers/Reinsurers'));
// ... other imports

export const reinsuranceRoutes: RouteObject[] = [
  {
    path: 'reinsurance',
    children: [
      {
        path: 'masters',
        children: [
          { path: 'countries', element: <Countries /> },
          { path: 'currencies', element: <Currencies /> },
          { path: 'reinsurers', element: <Reinsurers /> },
          { path: 'rating-agencies', element: <RatingAgencies /> },
          { path: 'reinsurer-ratings', element: <ReinsurerRatings /> },
          { path: 'frn', element: <FRN /> },
          { path: 'brokers', element: <Brokers /> },
          { path: 'accounting-year', element: <AccountingYears /> },
          { path: 'pi-gnpi', element: <PiGnpi /> },
          { path: 'products', element: <Products /> },
          { path: 'ri-groups', element: <RiGroups /> },
          { path: 'proportional-groups', element: <RiGroups /> },
          { path: 'non-proportional-groups', element: <RiGroups /> },
          { path: 'ri-coverage-group', element: <RICoverageGroup /> },
          { path: 'product-ri-group-mapping', element: <ProductRiGroupMapping /> },
          { path: 'product-cover-mapping', element: <ProductRiGroupMapping /> }, // Legacy
          { path: 'pml-config', element: <PMLConfig /> }
        ]
      }
    ]
  }
];
```

### Route Access Control

```typescript
import { ProtectedRoute } from '@/components/ui/ProtectedRoute';
import { PERMISSIONS } from '@/constants/permissions';

{
  path: 'reinsurers',
  element: (
    <ProtectedRoute permission={PERMISSIONS.REINSURANCE.MASTERS.REINSURERS}>
      <Reinsurers />
    </ProtectedRoute>
  )
}
```

---

## Shared Components

### 1. RiPageHeader

**Purpose:** Standardized page header with search, filters, actions

**Usage:**

```typescript
<RiPageHeader
  title={t('reinsurance.pages.reinsurers.title')}
  searchPlaceholder={t('common.search')}
  searchValue={filters.search}
  onSearchChange={handleSearchChange}
  onAddClick={handleAdd}
  addButtonLabel={t('reinsurance.pages.reinsurers.addNew')}
  onRefresh={refetch}
  showRefresh={true}
/>
```

**Props Interface:**

```typescript
interface IRiPageHeaderProps {
    title: string
    searchPlaceholder?: string
    searchValue?: string
    onSearchChange?: (value: string) => void
    onAddClick?: () => void
    addButtonLabel?: string
    onRefresh?: () => void
    showRefresh?: boolean
    filters?: React.ReactNode
    actions?: React.ReactNode
}
```

### 2. RiDataTable

**Purpose:** Reusable data table with pagination, sorting, expandable rows

**Usage:**

```typescript
<RiDataTable
  data={reinsurers}
  columns={columns}
  isLoading={isLoading}
  pagination={pagination}
  onRowClick={handleRowClick}
  expandable={true}
  renderExpandedRow={(row) => <ExpandedContent data={row} />}
/>
```

**Column Definition:**

```typescript
const columns: ITableColumn<IReinsurer>[] = [
  {
    key: 'code',
    label: 'Code',
    sortable: true,
    width: '150px'
  },
  {
    key: 'name',
    label: 'Name',
    sortable: true,
    render: (row) => <strong>{row.name}</strong>
  },
  {
    key: 'status',
    label: 'Status',
    render: (row) => <StatusBadge status={row.status} />
  }
];
```

### 3. CompactPagination

**Purpose:** Pagination control

**Usage:**

```typescript
<CompactPagination
  currentPage={currentPage}
  totalPages={totalPages}
  totalItems={totalItems}
  itemsPerPage={itemsPerPage}
  onPageChange={setCurrentPage}
  onItemsPerPageChange={setItemsPerPage}
  itemsPerPageOptions={[25, 50, 100, 200]}
/>
```

### 4. Modal

**Purpose:** Generic modal wrapper

**Usage:**

```typescript
<Modal
  isOpen={isOpen}
  onClose={onClose}
  title="Add Reinsurer"
  size="large"
  showCloseButton={true}
>
  {/* Modal content */}
</Modal>
```

### 5. StatusBadge

**Purpose:** Visual status indicator

```typescript
<StatusBadge status="active" />   // Green badge
<StatusBadge status="inactive" /> // Red badge
```

---

## Hooks and Services

### Custom Hooks Pattern

All business logic is encapsulated in custom hooks following this pattern:

```typescript
// useReinsurers.ts
export const useReinsurers = () => {
    // 1. Local state
    const [filters, setFilters] = useState<IReinsurerFilters>({})
    const [pagination, setPagination] = useState({ page: 1, limit: 25 })

    // 2. Queries
    const {
        data: reinsurers,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['reinsurers', filters, pagination],
        queryFn: () => reinsurerService.getAll({ ...filters, ...pagination }),
    })

    // 3. Mutations
    const { mutateAsync: addReinsurer } = useMutation({
        mutationFn: reinsurerService.create,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['reinsurers'] })
        },
    })

    const { mutateAsync: updateReinsurer } = useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<IReinsurer> }) =>
            reinsurerService.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['reinsurers'] })
        },
    })

    const { mutateAsync: deleteReinsurer } = useMutation({
        mutationFn: reinsurerService.delete,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['reinsurers'] })
        },
    })

    // 4. Event handlers
    const handleAdd = async (data: IReinsurer) => {
        await addReinsurer(data)
    }

    const handleEdit = async (id: string, data: Partial<IReinsurer>) => {
        await updateReinsurer({ id, data })
    }

    const handleDelete = async (id: string) => {
        await deleteReinsurer(id)
    }

    const handleFilterChange = (newFilters: Partial<IReinsurerFilters>) => {
        setFilters((prev) => ({ ...prev, ...newFilters }))
    }

    // 5. Return interface
    return {
        reinsurers: reinsurers?.data || [],
        totalCount: reinsurers?.totalCount || 0,
        isLoading,
        error,
        filters,
        setFilters: handleFilterChange,
        pagination,
        setPagination,
        refetch,
        addReinsurer: handleAdd,
        updateReinsurer: handleEdit,
        deleteReinsurer: handleDelete,
    }
}
```

### Hook Return Type

```typescript
interface IUseReinsurersReturn {
    reinsurers: IReinsurer[]
    totalCount: number
    isLoading: boolean
    error: Error | null
    filters: IReinsurerFilters
    setFilters: (filters: Partial<IReinsurerFilters>) => void
    pagination: IPagination
    setPagination: (pagination: IPagination) => void
    refetch: () => void
    addReinsurer: (data: IReinsurer) => Promise<void>
    updateReinsurer: (id: string, data: Partial<IReinsurer>) => Promise<void>
    deleteReinsurer: (id: string) => Promise<void>
}
```

---

## Type Definitions

### Reinsurer Types

```typescript
// src/types/reinsurance/reinsurer.ts

export interface IReinsurer {
    id: string
    code: string
    name: string
    reinsurerType: ReinsurerType
    city: string
    countryCode: string
    currencyCode: string
    address: string
    status: Status
    bankAccounts?: IBankAccount[]
    contacts?: IContact[]
    createdAt: string
    updatedAt: string
}

export type ReinsurerType = 'IR' | 'FRB' | 'IIO' | 'CBR' | 'LLO' | 'NLO'

export type Status = 'active' | 'inactive'

export interface IBankAccount {
    id: string
    reinsurerId: string
    bankName: string
    accountNumber: string
    ifscCode: string
    swiftCode?: string
    branch: string
    accountType: string
    currencyCode: string
}

export interface IContact {
    id: string
    reinsurerId: string
    name: string
    designation: string
    email: string
    phone: string
    mobile: string
    isPrimary: boolean
}

export interface IReinsurerFilters {
    search?: string
    status?: Status
    reinsurerType?: ReinsurerType
    countryCode?: string
}
```

### Product RI Group Mapping Types

```typescript
// src/types/reinsurance/productRiGroupMapping.ts

export interface IProductRiGroupMapping {
    id: string
    productCode: string
    riCoverageGroupId: string
    coverageMappings: ICoverageMapping[]
    effectiveFrom: string
    effectiveTo?: string
}

export interface ICoverageMapping {
    id: string
    productCoverageCode: string
    riCoverageGroupCoverageCode: string
    isIncluded: boolean
}

export interface IRICoverageGroup {
    id: string
    code: string
    name: string
    lobCode: string
    coverages: IRICoverage[]
}

export interface IRICoverage {
    id: string
    code: string
    name: string
    riCoverageGroupId: string
}
```

---

## Performance Optimizations

### 1. Code Splitting

```typescript
// Lazy load route components
const Reinsurers = lazy(() => import('./pages/Masters/Reinsurers/Reinsurers'));

// Use Suspense for loading states
<Suspense fallback={<PageLoader />}>
  <Reinsurers />
</Suspense>
```

### 2. Memoization

```typescript
// Memoize expensive computations
const filteredData = useMemo(() => {
  return data.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );
}, [data, search]);

// Memoize callbacks
const handleClick = useCallback((id: string) => {
  console.log('Clicked:', id);
}, []);

// Memoize components
export const CurrencyCard = React.memo<ICurrencyCardProps>(({ currency }) => {
  return <div>{currency.name}</div>;
});
```

### 3. Query Optimization

```typescript
// Stale time prevents unnecessary refetches
useQuery({
    queryKey: ['reinsurers'],
    queryFn: reinsurerService.getAll,
    staleTime: 5 * 60 * 1000, // 5 minutes
})

// Prefetch for better UX
const queryClient = useQueryClient()
queryClient.prefetchQuery({
    queryKey: ['reinsurer', id],
    queryFn: () => reinsurerService.getById(id),
})
```

### 4. Pagination & Filtering

```typescript
// Client-side pagination for small datasets (<1000 records)
const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    const end = start + itemsPerPage
    return filteredData.slice(start, end)
}, [filteredData, currentPage, itemsPerPage])

// Server-side pagination for large datasets
useQuery({
    queryKey: ['reinsurers', page, limit],
    queryFn: () => reinsurerService.getAll({ page, limit }),
    keepPreviousData: true, // Smooth pagination transitions
})
```

### 5. Debouncing

```typescript
// Debounce search input
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

const [searchInput, setSearchInput] = useState('')
const debouncedSearch = useDebouncedValue(searchInput, 300)

useQuery({
    queryKey: ['reinsurers', debouncedSearch],
    queryFn: () => reinsurerService.getAll({ search: debouncedSearch }),
})
```

---

## Error Handling

### Error Boundary

```typescript
// ErrorBoundary.tsx
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback />;
    }
    return this.props.children;
  }
}
```

### API Error Handling

```typescript
// In hooks
const { data, error, isError } = useQuery({
  queryKey: ['reinsurers'],
  queryFn: reinsurerService.getAll,
  onError: (error: Error) => {
    toast.error(error.message);
  }
});

// In components
{isError && <ErrorMessage message={error.message} />}
```

### Form Validation Errors

```typescript
const {
  register,
  handleSubmit,
  formState: { errors }
} = useForm<IReinsurer>({
  resolver: yupResolver(reinsurerSchema)
});

// Display errors
{errors.name && <span className="error">{errors.name.message}</span>}
```

---

## Internationalization

### i18n Setup

```typescript
// src/i18n/locales/en/reinsurance.json
{
  "reinsurance": {
    "pages": {
      "reinsurers": {
        "title": "Reinsurers",
        "addNew": "Add Reinsurer",
        "code": "Reinsurer Code",
        "name": "Reinsurer Name",
        "type": "Type",
        "deleteConfirm": "Are you sure you want to delete this reinsurer?"
      }
    }
  }
}
```

### Usage in Components

```typescript
import { useTranslation } from 'react-i18next';

export const Reinsurers: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div>
      <h1>{t('reinsurance.pages.reinsurers.title')}</h1>
      <button>{t('reinsurance.pages.reinsurers.addNew')}</button>
    </div>
  );
};
```

---

## Build and Deployment

### Build Commands

```bash
# Development
npm run dev

# Build library (for core package)
npm run build:lib

# Type checking
npm run typecheck

# Linting
npm run lint

# Format code
npm run format
```

### Build Configuration

**File:** `vite.lib.config.ts`

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import dts from 'vite-plugin-dts'
import path from 'path'

export default defineConfig({
    plugins: [
        react(),
        dts({
            insertTypesEntry: true,
            outDir: 'dist',
        }),
    ],
    build: {
        lib: {
            entry: {
                index: path.resolve(__dirname, 'src/index.ts'),
                App: path.resolve(__dirname, 'src/App.tsx'),
                // ... other entries
            },
            formats: ['es'],
        },
        rollupOptions: {
            external: ['react', 'react-dom', 'react-router-dom'],
        },
    },
})
```

---

## Testing Strategy

### Unit Tests (Recommended)

```typescript
// useReinsurers.test.ts
import { renderHook, waitFor } from '@testing-library/react'
import { useReinsurers } from './useReinsurers'

describe('useReinsurers', () => {
    it('should fetch reinsurers on mount', async () => {
        const { result } = renderHook(() => useReinsurers())

        await waitFor(() => {
            expect(result.current.isLoading).toBe(false)
        })

        expect(result.current.reinsurers).toHaveLength(5)
    })

    it('should add a new reinsurer', async () => {
        const { result } = renderHook(() => useReinsurers())

        await act(async () => {
            await result.current.addReinsurer({ name: 'Test Reinsurer' })
        })

        expect(result.current.reinsurers).toContainEqual(
            expect.objectContaining({ name: 'Test Reinsurer' })
        )
    })
})
```

### Integration Tests (Recommended)

```typescript
// Reinsurers.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Reinsurers } from './Reinsurers';

describe('Reinsurers Component', () => {
  it('should render reinsurers table', () => {
    render(<Reinsurers />);
    expect(screen.getByText('Reinsurers')).toBeInTheDocument();
  });

  it('should open add modal on button click', () => {
    render(<Reinsurers />);
    fireEvent.click(screen.getByText('Add Reinsurer'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
```

### E2E Tests with Playwright (Future)

```typescript
// reinsurers.spec.ts
import { test, expect } from '@playwright/test'

test('should add a new reinsurer', async ({ page }) => {
    await page.goto('/reinsurance/masters/reinsurers')
    await page.click('button:has-text("Add Reinsurer")')
    await page.fill('[name="code"]', 'TEST001')
    await page.fill('[name="name"]', 'Test Reinsurer')
    await page.click('button:has-text("Save")')

    await expect(page.locator('text=Test Reinsurer')).toBeVisible()
})
```

---

## Code Standards

### TypeScript Standards

1. **Strict mode enabled**
2. **No `any` types** (use `unknown` if type is truly unknown)
3. **All function parameters and return types must be typed**
4. **Interfaces for object shapes, types for unions/intersections**
5. **Prefix interfaces with `I`** (e.g., `IReinsurer`)

### Naming Conventions

| Element           | Convention                   | Example                   |
| ----------------- | ---------------------------- | ------------------------- |
| Components        | PascalCase                   | `ReinsurerEditModal`      |
| Hooks             | camelCase with `use`         | `useReinsurers`           |
| Interfaces        | PascalCase with `I`          | `IReinsurer`              |
| Types             | PascalCase                   | `ReinsurerType`           |
| Constants         | UPPER_SNAKE_CASE             | `API_ENDPOINTS`           |
| Boolean variables | `is`, `has`, `should` prefix | `isLoading`, `hasError`   |
| Event handlers    | `handle`, `on` prefix        | `handleClick`, `onSubmit` |

### File Organization

```
Component.tsx
├── Imports (external → internal → types)
├── Type definitions / interfaces
├── Component definition
└── Export
```

### Import Order

```typescript
// 1. External libraries
import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

// 2. Internal components
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'

// 3. Hooks and utils
import { useReinsurers } from './hooks/useReinsurers'

// 4. Types
import { IReinsurer } from '@/types/reinsurance'

// 5. Styles (if any)
import './styles.css'
```

---

**End of Technical Documentation**

_For user guide, refer to USER_MANUAL.md_
_For business requirements, refer to FUNCTIONAL_SPECIFICATION.md_
