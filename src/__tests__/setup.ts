import '@testing-library/jest-dom'
import { vi } from 'vitest'

// =============================================
// BROWSER API MOCKS
// =============================================

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
    })),
})

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
}))

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
}))

// Mock scrollTo
window.scrollTo = vi.fn()

// Mock scrollIntoView
Element.prototype.scrollIntoView = vi.fn()

// Mock getBoundingClientRect
Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue({
    width: 100,
    height: 100,
    top: 0,
    left: 0,
    bottom: 100,
    right: 100,
    x: 0,
    y: 0,
    toJSON: () => {},
})

// =============================================
// WEB CRYPTO API MOCK
// =============================================

const mockCryptoKey = {
    algorithm: { name: 'AES-GCM', length: 256 },
    extractable: false,
    type: 'secret',
    usages: ['encrypt', 'decrypt'],
} as CryptoKey

const mockSubtle = {
    encrypt: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
    decrypt: vi.fn().mockImplementation(async (_algorithm, _key, data) => {
        // Return a mock decrypted value
        const encoder = new TextEncoder()
        return encoder.encode('MOCK_DECRYPTED_VALUE').buffer
    }),
    importKey: vi.fn().mockResolvedValue(mockCryptoKey),
    exportKey: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
    generateKey: vi.fn().mockResolvedValue(mockCryptoKey),
    deriveKey: vi.fn().mockResolvedValue(mockCryptoKey),
    deriveBits: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
    digest: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
    sign: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
    verify: vi.fn().mockResolvedValue(true),
    wrapKey: vi.fn().mockResolvedValue(new ArrayBuffer(32)),
    unwrapKey: vi.fn().mockResolvedValue(mockCryptoKey),
}

Object.defineProperty(global, 'crypto', {
    value: {
        subtle: mockSubtle,
        getRandomValues: vi.fn().mockImplementation((array: Uint8Array) => {
            for (let i = 0; i < array.length; i++) {
                array[i] = Math.floor(Math.random() * 256)
            }
            return array
        }),
        randomUUID: vi
            .fn()
            .mockReturnValue('12345678-1234-1234-1234-123456789abc'),
    },
    writable: true,
})

// =============================================
// REACT ROUTER HELPERS (not mocks - tests use BrowserRouter)
// =============================================

// These are exported for tests that need to access mock functions
export const mockNavigate = vi.fn()
export const mockLocation = {
    pathname: '/',
    search: '',
    hash: '',
    state: null,
    key: 'default',
}

// =============================================
// I18N MOCK
// =============================================

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string) => fallback || key,
        i18n: {
            language: 'en',
            changeLanguage: vi.fn().mockResolvedValue(undefined),
            exists: vi.fn().mockReturnValue(true),
        },
    }),
    Trans: ({ children }: { children: React.ReactNode }) => children,
    initReactI18next: {
        type: '3rdParty',
        init: vi.fn(),
    },
}))

// =============================================
// ZUSTAND STORE MOCKS
// =============================================

// Mock auth store
vi.mock('@/store/authStore', () => ({
    useAuthStore: vi.fn().mockImplementation((selector) => {
        const state = {
            user: {
                userId: 'TEST001',
                userName: 'Test User',
                email: 'test@example.com',
                role: 'AGENT',
            },
            isAuthenticated: true,
            selectedConfig: {
                regcode: 'LIBERTY',
                companycode: 'LIBERTYGEN',
            },
            selectedEnvironment: {
                id: 'dev',
                name: 'Development',
                apiUrl: 'http://localhost:3000',
            },
            login: vi.fn(),
            logout: vi.fn(),
            setSelectedConfig: vi.fn(),
            setSelectedEnvironment: vi.fn(),
        }
        return selector ? selector(state) : state
    }),
}))

// Mock theme store
vi.mock('@/store/themeStore', () => ({
    useThemeStore: vi.fn().mockImplementation((selector) => {
        const state = {
            theme: 'light',
            setTheme: vi.fn(),
            toggleTheme: vi.fn(),
        }
        return selector ? selector(state) : state
    }),
}))

