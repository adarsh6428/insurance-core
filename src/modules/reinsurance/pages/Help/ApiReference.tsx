/**
 * API Reference - Comprehensive API Documentation
 */
import { AlertCircle, Check, Key, Lock, Server } from 'lucide-react'
import type React from 'react'
import { RiPageHeader } from '../shared'
import { Accordion, CodeBlock, InfoBox } from './components'
import { useDocumentation } from './hooks/useDocumentation'

export const ApiReference: React.FC = () => {
  const { expandedSections, toggleSection, expandAll, collapseAll } = useDocumentation()

  
  return (
    <div className="h-full flex flex-col">
      <RiPageHeader
        title="API Reference"
        subtitle="Complete API documentation for Reinsurance Masters"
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

          {/* Authentication */}
          <Accordion
            title="Authentication"
            isOpen={expandedSections.has('authentication')}
            onToggle={() => toggleSection('authentication')}
            icon={Lock}
          >
            <div className="space-y-6">
              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Bearer Token Authentication</h5>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  All API requests require authentication using a Bearer token in the Authorization header.
                </p>
                <CodeBlock
                  title="Authorization Header"
                  code={`Authorization: Bearer <your_access_token>`}
                  language="http"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Obtaining Access Token</h5>
                <CodeBlock
                  title="POST /auth/login"
                  code={`// Request
POST /api/auth/login
Content-Type: application/json

{
  "username": "user@example.com",
  "password": "your_password"
}

// Response
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "refresh_token_here",
    "user": {
      "id": "user_id",
      "name": "John Doe",
      "email": "user@example.com",
      "roles": ["REINSURANCE_MANAGER"]
    }
  },
  "expiresIn": 3600
}`}
                  language="json"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Token Refresh</h5>
                <CodeBlock
                  title="POST /auth/refresh"
                  code={`// Request
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "your_refresh_token"
}

// Response
{
  "success": true,
  "data": {
    "token": "new_access_token",
    "refreshToken": "new_refresh_token"
  },
  "expiresIn": 3600
}`}
                  language="json"
                />
              </div>

              <InfoBox type="warning" title="Token Security">
                • Store tokens securely (use secure storage mechanisms)<br />
                • Never expose tokens in URLs or logs<br />
                • Tokens expire after 1 hour; implement refresh logic<br />
                • Implement automatic logout on 401 Unauthorized responses
              </InfoBox>
            </div>
          </Accordion>

          {/* Base URL & Environments */}
          <Accordion
            title="Base URL & Environments"
            isOpen={expandedSections.has('base-url')}
            onToggle={() => toggleSection('base-url')}
            icon={Server}
          >
            <div className="space-y-6">
              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Environment URLs</h5>
                <div className="space-y-3">
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold rounded">
                        DEVELOPMENT
                      </span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Local Development</span>
                    </div>
                    <code className="text-sm text-gray-700 dark:text-gray-300">http://localhost:5000/api</code>
                  </div>

                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs font-bold rounded">
                        STAGING
                      </span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Staging Environment</span>
                    </div>
                    <code className="text-sm text-gray-700 dark:text-gray-300">https://staging-api.example.com/api</code>
                  </div>

                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-bold rounded">
                        PRODUCTION
                      </span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Production Environment</span>
                    </div>
                    <code className="text-sm text-gray-700 dark:text-gray-300">https://api.example.com/api</code>
                  </div>
                </div>
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Dynamic Base URL Configuration</h5>
                <CodeBlock
                  code={`// The base URL is dynamically set from the auth store
import { useAuthStore } from '@/store/authStore'

const { selectedEnvironment } = useAuthStore()
const baseURL = selectedEnvironment.apiUrl

// API Client automatically uses the selected environment
apiClient.defaults.baseURL = baseURL`}
                  language="typescript"
                />
              </div>
            </div>
          </Accordion>

          {/* Request Format */}
          <Accordion
            title="Request Format"
            isOpen={expandedSections.has('request-format')}
            onToggle={() => toggleSection('request-format')}
            icon={Key}
          >
            <div className="space-y-6">
              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Required Headers</h5>
                <CodeBlock
                  code={`Content-Type: application/json
Authorization: Bearer <your_access_token>
RegCode: <registration_code>  // Company registration code`}
                  language="http"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Request Body Format</h5>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  For POST, PUT, and PATCH requests, the API expects JSON format:
                </p>
                <CodeBlock
                  title="Example POST Request"
                  code={`POST /api/reinsurance/reinsurers
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
RegCode: REG001

{
  "code": "REIN001",
  "name": "Sample Reinsurer Ltd",
  "reinsurerType": "IR",
  "countryCode": "IN",
  "currencyCode": "INR",
  "city": "Mumbai",
  "address": "123 Marine Drive, Mumbai 400001",
  "status": "active",
  "companycode": "COMP001"  // Auto-added by API client interceptor
}`}
                  language="http"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Query Parameters</h5>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  For GET requests with filters:
                </p>
                <CodeBlock
                  title="Example GET Request with Filters"
                  code={`GET /api/reinsurance/reinsurers?status=active&reinsurerType=IR&search=Mumbai&page=1&limit=25
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
RegCode: REG001`}
                  language="http"
                />
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { param: 'status', type: 'string', desc: 'Filter by status: active, inactive, all' },
                    { param: 'reinsurerType', type: 'string', desc: 'Filter by type: IR, FRB, IIO, CBR, LLO, NLO' },
                    { param: 'search', type: 'string', desc: 'Search by code or name' },
                    { param: 'page', type: 'number', desc: 'Page number (default: 1)' },
                    { param: 'limit', type: 'number', desc: 'Items per page (default: 25)' },
                    { param: 'sortBy', type: 'string', desc: 'Sort field (e.g., name, code)' },
                    { param: 'sortOrder', type: 'string', desc: 'Sort order: asc, desc' },
                  ].map((item) => (
                    <div
                      key={item.param}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <code className="text-primary-600 dark:text-primary-400 font-semibold">{item.param}</code>
                        <span className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">
                          {item.type}
                        </span>
                      </div>
                      <div className="text-gray-600 dark:text-gray-400 text-xs">{item.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Automatic Field Injection</h5>
                <InfoBox type="info" title="API Client Interceptor">
                  The API client automatically injects the following:<br />
                  • <strong>RegCode</strong> header from selected environment<br />
                  • <strong>companycode</strong> field in POST/PUT/PATCH request bodies<br />
                  • <strong>Authorization</strong> header from auth store
                </InfoBox>
              </div>
            </div>
          </Accordion>

          {/* Response Format */}
          <Accordion
            title="Response Format"
            isOpen={expandedSections.has('response-format')}
            onToggle={() => toggleSection('response-format')}
            icon={Check}
          >
            <div className="space-y-6">
              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Success Response</h5>
                <CodeBlock
                  title="200 OK / 201 Created"
                  code={`{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "code": "REIN001",
    "name": "Sample Reinsurer Ltd",
    "reinsurerType": "IR",
    "countryCode": "IN",
    "currencyCode": "INR",
    "city": "Mumbai",
    "address": "123 Marine Drive, Mumbai 400001",
    "status": "active",
    "createdAt": "2026-02-07T10:30:00Z",
    "updatedAt": "2026-02-07T10:30:00Z"
  },
  "message": "Reinsurer created successfully",
  "timestamp": "2026-02-07T10:30:00Z"
}`}
                  language="json"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">List Response (with Pagination)</h5>
                <CodeBlock
                  title="200 OK"
                  code={`{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "code": "REIN001",
      "name": "Sample Reinsurer Ltd",
      "reinsurerType": "IR",
      "status": "active"
      // ... more fields
    },
    // ... more records
  ],
  "pagination": {
    "page": 1,
    "limit": 25,
    "totalPages": 4,
    "totalCount": 87
  },
  "timestamp": "2026-02-07T10:30:00Z"
}`}
                  language="json"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Delete Response</h5>
                <CodeBlock
                  title="200 OK / 204 No Content"
                  code={`{
  "success": true,
  "message": "Reinsurer deleted successfully",
  "timestamp": "2026-02-07T10:30:00Z"
}`}
                  language="json"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">HTTP Status Codes</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { code: '200', status: 'OK', desc: 'Successful GET, PUT, PATCH, DELETE' },
                    { code: '201', status: 'Created', desc: 'Successful POST (resource created)' },
                    { code: '204', status: 'No Content', desc: 'Successful DELETE (no content returned)' },
                    { code: '400', status: 'Bad Request', desc: 'Invalid request data' },
                    { code: '401', status: 'Unauthorized', desc: 'Missing or invalid authentication' },
                    { code: '403', status: 'Forbidden', desc: 'Insufficient permissions' },
                    { code: '404', status: 'Not Found', desc: 'Resource not found' },
                    { code: '409', status: 'Conflict', desc: 'Duplicate key or constraint violation' },
                    { code: '422', status: 'Unprocessable Entity', desc: 'Validation errors' },
                    { code: '500', status: 'Internal Server Error', desc: 'Server-side error' },
                  ].map((item) => (
                    <div
                      key={item.code}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold ${
                            item.code.startsWith('2')
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                              : item.code.startsWith('4')
                                ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          }`}
                        >
                          {item.code}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-gray-100">{item.status}</span>
                      </div>
                      <div className="text-gray-600 dark:text-gray-400 text-xs">{item.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Accordion>

          {/* Error Codes */}
          <Accordion
            title="Error Codes"
            isOpen={expandedSections.has('error-codes')}
            onToggle={() => toggleSection('error-codes')}
            icon={AlertCircle}
          >
            <div className="space-y-6">
              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Error Response Format</h5>
                <CodeBlock
                  title="Error Response"
                  code={`{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "code",
        "message": "Reinsurer code already exists"
      },
      {
        "field": "name",
        "message": "Name is required"
      }
    ]
  },
  "timestamp": "2026-02-07T10:30:00Z"
}`}
                  language="json"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Error Codes Reference</h5>
                <div className="space-y-3">
                  {[
                    {
                      code: 'VALIDATION_ERROR',
                      status: '400/422',
                      desc: 'Input validation failed',
                      example: 'Required field missing, invalid format',
                    },
                    {
                      code: 'UNAUTHORIZED',
                      status: '401',
                      desc: 'Authentication failed or token expired',
                      example: 'Invalid token, expired token',
                    },
                    {
                      code: 'FORBIDDEN',
                      status: '403',
                      desc: 'Insufficient permissions',
                      example: 'User lacks permission to perform action',
                    },
                    {
                      code: 'NOT_FOUND',
                      status: '404',
                      desc: 'Resource not found',
                      example: 'Reinsurer with ID not found',
                    },
                    {
                      code: 'DUPLICATE_KEY',
                      status: '409',
                      desc: 'Unique constraint violation',
                      example: 'Reinsurer code already exists',
                    },
                    {
                      code: 'FOREIGN_KEY_CONSTRAINT',
                      status: '409',
                      desc: 'Cannot delete due to references',
                      example: 'Currency is used by reinsurers',
                    },
                    {
                      code: 'BUSINESS_RULE_VIOLATION',
                      status: '422',
                      desc: 'Business rule violated',
                      example: 'Rating agency must be selected before rating code',
                    },
                    {
                      code: 'INTERNAL_ERROR',
                      status: '500',
                      desc: 'Unexpected server error',
                      example: 'Database connection failed',
                    },
                  ].map((error) => (
                    <div
                      key={error.code}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <code className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs font-bold rounded">
                          {error.code}
                        </code>
                        <span className="px-2 py-0.5 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">
                          HTTP {error.status}
                        </span>
                      </div>
                      <div className="text-sm text-gray-900 dark:text-gray-100 mb-1 font-medium">{error.desc}</div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Example: {error.example}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Error Handling Best Practices</h5>
                <CodeBlock
                  title="Client-Side Error Handling"
                  code={`try {
  const reinsurer = await reinsurerService.create(data)
  toast.success('Reinsurer created successfully')
  return reinsurer
} catch (error) {
  if (error.response) {
    const { status, data } = error.response

    switch (status) {
      case 400:
      case 422:
        // Validation errors - show field-level errors
        if (data.error?.details) {
          data.error.details.forEach((detail) => {
            setFieldError(detail.field, detail.message)
          })
        }
        toast.error(data.error?.message || 'Validation failed')
        break

      case 401:
        // Unauthorized - redirect to login
        logout()
        navigate('/login')
        toast.error('Session expired. Please login again.')
        break

      case 403:
        // Forbidden - show permission error
        toast.error('You do not have permission to perform this action')
        break

      case 404:
        // Not found
        toast.error('Resource not found')
        break

      case 409:
        // Conflict - duplicate key or constraint violation
        toast.error(data.error?.message || 'A conflict occurred')
        break

      case 500:
      default:
        // Server error
        toast.error('An unexpected error occurred. Please try again.')
        break
    }
  } else if (error.request) {
    // Network error
    toast.error('Network error. Please check your connection.')
  } else {
    // Other errors
    toast.error('An error occurred. Please try again.')
  }

  throw error
}`}
                  language="typescript"
                />
              </div>
            </div>
          </Accordion>

          {/* Master Data Endpoints */}
          <Accordion
            title="Master Data Endpoints"
            isOpen={expandedSections.has('endpoints')}
            onToggle={() => toggleSection('endpoints')}
            icon={Server}
          >
            <div className="space-y-6">
              {/* Countries */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">Countries</span>
                </h5>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 text-xs font-bold rounded">
                        GET
                      </span>
                      <code className="text-sm text-gray-700 dark:text-gray-300">/reinsurance/countries</code>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-12">Get all countries (read-only)</p>
                  </div>
                </div>
              </div>

              {/* Currencies */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">Currencies</span>
                </h5>
                <div className="space-y-4">
                  {[
                    { method: 'GET', path: '/reinsurance/currencies', desc: 'Get all currencies' },
                    { method: 'POST', path: '/reinsurance/currencies', desc: 'Create new currency' },
                    { method: 'PUT', path: '/reinsurance/currencies/:id', desc: 'Update currency' },
                    { method: 'DELETE', path: '/reinsurance/currencies/:id', desc: 'Delete currency' },
                  ].map((endpoint, index) => (
                    <div key={index}>
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className={`px-2 py-0.5 text-xs font-bold rounded ${
                            endpoint.method === 'GET'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                              : endpoint.method === 'POST'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                : endpoint.method === 'PUT'
                                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          }`}
                        >
                          {endpoint.method}
                        </span>
                        <code className="text-sm text-gray-700 dark:text-gray-300">{endpoint.path}</code>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 ml-12">{endpoint.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reinsurers */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">Reinsurers</span>
                </h5>
                <div className="space-y-4">
                  {[
                    { method: 'GET', path: '/reinsurance/reinsurers', desc: 'Get all reinsurers (with filters)' },
                    { method: 'GET', path: '/reinsurance/reinsurers/:id', desc: 'Get reinsurer by ID' },
                    { method: 'POST', path: '/reinsurance/reinsurers', desc: 'Create new reinsurer' },
                    { method: 'PUT', path: '/reinsurance/reinsurers/:id', desc: 'Update reinsurer' },
                    { method: 'DELETE', path: '/reinsurance/reinsurers/:id', desc: 'Delete reinsurer' },
                    { method: 'GET', path: '/reinsurance/reinsurers/:id/bank-accounts', desc: 'Get bank accounts' },
                    { method: 'POST', path: '/reinsurance/reinsurers/:id/bank-accounts', desc: 'Add bank account' },
                    { method: 'PUT', path: '/reinsurance/reinsurers/:id/bank-accounts/:accountId', desc: 'Update bank account' },
                    { method: 'DELETE', path: '/reinsurance/reinsurers/:id/bank-accounts/:accountId', desc: 'Delete bank account' },
                    { method: 'GET', path: '/reinsurance/reinsurers/:id/contacts', desc: 'Get contacts' },
                    { method: 'POST', path: '/reinsurance/reinsurers/:id/contacts', desc: 'Add contact' },
                    { method: 'PUT', path: '/reinsurance/reinsurers/:id/contacts/:contactId', desc: 'Update contact' },
                    { method: 'DELETE', path: '/reinsurance/reinsurers/:id/contacts/:contactId', desc: 'Delete contact' },
                  ].map((endpoint, index) => (
                    <div key={index}>
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className={`px-2 py-0.5 text-xs font-bold rounded ${
                            endpoint.method === 'GET'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                              : endpoint.method === 'POST'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                : endpoint.method === 'PUT'
                                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          }`}
                        >
                          {endpoint.method}
                        </span>
                        <code className="text-sm text-gray-700 dark:text-gray-300">{endpoint.path}</code>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 ml-12">{endpoint.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rating Agencies */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">Rating Agencies</span>
                </h5>
                <div className="space-y-4">
                  {[
                    { method: 'GET', path: '/reinsurance/rating-agencies', desc: 'Get all rating agencies' },
                    { method: 'POST', path: '/reinsurance/rating-agencies', desc: 'Create rating agency' },
                    { method: 'PUT', path: '/reinsurance/rating-agencies/:id', desc: 'Update rating agency' },
                    { method: 'DELETE', path: '/reinsurance/rating-agencies/:id', desc: 'Delete rating agency' },
                    { method: 'GET', path: '/reinsurance/rating-agencies/:id/codes', desc: 'Get rating codes for agency' },
                    { method: 'POST', path: '/reinsurance/rating-agencies/:id/codes', desc: 'Add rating code' },
                    { method: 'PUT', path: '/reinsurance/rating-agencies/:id/codes/:codeId', desc: 'Update rating code' },
                    { method: 'DELETE', path: '/reinsurance/rating-agencies/:id/codes/:codeId', desc: 'Delete rating code' },
                  ].map((endpoint, index) => (
                    <div key={index}>
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className={`px-2 py-0.5 text-xs font-bold rounded ${
                            endpoint.method === 'GET'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                              : endpoint.method === 'POST'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                : endpoint.method === 'PUT'
                                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          }`}
                        >
                          {endpoint.method}
                        </span>
                        <code className="text-sm text-gray-700 dark:text-gray-300">{endpoint.path}</code>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 ml-12">{endpoint.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reinsurer Ratings */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">Reinsurer Ratings</span>
                </h5>
                <div className="space-y-4">
                  {[
                    { method: 'GET', path: '/reinsurance/reinsurer-ratings', desc: 'Get all reinsurer ratings' },
                    { method: 'POST', path: '/reinsurance/reinsurer-ratings', desc: 'Create rating record' },
                    { method: 'PUT', path: '/reinsurance/reinsurer-ratings/:id', desc: 'Update rating record' },
                    { method: 'DELETE', path: '/reinsurance/reinsurer-ratings/:id', desc: 'Delete rating record' },
                  ].map((endpoint, index) => (
                    <div key={index}>
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className={`px-2 py-0.5 text-xs font-bold rounded ${
                            endpoint.method === 'GET'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                              : endpoint.method === 'POST'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                : endpoint.method === 'PUT'
                                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          }`}
                        >
                          {endpoint.method}
                        </span>
                        <code className="text-sm text-gray-700 dark:text-gray-300">{endpoint.path}</code>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 ml-12">{endpoint.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* FRN */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">FRN (Filing Reference Number)</span>
                </h5>
                <div className="space-y-4">
                  {[
                    { method: 'GET', path: '/reinsurance/frn', desc: 'Get all FRN records' },
                    { method: 'POST', path: '/reinsurance/frn', desc: 'Create FRN record' },
                    { method: 'PUT', path: '/reinsurance/frn/:id', desc: 'Update FRN record' },
                    { method: 'DELETE', path: '/reinsurance/frn/:id', desc: 'Delete FRN record' },
                    { method: 'GET', path: '/reinsurance/frn/:id/filings', desc: 'Get filing details' },
                    { method: 'POST', path: '/reinsurance/frn/:id/filings', desc: 'Add filing detail' },
                    { method: 'PUT', path: '/reinsurance/frn/:id/filings/:filingId', desc: 'Update filing detail' },
                    { method: 'DELETE', path: '/reinsurance/frn/:id/filings/:filingId', desc: 'Delete filing detail' },
                  ].map((endpoint, index) => (
                    <div key={index}>
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className={`px-2 py-0.5 text-xs font-bold rounded ${
                            endpoint.method === 'GET'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                              : endpoint.method === 'POST'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                : endpoint.method === 'PUT'
                                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          }`}
                        >
                          {endpoint.method}
                        </span>
                        <code className="text-sm text-gray-700 dark:text-gray-300">{endpoint.path}</code>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 ml-12">{endpoint.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Brokers */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">Brokers</span>
                </h5>
                <div className="space-y-4">
                  {[
                    { method: 'GET', path: '/reinsurance/brokers', desc: 'Get all brokers (with filters)' },
                    { method: 'GET', path: '/reinsurance/brokers/:id', desc: 'Get broker by ID' },
                    { method: 'POST', path: '/reinsurance/brokers', desc: 'Create new broker' },
                    { method: 'PUT', path: '/reinsurance/brokers/:id', desc: 'Update broker' },
                    { method: 'DELETE', path: '/reinsurance/brokers/:id', desc: 'Delete broker' },
                    { method: 'GET', path: '/reinsurance/brokers/:id/bank-accounts', desc: 'Get bank accounts' },
                    { method: 'POST', path: '/reinsurance/brokers/:id/bank-accounts', desc: 'Add bank account' },
                    { method: 'GET', path: '/reinsurance/brokers/:id/contacts', desc: 'Get contacts' },
                    { method: 'POST', path: '/reinsurance/brokers/:id/contacts', desc: 'Add contact' },
                  ].map((endpoint, index) => (
                    <div key={index}>
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className={`px-2 py-0.5 text-xs font-bold rounded ${
                            endpoint.method === 'GET'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                              : endpoint.method === 'POST'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                : endpoint.method === 'PUT'
                                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                          }`}
                        >
                          {endpoint.method}
                        </span>
                        <code className="text-sm text-gray-700 dark:text-gray-300">{endpoint.path}</code>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 ml-12">{endpoint.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Accordion>
        </div>
      </div>
    </div>
  )
}
