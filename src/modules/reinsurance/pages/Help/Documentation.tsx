/**
 * Documentation - Combined Technical and Business Reference
 */
import {
    Code,
    Database,
    Layers,
    Link,
    Server,
    Shield,
    Workflow,
    Zap,
} from 'lucide-react'
import type React from 'react'
import { RiPageHeader } from '../shared'
import { Accordion, CodeBlock } from './components'
import { useDocumentation } from './hooks/useDocumentation'

export const Documentation: React.FC = () => {
    const { expandedSections, toggleSection, expandAll, collapseAll } =
        useDocumentation()

    return (
        <div className="h-full flex flex-col">
            <RiPageHeader
                title="Documentation"
                subtitle="Technical and business documentation reference"
            />

            <div className="flex-1 overflow-auto">
                <div className="max-w-5xl mx-auto px-6 py-6">
                    {/* Actions */}
                    <div className="flex gap-2 mb-6">
                        <button
                            type="button"
                            onClick={expandAll}
                            className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                        >
                            Expand All
                        </button>
                        <button
                            type="button"
                            onClick={collapseAll}
                            className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                        >
                            Collapse All
                        </button>
                    </div>

                    {/* Architecture Overview */}
                    <Accordion
                        title="Architecture Overview"
                        isOpen={expandedSections.has('architecture')}
                        onToggle={() => toggleSection('architecture')}
                        icon={Layers}
                    >
                        <div className="space-y-6">
                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Component-Service-Hook Pattern
                                </h5>
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                                    The Reinsurance Masters module follows a
                                    three-layer architecture:
                                </p>
                                <div className="space-y-3">
                                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-linear-to-r from-blue-50 to-white dark:from-blue-900/10 dark:to-gray-900">
                                        <h6 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                            1. Presentation Layer (React
                                            Components)
                                        </h6>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            Pure UI components with no business
                                            logic. Responsible only for
                                            rendering and user interactions.
                                        </p>
                                    </div>
                                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-linear-to-r from-green-50 to-white dark:from-green-900/10 dark:to-gray-900">
                                        <h6 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                            2. Business Logic Layer (Custom
                                            Hooks)
                                        </h6>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            Contains all business logic, state
                                            management, and orchestrates data
                                            operations.
                                        </p>
                                    </div>
                                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-linear-to-r from-purple-50 to-white dark:from-purple-900/10 dark:to-gray-900">
                                        <h6 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                            3. Data Access Layer (Services)
                                        </h6>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            API calls via apiClient (Axios).
                                            Abstracts backend communication.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Technology Stack
                                </h5>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {[
                                        {
                                            name: 'React',
                                            version: '18.2.0',
                                            purpose: 'UI Framework',
                                        },
                                        {
                                            name: 'TypeScript',
                                            version: '5.2.2',
                                            purpose: 'Type Safety',
                                        },
                                        {
                                            name: 'Vite',
                                            version: '7.3.1',
                                            purpose: 'Build Tool',
                                        },
                                        {
                                            name: 'TanStack Query',
                                            version: '5.90.12',
                                            purpose: 'Server State',
                                        },
                                        {
                                            name: 'Zustand',
                                            version: '4.4.7',
                                            purpose: 'Client State',
                                        },
                                        {
                                            name: 'Axios',
                                            version: '1.13.2',
                                            purpose: 'HTTP Client',
                                        },
                                        {
                                            name: 'React Hook Form',
                                            version: '7.69.0',
                                            purpose: 'Forms',
                                        },
                                        {
                                            name: 'i18next',
                                            version: '25.7.3',
                                            purpose: 'i18n',
                                        },
                                        {
                                            name: 'Tailwind CSS',
                                            version: '3.3.5',
                                            purpose: 'Styling',
                                        },
                                    ].map((tech) => (
                                        <div
                                            key={tech.name}
                                            className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm"
                                        >
                                            <div className="font-semibold text-gray-900 dark:text-gray-100">
                                                {tech.name}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {tech.version}
                                            </div>
                                            <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                                {tech.purpose}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Accordion>

                    {/* API Endpoints */}
                    <Accordion
                        title="API Endpoints"
                        isOpen={expandedSections.has('api')}
                        onToggle={() => toggleSection('api')}
                        icon={Server}
                    >
                        <div className="space-y-6">
                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Base URL
                                </h5>
                                <CodeBlock
                                    code={`// Dynamically set from auth store
const baseURL = selectedEnvironment.apiUrl

// Example:
// Development: http://localhost:5000/api
// Production: https://api.example.com/api`}
                                    language="typescript"
                                />
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Master Data Endpoints
                                </h5>
                                <div className="space-y-3">
                                    {[
                                        {
                                            category: 'Countries',
                                            endpoints: [
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/countries',
                                                    desc: 'Get all countries',
                                                },
                                            ],
                                        },
                                        {
                                            category: 'Currencies',
                                            endpoints: [
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/currencies',
                                                    desc: 'Get all currencies',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/currencies',
                                                    desc: 'Create currency',
                                                },
                                                {
                                                    method: 'PUT',
                                                    path: '/reinsurance/currencies/:id',
                                                    desc: 'Update currency',
                                                },
                                                {
                                                    method: 'DELETE',
                                                    path: '/reinsurance/currencies/:id',
                                                    desc: 'Delete currency',
                                                },
                                            ],
                                        },
                                        {
                                            category: 'Reinsurers',
                                            endpoints: [
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/reinsurers',
                                                    desc: 'Get all reinsurers',
                                                },
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/reinsurers/:id',
                                                    desc: 'Get reinsurer by ID',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/reinsurers',
                                                    desc: 'Create reinsurer',
                                                },
                                                {
                                                    method: 'PUT',
                                                    path: '/reinsurance/reinsurers/:id',
                                                    desc: 'Update reinsurer',
                                                },
                                                {
                                                    method: 'DELETE',
                                                    path: '/reinsurance/reinsurers/:id',
                                                    desc: 'Delete reinsurer',
                                                },
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/reinsurers/:id/bank-accounts',
                                                    desc: 'Get bank accounts',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/reinsurers/:id/bank-accounts',
                                                    desc: 'Add bank account',
                                                },
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/reinsurers/:id/contacts',
                                                    desc: 'Get contacts',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/reinsurers/:id/contacts',
                                                    desc: 'Add contact',
                                                },
                                            ],
                                        },
                                        {
                                            category: 'Rating Agencies',
                                            endpoints: [
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/rating-agencies',
                                                    desc: 'Get all rating agencies',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/rating-agencies',
                                                    desc: 'Create rating agency',
                                                },
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/rating-agencies/:id/codes',
                                                    desc: 'Get rating codes',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/rating-agencies/:id/codes',
                                                    desc: 'Add rating code',
                                                },
                                            ],
                                        },
                                        {
                                            category: 'Reinsurer Ratings',
                                            endpoints: [
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/reinsurer-ratings',
                                                    desc: 'Get all reinsurer ratings',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/reinsurer-ratings',
                                                    desc: 'Create rating record',
                                                },
                                                {
                                                    method: 'PUT',
                                                    path: '/reinsurance/reinsurer-ratings/:id',
                                                    desc: 'Update rating record',
                                                },
                                                {
                                                    method: 'DELETE',
                                                    path: '/reinsurance/reinsurer-ratings/:id',
                                                    desc: 'Delete rating record',
                                                },
                                            ],
                                        },
                                        {
                                            category: 'FRN',
                                            endpoints: [
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/frn',
                                                    desc: 'Get all FRN records',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/frn',
                                                    desc: 'Create FRN',
                                                },
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/frn/:id/filings',
                                                    desc: 'Get filing details',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/frn/:id/filings',
                                                    desc: 'Add filing detail',
                                                },
                                            ],
                                        },
                                        {
                                            category: 'Brokers',
                                            endpoints: [
                                                {
                                                    method: 'GET',
                                                    path: '/reinsurance/brokers',
                                                    desc: 'Get all brokers',
                                                },
                                                {
                                                    method: 'POST',
                                                    path: '/reinsurance/brokers',
                                                    desc: 'Create broker',
                                                },
                                                {
                                                    method: 'PUT',
                                                    path: '/reinsurance/brokers/:id',
                                                    desc: 'Update broker',
                                                },
                                                {
                                                    method: 'DELETE',
                                                    path: '/reinsurance/brokers/:id',
                                                    desc: 'Delete broker',
                                                },
                                            ],
                                        },
                                    ].map((group) => (
                                        <div
                                            key={group.category}
                                            className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                                        >
                                            <h6 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                {group.category}
                                            </h6>
                                            <div className="space-y-2">
                                                {group.endpoints.map(
                                                    (endpoint, index) => (
                                                        <div
                                                            key={index}
                                                            className="flex items-start gap-3 text-sm"
                                                        >
                                                            <span
                                                                className={`px-2 py-0.5 rounded text-xs font-bold ${
                                                                    endpoint.method ===
                                                                    'GET'
                                                                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                                                        : endpoint.method ===
                                                                            'POST'
                                                                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                                                          : endpoint.method ===
                                                                              'PUT'
                                                                            ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                                                            : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                                                                }`}
                                                            >
                                                                {
                                                                    endpoint.method
                                                                }
                                                            </span>
                                                            <code className="text-gray-700 dark:text-gray-300 flex-1">
                                                                {endpoint.path}
                                                            </code>
                                                            <span className="text-gray-500 dark:text-gray-400">
                                                                {endpoint.desc}
                                                            </span>
                                                        </div>
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Request/Response Example
                                </h5>
                                <CodeBlock
                                    title="POST /reinsurance/reinsurers"
                                    code={`// Request
POST /api/reinsurance/reinsurers
Headers: {
  "Authorization": "Bearer <token>",
  "RegCode": "REG001",
  "Content-Type": "application/json"
}
Body: {
  "code": "REIN001",
  "name": "Sample Reinsurer",
  "reinsurerType": "IR",
  "countryCode": "IN",
  "currencyCode": "INR",
  "city": "Mumbai",
  "address": "123 Main St",
  "status": "active",
  "companycode": "COMP001"  // Auto-added by interceptor
}

// Response (201 Created)
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "code": "REIN001",
    "name": "Sample Reinsurer",
    "reinsurerType": "IR",
    "countryCode": "IN",
    "currencyCode": "INR",
    "city": "Mumbai",
    "address": "123 Main St",
    "status": "active",
    "createdAt": "2026-02-07T10:30:00Z",
    "updatedAt": "2026-02-07T10:30:00Z"
  },
  "message": "Reinsurer created successfully"
}`}
                                    language="json"
                                />
                            </div>
                        </div>
                    </Accordion>

                    {/* Data Model */}
                    <Accordion
                        title="Data Model"
                        isOpen={expandedSections.has('data-model')}
                        onToggle={() => toggleSection('data-model')}
                        icon={Database}
                    >
                        <div className="space-y-6">
                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Entity Relationships
                                </h5>
                                <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-lg border border-gray-200 dark:border-gray-700 overflow-x-auto">
                                    <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre">
                                        {`┌─────────────┐
│  Countries  │
└──────┬──────┘
       │ (1:N)
       │
┌──────▼──────────┐         ┌───────────────┐
│   Reinsurers    │◄────────┤ Reinsurer     │
│                 │  (1:N)  │ Ratings       │
├─────────────────┤         └───────┬───────┘
│ - Code          │                 │ (N:1)
│ - Name          │         ┌───────▼───────┐
│ - Type          │         │ Rating        │
│ - Country       │         │ Agencies      │
│ - Currency      │         ├───────────────┤
└────┬────────────┘         │ - Code        │
     │ (1:N)                │ - Name        │
     │                      │ - Country     │
┌────▼────────────┐         └───────┬───────┘
│ Bank Accounts   │                 │ (1:N)
│ Contacts        │         ┌───────▼───────┐
└─────────────────┘         │ Rating Codes  │
                            └───────────────┘

┌─────────────┐
│  Brokers    │
├─────────────┤
│ - Code      │
│ - Name      │
│ - Type      │
│ - License   │
└──────┬──────┘
       │ (1:N)
       │
┌──────▼──────────────┐
│ Bank Accounts       │
│ Contacts            │
└─────────────────────┘`}
                                    </pre>
                                </div>
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Type Definitions
                                </h5>
                                <CodeBlock
                                    title="Reinsurer Types"
                                    code={`// src/types/reinsurance/reinsurer.ts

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
}`}
                                    language="typescript"
                                />
                            </div>
                        </div>
                    </Accordion>

                    {/* Business Rules */}
                    <Accordion
                        title="Business Rules"
                        isOpen={expandedSections.has('business-rules')}
                        onToggle={() => toggleSection('business-rules')}
                        icon={Workflow}
                    >
                        <div className="space-y-6">
                            <div className="space-y-4">
                                {[
                                    {
                                        id: 'BR-01',
                                        title: 'Currency Deletion Constraint',
                                        rule: 'A currency cannot be deleted if it is referenced in any reinsurer, broker, or bank account record.',
                                        rationale:
                                            'Prevent data integrity issues.',
                                        implementation:
                                            'Check foreign key references before allowing deletion; display error message listing dependencies.',
                                    },
                                    {
                                        id: 'BR-02',
                                        title: 'Rating Code Cascading',
                                        rule: 'Rating codes are specific to rating agencies. Users must select Rating Agency before selecting Rating Code.',
                                        rationale:
                                            "Each agency has its own rating scale (e.g., S&P uses AAA, Moody's uses Aaa).",
                                        implementation:
                                            'Rating Code dropdown is disabled until Rating Agency is selected; dynamically populate codes based on agency.',
                                    },
                                    {
                                        id: 'BR-03',
                                        title: 'Unique Codes',
                                        rule: 'All master codes (Reinsurer Code, Broker Code, etc.) must be unique across the system.',
                                        rationale:
                                            'Codes are primary identifiers for data integrity.',
                                        implementation:
                                            'Database unique constraint; display error on duplicate entry.',
                                    },
                                    {
                                        id: 'BR-04',
                                        title: 'IRDAI Recognition for Security Deposit',
                                        rule: 'Security deposit calculation uses different formulas based on whether the rating agency is IRDAI recognised.',
                                        rationale:
                                            'Regulatory requirement as per IRDAI guidelines.',
                                        implementation:
                                            'Store "IRDAI Recognised" flag on Rating Agency; use in treaty calculations.',
                                    },
                                    {
                                        id: 'BR-05',
                                        title: 'Primary Contact Enforcement',
                                        rule: 'Each reinsurer/broker must have at least one primary contact.',
                                        rationale:
                                            "Ensure there's always a default contact for communications.",
                                        implementation:
                                            'If user unchecks "Is Primary" on the only primary contact, display error; require at least one primary.',
                                    },
                                ].map((rule) => (
                                    <div
                                        key={rule.id}
                                        className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                                    >
                                        <div className="flex items-start gap-3 mb-3">
                                            <span className="px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-bold rounded">
                                                {rule.id}
                                            </span>
                                            <h6 className="font-semibold text-gray-900 dark:text-gray-100">
                                                {rule.title}
                                            </h6>
                                        </div>
                                        <div className="space-y-2 text-sm">
                                            <div>
                                                <strong className="text-gray-700 dark:text-gray-300">
                                                    Rule:
                                                </strong>{' '}
                                                <span className="text-gray-600 dark:text-gray-400">
                                                    {rule.rule}
                                                </span>
                                            </div>
                                            <div>
                                                <strong className="text-gray-700 dark:text-gray-300">
                                                    Rationale:
                                                </strong>{' '}
                                                <span className="text-gray-600 dark:text-gray-400">
                                                    {rule.rationale}
                                                </span>
                                            </div>
                                            <div>
                                                <strong className="text-gray-700 dark:text-gray-300">
                                                    Implementation:
                                                </strong>{' '}
                                                <span className="text-gray-600 dark:text-gray-400">
                                                    {rule.implementation}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Accordion>

                    {/* Security & Access Control */}
                    <Accordion
                        title="Security & Access Control"
                        isOpen={expandedSections.has('security')}
                        onToggle={() => toggleSection('security')}
                        icon={Shield}
                    >
                        <div className="space-y-6">
                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Template-Based Access Control
                                </h5>
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                                    The system uses template-based access
                                    control defined in{' '}
                                    <code className="text-primary-600 bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded">
                                        src/constants/permissions.ts
                                    </code>
                                </p>
                                <CodeBlock
                                    title="Permission Constants"
                                    code={`// src/constants/permissions.ts

export const PERMISSIONS = {
  REINSURANCE: {
    MASTERS: {
      COUNTRIES: 'REINS_MASTERS_COUNTRIES',
      CURRENCIES: {
        VIEW: 'REINS_MASTERS_CURRENCIES_VIEW',
        CREATE: 'REINS_MASTERS_CURRENCIES_CREATE',
        EDIT: 'REINS_MASTERS_CURRENCIES_EDIT',
        DELETE: 'REINS_MASTERS_CURRENCIES_DELETE',
      },
      REINSURERS: {
        VIEW: 'REINS_MASTERS_REINSURERS_VIEW',
        CREATE: 'REINS_MASTERS_REINSURERS_CREATE',
        EDIT: 'REINS_MASTERS_REINSURERS_EDIT',
        DELETE: 'REINS_MASTERS_REINSURERS_DELETE',
      },
      // ... more permissions
    }
  }
}`}
                                    language="typescript"
                                />
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Usage Patterns
                                </h5>
                                <CodeBlock
                                    title="Using Permissions"
                                    code={`// 1. Route Level Protection
import { ProtectedRoute } from '@/components/ui/ProtectedRoute'
import { PERMISSIONS } from '@/constants/permissions'

<ProtectedRoute permission={PERMISSIONS.REINSURANCE.MASTERS.REINSURERS}>
  <Reinsurers />
</ProtectedRoute>

// 2. Component Level (Hook)
import { usePermission } from '@/hooks/usePermission'

const canEdit = usePermission(PERMISSIONS.REINSURANCE.MASTERS.REINSURERS.EDIT)

{canEdit && <Button onClick={handleEdit}>Edit</Button>}

// 3. Component Level (Wrapper)
import { AccessControl } from '@/components/ui/AccessControl'

<AccessControl accessId={PERMISSIONS.REINSURANCE.MASTERS.REINSURERS.DELETE}>
  <DeleteButton onClick={handleDelete} />
</AccessControl>

// 4. Multiple Permissions
const hasAccess = usePermission(
  [PERMISSIONS.REINSURANCE.MASTERS.REINSURERS.CREATE, PERMISSIONS.REINSURANCE.MASTERS.REINSURERS.EDIT],
  'any' // or 'all'
)`}
                                    language="typescript"
                                />
                            </div>
                        </div>
                    </Accordion>

                    {/* Integration Points */}
                    <Accordion
                        title="Integration Points"
                        isOpen={expandedSections.has('integration')}
                        onToggle={() => toggleSection('integration')}
                        icon={Link}
                    >
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[
                                    {
                                        title: 'Authentication Module',
                                        desc: 'All master pages use useAuthStore for authentication and environment selection',
                                        integration:
                                            'Auth token in all API requests; RegCode header and companycode added by interceptor',
                                    },
                                    {
                                        title: 'Product Master Module',
                                        desc: 'Products master is read-only; data sourced from Product Master module',
                                        integration:
                                            'Product RI Group Mapping reads product data; PML Configuration references products',
                                    },
                                    {
                                        title: 'Treaty Management Module',
                                        desc: 'Masters provide reference data for treaty creation and processing',
                                        integration:
                                            'Treaties reference Reinsurers, Brokers, RI Groups; Security deposit uses Ratings',
                                    },
                                    {
                                        title: 'Settlement Module',
                                        desc: 'Bank account information used for settlement processing',
                                        integration:
                                            'Settlement reads reinsurer/broker bank accounts; Multi-currency support',
                                    },
                                    {
                                        title: 'Reporting Module',
                                        desc: 'Master data used in all reinsurance reports',
                                        integration:
                                            'Reports filter by reinsurer, broker, product, LOB; Treaty reports show ratings',
                                    },
                                ].map((item) => (
                                    <div
                                        key={item.title}
                                        className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                                    >
                                        <h6 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                            {item.title}
                                        </h6>
                                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                                            {item.desc}
                                        </p>
                                        <div className="text-xs text-gray-500 dark:text-gray-500 bg-gray-50 dark:bg-gray-800/50 p-2 rounded">
                                            {item.integration}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Accordion>

                    {/* Performance Optimization */}
                    <Accordion
                        title="Performance Optimization"
                        isOpen={expandedSections.has('performance')}
                        onToggle={() => toggleSection('performance')}
                        icon={Zap}
                    >
                        <div className="space-y-6">
                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    1. Code Splitting
                                </h5>
                                <CodeBlock
                                    code={`// Lazy load route components
const Reinsurers = lazy(() => import('./pages/Masters/Reinsurers/Reinsurers'))

// Use Suspense for loading states
<Suspense fallback={<PageLoader />}>
  <Reinsurers />
</Suspense>`}
                                    language="typescript"
                                />
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    2. Memoization
                                </h5>
                                <CodeBlock
                                    code={`// Memoize expensive computations
const filteredData = useMemo(() => {
  return data.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  )
}, [data, search])

// Memoize callbacks
const handleClick = useCallback((id: string) => {
  console.log('Clicked:', id)
}, [])

// Memoize components
export const CurrencyCard = React.memo<ICurrencyCardProps>(({ currency }) => {
  return <div>{currency.name}</div>
})`}
                                    language="typescript"
                                />
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    3. Query Optimization
                                </h5>
                                <CodeBlock
                                    code={`// Stale time prevents unnecessary refetches
useQuery({
  queryKey: ['reinsurers'],
  queryFn: reinsurerService.getAll,
  staleTime: 5 * 60 * 1000 // 5 minutes
})

// Prefetch for better UX
const queryClient = useQueryClient()
queryClient.prefetchQuery({
  queryKey: ['reinsurer', id],
  queryFn: () => reinsurerService.getById(id)
})`}
                                    language="typescript"
                                />
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    4. Debouncing
                                </h5>
                                <CodeBlock
                                    code={`// Debounce search input
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

const [searchInput, setSearchInput] = useState('')
const debouncedSearch = useDebouncedValue(searchInput, 300)

useQuery({
  queryKey: ['reinsurers', debouncedSearch],
  queryFn: () => reinsurerService.getAll({ search: debouncedSearch })
})`}
                                    language="typescript"
                                />
                            </div>
                        </div>
                    </Accordion>

                    {/* Code Patterns */}
                    <Accordion
                        title="Code Patterns"
                        isOpen={expandedSections.has('code-patterns')}
                        onToggle={() => toggleSection('code-patterns')}
                        icon={Code}
                    >
                        <div className="space-y-6">
                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Custom Hook Pattern
                                </h5>
                                <CodeBlock
                                    title="useReinsurers.ts"
                                    code={`export const useReinsurers = () => {
  // 1. Local state
  const [filters, setFilters] = useState<IReinsurerFilters>({})
  const [pagination, setPagination] = useState({ page: 1, limit: 25 })

  // 2. Queries
  const { data: reinsurers, isLoading, error, refetch } = useQuery({
    queryKey: ['reinsurers', filters, pagination],
    queryFn: () => reinsurerService.getAll({ ...filters, ...pagination })
  })

  // 3. Mutations
  const { mutateAsync: addReinsurer } = useMutation({
    mutationFn: reinsurerService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reinsurers'] })
    }
  })

  // 4. Event handlers
  const handleAdd = async (data: IReinsurer) => {
    await addReinsurer(data)
  }

  // 5. Return interface
  return {
    reinsurers: reinsurers?.data || [],
    totalCount: reinsurers?.totalCount || 0,
    isLoading,
    error,
    filters,
    setFilters,
    pagination,
    setPagination,
    refetch,
    addReinsurer: handleAdd,
    // ... more methods
  }
}`}
                                    language="typescript"
                                />
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Service Layer Pattern
                                </h5>
                                <CodeBlock
                                    title="reinsurerService.ts"
                                    code={`import apiClient from '@/utils/apiClient'
import type { IReinsurer, IReinsurerFilters } from '@/types/reinsurance'

export const reinsurerService = {
  getAll: async (filters?: IReinsurerFilters): Promise<IReinsurer[]> => {
    const { data } = await apiClient.get('/reinsurance/reinsurers', {
      params: filters
    })
    return data
  },

  getById: async (id: string): Promise<IReinsurer> => {
    const { data } = await apiClient.get(\`/reinsurance/reinsurers/\${id}\`)
    return data
  },

  create: async (reinsurer: Omit<IReinsurer, 'id'>): Promise<IReinsurer> => {
    const { data } = await apiClient.post('/reinsurance/reinsurers', reinsurer)
    return data
  },

  update: async (id: string, reinsurer: Partial<IReinsurer>): Promise<IReinsurer> => {
    const { data } = await apiClient.put(\`/reinsurance/reinsurers/\${id}\`, reinsurer)
    return data
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(\`/reinsurance/reinsurers/\${id}\`)
  }
}`}
                                    language="typescript"
                                />
                            </div>

                            <div>
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                    Component Pattern
                                </h5>
                                <CodeBlock
                                    title="Reinsurers.tsx"
                                    code={`export const Reinsurers: React.FC = () => {
  const {
    reinsurers,
    isLoading,
    handleAdd,
    handleEdit,
    handleDelete,
    filters,
    setFilters,
    pagination
  } = useReinsurers()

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
  )
}`}
                                    language="typescript"
                                />
                            </div>
                        </div>
                    </Accordion>
                </div>
            </div>
        </div>
    )
}