// Mock UI store
vi.mock('@/store/uiStore', () => ({
    useUIStore: vi.fn().mockImplementation((selector) => {
        const state = {
            sidebarCollapsed: false,
            setSidebarCollapsed: vi.fn(),
            toggleSidebar: vi.fn(),
        }
        return selector ? selector(state) : state
    }),
}))

// Mock module store
vi.mock('@/store/moduleStore', () => ({
    useModuleStore: vi.fn().mockImplementation((selector) => {
        const state = {
            selectedModule: 'newbusiness',
            setSelectedModule: vi.fn(),
            clearSelectedModule: vi.fn(),
        }
        return selector ? selector(state) : state
    }),
}))

// Mock access control store
vi.mock('@/store/accessControlStore', () => ({
    useAccessControlStore: vi.fn().mockImplementation((selector) => {
        const state = {
            permissions: [],
            hasPermission: vi.fn().mockReturnValue(true),
            loadPermissions: vi.fn(),
        }
        return selector ? selector(state) : state
    }),
}))

// Mock GHI store
vi.mock('@modules/product/pages/GHI/store/ghiStore', () => ({
    useGHIStore: vi.fn().mockImplementation((selector) => {
        const state = {
            corporateData: null,
            setCorporateData: vi.fn(),
            clearCorporateData: vi.fn(),
        }
        return selector ? selector(state) : state
    }),
}))

// =============================================
// API CLIENT MOCK
// =============================================

vi.mock('@/utils/apiClient', () => ({
    default: {
        get: vi.fn().mockResolvedValue({ data: {} }),
        post: vi.fn().mockResolvedValue({ data: {} }),
        put: vi.fn().mockResolvedValue({ data: {} }),
        patch: vi.fn().mockResolvedValue({ data: {} }),
        delete: vi.fn().mockResolvedValue({ data: {} }),
    },
    getSelectedConfig: vi.fn().mockReturnValue({
        regcode: 'LIBERTY',
        companycode: 'LIBERTYGEN',
    }),
}))

// =============================================
// STORAGE MOCK
// =============================================

const mockStorage: Record<string, unknown> = {
    accesstoken: 'mock-access-token',
    refreshtoken: 'mock-refresh-token',
}

vi.mock('@/hooks/useStorage', () => ({
    storage: {
        getData: vi.fn().mockImplementation((key: string) => mockStorage[key]),
        setData: vi.fn().mockImplementation((key: string, value: unknown) => {
            mockStorage[key] = value
        }),
        removeData: vi.fn().mockImplementation((key: string) => {
            delete mockStorage[key]
        }),
    },
    useStorage: () => ({
        getData: vi.fn().mockImplementation((key: string) => mockStorage[key]),
        setData: vi.fn(),
        removeData: vi.fn(),
    }),
}))

// =============================================
// ENCRYPTION MOCK
// =============================================

vi.mock('@/utils/encryption', () => ({
    encrypt: vi.fn().mockResolvedValue('encrypted_mock_value'),
    decrypt: vi.fn().mockResolvedValue('decrypted_mock_value'),
    encryptId: vi.fn().mockResolvedValue('encrypted_id_mock'),
    decryptId: vi.fn().mockResolvedValue('MOCK_ID_001'),
}))

// Mock useSecureUrl hook
vi.mock('@/hooks/useSecureUrl', () => ({
    useSecureNavigate: () => ({
        navigateSecure: vi.fn(),
        navigateSecureReplace: vi.fn(),
    }),
    useDecryptedParam: () => ({
        id: 'MOCK_ID_001',
        isLoading: false,
        error: null,
    }),
    encryptForUrl: vi.fn().mockResolvedValue('encrypted_url_param'),
    decryptFromUrl: vi.fn().mockResolvedValue('decrypted_url_param'),
}))

// Mock useQuoteRouteParams hook
vi.mock('@/hooks/useQuoteRouteParams', () => ({
    useQuoteRouteParams: () => ({
        lob: 'ENGR',
        sublob: 'CAR',
        productId: '1',
        productIdNum: 1,
        productName: 'Test Product',
        lobName: 'Engineering',
        encodedProductId: 'encoded_123',
        isLoading: false,
    }),
}))

// =============================================
// QUERY CLIENT MOCK
// =============================================

vi.mock('@/lib/queryClient', () => {
    // Create a comprehensive queryKeys mock that matches the real structure
    const createKeyFactory = (base: string[]) => ({
        all: base,
        lists: () => [...base, 'list'],
        list: (filters?: unknown) => [...base, 'list', filters],
        details: () => [...base, 'detail'],
        detail: (id: string) => [...base, 'detail', id],
    })

    return {
        queryClient: {
            invalidateQueries: vi.fn(),
            resetQueries: vi.fn(),
            clear: vi.fn(),
            getQueryData: vi.fn(),
            setQueryData: vi.fn(),
        },
        queryKeys: {
            // Top-level factory functions
            masterKeywords: (keywords: string[]) => [
                'masterKeywords',
                ...keywords,
            ],

            // Nested factories
            auth: {
                all: ['auth'],
                user: () => ['auth', 'user'],
            },
            termsAndConditions: {
                all: ['termsAndConditions'],
                list: (params: unknown) => [
                    'termsAndConditions',
                    'list',
                    params,
                ],
                additional: (params: unknown) => [
                    'termsAndConditions',
                    'additional',
                    params,
                ],
            },
            productConfig: {
                all: ['productConfig'],
                detail: (productId: number, lob: string, sublob: string) => [
                    'productConfig',
                    'detail',
                    productId,
                    lob,
                    sublob,
                ],
            },
            applications: createKeyFactory(['applications']),
            lobs: {
                all: ['lobs'],
                list: (isfilterbybaseinput: boolean) => [
                    'lobs',
                    'list',
                    isfilterbybaseinput,
                ],
            },
            sublobs: {
                all: ['sublobs'],
                list: (prodtype?: string) => ['sublobs', 'list', prodtype],
            },
            products: {
                all: ['products'],
                list: (lobCode?: string, prodtype?: string) => [
                    'products',
                    'list',
                    lobCode,
                    prodtype,
                ],
            },
            stpRules: {
                all: ['stpRules'],
                list: (params: unknown) => ['stpRules', 'list', params],
            },
            comments: {
                all: ['comments'],
                byReference: (referenceId: string) => ['comments', referenceId],
            },
            documents: {
                all: ['documents'],
                byReference: (referenceId: string) => [
                    'documents',
                    referenceId,
                ],
            },
            docMaster: {
                all: ['docMaster'],
                config: (params: unknown) => ['docMaster', 'config', params],
            },
            quotations: createKeyFactory(['quotations']),
            receipts: createKeyFactory(['receipts']),
            cashDeposits: createKeyFactory(['cashDeposits']),
            bankGuarantees: createKeyFactory(['bankGuarantees']),
            creditLines: createKeyFactory(['creditLines']),
            paymentBatches: createKeyFactory(['paymentBatches']),
            customers: {
                ...createKeyFactory(['customers']),
                search: (query: string) => ['customers', 'search', query],
            },
            workspace: {
                all: ['workspace'],
                list: (tab: string, filters: unknown) => [
                    'workspace',
                    'list',
                    tab,
                    filters,
                ],
            },
            serviceRequests: {
                ...createKeyFactory(['serviceRequests']),
                pool: (filters: unknown) => [
                    'serviceRequests',
                    'pool',
                    filters,
                ],
                myQueue: (userId: string, filters: unknown) => [
                    'serviceRequests',
                    'myQueue',
                    userId,
                    filters,
                ],
            },
            payouts: {
                ...createKeyFactory(['payouts']),
                pool: (filters: unknown) => ['payouts', 'pool', filters],
                myQueue: (userId: string, filters: unknown) => [
                    'payouts',
                    'myQueue',
                    userId,
                    filters,
                ],
            },
            stampDuty: createKeyFactory(['stampDuty']),
            claims: {
                ...createKeyFactory(['claims']),
                pool: (filters: unknown) => ['claims', 'pool', filters],
                myQueue: (userId: string, filters: unknown) => [
                    'claims',
                    'myQueue',
                    userId,
                    filters,
                ],
                surveys: (claimId: string) => ['claims', 'surveys', claimId],
                reserves: (claimId: string) => ['claims', 'reserves', claimId],
                settlements: (claimId: string) => [
                    'claims',
                    'settlements',
                    claimId,
                ],
                notes: (claimId: string) => ['claims', 'notes', claimId],
                approvals: (claimId: string) => [
                    'claims',
                    'approvals',
                    claimId,
                ],
            },
            policies: {
                ...createKeyFactory(['policies']),
                documents: (policyId: string) => [
                    'policies',
                    'documents',
                    policyId,
                ],
                endorsements: (policyId: string) => [
                    'policies',
                    'endorsements',
                    policyId,
                ],
                claims: (policyId: string) => ['policies', 'claims', policyId],
                premiumSchedule: (policyId: string) => [
                    'policies',
                    'premiumSchedule',
                    policyId,
                ],
            },
            accountingConfig: {
                all: ['accountingConfig'],
                housebanks: () => ['accountingConfig', 'housebanks'],
                transactionMasters: () => [
                    'accountingConfig',
                    'transactionMasters',
                ],
                ledgers: () => ['accountingConfig', 'ledgers'],
                groups: () => ['accountingConfig', 'groups'],
                transactionMappings: (groupCode?: string) => [
                    'accountingConfig',
                    'transactionMappings',
                    groupCode,
                ],
                ruleMasters: () => ['accountingConfig', 'ruleMasters'],
                ruleEntries: (acccode?: string) => [
                    'accountingConfig',
                    'ruleEntries',
                    acccode,
                ],
                scenarioDependencies: (groupCode?: string) => [
                    'accountingConfig',
                    'scenarioDependencies',
                    groupCode,
                ],
                scenarioData: (groupCode?: string) => [
                    'accountingConfig',
                    'scenarioData',
                    groupCode,
                ],
                scenarioRuleMappings: (
                    groupCode?: string,
                    scenarioCode?: string
                ) => [
                    'accountingConfig',
                    'scenarioRuleMappings',
                    groupCode,
                    scenarioCode,
                ],
            },
            masterData: {
                all: ['masterData'],
                finance: ['masterData', 'finance'],
            },
        },
        CACHE_TIMES: {
            STATIC: { staleTime: 30 * 60 * 1000, gcTime: 60 * 60 * 1000 },
            STANDARD: { staleTime: 5 * 60 * 1000, gcTime: 15 * 60 * 1000 },
            FINANCIAL: { staleTime: 2 * 60 * 1000, gcTime: 10 * 60 * 1000 },
            REALTIME: { staleTime: 30 * 1000, gcTime: 5 * 60 * 1000 },
            DETAIL: { staleTime: 10 * 60 * 1000, gcTime: 30 * 60 * 1000 },
        },
    }
})

// =============================================
// ENVIRONMENT VARIABLES
// =============================================

vi.stubEnv('VITE_ENCRYPTION_KEY', 'test-encryption-key-32-bytes-xx')
vi.stubEnv('VITE_API_URL', 'http://localhost:3000')

// =============================================
// PRODUCT CONFIG CONTEXT MOCK
// =============================================

vi.mock('@/context/ProductConfigContext', () => ({
    useProductConfig: () => ({
        config: null,
        isLoading: false,
        error: null,
        sections: [],
        getFieldsBySection: vi.fn().mockReturnValue([]),
        getFieldByKeyword: vi.fn().mockReturnValue(null),
    }),
    ProductConfigProvider: ({ children }: { children: React.ReactNode }) =>
        children,
}))

// =============================================
// TOAST MOCK
// =============================================

vi.mock('react-hot-toast', () => ({
    default: {
        success: vi.fn(),
        error: vi.fn(),
        loading: vi.fn(),
        dismiss: vi.fn(),
    },
    Toaster: () => null,
    toast: {
        success: vi.fn(),
        error: vi.fn(),
        loading: vi.fn(),
        dismiss: vi.fn(),
    },
}))

// =============================================
// ADDITIONAL HOOKS MOCKS
// =============================================

// Mock useWizardState hook
vi.mock('@/hooks/useWizardState', () => ({
    useWizardState: () => ({
        currentStep: 0,
        setCurrentStep: vi.fn(),
        formData: {},
        setFormData: vi.fn(),
        updateField: vi.fn(),
        isNew: true,
    }),
}))

// Mock useFormHandler hook
vi.mock('@/hooks/useFormHandler', () => ({
    useFormHandler: () => ({
        formData: {},
        errors: {},
        updateField: vi.fn(),
        setFormData: vi.fn(),
        validateForm: vi.fn().mockReturnValue(true),
        handleSubmit: vi.fn(),
        resetForm: vi.fn(),
    }),
}))

// Mock useListingFilters hook
vi.mock('@/hooks/useListingFilters', () => ({
    useListingFilters: () => ({
        searchTerm: '',
        setSearchTerm: vi.fn(),
        debouncedSearch: '',
        filters: {},
        setFilter: vi.fn(),
        clearFilters: vi.fn(),
        currentPage: 1,
        setCurrentPage: vi.fn(),
        pageSize: 10,
        setPageSize: vi.fn(),
    }),
}))

// Mock useDarkMode hook
vi.mock('@/hooks/useDarkMode', () => ({
    useDarkMode: () => ({
        isDarkMode: false,
        toggleDarkMode: vi.fn(),
    }),
}))

// Mock useCurrentModule hook
vi.mock('@/hooks/useCurrentModule', () => ({
    useCurrentModule: () => ({
        module: 'newbusiness',
        setModule: vi.fn(),
    }),
}))

// =============================================
// REACT QUERY MOCK
// =============================================

vi.mock('@tanstack/react-query', async (importOriginal) => {
    const actual =
        await importOriginal<typeof import('@tanstack/react-query')>()
    return {
        ...actual,
        useQuery: vi.fn().mockReturnValue({
            data: undefined,
            isLoading: false,
            isError: false,
            error: null,
            refetch: vi.fn(),
        }),
        useMutation: vi.fn().mockReturnValue({
            mutate: vi.fn(),
            mutateAsync: vi.fn().mockResolvedValue({}),
            isLoading: false,
            isError: false,
            error: null,
        }),
        useQueryClient: vi.fn().mockReturnValue({
            invalidateQueries: vi.fn(),
            setQueryData: vi.fn(),
            getQueryData: vi.fn(),
        }),
    }
})

// =============================================
// CONSOLE SUPPRESSION (reduce noise)
// =============================================

// Suppress console.error for expected React warnings during tests
const originalError = console.error
console.error = (...args) => {
    const message = args[0]?.toString?.() || ''
    // Suppress React Router future flag warnings
    if (message.includes('React Router Future Flag Warning')) {
        return
    }
    // Suppress act() warnings
    if (
        message.includes('act(...)') ||
        message.includes('not wrapped in act')
    ) {
        return
    }
    // Suppress validateDOMNesting warnings
    if (message.includes('validateDOMNesting')) {
        return
    }
    // Suppress findDOMNode deprecation
    if (message.includes('findDOMNode is deprecated')) {
        return
    }
    originalError.apply(console, args)
}

// Suppress console.warn for expected warnings
const originalWarn = console.warn
console.warn = (...args) => {
    const message = args[0]?.toString?.() || ''
    // Suppress React Router warnings
    if (message.includes('React Router')) {
        return
    }
    originalWarn.apply(console, args)
}

// =============================================
// CLEANUP
// =============================================

afterEach(() => {
    vi.clearAllMocks()
})
