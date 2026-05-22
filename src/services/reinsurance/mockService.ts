/**
 * Reinsurance Mock Service
 *
 * Provides mock API-like methods for all reinsurance entities.
 * Simulates network delay and pagination for realistic behavior.
 *
 * Note: Some services (like countryService.lookup) now call real APIs
 * while others still use mock data pending backend integration.
 */
import { API_ENDPOINTS } from '@/constants/api'
import type {
    Period,
    AlterCession,
    Broker,
    CashCall,
    CashLossAdvice,
    // Claims
    CatastrophicEvent,
    FacultativePlacement,
    GlEntry,
    Grading,
    LookupOption,
    NonProportionalRiGroup,
    PaginatedResponse,
    PaginationRequest,
    PiGnpiMaster,
    PmlConfiguration,
    PortfolioTransfer,
    PreliminaryLossAdvice,
    ProportionalRiGroup,
    // ProportionalRiGroup,
    // Accounting
    ProportionalTreatyAccounting,
    // Underwriting
    ProposalOverride,
    RatingAuthority,
    ReinsuranceProgram,
    Reinsurer,
    ReinsurerRating,
    RetrocessionArrangement,
    RiClaim,
    RiCountry,
    RiCurrency,
    RiDepartment,
    RIGroup,
    RiGroupType,
    RiLineOfBusiness,
    RiProduct,
    RIProductGroupMaster,
    RiReceipt,
    RiskXlRecovery,
    SaveRIProductGroupMasterRequest,
    SaveRIProductGroupMasterAPIPayload,
    Settlement,
    StatementOfAccount,
    StopLossXl,
    Treaty,
    TreatyOpeningBalance,
    ReinsurerBankAccount,
    ReinsurerContact,
    PartnerMaster,
    PartnerMetadata,
    UserAddress,
    UserBankDetail,
} from '@/types/reinsurance'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { fetchLobSubLobMaster } from '@/services/lobService'

import {
    mockAlterCessions,
    mockCashCalls,
    // Claims
    mockCatastrophicEvents,
    mockCla,
    mockDepartmentLookup,
    mockDepartments,
    mockFacultativePlacements,
    mockGlEntries,
    // mockAccountingYears - now using real API
    // mockRatingAuthorities - now using real API
    // mockReinsurerRatings - now using real API
    mockGradings,
    // Lookups - country/currency/reinsurer now using real API
    // mockBrokerLookup - now using real API
    mockLobLookup,
    // mockCountries - now using real API
    // mockCurrencies - now using real API
    // mockReinsurers - now using real API
    // mockBrokers - now using real API
    mockLobs,
    mockNonProportionalGroupLookup,
    mockNonProportionalGroups,
    mockPla,
    mockPmlConfigurations,
    mockPortfolioTransfers,
    mockProductLookup,
    mockProducts,
    // mockPrograms,
    // Accounting
    mockProportionalAccounting,
    // mockAccountingYearLookup - now using real API
    mockProportionalGroupLookup,
    mockProportionalGroups,
    // Underwriting
    mockProposalOverrides,
    mockRetrocessions,
    mockRiClaims,
    mockRiReceipts,
    mockRiskXlRecoveries,
    mockSettlements,
    mockStatementsOfAccount,
    mockStopLossXl,
    // mockTreaties - now using real API
    mockTreatyOpeningBalances,
} from './mockData'

// ============================================================================
// HELPERS
// ============================================================================

const delay = (ms: number = 300) =>
    new Promise((resolve) => setTimeout(resolve, ms))

const paginate = <T>(
    items: T[],
    { page = 1, pageSize = 10, searchTerm = '' }: PaginationRequest,
    searchFields: (keyof T)[] = []
): PaginatedResponse<T> => {
    let filtered = items

    // Apply search filter
    if (searchTerm && searchFields.length > 0) {
        const term = searchTerm.toLowerCase()
        filtered = items.filter((item) =>
            searchFields.some((field) => {
                const value = item[field]
                return (
                    typeof value === 'string' &&
                    value.toLowerCase().includes(term)
                )
            })
        )
    }

    const total = filtered.length
    const totalPages = Math.ceil(total / pageSize)
    const startIndex = (page - 1) * pageSize
    const data = filtered.slice(startIndex, startIndex + pageSize)

    return { data, total, page, pageSize, totalPages }
}

const findById = <T extends { id: string }>(
    items: T[],
    id: string
): T | undefined => {
    return items.find((item) => item.id === id)
}

// ============================================================================
// COUNTRY SERVICE
// Now integrated with CommonConfig_MS for read-only operations
// ============================================================================

interface CountryApiResponse {
    countrycode: string
    countryname: string
    currencycode?: string
    metadata?: string
}

const mapApiCountryToRiCountry = (
    country: CountryApiResponse
): RiCountry & { currencyCode?: string } => ({
    id: country.countrycode,
    countryCode: country.countrycode,
    countryName: country.countryname,
    shortName: country.countrycode,
    currencyCode: country.currencycode,
    economicStatus: 'developing',
    currencyStability: 'stable',
    insuranceRegulations: '',
    marketPractice: '',
    politicalStability: 'stable',
    isActive: true,
    createdAt: new Date().toISOString(),
    createdBy: '',
    updatedAt: new Date().toISOString(),
    updatedBy: '',
})

export const countryService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RiCountry>> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.GET_COUNTRY_MASTER_LIST,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const countries = response.data.response.map(
                mapApiCountryToRiCountry
            )
            return paginate(countries, params, [
                'countryCode',
                'countryName',
                'shortName',
            ])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },
    get: async (id: string): Promise<RiCountry | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.GET_COUNTRY_MASTER_LIST,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const country = response.data.response.find(
                (c: CountryApiResponse) => c.countrycode === id
            )
            if (country) {
                return mapApiCountryToRiCountry(country)
            }
        }
        return undefined
    },
    lookup: async (): Promise<LookupOption[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.GET_COUNTRY_MASTER_LIST,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(
                (country: CountryApiResponse) => ({
                    value: country.countrycode,
                    label: country.countryname,
                    currencyCode: country.currencycode,
                })
            )
        }
        return []
    },
}

// ============================================================================
// CURRENCY SERVICE
// Now integrated with CommonConfig_MS for full CRUD operations
// ============================================================================

interface CurrencyApiResponse {
    currencyid: number
    currencycode: string
    currencyname: string
    symbol?: string
    decimalplaces?: number
    isbasecurrency?: boolean
    sortorder?: number
    isactive?: boolean
    addedby?: string
    addeddate?: string
    updatedby?: string
    updateddate?: string
}

const mapApiCurrencyToRiCurrency = (
    currency: CurrencyApiResponse
): RiCurrency => ({
    id: currency.currencyid.toString(),
    currencyCode: currency.currencycode,
    currencyName: currency.currencyname,
    currencyShortName: currency.currencycode,
    symbol: currency.symbol || currency.currencycode,
    countryCode: '',
    countryName: '',
    decimalPlaces: currency.decimalplaces ?? 2,
    isBaseCurrency: currency.isbasecurrency ?? false,
    isActive: currency.isactive ?? true,
    createdAt: currency.addeddate || new Date().toISOString(),
    createdBy: currency.addedby || '',
    updatedAt: currency.updateddate || new Date().toISOString(),
    updatedBy: currency.updatedby || '',
})

export const currencyService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RiCurrency>> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.GET_CURRENCY_MASTER_LIST,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const currencies = response.data.response.map(
                mapApiCurrencyToRiCurrency
            )
            return paginate(currencies, params, [
                'currencyCode',
                'currencyName',
            ])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },
    get: async (id: string): Promise<RiCurrency | undefined> => {
        const response = await apiClient.get(
            `${API_ENDPOINTS.COMMON.GET_CURRENCY_MASTER_BY_ID}/${id}`
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return mapApiCurrencyToRiCurrency(response.data.response)
        }
        return undefined
    },
    create: async (currency: Omit<RiCurrency, 'id'>): Promise<RiCurrency> => {
        const { regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.SAVE_CURRENCY_MASTER,
            {
                currencycode: currency.currencyCode,
                currencyname: currency.currencyName,
                symbol: currency.symbol,
                decimalplaces: currency.decimalPlaces ?? 2,
                isbasecurrency: currency.isBaseCurrency ?? false,
                isactive: currency.isActive ?? true,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                id: response.data.response.toString(),
                ...currency,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to create currency'
        )
    },
    update: async (
        id: string,
        currency: Partial<RiCurrency>
    ): Promise<RiCurrency> => {
        const { regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.SAVE_CURRENCY_MASTER,
            {
                currencyid: parseInt(id, 10),
                currencycode: currency.currencyCode,
                currencyname: currency.currencyName,
                symbol: currency.symbol,
                decimalplaces: currency.decimalPlaces,
                isbasecurrency: currency.isBaseCurrency,
                isactive: currency.isActive,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return { id, ...currency } as RiCurrency
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to update currency'
        )
    },
    delete: async (id: string): Promise<boolean> => {
        const response = await apiClient.delete(
            `${API_ENDPOINTS.COMMON.DELETE_CURRENCY_MASTER}/${id}`
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to delete currency'
        )
    },
    lookup: async (): Promise<LookupOption[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.GET_CURRENCY_MASTER_LIST,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(
                (currency: CurrencyApiResponse) => ({
                    value: currency.currencycode,
                    label: `${currency.currencycode} - ${currency.currencyname}`,
                })
            )
        }
        return []
    },
}

// ============================================================================
// REINSURER SERVICE
// Now integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface ReinsurerApiResponse {
    reinsurerid: number
    reinsurercode: string
    reinsurername: string
    reinsurertype: string
    companycode: string
    reinsurersubtype?: string
    orderofpreference?: number
    irdairegistrationno?: string
    filingreferenceno?: string
    frnvalidfrom?: string
    frnvalidto?: string
    registrationdate?: string
    maxcapacity?: number
    retentioncapacity?: number
    sortorder?: number
    isactive?: boolean
    metadata?: Record<string, unknown>
}

// export const reinsurerService = {
//     list: async (
//         params: PaginationRequest
//     ): Promise<PaginatedResponse<Reinsurer>> => {
//         await delay()
//         return paginate(mockReinsurers, params, [
//             'reinsurerCode',
//             'reinsurerName',
//         ])
//     },
//     get: async (id: string): Promise<Reinsurer | undefined> => {
//         await delay()
//         return findById(mockReinsurers, id)
//     },
//     lookup: async (): Promise<LookupOption[]> => {
//         const { companycode } = getSelectedConfig()
//         const response = await apiClient.post(
//             API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
//             {
//                 companycode,
//             }
//         )
//         if (response.data?.statusCode === 200 && response.data?.response) {
//             return response.data.response.map((broker: Reinsurer) => ({
//                 value: broker.reinsurercode,
//                 label: broker.reinsurername,
//             }))
//         }
//         return []
//     },
// }

const mapApiReinsurerToReinsurer = (
    reinsurer: ReinsurerApiResponse
): Reinsurer => ({
    id: reinsurer.reinsurerid.toString(),
    reinsurercode: reinsurer.reinsurercode,
    reinsurername: reinsurer.reinsurername,
    reinsurertype: reinsurer.reinsurertype?.toUpperCase(),
    reinsurersubtype: reinsurer.reinsurersubtype?.toUpperCase() ?? null,
    orderofpreference: reinsurer.orderofpreference,
    irdairegistrationno: reinsurer.irdairegistrationno,
    filingreferenceno: reinsurer.filingreferenceno,
    companycode: reinsurer.companycode,
    frnvalidfrom: reinsurer.frnvalidfrom,
    frnvalidto: reinsurer.frnvalidto,
    registrationdate: reinsurer.registrationdate,
    maxcapacity: reinsurer.maxcapacity,
    retentioncapacity: reinsurer.retentioncapacity,
    sortorder: reinsurer.sortorder,
    isactive: reinsurer.isactive ?? true,
    metadata: reinsurer.metadata,
    createdAt: new Date().toISOString(),
    createdBy: '',
    updatedAt: new Date().toISOString(),
    updatedBy: '',
})

export const reinsurerService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<Reinsurer>> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const reinsurers = response.data.response.map(
                mapApiReinsurerToReinsurer
            )
            return paginate(reinsurers, params, [
                'reinsurercode',
                'reinsurername',
            ])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },
    get: async (id: string): Promise<Reinsurer | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
            {
                reinsurerid: parseInt(id, 10),
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = Array.isArray(response.data.response)
                ? response.data.response
                : [response.data.response]
            const reinsurer = data.find(
                (r: ReinsurerApiResponse) => r.reinsurerid.toString() === id
            )
            if (reinsurer) {
                return mapApiReinsurerToReinsurer(reinsurer)
            }
        }
        return undefined
    },
    getByCode: async (
        reinsurerCode: string
    ): Promise<Reinsurer | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
            {
                reinsurercode: reinsurerCode,
                companycode,
            }
        )
        if (
            response.data?.statusCode === 200 &&
            response.data?.response?.length > 0
        ) {
            return mapApiReinsurerToReinsurer(response.data.response[0])
        }
        return undefined
    },
    create: async (
        reinsurer: Omit<
            Reinsurer,
            'id' | 'createdAt' | 'createdBy' | 'updatedAt' | 'updatedBy'
        >
    ): Promise<Reinsurer> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_MASTER,
            {
                reinsurerid: 0,
                reinsurercode: reinsurer.reinsurercode,
                reinsurername: reinsurer.reinsurername,
                reinsurertype: reinsurer.reinsurertype,
                reinsurersubtype: reinsurer.reinsurersubtype || null,
                orderofpreference: reinsurer.orderofpreference ?? 0,
                irdairegistrationno: reinsurer.irdaiRegistrationNo || null,
                filingreferenceno: reinsurer.filingreferenceno || null,
                frnvalidfrom: reinsurer.frnvalidfrom || null,
                frnvalidto: reinsurer.frnvalidto || null,
                registrationdate: reinsurer.registrationdate || null,
                maxcapacity: reinsurer.maxcapacity ?? 0,
                retentioncapacity: reinsurer.retentioncapacity ?? 0,
                sortorder: reinsurer.sortorder ?? 0,
                isactive: reinsurer.isactive ?? true,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                id: response.data.response?.toString() || Date.now().toString(),
                ...reinsurer,
                createdAt: new Date().toISOString(),
                createdBy: '',
                updatedAt: new Date().toISOString(),
                updatedBy: '',
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to create reinsurer'
        )
    },
    update: async (
        id: string,
        reinsurer: Partial<Reinsurer>
    ): Promise<Reinsurer> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_MASTER,
            {
                reinsurerid: parseInt(id, 10),
                reinsurercode: reinsurer.reinsurercode,
                reinsurername: reinsurer.reinsurername,
                reinsurertype: reinsurer.reinsurertype,
                reinsurersubtype: reinsurer.reinsurersubtype || null,
                orderofpreference: reinsurer.orderofpreference,
                irdairegistrationno: reinsurer.irdaiRegistrationNo || null,
                filingreferenceno: reinsurer.filingreferenceno || null,
                frnvalidfrom: reinsurer.frnvalidfrom || null,
                frnvalidto: reinsurer.frnvalidto || null,
                registrationdate: reinsurer.registrationdate || null,
                maxcapacity: reinsurer.maxcapacity,
                retentioncapacity: reinsurer.retentioncapacity,
                sortorder: reinsurer.sortorder,
                isactive: reinsurer.isactive,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                id,
                ...reinsurer,
                createdAt: new Date().toISOString(),
                createdBy: '',
                updatedAt: new Date().toISOString(),
                updatedBy: '',
            } as Reinsurer
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to update reinsurer'
        )
    },
    delete: async (id: string): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_REINSURER_MASTER,
            {
                reinsurerid: parseInt(id, 10),
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to delete reinsurer'
        )
    },
    lookup: async (): Promise<LookupOption[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map((r: ReinsurerApiResponse) => ({
                value: r.reinsurercode,
                label: r.reinsurername,
            }))
        }
        return []
    },
}

// ============================================================================
// REINSURER CONTACT SERVICE
// Integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface ReinsurerContactApiResponse {
    reinsurercontactid: number
    reinsurercode: string
    addresstype: string
    contactpersonname: string
    designation?: string
    telephone?: string
    mobile?: string
    fax?: string
    email?: string
    isprimary?: boolean
}

const mapApiReinsurerContact = (
    contact: ReinsurerContactApiResponse
): ReinsurerContact => ({
    reinsurerContactId: contact.reinsurercontactid,
    reinsurerCode: contact.reinsurercode,
    addressType: (contact.addresstype?.toUpperCase() ||
        'PRIMARY') as ReinsurerContact['addressType'],
    contactPersonName: contact.contactpersonname,
    designation: contact.designation,
    telephone: contact.telephone,
    mobile: contact.mobile,
    fax: contact.fax,
    email: contact.email,
    isPrimary: contact.isprimary ?? false,
})

export const reinsurerContactService = {
    getByReinsurer: async (
        reinsurerCode: string
    ): Promise<ReinsurerContact[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_CONTACT,
            {
                reinsurercode: reinsurerCode,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(mapApiReinsurerContact)
        }
        return []
    },
    create: async (
        contact: Omit<ReinsurerContact, 'reinsurerContactId'>
    ): Promise<ReinsurerContact> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_CONTACT,
            {
                reinsurercontactid: 0,
                reinsurercode: contact.reinsurerCode,
                addresstype: contact.addressType,
                contactpersonname: contact.contactPersonName,
                designation: contact.designation || null,
                telephone: contact.telephone || null,
                mobile: contact.mobile || null,
                fax: contact.fax || null,
                email: contact.email || null,
                isprimary: contact.isPrimary ?? false,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                reinsurerContactId: response.data.response || Date.now(),
                ...contact,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to create contact'
        )
    },
    update: async (
        contactId: number,
        contact: Partial<ReinsurerContact>
    ): Promise<ReinsurerContact> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_CONTACT,
            {
                reinsurercontactid: contactId,
                reinsurercode: contact.reinsurerCode,
                addresstype: contact.addressType,
                contactpersonname: contact.contactPersonName,
                designation: contact.designation || null,
                telephone: contact.telephone || null,
                mobile: contact.mobile || null,
                fax: contact.fax || null,
                email: contact.email || null,
                isprimary: contact.isPrimary,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                reinsurerContactId: contactId,
                ...contact,
            } as ReinsurerContact
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to update contact'
        )
    },
    delete: async (contactId: number): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_REINSURER_CONTACT,
            {
                reinsurercontactid: contactId,
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to delete contact'
        )
    },
}

// ============================================================================
// REINSURER BANK ACCOUNT SERVICE
// Integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface ReinsurerBankAccountApiResponse {
    reinsurerbankaccountid: number
    reinsurercode: string
    bankcode?: string
    bankname: string
    branchcode?: string
    branchname?: string
    accounttype: string
    accountnumber: string
    accountname: string
    currencyid?: number
    ibannumber?: string
    swiftcode?: string
    ifsccode?: string
    isdefault?: boolean
    status?: string
}

const mapApiReinsurerBankAccount = (
    account: ReinsurerBankAccountApiResponse
): ReinsurerBankAccount => ({
    reinsurerBankAccountId: account.reinsurerbankaccountid,
    reinsurerCode: account.reinsurercode,
    bankCode: account.bankcode,
    bankName: account.bankname,
    branchCode: account.branchcode,
    branchName: account.branchname,
    accountType: (account.accounttype?.toUpperCase() ||
        'SETTLEMENT') as ReinsurerBankAccount['accountType'],
    accountNumber: account.accountnumber,
    accountName: account.accountname,
    currencyId: account.currencyid,
    ibanNumber: account.ibannumber,
    swiftCode: account.swiftcode,
    ifscCode: account.ifsccode,
    isDefault: account.isdefault ?? false,
    status: (account.status?.toUpperCase() ||
        'ACTIVE') as ReinsurerBankAccount['status'],
})

export const reinsurerBankAccountService = {
    getByReinsurer: async (
        reinsurerCode: string
    ): Promise<ReinsurerBankAccount[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_BANK_ACCOUNT,
            {
                reinsurercode: reinsurerCode,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(mapApiReinsurerBankAccount)
        }
        return []
    },
    create: async (
        account: Omit<ReinsurerBankAccount, 'reinsurerBankAccountId'>
    ): Promise<ReinsurerBankAccount> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_BANK_ACCOUNT,
            {
                reinsurerbankaccountid: 0,
                reinsurercode: account.reinsurerCode,
                bankcode: account.bankCode || null,
                bankname: account.bankName,
                branchcode: account.branchCode || null,
                branchname: account.branchName || null,
                accounttype: account.accountType,
                accountnumber: account.accountNumber,
                accountname: account.accountName,
                currencyid: account.currencyId || null,
                ibannumber: account.ibanNumber || null,
                swiftcode: account.swiftCode || null,
                ifsccode: account.ifscCode || null,
                isdefault: account.isDefault ?? false,
                status: account.status || 'ACTIVE',
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                reinsurerBankAccountId: response.data.response || Date.now(),
                ...account,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to create bank account'
        )
    },
    update: async (
        accountId: number,
        account: Partial<ReinsurerBankAccount>
    ): Promise<ReinsurerBankAccount> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_BANK_ACCOUNT,
            {
                reinsurerbankaccountid: accountId,
                reinsurercode: account.reinsurerCode,
                bankcode: account.bankCode || null,
                bankname: account.bankName,
                branchcode: account.branchCode || null,
                branchname: account.branchName || null,
                accounttype: account.accountType,
                accountnumber: account.accountNumber,
                accountname: account.accountName,
                currencyid: account.currencyId || null,
                ibannumber: account.ibanNumber || null,
                swiftcode: account.swiftCode || null,
                ifsccode: account.ifscCode || null,
                isdefault: account.isDefault,
                status: account.status,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                reinsurerBankAccountId: accountId,
                ...account,
            } as ReinsurerBankAccount
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to update bank account'
        )
    },
    delete: async (accountId: number): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_REINSURER_BANK_ACCOUNT,
            {
                reinsurerbankaccountid: accountId,
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to delete bank account'
        )
    },
}

// ============================================================================
// FRN MASTER SERVICE
// Manages Filing Reference Numbers for reinsurers
// ============================================================================

export const frnMasterService = {
    getByReinsurer: async (reinsurerCode: string): Promise<unknown[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_FRN_MASTER,
            {
                reinsurercode: reinsurerCode,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response
        }
        return []
    },
    save: async (frnData: {
        frnmasterid: string
        reinsurercode: string
        frnnumber: string
        validfrom: string
        validto?: string | null
        metadata?: string | null
    }): Promise<string> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_FRN_MASTER,
            {
                frnmasterid: frnData.frnmasterid,
                reinsurercode: frnData.reinsurercode,
                frnnumber: frnData.frnnumber,
                validfrom: frnData.validfrom,
                validto: frnData.validto || null,
                metadata: frnData.metadata || null,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return response.data.response
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to save FRN'
        )
    },
    delete: async (frnmasterid: string): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_FRN_MASTER,
            {
                frnmasterid,
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to delete FRN'
        )
    },
}

// ============================================================================
// REINSURER CREDIT HISTORY SERVICE
// Manages credit rating history for reinsurers
// ============================================================================

export interface IReinsurerCreditHistory {
    credithistoryid: string
    reinsurercode: string
    agencycode: string
    ratingcode: string
    effectivedate: string
    enddate: string | null
    remarks: string | null
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
    isdeleted: boolean
}

export const reinsurerCreditHistoryService = {
    getByReinsurer: async (
        reinsurerCode: string
    ): Promise<IReinsurerCreditHistory[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_CREDIT_HISTORY,
            {
                reinsurercode: reinsurerCode,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response
        }
        return []
    },
    save: async (historyData: {
        reinsurercredithistoryid: string | number
        reinsurercode: string
        agencycode: string
        ratingcode: string
        effectivedate: string
        enddate?: string | null
        remarks?: string | null
    }): Promise<string> => {
        const { companycode, regcode } = getSelectedConfig()
        // Backend expects integer: 0 for new records, >0 for updates
        const EMPTY_GUID = '00000000-0000-0000-0000-000000000000'
        const creditHistoryId =
            !historyData.reinsurercredithistoryid ||
            historyData.reinsurercredithistoryid === EMPTY_GUID
                ? 0
                : typeof historyData.reinsurercredithistoryid === 'number'
                  ? historyData.reinsurercredithistoryid
                  : parseInt(historyData.reinsurercredithistoryid, 10) || 0
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_CREDIT_HISTORY,
            {
                reinsurercredithistoryid: creditHistoryId,
                reinsurercode: historyData.reinsurercode,
                agencycode: historyData.agencycode,
                ratingcode: historyData.ratingcode,
                effectivefrom: historyData.effectivedate,
                effectiveto: historyData.enddate || null,
                remarks: historyData.remarks || null,
                companycode,
                regcode,
            }
        )
        console.log(historyData, '->payload3')
        if (response.data?.statusCode === 200) {
            return response.data.response
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to save credit history'
        )
    },
    delete: async (reinsurercredithistoryid: string): Promise<boolean> => {
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_REINSURER_CREDIT_HISTORY,
            {
                reinsurercredithistoryid,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to delete credit history'
        )
    },
}

// ============================================================================
// BROKER SERVICE
// Now integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface BrokerApiResponse {
    brokerid: number
    brokercode: string
    brokername: string
    brokertype: string
    licensenumber?: string
    licensevalidfrom?: string
    licensevalidto?: string
    remarks?: string
    sortorder?: number
    isactive?: boolean
    metadata?: string | Record<string, unknown> | null
}

const parseBrokerMetadata = (
    metadata: string | Record<string, unknown> | null | undefined
): Record<string, unknown> | undefined => {
    if (!metadata) return undefined
    if (typeof metadata === 'string') {
        try {
            return JSON.parse(metadata)
        } catch {
            return undefined
        }
    }
    return metadata
}

const mapApiBrokerToBroker = (broker: BrokerApiResponse): Broker => ({
    id: broker.brokerid.toString(),
    brokerCode: broker.brokercode,
    brokerName: broker.brokername,
    brokerType: (broker.brokertype?.toUpperCase() ||
        'DIRECT') as Broker['brokerType'],
    licenseNumber: broker.licensenumber,
    licenseValidFrom: broker.licensevalidfrom,
    licenseValidTo: broker.licensevalidto,
    remarks: broker.remarks,
    sortOrder: broker.sortorder,
    isActive: broker.isactive ?? true,
    metadata: parseBrokerMetadata(broker.metadata),
    createdAt: new Date().toISOString(),
    createdBy: '',
    updatedAt: new Date().toISOString(),
    updatedBy: '',
})

export const brokerService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<Broker>> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_BROKER_MASTER,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const brokers = response.data.response.map(mapApiBrokerToBroker)
            return paginate(brokers, params, ['brokerCode', 'brokerName'])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },
    get: async (id: string): Promise<Broker | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_BROKER_MASTER,
            {
                brokerid: parseInt(id, 10),
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = Array.isArray(response.data.response)
                ? response.data.response
                : [response.data.response]
            const broker = data.find(
                (b: BrokerApiResponse) => b.brokerid.toString() === id
            )
            if (broker) {
                return mapApiBrokerToBroker(broker)
            }
        }
        return undefined
    },
    getByCode: async (brokerCode: string): Promise<Broker | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_BROKER_MASTER,
            {
                brokercode: brokerCode,
                companycode,
            }
        )
        if (
            response.data?.statusCode === 200 &&
            response.data?.response?.length > 0
        ) {
            return mapApiBrokerToBroker(response.data.response[0])
        }
        return undefined
    },
    create: async (
        broker: Omit<
            Broker,
            'id' | 'createdAt' | 'createdBy' | 'updatedAt' | 'updatedBy'
        >
    ): Promise<Broker> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_BROKER_MASTER,
            {
                brokerid: 0,
                brokercode: broker.brokerCode,
                brokername: broker.brokerName,
                brokertype: broker.brokerType,
                licensenumber: broker.licenseNumber || null,
                licensevalidfrom: broker.licenseValidFrom || null,
                licensevalidto: broker.licenseValidTo || null,
                remarks: broker.remarks || null,
                sortorder: broker.sortOrder ?? 0,
                isactive: broker.isActive ?? true,
                metadata: broker.metadata
                    ? JSON.stringify(broker.metadata)
                    : null,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                id: response.data.response?.toString() || Date.now().toString(),
                ...broker,
                createdAt: new Date().toISOString(),
                createdBy: '',
                updatedAt: new Date().toISOString(),
                updatedBy: '',
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to create broker'
        )
    },
    update: async (id: string, broker: Partial<Broker>): Promise<Broker> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_BROKER_MASTER,
            {
                brokerid: parseInt(id, 10),
                brokercode: broker.brokerCode,
                brokername: broker.brokerName,
                brokertype: broker.brokerType,
                licensenumber: broker.licenseNumber || null,
                licensevalidfrom: broker.licenseValidFrom || null,
                licensevalidto: broker.licenseValidTo || null,
                remarks: broker.remarks || null,
                sortorder: broker.sortOrder,
                isactive: broker.isActive,
                metadata: broker.metadata
                    ? JSON.stringify(broker.metadata)
                    : null,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                id,
                ...broker,
                createdAt: new Date().toISOString(),
                createdBy: '',
                updatedAt: new Date().toISOString(),
                updatedBy: '',
            } as Broker
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to update broker'
        )
    },
    delete: async (id: string): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_BROKER_MASTER,
            {
                brokerid: parseInt(id, 10),
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to delete broker'
        )
    },
    lookup: async (): Promise<LookupOption[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_BROKER_MASTER,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map((broker: BrokerApiResponse) => ({
                value: broker.brokercode,
                label: broker.brokername,
            }))
        }
        return []
    },
}

// ============================================================================
// BROKER CONTACT SERVICE
// Integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface BrokerContactApiResponse {
    contactid: number
    brokercode: string
    contacttype: string
    contactperson: string
    email?: string
    phone?: string
    mobile?: string
    fax?: string
    isprimary?: boolean
    isactive?: boolean
}

export interface BrokerContact {
    contactId: number
    brokerCode: string
    contactType: 'GENERAL' | 'ACCOUNTING' | 'CLAIMS' | 'UNDERWRITING'
    contactPerson: string
    email?: string
    phone?: string
    mobile?: string
    fax?: string
    isPrimary: boolean
    isActive: boolean
}

const mapApiBrokerContact = (
    contact: BrokerContactApiResponse
): BrokerContact => ({
    contactId: contact.contactid,
    brokerCode: contact.brokercode,
    contactType: (contact.contacttype?.toUpperCase() ||
        'PRIMARY') as BrokerContact['contactType'],
    contactPerson: contact.contactperson,
    email: contact.email,
    phone: contact.phone,
    mobile: contact.mobile,
    fax: contact.fax,
    isPrimary: contact.isprimary ?? false,
    isActive: contact.isactive ?? true,
})

export const brokerContactService = {
    getByBroker: async (brokerCode: string): Promise<BrokerContact[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_BROKER_CONTACT,
            {
                brokercode: brokerCode,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(mapApiBrokerContact)
        }
        return []
    },
    create: async (
        contact: Omit<BrokerContact, 'contactId'>
    ): Promise<BrokerContact> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_BROKER_CONTACT,
            {
                contactid: 0,
                brokercode: contact.brokerCode,
                contacttype: contact.contactType,
                contactperson: contact.contactPerson,
                email: contact.email || null,
                phone: contact.phone || null,
                mobile: contact.mobile || null,
                fax: contact.fax || null,
                isprimary: contact.isPrimary ?? false,
                isactive: contact.isActive ?? true,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                contactId: response.data.response || Date.now(),
                ...contact,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to create contact'
        )
    },
    update: async (
        contactId: number,
        contact: Partial<BrokerContact>
    ): Promise<BrokerContact> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_BROKER_CONTACT,
            {
                contactid: contactId,
                brokercode: contact.brokerCode,
                contacttype: contact.contactType,
                contactperson: contact.contactPerson,
                email: contact.email || null,
                phone: contact.phone || null,
                mobile: contact.mobile || null,
                fax: contact.fax || null,
                isprimary: contact.isPrimary,
                isactive: contact.isActive,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return { contactId, ...contact } as BrokerContact
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to update contact'
        )
    },
    delete: async (contactId: number): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_BROKER_CONTACT,
            {
                contactid: contactId,
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to delete contact'
        )
    },
}

// ============================================================================
// BROKER BANK ACCOUNT SERVICE
// Integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface BrokerBankAccountApiResponse {
    accountid: number
    brokercode: string
    accounttype: string
    bankname: string
    branchname?: string
    accountnumber: string
    accountholdername: string
    ifsccode?: string
    swiftcode?: string
    iban?: string
    currency: string
    isprimary?: boolean
    isactive?: boolean
}

export interface BrokerBankAccount {
    accountId: number
    brokerCode: string
    accountType: 'COMMISSION' | 'SETTLEMENT' | 'PRIMARY'
    bankName: string
    branchName?: string
    accountNumber: string
    accountHolderName: string
    ifscCode?: string
    swiftCode?: string
    iban?: string
    currency: string
    isPrimary: boolean
    isActive: boolean
}

const mapApiBrokerBankAccount = (
    account: BrokerBankAccountApiResponse
): BrokerBankAccount => ({
    accountId: account.accountid,
    brokerCode: account.brokercode,
    accountType: (account.accounttype?.toUpperCase() ||
        'PRIMARY') as BrokerBankAccount['accountType'],
    bankName: account.bankname,
    branchName: account.branchname,
    accountNumber: account.accountnumber,
    accountHolderName: account.accountholdername,
    ifscCode: account.ifsccode,
    swiftCode: account.swiftcode,
    iban: account.iban,
    currency: account.currency,
    isPrimary: account.isprimary ?? false,
    isActive: account.isactive ?? true,
})

export const brokerBankAccountService = {
    getByBroker: async (brokerCode: string): Promise<BrokerBankAccount[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_BROKER_BANK_ACCOUNT,
            {
                brokercode: brokerCode,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(mapApiBrokerBankAccount)
        }
        return []
    },
    create: async (
        account: Omit<BrokerBankAccount, 'accountId'>
    ): Promise<BrokerBankAccount> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_BROKER_BANK_ACCOUNT,
            {
                accountid: 0,
                brokercode: account.brokerCode,
                accounttype: account.accountType,
                bankname: account.bankName,
                branchname: account.branchName || null,
                accountnumber: account.accountNumber,
                accountholdername: account.accountHolderName,
                ifsccode: account.ifscCode || null,
                swiftcode: account.swiftCode || null,
                iban: account.iban || null,
                currency: account.currency,
                isprimary: account.isPrimary ?? false,
                isactive: account.isActive ?? true,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                accountId: response.data.response || Date.now(),
                ...account,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to create bank account'
        )
    },
    update: async (
        accountId: number,
        account: Partial<BrokerBankAccount>
    ): Promise<BrokerBankAccount> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_BROKER_BANK_ACCOUNT,
            {
                accountid: accountId,
                brokercode: account.brokerCode,
                accounttype: account.accountType,
                bankname: account.bankName,
                branchname: account.branchName || null,
                accountnumber: account.accountNumber,
                accountholdername: account.accountHolderName,
                ifsccode: account.ifscCode || null,
                swiftcode: account.swiftCode || null,
                iban: account.iban || null,
                currency: account.currency,
                isprimary: account.isPrimary,
                isactive: account.isActive,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return { accountId, ...account } as BrokerBankAccount
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to update bank account'
        )
    },
    delete: async (accountId: number): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_BROKER_BANK_ACCOUNT,
            {
                accountid: accountId,
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to delete bank account'
        )
    },
}

// ============================================================================
// LOB SERVICE
// ============================================================================

export const lobService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RiLineOfBusiness>> => {
        await delay()
        return paginate(mockLobs, params, ['lobCode', 'lobName'])
    },
    get: async (id: string): Promise<RiLineOfBusiness | undefined> => {
        await delay()
        return findById(mockLobs, id)
    },
    lookup: async (): Promise<LookupOption[]> => {
        await delay(100)
        return mockLobLookup
    },
}

// ============================================================================
// DEPARTMENT SERVICE
// ============================================================================

export const departmentService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RiDepartment>> => {
        await delay()
        return paginate(mockDepartments, params, [
            'departmentCode',
            'departmentName',
        ])
    },
    get: async (id: string): Promise<RiDepartment | undefined> => {
        await delay()
        return findById(mockDepartments, id)
    },
    getByLob: async (lobId: string): Promise<RiDepartment[]> => {
        await delay()
        return mockDepartments.filter((dept) => dept.lobId === lobId)
    },
    lookup: async (): Promise<LookupOption[]> => {
        await delay(100)
        return mockDepartmentLookup
    },
}

// ============================================================================
// PRODUCT SERVICE
// ============================================================================

export interface Product {
    productid: number
    productname: string
    productuin: null
    shortform: null
    version: number
    versionchangetype: string
    prodtype: string
    description: string
    imageurl: null
    url: null
    status: string
    islocked: boolean
    lob: string
    sublob: string
    metadata: string
    companycode: string
    regcode: string
    fromeffectivedate: Date
    toeffectivedate: null
}

const mapApiProduct = (
    product: any,
    lobMap?: Map<string, string>
): RiProduct => ({
    id: product.productid?.toString() || '',
    productCode: product.productid?.toString() || '',
    productName: product.productname || '',
    productShortName: product.shortform || product.productname || '',
    lobId: product.lob || '',
    lobName: lobMap?.get(product.lob) || product.lob || '',
    departmentId: product.sublob || '',
    departmentName: product.sublob || '',
    policyType: product.prodtype || '',
    isPolicyCessionRequired: false,
    isClaimCessionRequired: false,
    description: product.description || '',
    isActive: product.status === 'ACTV',
    createdAt: new Date().toISOString(),
    createdBy: '',
    updatedAt: new Date().toISOString(),
    updatedBy: '',
    groupCode: '',
    groupName: '',
    lob: product.lob || '',
    productid: product.productid?.toString() || '',
    productname: product.productname || '',
    shortform: product.shortform || '',
})

export const productService = {
    list: async (
        params: PaginationRequest & { status?: string }
    ): Promise<PaginatedResponse<RiProduct>> => {
        const { companycode, regcode } = getSelectedConfig()

        // Fetch LOB list to map codes to names
        let lobMap = new Map<string, string>()
        try {
            const lobData = await fetchLobSubLobMaster()
            lobMap = new Map(
                lobData.map((item) => [item.lobvalue, item.lobdisplay])
            )
        } catch (error) {
            // ignore LOB map failure — product names will still show
        }

        const response = await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT.GET_LIST,
            { companycode, regcode }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            let products = response.data.response.map((item: any) =>
                mapApiProduct(item, lobMap)
            )
            if (params.status === 'active') {
                products = products.filter((p: RiProduct) => p.isActive)
            } else if (params.status === 'inactive') {
                products = products.filter((p: RiProduct) => !p.isActive)
            }
            return paginate(products, params, ['productCode', 'productName'])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },
    get: async (id: string): Promise<RiProduct | undefined> => {
        await delay()
        return findById(mockProducts, id)
    },
    getByDepartment: async (departmentId: string): Promise<RiProduct[]> => {
        await delay()
        return mockProducts.filter((prod) => prod.departmentId === departmentId)
    },
    lookup: async (): Promise<LookupOption[]> => {
        await delay(100)
        return mockProductLookup
    },
}

// ============================================================================
// PROPORTIONAL GROUP SERVICE
// ============================================================================

export const proportionalGroupService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<ProportionalRiGroup>> => {
        await delay()
        return paginate(mockProportionalGroups, params, [
            'groupCode',
            'groupName',
        ])
    },
    get: async (id: string): Promise<ProportionalRiGroup | undefined> => {
        await delay()
        return findById(mockProportionalGroups, id)
    },
    lookup: async (): Promise<LookupOption[]> => {
        await delay(100)
        return mockProportionalGroupLookup
    },
}

// ============================================================================
// NON-PROPORTIONAL GROUP SERVICE
// ============================================================================

export const nonProportionalGroupService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<NonProportionalRiGroup>> => {
        await delay()
        return paginate(mockNonProportionalGroups, params, [
            'xlGroupCode',
            'xlGroupName',
        ])
    },
    get: async (id: string): Promise<NonProportionalRiGroup | undefined> => {
        await delay()
        return findById(mockNonProportionalGroups, id)
    },
    lookup: async (): Promise<LookupOption[]> => {
        await delay(100)
        return mockNonProportionalGroupLookup
    },
}

// ============================================================================
// RI GROUP SERVICE
// ============================================================================

export interface RIGroupAPIResponse {
    riprogramgroupid: number
    riprogramgroupcode: string
    riprogramgroupname: string
    riprogramgrouptype: 'PROP' | 'NONPROP'
    description: string | null
    lob: string
    fromeffectivedate: string | null
    toeffectivedate: string | null
    status: string | null
    isdeleted: boolean
    addedby: string | null
    addeddate: string | null
    updatedby: string | null
    updateddate: string | null
    regcode: string
    companycode: string
    metadata: string | null
}

export interface SaveRIGroupRequest {
    riprogramgroupid?: number // 0 or undefined for new, existing ID for update
    riprogramgroupcode?: string // Auto-generated by DB, optional on save
    riprogramgroupname: string
    riprogramgrouptype: 'PROP' | 'NONPROP'
    description?: string
    lob: string
    fromeffectivedate: string
    toeffectivedate?: string
    regcode: string
    companycode: string
    metadata?: string
}

export interface DeleteRIGroupRequest {
    riprogramgroupid: number
    companycode: string
    regcode?: string
}

const mapApiRiGroup = (
    rig: RIGroupAPIResponse,
    lobMap?: Map<string, string>
): RIGroup => ({
    id: String(rig.riprogramgroupid),
    groupCode: rig.riprogramgroupcode,
    groupName: rig.riprogramgroupname,
    groupType: rig.riprogramgrouptype as RiGroupType,
    description: rig.description ?? '',
    lobCode: rig.lob, // Preserve original LOB code for filtering
    lob: lobMap?.get(rig.lob) || rig.lob, // Map to name for display
    effectiveFrom: rig.fromeffectivedate ?? '',
    effectiveTo: rig.toeffectivedate ?? '',
    isActive: !rig.isdeleted && rig.status !== 'inactive',
    createdAt: rig.addeddate ?? '',
    createdBy: rig.addedby ?? '',
    updatedAt: rig.updateddate ?? '',
    updatedBy: rig.updatedby ?? '',
})

export const riGroupService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RIGroup>> => {
        const { companycode, regcode } = getSelectedConfig()

        // Fetch LOB list to map codes to names
        let lobMap = new Map<string, string>()
        try {
            const lobData = await fetchLobSubLobMaster()
            lobMap = new Map(
                lobData.map((item) => [item.lobvalue, item.lobdisplay])
            )
        } catch (error) {
            console.error('Failed to fetch LOB list:', error)
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RIGROUP,
            { companycode, regcode }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const groups = response.data.response.map(
                (rig: RIGroupAPIResponse) => mapApiRiGroup(rig, lobMap)
            )
            return paginate(groups, params, ['groupCode', 'groupName'])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },

    get: async (id: string): Promise<RIGroup | undefined> => {
        const { companycode, regcode } = getSelectedConfig()

        // Fetch LOB list to map codes to names
        let lobMap = new Map<string, string>()
        try {
            const lobData = await fetchLobSubLobMaster()
            lobMap = new Map(
                lobData.map((item) => [item.lobvalue, item.lobdisplay])
            )
        } catch (error) {
            console.error('Failed to fetch LOB list:', error)
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RIGROUP,
            { riprogramgroupid: parseInt(id, 10), companycode, regcode }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = Array.isArray(response.data.response)
                ? response.data.response
                : [response.data.response]
            if (data.length > 0) {
                return mapApiRiGroup(data[0], lobMap)
            }
        }
        return undefined
    },

    save: async (
        data: Partial<SaveRIGroupRequest>
    ): Promise<{ success: boolean; data?: RIGroup; errors?: string[] }> => {
        const { companycode, regcode } = getSelectedConfig()

        const payload: SaveRIGroupRequest = {
            riprogramgroupid: data.riprogramgroupid || 0,
            riprogramgroupcode: data.riprogramgroupcode,
            riprogramgroupname: data.riprogramgroupname || '',
            riprogramgrouptype: data.riprogramgrouptype || 'PROP',
            description: data.description,
            lob: data.lob || '',
            fromeffectivedate: data.fromeffectivedate || '',
            toeffectivedate: data.toeffectivedate,
            regcode: regcode,
            companycode: companycode,
            metadata: data.metadata,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_RIGROUP,
            payload
        )

        if (response.data?.statusCode === 200) {
            const savedData = response.data?.response || response.data?.data
            return {
                success: true,
                data: savedData ? mapApiRiGroup(savedData) : undefined,
            }
        }

        // Extract error messages from response
        const messages = response.data?.message || []
        const errors = messages
            .filter((m: { type: string }) => m.type === 'ERROR')
            .map((m: { value: string }) => m.value)

        return {
            success: false,
            errors:
                errors.length > 0
                    ? errors
                    : ['Failed to save RI Program Group'],
        }
    },

    delete: async (
        id: string
    ): Promise<{ success: boolean; errors?: string[] }> => {
        const { companycode, regcode } = getSelectedConfig()

        const payload: DeleteRIGroupRequest = {
            riprogramgroupid: parseInt(id, 10),
            companycode: companycode,
            regcode: regcode,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_RIGROUP,
            payload
        )

        if (
            response.data?.statusCode === 200 &&
            response.data?.response === true
        ) {
            return { success: true }
        }

        // Extract error messages from response
        const messages = response.data?.message || []
        const errors = messages
            .filter((m: { type: string }) => m.type === 'ERROR')
            .map((m: { value: string }) => m.value)

        return {
            success: false,
            errors:
                errors.length > 0
                    ? errors
                    : ['Failed to delete RI Program Group'],
        }
    },
}

// ============================================================================
// RI PRODUCT GROUP MASTER SERVICE (Map RI Group to Product)
// Manages mapping between products, coverage groups, and RI groups
// ============================================================================

const EMPTY_GUID_PRODUCT_GROUP = '00000000-0000-0000-0000-000000000000'

export const riProductGroupMasterService = {
    /**
     * Get RI Product Group Master records by productid
     */
    getByProductId: async (params: {
        productid: string
        coveragegroup?: string
        ripropgroup?: string
        rigrouptype?: string
    }): Promise<{
        success: boolean
        data: RIProductGroupMaster[]
        total: number
    }> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MASTER,
            {
                productid: params.productid,
                companycode,
                regcode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = Array.isArray(response.data.response)
                ? response.data.response
                : [response.data.response]
            return {
                success: true,
                data,
                total: data.length,
            }
        }
        return { success: false, data: [], total: 0 }
    },

    /**
     * Save RI Product Group Master - for Product tab (single record)
     * Creates new record if riproductgroupmasterid is empty/missing,
     * updates existing record otherwise
     */
    save: async (
        data: SaveRIProductGroupMasterRequest
    ): Promise<{
        success: boolean
        data?: RIProductGroupMaster
        errors?: string[]
    }> => {
        const { companycode, regcode } = getSelectedConfig()

        // Build the new API payload structure
        const payload: SaveRIProductGroupMasterAPIPayload = {
            groupmappings: [
                {
                    riproductgroupmasterid:
                        data.riproductgroupmasterid || EMPTY_GUID_PRODUCT_GROUP,
                    coveragegroup: data.coveragegroup,
                    programvaryingparameter: data.programvaryingparameter
                        ? JSON.stringify(data.programvaryingparameter)
                        : null,
                    ripropgroup: data.ripropgroup,
                    rigrouptype: data.rigrouptype,
                    cessionvaryingparameter:
                        data.cessionvaryingparameter &&
                        data.cessionvaryingparameter.length > 0
                            ? JSON.stringify(data.cessionvaryingparameter)
                            : null,
                    metadata: data.metadata ?? null,
                },
            ],
            regcode: regcode,
            companycode: companycode,
            productid: data.productid,
        }

        console.log({ payload })

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_RI_PRODUCT_GROUP_MASTER,
            payload
        )

        if (response.data?.statusCode === 200) {
            const savedData = response.data?.response
            // Response is array, get first item
            const firstItem = Array.isArray(savedData)
                ? savedData[0]
                : savedData
            return {
                success: true,
                data: firstItem,
            }
        }

        // Extract error messages from response
        const messages = response.data?.message || []
        const errors = messages
            .filter((m: { type: string }) => m.type === 'ERROR')
            .map((m: { value: string }) => m.value)

        return {
            success: false,
            errors:
                errors.length > 0
                    ? errors
                    : ['Failed to save RI Product Group Master'],
        }
    },

    /**
     * Delete RI Product Group Master
     */
    delete: async (
        riproductgroupmasterid: string
    ): Promise<{ success: boolean; errors?: string[] }> => {
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_RI_PRODUCT_GROUP_MASTER,
            {
                riproductgroupmasterid,
            }
        )

        if (
            response.data?.statusCode === 200 &&
            response.data?.response === true
        ) {
            return { success: true }
        }

        const messages = response.data?.message || []
        const errors = messages
            .filter((m: { type: string }) => m.type === 'ERROR')
            .map((m: { value: string }) => m.value)

        return {
            success: false,
            errors:
                errors.length > 0
                    ? errors
                    : ['Failed to delete RI Product Group Master'],
        }
    },
}

// ============================================================================
// PRODUCT COVERAGE GROUP MAPPING SERVICE
// Fetches coverage groups for a product with their RI Group mappings
// ============================================================================

interface ProductCoverageGroupMappingApiResponse {
    coverageid?: string
    coveragegroupcode: string
    coveragecode: string
    coveragename: string
    rigroupid?: string
    additionaloption?: string
}

export const productCoverageGroupMappingService = {
    /**
     * Get coverage groups for a product
     */
    list: async (params: {
        productid: number
    }): Promise<{
        data: {
            id: string
            coverageGroupCode: string
            coverageName: string
            coverageCode: string
            selectedRiGroupId: string
            selectedAdditionalOption: string
        }[]
    }> => {
        const { companycode, regcode } = getSelectedConfig()

        try {
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_PRODUCT_COVERAGE_GROUP_MAPPING,
                {
                    productid: params.productid,
                    companycode,
                    regcode,
                }
            )

            if (response.data?.statusCode === 200 && response.data?.response) {
                const data = Array.isArray(response.data.response)
                    ? response.data.response
                    : [response.data.response]

                return {
                    data: data.map(
                        (
                            item: ProductCoverageGroupMappingApiResponse,
                            index: number
                        ) => ({
                            id:
                                item.coverageid ||
                                `${params.productid}-${item.coveragecode}-${index}`,
                            coverageGroupCode: item.coveragegroupcode,
                            coverageName: item.coveragename,
                            coverageCode: item.coveragecode,
                            selectedRiGroupId: item.rigroupid || '',
                            selectedAdditionalOption:
                                item.additionaloption || '',
                        })
                    ),
                }
            }

            // Return empty array if no data
            return { data: [] }
        } catch (error) {
            console.error(
                'Failed to fetch product coverage group mapping:',
                error
            )
            return { data: [] }
        }
    },
}

// ============================================================================
// PRODUCT RI COVERAGE GROUP MAPPING SERVICE
// Maps products to RI Coverage Groups and their coverages
// API: GetProductCoverageGroupMapping, SaveProductCoverageGroupMapping, DeleteProductCoverageGroupMapping
// ============================================================================

export interface ProductRiCoverageGroupMappingItem {
    riprodcovergroupmappingid: number
    productid: string
    coveragegroupcode: string
    coveragegroupname?: string
    coveragecode: string
    coveragename?: string
    siinclusion: 'INCL' | 'EXCL'
    pmlpercentage: number | null
    regcode: string
    companycode: string
    addeddate: string
    isdeleted: boolean
    coverageCode?: string
}

interface ProductRiCoverageGroupMappingApiResponse {
    riprodcovergroupmappingid: number
    productid: string
    coveragegroupcode: string
    coveragegroupname?: string
    coveragecode: string
    coveragename?: string
    siinclusion: 'INCL' | 'EXCL'
    pmlpercentage: number | null
    regcode: string
    companycode: string
    metadata: string | null
    addeddate: string
    updateddate: string | null
    addedby: string
    updatedby: string | null
    isdeleted: boolean
}

const mapApiProductRiCoverageGroupMapping = (
    item: ProductRiCoverageGroupMappingApiResponse
): ProductRiCoverageGroupMappingItem => ({
    riprodcovergroupmappingid: item.riprodcovergroupmappingid,
    productid: item.productid,
    coveragegroupcode: item.coveragegroupcode,
    coveragegroupname: item.coveragegroupname || item.coveragegroupcode,
    coveragecode: item.coveragecode,
    coveragename: item.coveragename || item.coveragecode,
    siinclusion: item.siinclusion || 'INCL',
    pmlpercentage: item.pmlpercentage,
    regcode: item.regcode,
    companycode: item.companycode,
    addeddate: item.addeddate,
    isdeleted: item.isdeleted,
})

export const productRiCoverageGroupService = {
    /**
     * Get all mappings for a product
     */
    getByProduct: async (
        productId: string
    ): Promise<ProductRiCoverageGroupMappingItem[]> => {
        const { companycode, regcode } = getSelectedConfig()

        try {
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_PRODUCT_COVERAGE_GROUP_MAPPING,
                {
                    productid: productId,
                    companycode,
                    regcode,
                }
            )

            if (response.data?.statusCode === 200 && response.data?.response) {
                const data = Array.isArray(response.data.response)
                    ? response.data.response
                    : [response.data.response]

                return data
                    .filter(
                        (item: ProductRiCoverageGroupMappingApiResponse) =>
                            !item.isdeleted
                    )
                    .map(mapApiProductRiCoverageGroupMapping)
            }

            return []
        } catch (error) {
            console.error(
                'Failed to fetch product RI coverage group mappings:',
                error
            )
            return []
        }
    },

    /**
     * Save bulk mappings for a product
     */
    saveBulk: async (
        mappings: Array<{
            riprodcovergroupmappingid?: number
            productid: string
            coveragegroupcode: string
            coveragecode: string
            siinclusion?: 'INCL' | 'EXCL'
            pmlpercentage?: number
        }>
    ): Promise<{
        success: boolean
        data?: ProductRiCoverageGroupMappingItem[]
        errors?: string[]
    }> => {
        const { companycode, regcode } = getSelectedConfig()

        try {
            const payload = mappings.map((m) => ({
                riprodcovergroupmappingid: m.riprodcovergroupmappingid || 0,
                productid: m.productid,
                coveragegroupcode: m.coveragegroupcode,
                coveragecode: m.coveragecode,
                siinclusion: m.siinclusion || 'INCL',
                pmlpercentage: m.pmlpercentage,
                companycode,
                regcode,
            }))

            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.SAVE_PRODUCT_COVERAGE_GROUP_MAPPING,
                payload
            )

            if (response.data?.statusCode === 200) {
                const data = response.data.response
                    ? Array.isArray(response.data.response)
                        ? response.data.response.map(
                              mapApiProductRiCoverageGroupMapping
                          )
                        : [
                              mapApiProductRiCoverageGroupMapping(
                                  response.data.response
                              ),
                          ]
                    : []

                return {
                    success: true,
                    data,
                }
            }

            return {
                success: false,
                errors: response.data?.message?.map(
                    (m: { value: string }) => m.value
                ) || ['Failed to save mappings'],
            }
        } catch (error) {
            console.error(
                'Failed to save product RI coverage group mappings:',
                error
            )
            return {
                success: false,
                errors: ['An unexpected error occurred while saving mappings'],
            }
        }
    },

    /**
     * Delete a mapping by ID
     */
    delete: async (
        mappingId: number
    ): Promise<{
        success: boolean
        errors?: string[]
    }> => {
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.DELETE_PRODUCT_COVERAGE_GROUP_MAPPING,
                {
                    riprodcovergroupmappingid: mappingId,
                }
            )

            if (response.data?.statusCode === 200) {
                return { success: true }
            }

            return {
                success: false,
                errors: response.data?.message?.map(
                    (m: { value: string }) => m.value
                ) || ['Failed to delete mapping'],
            }
        } catch (error) {
            console.error(
                'Failed to delete product RI coverage group mapping:',
                error
            )
            return {
                success: false,
                errors: ['An unexpected error occurred while deleting mapping'],
            }
        }
    },
}

// ============================================================================
// ACCOUNTING YEAR SERVICE
// Now integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface PeriodApiResponse {
    periodid: string // UUID
    periodtypecode?: string // "accountingyear", "uwyear", "accountingperiod"
    periodcode: string
    periodname: string
    startdate: string
    enddate: string
    periodlevel?: string // "year", "quarter", "month"
    parentperiodid?: string // UUID
    parentperiodname?: string
    countrycode?: string
    isactive: boolean
    isdeleted?: boolean
    metadata?: string
    regcode?: string
    companycode?: string
    addedby?: string
    addeddate?: string
    updatedby?: string
    updateddate?: string
}

const mapApiPeriod = (p: PeriodApiResponse): Period => ({
    id: p.periodid,
    periodCode: p.periodcode,
    periodName: p.periodname,
    periodTypeCode: p.periodtypecode,
    startDate: p.startdate,
    endDate: p.enddate,
    periodLevel: p.periodlevel,
    parentPeriodId: p.parentperiodid,
    parentPeriodName: p.parentperiodname,
    countryCode: p.countrycode,
    isActive: p.isactive ?? true,
    metadata: p.metadata,
    createdAt: p.addeddate || new Date().toISOString(),
    createdBy: p.addedby || '',
    updatedAt: p.updateddate || new Date().toISOString(),
    updatedBy: p.updatedby || '',
})

export type PeriodTypeCode = 'accountingyear' | 'uwyear' | 'accountingperiod'

export interface PeriodListParams extends PaginationRequest {
    periodTypeCode?: PeriodTypeCode
}

export const periodService = {
    list: async (
        params: PeriodListParams
    ): Promise<PaginatedResponse<Period>> => {
        const { companycode } = getSelectedConfig()
        const payload: Record<string, unknown> = {
            isactive: true,
            companycode,
        }
        if (params.periodTypeCode) {
            payload.periodtypecode = params.periodTypeCode
        }
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PERIOD_MASTER,
            payload
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const periods = response.data.response.map(mapApiPeriod)
            return paginate(periods, params, ['periodCode', 'periodName'])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },
    listAccountingPeriods: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<Period>> => {
        return periodService.list({
            ...params,
            periodTypeCode: 'accountingperiod',
        })
    },
    listUnderwritingYears: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<Period>> => {
        return periodService.list({ ...params, periodTypeCode: 'uwyear' })
    },
    get: async (id: string): Promise<Period | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PERIOD_MASTER,
            {
                periodid: id,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = Array.isArray(response.data.response)
                ? response.data.response
                : [response.data.response]
            const period = data.find(
                (p: PeriodApiResponse) => p.periodid === id
            )
            if (period) {
                return mapApiPeriod(period)
            }
        }
        return undefined
    },
    getCurrent: async (): Promise<Period | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PERIOD_MASTER,
            {
                periodtypecode: 'accountingyear',
                periodlevel: 'year',
                isactive: true,
                companycode,
            }
        )
        if (
            response.data?.statusCode === 200 &&
            response.data?.response?.length > 0
        ) {
            // Return the first active accounting year as current
            return mapApiPeriod(response.data.response[0])
        }
        return undefined
    },
    create: async (period: Omit<Period, 'id'>): Promise<Period> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_PERIOD_MASTER,
            {
                periodid: '00000000-0000-0000-0000-000000000000', // Empty GUID for new records
                periodtypecode: period.periodTypeCode || 'accountingyear',
                periodcode: period.periodCode,
                periodname: period.periodName,
                startdate: period.startDate,
                enddate: period.endDate,
                periodlevel: period.periodLevel || 'year',
                parentperiodid: period.parentPeriodId || null,
                countrycode: period.countryCode || 'IND',
                isactive: period.isActive ?? true,
                metadata: period.metadata || null,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            // API returns UUID string directly in response
            const newPeriodId =
                typeof response.data.response === 'string'
                    ? response.data.response
                    : Date.now().toString()
            return {
                id: newPeriodId,
                ...period,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to create period'
        )
    },
    update: async (id: string, period: Partial<Period>): Promise<Period> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_PERIOD_MASTER,
            {
                periodid: id,
                periodtypecode: period.periodTypeCode,
                periodcode: period.periodCode,
                periodname: period.periodName,
                startdate: period.startDate,
                enddate: period.endDate,
                periodlevel: period.periodLevel,
                parentperiodid: period.parentPeriodId,
                countrycode: period.countryCode,
                isactive: period.isActive,
                metadata: period.metadata,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return { id, ...period } as Period
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to update period'
        )
    },
    delete: async (id: string): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_PERIOD_MASTER,
            {
                periodid: id,
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to delete period'
        )
    },
    lookup: async (
        periodTypeCode?: PeriodTypeCode
    ): Promise<LookupOption[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PERIOD_MASTER,
            {
                periodtypecode: periodTypeCode || 'accountingperiod',
                isactive: true,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map((p: PeriodApiResponse) => ({
                value: p.periodid,
                label: p.periodname,
            }))
        }
        return []
    },
    lookupAccountingPeriods: async (): Promise<LookupOption[]> => {
        return periodService.lookup('accountingperiod')
    },
    lookupUnderwritingYears: async (): Promise<LookupOption[]> => {
        return periodService.lookup('uwyear')
    },
}

// ============================================================================
// RATING AUTHORITY SERVICE
// Now integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface RatingAuthorityApiResponse {
    agencyid: number
    agencycode: string
    agencyname: string
    agencyshortname?: string
    countrycode?: string
    website?: string
    isirdairecognized?: boolean
    isactive?: boolean
}

const mapApiRatingAuthorityToRatingAuthority = (
    ra: RatingAuthorityApiResponse
): RatingAuthority => ({
    id: ra.agencyid.toString(),
    authorityCode: ra.agencycode,
    authorityName: ra.agencyname,
    authorityShortName: ra.agencyshortname || ra.agencycode,
    countryCode: ra.countrycode || '',
    countryName: '',
    website: ra.website || '',
    description: '',
    isIrdaiRecognized: ra.isirdairecognized ?? false,
    isActive: ra.isactive ?? true,
    createdAt: new Date().toISOString(),
    createdBy: '',
    updatedAt: new Date().toISOString(),
    updatedBy: '',
})

export const ratingAuthorityService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RatingAuthority>> => {
        const { regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RATING_AGENCY_MASTER,
            { regcode }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const authorities = response.data.response.map(
                mapApiRatingAuthorityToRatingAuthority
            )
            return paginate(authorities, params, [
                'authorityCode',
                'authorityName',
            ])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },
    get: async (id: string): Promise<RatingAuthority | undefined> => {
        const { regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RATING_AGENCY_MASTER,
            {
                agencycode: id,
                regcode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = Array.isArray(response.data.response)
                ? response.data.response
                : [response.data.response]
            const authority = data.find(
                (ra: RatingAuthorityApiResponse) => ra.agencycode === id
            )
            if (authority) {
                return mapApiRatingAuthorityToRatingAuthority(authority)
            }
        }
        return undefined
    },
    create: async (
        authority: Omit<RatingAuthority, 'id'>
    ): Promise<RatingAuthority> => {
        const { regcode, companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_RATING_AGENCY_MASTER,
            {
                agencyid: 0, // 0 for new
                agencycode: authority.authorityCode,
                agencyname: authority.authorityName,
                countrycode: authority.countryCode,
                website: authority.website,
                isirdairecognized: authority.isIrdaiRecognized ?? false,
                isactive: authority.isActive ?? true,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                id: response.data.response?.toString() || Date.now().toString(),
                ...authority,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to create rating authority'
        )
    },
    update: async (
        id: string,
        authority: Partial<RatingAuthority>
    ): Promise<RatingAuthority> => {
        const { regcode, companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_RATING_AGENCY_MASTER,
            {
                agencyid: parseInt(id, 10), // >0 for update
                agencycode: authority.authorityCode,
                agencyname: authority.authorityName,
                countrycode: authority.countryCode,
                website: authority.website,
                isirdairecognized: authority.isIrdaiRecognized ?? false,
                isactive: authority.isActive ?? true,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return { id, ...authority } as RatingAuthority
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to update rating authority'
        )
    },
    delete: async (id: string): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_RATING_AGENCY_MASTER,
            {
                agencyid: parseInt(id, 10),
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to delete rating authority'
        )
    },
    lookup: async (): Promise<LookupOption[]> => {
        const { regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RATING_AGENCY_MASTER,
            { regcode }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(
                (ra: RatingAuthorityApiResponse) => ({
                    value: ra.agencycode,
                    label: ra.agencyname,
                    active: ra.isactive,
                })
            )
        }
        return []
    },
}

// ============================================================================
// RATING MASTER SERVICE
// Fetches rating codes from GetRatingMaster API (for dropdown population)
// ============================================================================

interface RatingMasterApiResponse {
    ratingid: number
    agencycode: string
    agencyname?: string
    ratingcode: string
    ratingdescription: string
    ratingrank: number
    ratingcategory?: string
    iscbreligible?: boolean
    isactive?: boolean
}

export interface RatingMasterItem {
    id: string
    agencyCode: string
    agencyName: string
    ratingCode: string
    ratingDescription: string
    ratingRank: number
    ratingCategory?: string
    isCbrEligible: boolean
}

const mapApiRatingMaster = (r: RatingMasterApiResponse): RatingMasterItem => ({
    id: r.ratingid.toString(),
    agencyCode: r.agencycode,
    agencyName: r.agencyname || r.agencycode,
    ratingCode: r.ratingcode,
    ratingDescription: r.ratingdescription,
    ratingRank: r.ratingrank,
    ratingCategory: r.ratingcategory,
    isCbrEligible: r.iscbreligible ?? true,
})

export const ratingMasterService = {
    list: async (): Promise<RatingMasterItem[]> => {
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RATING_MASTER,
            {
                regcode: 'TESTING',
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(mapApiRatingMaster)
        }
        return []
    },
    getByAgency: async (agencyCode: string): Promise<RatingMasterItem[]> => {
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RATING_MASTER,
            {
                agencycode: agencyCode,
                regcode: 'TESTING',
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(mapApiRatingMaster)
        }
        return []
    },
    lookup: async (agencyCode?: string): Promise<LookupOption[]> => {
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_RATING_MASTER,
            {
                agencycode: agencyCode || undefined,
                regcode: 'TESTING',
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map((r: RatingMasterApiResponse) => ({
                value: r.ratingcode,
                label: `${r.ratingcode} - ${r.ratingdescription}`,
            }))
        }
        return []
    },
    create: async (
        rating: Omit<RatingMasterItem, 'id'>
    ): Promise<RatingMasterItem> => {
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_RATING_MASTER,
            {
                ratingid: 0,
                agencycode: rating.agencyCode,
                agencyname: rating.agencyName,
                ratingcode: rating.ratingCode,
                ratingdescription: rating.ratingDescription,
                ratingrank: rating.ratingRank,
                ratingcategory: rating.ratingCategory || null,
                iscbreligible: rating.isCbrEligible,
                regcode: 'TESTING',
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                id: response.data.response?.toString() || Date.now().toString(),
                ...rating,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to create rating'
        )
    },
    update: async (
        id: string,
        rating: Partial<RatingMasterItem>
    ): Promise<RatingMasterItem> => {
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_RATING_MASTER,
            {
                ratingid: parseInt(id, 10),
                agencycode: rating.agencyCode,
                agencyname: rating.agencyName,
                ratingcode: rating.ratingCode,
                ratingdescription: rating.ratingDescription,
                ratingrank: rating.ratingRank,
                ratingcategory: rating.ratingCategory || null,
                iscbreligible: rating.isCbrEligible,
                regcode: 'TESTING',
            }
        )
        if (response.data?.statusCode === 200) {
            return { id, ...rating } as RatingMasterItem
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to update rating'
        )
    },
    delete: async (id: string): Promise<boolean> => {
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_RATING_MASTER,
            {
                ratingid: parseInt(id, 10),
                regcode: 'TESTING',
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to delete rating'
        )
    },
}

// ============================================================================
// REINSURER RATING SERVICE (Credit History)
// Integrated with Reinsurance_MS GetReinsurerCreditHistory API
// ============================================================================

interface ReinsurerCreditHistoryApiResponse {
    reinsurercredithistoryid: number
    reinsurercode: string
    reinsurername?: string
    ratingcode: string
    ratingdescription?: string
    agencycode: string
    agencyname?: string
    effectivefrom: string
    effectiveto?: string
    remarks?: string
}

const mapApiCreditHistoryToReinsurerRating = (
    ch: ReinsurerCreditHistoryApiResponse
): ReinsurerRating => ({
    id: ch.reinsurercredithistoryid.toString(),
    reinsurerCode: ch.reinsurercode,
    reinsurerName: ch.reinsurername || ch.reinsurercode,
    ratingCode: ch.ratingcode,
    ratingDescription: ch.ratingdescription || '',
    agencyCode: ch.agencycode,
    agencyName: ch.agencyname || ch.agencycode,
    effectiveFrom: ch.effectivefrom,
    effectiveTo: ch.effectiveto || undefined,
    remarks: ch.remarks || '',
    createdAt: new Date().toISOString(),
    createdBy: '',
    updatedAt: new Date().toISOString(),
    updatedBy: '',
})

export const reinsurerRatingService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<ReinsurerRating>> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_CREDIT_HISTORY,
            {
                companycode,
                regcode: regcode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const ratings = response.data.response.map(
                mapApiCreditHistoryToReinsurerRating
            )
            return paginate(ratings, params, [
                'reinsurerCode',
                'reinsurerName',
                'ratingCode',
                'agencyCode',
            ])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },
    get: async (id: string): Promise<ReinsurerRating | undefined> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_CREDIT_HISTORY,
            {
                companycode,
                regcode: regcode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = Array.isArray(response.data.response)
                ? response.data.response
                : [response.data.response]
            const ch = data.find(
                (r: ReinsurerCreditHistoryApiResponse) =>
                    r.reinsurercredithistoryid.toString() === id
            )
            if (ch) {
                return mapApiCreditHistoryToReinsurerRating(ch)
            }
        }
        return undefined
    },
    getByReinsurer: async (
        reinsurerCode: string
    ): Promise<ReinsurerRating[]> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_CREDIT_HISTORY,
            {
                reinsurercode: reinsurerCode,
                companycode,
                regcode: regcode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(
                mapApiCreditHistoryToReinsurerRating
            )
        }
        return []
    },
    getByAgency: async (agencyCode: string): Promise<ReinsurerRating[]> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_CREDIT_HISTORY,
            {
                agencycode: agencyCode,
                companycode,
                regcode: regcode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(
                mapApiCreditHistoryToReinsurerRating
            )
        }
        return []
    },
    create: async (
        rating: Omit<ReinsurerRating, 'id'>
    ): Promise<ReinsurerRating> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_CREDIT_HISTORY,
            {
                reinsurercredithistoryid: 0,
                reinsurercode: rating.reinsurerCode,
                ratingcode: rating.ratingCode,
                agencycode: rating.agencyCode,
                effectivefrom: rating.effectiveFrom,
                effectiveto: rating.effectiveTo || null,
                remarks: rating.remarks || null,
                companycode,
                regcode: regcode,
            }
        )
        console.log(rating, '->payload2')

        if (response.data?.statusCode === 200) {
            return {
                id: response.data.response?.toString() || Date.now().toString(),
                ...rating,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to create credit history'
        )
    },
    update: async (
        id: string,
        rating: Partial<ReinsurerRating>
    ): Promise<ReinsurerRating> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_CREDIT_HISTORY,
            {
                reinsurercredithistoryid: parseInt(id, 10),
                reinsurercode: rating.reinsurerCode,
                ratingcode: rating.ratingCode,
                agencycode: rating.agencyCode,
                effectivefrom: rating.effectiveFrom,
                effectiveto: rating.effectiveTo || null,
                remarks: rating.remarks || null,
                companycode: companycode,
                regcode: regcode,
            }
        )
        console.log(rating, '->payload1')
        if (response.data?.statusCode === 200) {
            return { id, ...rating } as ReinsurerRating
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to update credit history'
        )
    },
    delete: async (id: string): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_REINSURER_CREDIT_HISTORY,
            {
                reinsurercredithistoryid: parseInt(id, 10),
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to delete credit history'
        )
    },
    lookup: async (): Promise<LookupOption[]> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_CREDIT_HISTORY,
            {
                companycode,
                regcode: regcode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(
                (ch: ReinsurerCreditHistoryApiResponse) => ({
                    value: ch.reinsurercredithistoryid.toString(),
                    label: `${ch.reinsurercode} - ${ch.ratingcode} (${ch.agencycode})`,
                })
            )
        }
        return []
    },
}

// ============================================================================
// PI/GNPI MASTER SERVICE
// Now integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface PiGnpiApiResponse {
    pignpimasterid: number
    yearid: number
    lobcode: string
    lobname: string
    grosspremium: number
    netpremium: number
    pipercentage: number
    gnpiamount: number
    currencyid?: number
}

const mapApiPiGnpi = (pg: PiGnpiApiResponse): PiGnpiMaster => ({
    id: pg.pignpimasterid.toString(),
    yearId: pg.yearid,
    lobCode: pg.lobcode,
    lobName: pg.lobname,
    grossPremium: pg.grosspremium,
    netPremium: pg.netpremium,
    piPercentage: pg.pipercentage,
    gnpiAmount: pg.gnpiamount,
    currencyId: pg.currencyid,
    createdAt: new Date().toISOString(),
    createdBy: '',
    updatedAt: new Date().toISOString(),
    updatedBy: '',
})

export const piGnpiService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<PiGnpiMaster>> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PI_GNPI_MASTER,
            { companycode }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const items = response.data.response.map(mapApiPiGnpi)
            return paginate(items, params, ['lobCode', 'lobName'])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },
    get: async (id: string): Promise<PiGnpiMaster | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PI_GNPI_MASTER,
            { companycode }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = Array.isArray(response.data.response)
                ? response.data.response
                : [response.data.response]
            const item = data.find(
                (pg: PiGnpiApiResponse) => pg.pignpimasterid.toString() === id
            )
            if (item) {
                return mapApiPiGnpi(item)
            }
        }
        return undefined
    },
    getByYear: async (yearId: number): Promise<PiGnpiMaster[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PI_GNPI_MASTER,
            {
                yearid: yearId,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(mapApiPiGnpi)
        }
        return []
    },
    getByLob: async (lobCode: string): Promise<PiGnpiMaster[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PI_GNPI_MASTER,
            {
                lobcode: lobCode,
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(mapApiPiGnpi)
        }
        return []
    },
    create: async (item: Omit<PiGnpiMaster, 'id'>): Promise<PiGnpiMaster> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_PI_GNPI_MASTER,
            {
                pignpimasterid: 0,
                yearid: item.yearId,
                lobcode: item.lobCode,
                lobname: item.lobName,
                grosspremium: item.grossPremium,
                netpremium: item.netPremium,
                pipercentage: item.piPercentage,
                gnpiamount: item.gnpiAmount,
                currencyid: item.currencyId,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                id: response.data.response?.toString() || Date.now().toString(),
                ...item,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to create PI/GNPI record'
        )
    },
    update: async (
        id: string,
        item: Partial<PiGnpiMaster>
    ): Promise<PiGnpiMaster> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_PI_GNPI_MASTER,
            {
                pignpimasterid: parseInt(id, 10),
                yearid: item.yearId,
                lobcode: item.lobCode,
                lobname: item.lobName,
                grosspremium: item.grossPremium,
                netpremium: item.netPremium,
                pipercentage: item.piPercentage,
                gnpiamount: item.gnpiAmount,
                currencyid: item.currencyId,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return { id, ...item } as PiGnpiMaster
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to update PI/GNPI record'
        )
    },
    delete: async (id: string): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_PI_GNPI_MASTER,
            {
                pignpimasterid: parseInt(id, 10),
                companycode,
            }
        )
        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value ||
                'Failed to delete PI/GNPI record'
        )
    },
    lookup: async (): Promise<LookupOption[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PI_GNPI_MASTER,
            { companycode }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map((pg: PiGnpiApiResponse) => ({
                value: pg.pignpimasterid.toString(),
                label: `${pg.lobname} (${pg.lobcode})`,
            }))
        }
        return []
    },
}

// ============================================================================
// GRADING SERVICE
// ============================================================================

export const gradingService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<Grading>> => {
        await delay()
        return paginate(mockGradings, params, ['productName', 'departmentName'])
    },
    get: async (id: string): Promise<Grading | undefined> => {
        await delay()
        return findById(mockGradings, id)
    },
    getByProduct: async (productId: string): Promise<Grading | undefined> => {
        await delay()
        return mockGradings.find((g) => g.productId === productId)
    },
}

// ============================================================================
// PML CONFIGURATION SERVICE
// ============================================================================

export const pmlConfigurationService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<PmlConfiguration>> => {
        await delay()
        return paginate(mockPmlConfigurations, params, [
            'productCode',
            'productName',
            'lobName',
        ])
    },
    get: async (id: string): Promise<PmlConfiguration | undefined> => {
        await delay()
        return findById(mockPmlConfigurations, id)
    },
    getByProduct: async (productId: string): Promise<PmlConfiguration[]> => {
        await delay()
        return mockPmlConfigurations.filter(
            (pml) => pml.productId === productId
        )
    },
}

// ============================================================================
// TREATY SERVICE
// Now integrated with Reinsurance_MS
// ============================================================================

// API Response Types (New TreatySetup API)
export interface TreatyApiResponse {
    ritreatysetupid: string
    treatyid: string
    treatycode: string
    treatyname: string
    treatyuin: string | null
    treatytypecode: string // QUOTASHARE, NETRETENTION, OBLIGATORY, etc.
    treatycategory: string // PROP or NONPROP
    businesstype: string
    reinsurancetype: string
    isretrocession: boolean
    isreciprocal?: boolean
    ratebasis: string
    rate?: number | null
    basisforcalculation?: string | null
    fromeffectivedate: string
    toeffectivedate: string
    fromuwdate?: string | null
    touwdate?: string | null
    uwyear?: string | null
    accountingperiod?: string | null
    currencycode: string
    settlementfrequency?: string | null
    reinsurancemethod: string
    accountingbasis?: string | null
    noticeperiodofcancellation: number | null
    treatylimit: number | null
    aggregateannualtreatylimit: number | null
    cashcalllimit: number | null
    premiumreservepercentage: number | null
    premiumreserveholdingperiod: number | null
    lossreservepercentage: number | null
    lossreserveholdingperiod: number | null
    approvalstatus: string
    approvedby: string | null
    approveddate: string | null
    versionno: number
    parenttreatyid: string | null
    remarks: string | null
    sortorder: number
    isactive: boolean
    regcode: string
    companycode: string
    metadata: Record<string, unknown> | null
    addeddate: string
    updateddate: string | null
    addedby: string
    updatedby: string | null
    isdeleted: boolean
    reinsurers?: TreatyReinsurerApiResponse[]
}

interface TreatyReinsurerApiResponse {
    treatyreinsurereid: number
    treatycode: string
    reinsurercode: string
    reinsurername?: string
    sharepercentage: number
    shareamount?: number
    reinsurerole: string
    signedlinepercentage?: number
    writtenlinepercentage?: number
    brokeragepaidby?: string
    participationpercent?: number
    commissiontype?: string
    fixedcommissionrate?: number
    isprofitcommission?: boolean
    isbrokeragepaidbyri?: boolean
    fromeffectivedate?: string
    toeffectivedate?: string
    brokercode?: string
    brokerpercentage?: number
    settlementwith?: string
    status: string
}

// Map treaty type code to category
const mapTreatyTypeCodeToCategory = (
    treatytypecode: string
): 'proportional' | 'non_proportional' => {
    // Proportional types: QUOTASHARE, SURPLUS, OBLIGATORY, etc.
    // Non-proportional types: EXCESSOFLOSS, STOPLOSS, CATXL, etc.
    const proportionalTypes = [
        'QUOTASHARE',
        'SURPLUS',
        'OBLIGATORY',
        'NETRETENTION',
        'FACULTATIVE',
        'POOL',
    ]
    const code = treatytypecode?.toUpperCase() || ''
    return proportionalTypes.includes(code)
        ? 'proportional'
        : 'non_proportional'
}

// Map API reinsurer to TreatyReinsurer
const mapApiReinsurerToTreatyReinsurer = (
    r: TreatyReinsurerApiResponse
): import('@/types/reinsurance').TreatyReinsurer => ({
    id: r.treatyreinsurereid.toString(),
    reinsurerId: r.reinsurercode,
    reinsurerName: r.reinsurername || r.reinsurercode,
    reinsurerCode: r.reinsurercode,
    sharePercentage: r.sharepercentage,
    isLeader: r.reinsurerole === 'LEADER',
    effectiveFrom: r.fromeffectivedate || '',
    effectiveTo: r.toeffectivedate,
    bankAccounts: [],
    brokerId: r.brokercode,
    brokeragePercentage: r.brokerpercentage,
})

// Map API treaty setup to our Treaty type
const mapApiTreatyToTreaty = (
    t: TreatyApiResponse,
    reinsurers: TreatyReinsurerApiResponse[] = []
): Treaty => {
    const category = mapTreatyTypeCodeToCategory(t.treatytypecode)
    // Use treatytypecode directly from API (e.g., "QUOTASHARE", "OBLIGATORY")
    const subtype = t.treatytypecode?.toLowerCase() || ''

    // Find leader reinsurer
    const leaderReinsurer = reinsurers.find((r) => r.reinsurerole === 'LEADER')

    return {
        id: t.ritreatysetupid || t.treatyid,
        treatyCode: t.treatycode,
        treatyName: t.treatyname,
        treatyShortName: t.treatycode,
        treatyType: category,
        proportionalType:
            category === 'proportional'
                ? (subtype as import('@/types/reinsurance').ProportionalTreatyType)
                : undefined,
        nonProportionalType:
            category === 'non_proportional'
                ? (subtype as import('@/types/reinsurance').NonProportionalTreatyType)
                : undefined,
        status: (t.status ||
            t.approvalstatus ||
            'DRAFT') as import('@/types/reinsurance').TreatyStatus,
        financialYearId: t.uwyear?.toString() || '',
        financialYear: t.uwyear?.toString() || '',
        generalParticulars: {
            leaderReinsurerId: leaderReinsurer?.reinsurercode,
            leaderReinsurerName:
                leaderReinsurer?.reinsurername ||
                leaderReinsurer?.reinsurercode,
            isReciprocal: t.isretrocession || false,
            claimSettlementPeriod: 30,
        },
        duration: {
            effectiveFrom: t.fromeffectivedate,
            effectiveTo: t.toeffectivedate,
            automaticRenewal: false,
            cancellationNoticeDays: t.noticeperiodofcancellation || 90,
        },
        accountingInfo: {
            accountingSystem: 'clean_cut',
            accountingBasis: 'loss_occurring',
            accountingPeriodType: 'quarterly',
            unearnedPremiumReservePercentage: 0,
            outstandingLossReservePercentage: 0,
            ibnrReservePercentage: 0,
        },
        reinsurers: reinsurers.map(mapApiReinsurerToTreatyReinsurer),
        estimatedPremiums: [],
        territoryCoverage: [],
        createdAt: t.addeddate,
        createdBy: t.addedby,
        updatedAt: t.updateddate || t.addeddate,
        updatedBy: t.updatedby || t.addedby,
        effectiveFrom: t.fromeffectivedate,
        effectiveTo: t.toeffectivedate,
        uwFrom: t.fromuwdate || undefined,
        uwTo: t.touwdate || undefined,
    }
}

// Request payload types
interface TreatyListRequest {
    treatyid?: number
    treatycode?: string
    treatytype?: string
    treatycategory?: string
    yearcode?: string
    status?: string
    companycode: string
}

interface TreatySaveRequest {
    treatyid: number | string // 0 for create, GUID string for update
    treatycode: string
    treatyname: string
    treatytype: string
    treatycategory: string
    leaderfollower?: string
    isreciprocal?: boolean
    uwiyear?: number
    yearcode?: string
    inceptiondate?: string
    expirydate?: string
    renewaldate?: string
    noticeperioddays?: number
    accountingbasis?: string
    currencyid?: number
    brokercode?: string
    approvalstatus?: string
    versionno?: number
    parenttreatycode?: string
    status?: string
    remarks?: string
    companycode: string
    regcode: string
}

// ============================================================================
// TREATY TYPE MASTER SERVICE
// Integrated with Reinsurance_MS for full CRUD operations
// ============================================================================

interface TreatyTypeMasterApiResponse {
    treatytypeid: number
    treatytypecode: string
    treatytypename: string
    treatycategory: string
    treatysubtype: string
    description: string | null
    sortorder: number
    isactive: boolean
    isdeleted: boolean
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
    regcode: string
    companycode: string
    metadata: Record<string, unknown> | null
}

import type { TreatyTypeMaster } from '@/types/reinsurance/masters.types'

const mapApiTreatyTypeToTreatyTypeMaster = (
    treatyType: TreatyTypeMasterApiResponse
): TreatyTypeMaster => ({
    treatytypeid: treatyType.treatytypeid,
    treatytypecode: treatyType.treatytypecode,
    treatytypename: treatyType.treatytypename,
    treatycategory:
        treatyType.treatycategory?.toUpperCase() === 'PROP' ||
        treatyType.treatycategory?.toLowerCase() === 'proportional'
            ? 'proportional'
            : 'nonproportional',
    treatysubtype: treatyType.treatysubtype,
    description: treatyType.description,
    sortorder: treatyType.sortorder ?? 0,
    isactive: treatyType.isactive ?? true,
    isdeleted: treatyType.isdeleted ?? false,
    addedby: treatyType.addedby,
    addeddate: treatyType.addeddate,
    updatedby: treatyType.updatedby,
    updateddate: treatyType.updateddate,
    regcode: treatyType.regcode,
    companycode: treatyType.companycode,
    metadata: treatyType.metadata,
})

export const treatyTypeService = {
    /**
     * List all treaty types with pagination
     */
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<TreatyTypeMaster>> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_TYPE_MASTER,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const treatyTypes = response.data.response.map(
                mapApiTreatyTypeToTreatyTypeMaster
            )
            return paginate(treatyTypes, params, [
                'treatytypecode',
                'treatytypename',
            ])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },

    /**
     * Get a single treaty type by ID
     */
    get: async (id: string): Promise<TreatyTypeMaster | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_TYPE_MASTER,
            {
                treatytypeid: parseInt(id, 10),
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            const data = Array.isArray(response.data.response)
                ? response.data.response
                : [response.data.response]
            const treatyType = data.find(
                (t: TreatyTypeMasterApiResponse) =>
                    t.treatytypeid.toString() === id
            )
            if (treatyType) {
                return mapApiTreatyTypeToTreatyTypeMaster(treatyType)
            }
        }
        return undefined
    },

    /**
     * Get active treaty types for dropdown/lookup
     */
    getActive: async (): Promise<TreatyTypeMaster[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_TYPE_MASTER,
            {
                companycode,
                isactive: true,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response
                .map(mapApiTreatyTypeToTreatyTypeMaster)
                .filter((t: TreatyTypeMaster) => t.isactive && !t.isdeleted)
        }
        return []
    },

    /**
     * Get treaty types as lookup options
     */
    lookup: async (): Promise<LookupOption[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_TYPE_MASTER,
            {
                companycode,
            }
        )
        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response
                .filter(
                    (t: TreatyTypeMasterApiResponse) =>
                        t.isactive && !t.isdeleted
                )
                .map((t: TreatyTypeMasterApiResponse) => ({
                    value: t.treatytypecode,
                    label: t.treatytypename,
                }))
        }
        return []
    },

    /**
     * Create a new treaty type
     */
    create: async (
        treatyType: Omit<
            TreatyTypeMaster,
            | 'treatytypeid'
            | 'addedby'
            | 'addeddate'
            | 'updatedby'
            | 'updateddate'
            | 'isdeleted'
        >
    ): Promise<TreatyTypeMaster> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_TREATY_TYPE_MASTER,
            {
                treatytypeid: 0,
                treatytypecode: treatyType.treatytypecode,
                treatytypename: treatyType.treatytypename,
                treatycategory: treatyType.treatycategory?.toUpperCase(),
                treatysubtype: treatyType.treatysubtype,
                description: treatyType.description || null,
                sortorder: treatyType.sortorder ?? 0,
                isactive: treatyType.isactive ?? true,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                ...treatyType,
                treatytypeid: response.data.response || Date.now(),
                isdeleted: false,
                addedby: '',
                addeddate: new Date().toISOString(),
                updatedby: null,
                updateddate: null,
            }
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to create treaty type'
        )
    },

    /**
     * Update an existing treaty type
     */
    update: async (
        id: string,
        treatyType: Partial<TreatyTypeMaster>
    ): Promise<TreatyTypeMaster> => {
        const { companycode, regcode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_TREATY_TYPE_MASTER,
            {
                treatytypeid: parseInt(id, 10),
                treatytypecode: treatyType.treatytypecode,
                treatytypename: treatyType.treatytypename,
                treatycategory: treatyType.treatycategory?.toUpperCase(),
                treatysubtype: treatyType.treatysubtype,
                description: treatyType.description || null,
                sortorder: treatyType.sortorder,
                isactive: treatyType.isactive,
                companycode,
                regcode,
            }
        )
        if (response.data?.statusCode === 200) {
            return {
                ...treatyType,
                treatytypeid: parseInt(id, 10),
            } as TreatyTypeMaster
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to update treaty type'
        )
    },

    /**
     * Delete a treaty type
     */
    delete: async (id: string): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_TREATY_TYPE_MASTER,
            {
                treatytypeid: parseInt(id, 10),
                companycode,
            }
        )
        return response.data?.statusCode === 200
    },
}

export const treatyService = {
    list: async (
        params: PaginationRequest & {
            treatyCategory?: string
            status?: string
            yearcode?: string
        }
    ): Promise<PaginatedResponse<Treaty>> => {
        const { companycode } = getSelectedConfig()
        const requestPayload: TreatyListRequest = {
            companycode,
        }

        // Add optional filters
        if (params.treatyCategory) {
            requestPayload.treatycategory = params.treatyCategory
        }
        if (params.status) {
            requestPayload.status = params.status
        }
        if (params.yearcode) {
            requestPayload.yearcode = params.yearcode
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP,
            requestPayload
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const treaties = response.data.response

            // Map treaties (reinsurer data comes from treaty response if available)
            const mappedTreaties = treaties.map((t: TreatyApiResponse) =>
                mapApiTreatyToTreaty(t, t.reinsurers || [])
            )

            return paginate(mappedTreaties, params, [
                'treatyCode',
                'treatyName',
            ])
        }
        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },

    get: async (id: string): Promise<Treaty | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP,
            {
                treatyid: id,
                companycode,
            }
        )

        if (
            response.data?.statusCode === 200 &&
            response.data?.response?.length > 0
        ) {
            const treaty = response.data.response[0]
            return mapApiTreatyToTreaty(treaty, treaty.reinsurers || [])
        }
        return undefined
    },

    /**
     * Get raw treaty data by ID (preserves all API fields for editing)
     */
    getRawById: async (id: string): Promise<TreatyApiResponse | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP,
            {
                treatyid: id,
                companycode,
            }
        )

        if (
            response.data?.statusCode === 200 &&
            response.data?.response?.length > 0
        ) {
            return response.data.response[0]
        }
        return undefined
    },

    /**
     * Get raw treaty data by code (preserves all API fields for editing)
     */
    getRawByCode: async (
        treatyCode: string
    ): Promise<TreatyApiResponse | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP,
            {
                treatycode: treatyCode,
                companycode,
            }
        )

        if (
            response.data?.statusCode === 200 &&
            response.data?.response?.length > 0
        ) {
            return response.data.response[0]
        }
        return undefined
    },

    getByCode: async (treatyCode: string): Promise<Treaty | undefined> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP,
            {
                treatycode: treatyCode,
                companycode,
            }
        )

        if (
            response.data?.statusCode === 200 &&
            response.data?.response?.length > 0
        ) {
            const treaty = response.data.response[0]
            return mapApiTreatyToTreaty(treaty, [])
        }
        return undefined
    },

    getByStatus: async (status: string): Promise<Treaty[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP,
            {
                status,
                companycode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map((t: TreatyApiResponse) =>
                mapApiTreatyToTreaty(t, [])
            )
        }
        return []
    },

    create: async (treaty: Partial<Treaty>): Promise<Treaty> => {
        const { companycode, regcode } = getSelectedConfig()

        // Map our Treaty type back to API format
        const treatyTypeMap: Record<string, string> = {
            quota_share: 'QUOTASHARE',
            surplus: 'SURPLUS',
            risk_xl: 'EXCESSOFLOSS',
            stop_loss: 'STOPLOSS',
            fac_obligatory: 'FACULTATIVE',
            catastrophe_xl: 'CATXL',
        }

        const subtype =
            treaty.treatyType === 'proportional'
                ? treaty.proportionalType
                : treaty.nonProportionalType

        const payload: TreatySaveRequest = {
            treatyid: 0,
            treatycode: treaty.treatyCode || '',
            treatyname: treaty.treatyName || '',
            treatytype: treatyTypeMap[subtype || ''] || 'QUOTASHARE',
            treatycategory:
                treaty.treatyType === 'proportional'
                    ? 'PROPORTIONAL'
                    : 'NONPROPORTIONAL',
            leaderfollower: 'LEADER',
            isreciprocal: treaty.generalParticulars?.isReciprocal || false,
            yearcode: treaty.financialYear,
            inceptiondate: treaty.duration?.effectiveFrom,
            expirydate: treaty.duration?.effectiveTo,
            accountingbasis:
                treaty.accountingInfo?.accountingBasis === 'risk_attachment'
                    ? 'RISKSATTACHING'
                    : 'LOSSESOCCURRING',
            approvalstatus: 'DRAFT',
            status: 'ACTV',
            companycode,
            regcode,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_TREATY_SETUP,
            payload
        )

        if (response.data?.statusCode === 200) {
            const newId =
                response.data.response?.toString() || Date.now().toString()
            return {
                ...treaty,
                id: newId,
                treatyCode: treaty.treatyCode || '',
                treatyName: treaty.treatyName || '',
                treatyShortName: treaty.treatyCode || '',
                treatyType: treaty.treatyType || 'proportional',
                status: 'draft',
                financialYearId: treaty.financialYear || '',
                financialYear: treaty.financialYear || '',
                generalParticulars: treaty.generalParticulars || {
                    isReciprocal: false,
                    claimSettlementPeriod: 30,
                },
                duration: treaty.duration || {
                    effectiveFrom: '',
                    effectiveTo: '',
                    automaticRenewal: false,
                    cancellationNoticeDays: '',
                },
                accountingInfo: treaty.accountingInfo || {
                    accountingSystem: 'clean_cut',
                    accountingBasis: 'risk_attachment',
                    accountingPeriodType: 'quarterly',
                    unearnedPremiumReservePercentage: 0,
                    outstandingLossReservePercentage: 0,
                    ibnrReservePercentage: 0,
                },
                reinsurers: [],
                estimatedPremiums: [],
                territoryCoverage: [],
                createdAt: new Date().toISOString(),
                createdBy: '',
                updatedAt: new Date().toISOString(),
                updatedBy: '',
            } as Treaty
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to create treaty'
        )
    },

    update: async (id: string, treaty: Partial<Treaty>): Promise<Treaty> => {
        const { companycode, regcode } = getSelectedConfig()

        const treatyTypeMap: Record<string, string> = {
            quota_share: 'QUOTASHARE',
            surplus: 'SURPLUS',
            risk_xl: 'EXCESSOFLOSS',
            stop_loss: 'STOPLOSS',
            fac_obligatory: 'FACULTATIVE',
            catastrophe_xl: 'CATXL',
        }

        const subtype =
            treaty.treatyType === 'proportional'
                ? treaty.proportionalType
                : treaty.nonProportionalType

        const statusMap: Record<string, string> = {
            draft: 'DRAFT',
            pending_approval: 'PENDING',
            approved: 'APPROVED',
            confirmed: 'ACTIVE',
            expired: 'EXPIRED',
            cancelled: 'CANCELLED',
        }

        const payload: TreatySaveRequest = {
            treatyid: id,
            treatycode: treaty.treatyCode || '',
            treatyname: treaty.treatyName || '',
            treatytype: treatyTypeMap[subtype || ''] || 'QUOTASHARE',
            treatycategory:
                treaty.treatyType === 'proportional'
                    ? 'PROPORTIONAL'
                    : 'NONPROPORTIONAL',
            isreciprocal: treaty.generalParticulars?.isReciprocal,
            yearcode: treaty.financialYear,
            inceptiondate: treaty.duration?.effectiveFrom,
            expirydate: treaty.duration?.effectiveTo,
            accountingbasis:
                treaty.accountingInfo?.accountingBasis === 'risk_attachment'
                    ? 'RISKSATTACHING'
                    : 'LOSSESOCCURRING',
            status: statusMap[treaty.status || 'draft'] || 'ACTIVE',
            companycode,
            regcode,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_TREATY_SETUP,
            payload
        )

        if (response.data?.statusCode === 200) {
            return {
                ...treaty,
                id,
                updatedAt: new Date().toISOString(),
            } as Treaty
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to update treaty'
        )
    },

    delete: async (id: string): Promise<boolean> => {
        if (!id) {
            throw new Error('Treaty ID is required for deletion')
        }

        console.log('Deleting treaty with payload:', { ritreatysetupid: id }) // Debug log

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_TREATY_WITH_DETAILS,
            {
                ritreatysetupid: id,
            }
        )

        if (response.data?.statusCode === 200) {
            return true
        }
        throw new Error(
            response.data?.message?.[0]?.value || 'Failed to delete treaty'
        )
    },

    /**
     * Save or update a TreatyTypeMaster record
     */
    saveTreatyType: async (data: {
        treatytypeid?: number
        treatytypecode: string
        treatytypename: string
        treatycategory: string
        treatysubtype: string
        description?: string
        sortorder?: number
        isactive?: boolean
        // Additional required fields
        businesstype: string
        reinsurancetype: string
        reinsurancemethod: string
        currencycode: string
        fromeffectivedate: string
        toeffectivedate: string
        renewaldate: string
    }): Promise<{ success: boolean; data?: number; errors?: string[] }> => {
        const { companycode, regcode } = getSelectedConfig()

        // Map subtype to API treaty type code
        const treatyTypeCodeMap: Record<string, string> = {
            quota_share: 'QUOTASHARE',
            surplus: 'SURPLUS',
            facultative_obligatory: 'FACULTATIVE',
            excess_of_loss: 'EXCESSOFLOSS',
            stop_loss: 'STOPLOSS',
            catastrophe: 'CATXL',
        }

        const payload = {
            treatytypeid: data.treatytypeid || 0,
            treatycode: data.treatytypecode,
            treatyname: data.treatytypename,
            treatytypecode:
                treatyTypeCodeMap[data.treatysubtype] ||
                data.treatysubtype.toUpperCase().replace(/_/g, ''),
            treatycategory: data.treatycategory.toUpperCase(),
            treatysubtype: data.treatysubtype,
            description: data.description || null,
            sortorder: data.sortorder || 1,
            isactive: data.isactive ?? true,
            // Additional required fields
            businesstype: data.businesstype,
            reinsurancetype: data.reinsurancetype,
            reinsurancemethod: data.reinsurancemethod,
            currencycode: data.currencycode,
            fromeffectivedate: data.fromeffectivedate,
            toeffectivedate: data.toeffectivedate,
            renewaldate: data.renewaldate,
            companycode,
            regcode,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_TREATY_SETUP,
            payload
        )

        if (response.data?.statusCode === 200) {
            return {
                success: true,
                data: response.data?.response || data.treatytypeid,
            }
        }

        // Handle validation errors
        const errors =
            response.data?.message?.map((m: { value: string }) => m.value) || []
        return { success: false, errors }
    },

    lookup: async (): Promise<LookupOption[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP,
            {
                companycode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map((t: TreatyApiResponse) => ({
                value: t.treatyid,
                label: `${t.treatycode} - ${t.treatyname}`,
                code: t.treatycode,
            }))
        }
        return []
    },

    // ========================================================================
    // TREATY REINSURER DISTRIBUTION APIs
    // ========================================================================

    /**
     * Get reinsurers for a treaty
     */
    getReinsurers: async (
        treatycode: string
    ): Promise<TreatyReinsurerApiResponse[]> => {
        const { companycode } = getSelectedConfig()
        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_TREATY_REINSURER,
            {
                treatycode,
                companycode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response
        }
        return []
    },

    /**
     * Save a single treaty reinsurer (create or update)
     */
    saveReinsurer: async (data: {
        treatyreinsurereid?: number
        treatycode: string
        reinsurercode: string
        sharepercentage: number
        reinsurerole: string
        signedlinepercentage?: number
        writtenlinepercentage?: number
        brokeragepaidby?: string
        participationpercent: number
        commissiontype?: string
        fixedcommissionrate?: number
        isprofitcommission?: boolean
        isbrokeragepaidbyri?: boolean
        fromeffectivedate?: string
        toeffectivedate?: string
        brokercode?: string
        brokerpercentage?: number
        settlementwith?: string
        status?: string
    }): Promise<{ success: boolean; data?: number; errors?: string[] }> => {
        const { companycode, regcode } = getSelectedConfig()

        const payload = {
            treatyreinsurereid: data.treatyreinsurereid || 0,
            treatycode: data.treatycode,
            reinsurercode: data.reinsurercode,
            sharepercentage: data.sharepercentage || data.participationpercent,
            reinsurerole: data.reinsurerole === 'LEAD' ? 'LEADER' : 'FOLLOWER',
            signedlinepercentage:
                data.signedlinepercentage || data.participationpercent,
            writtenlinepercentage:
                data.writtenlinepercentage || data.participationpercent,
            brokeragepaidby: data.brokeragepaidby || 'INSURER',
            participationpercent: data.participationpercent,
            commissiontype: data.commissiontype || 'FIXED',
            fixedcommissionrate: data.fixedcommissionrate || 0,
            isprofitcommission: data.isprofitcommission ?? false,
            isbrokeragepaidbyri: data.isbrokeragepaidbyri ?? false,
            fromeffectivedate: data.fromeffectivedate || null,
            toeffectivedate: data.toeffectivedate || null,
            brokercode: data.brokercode || null,
            brokerpercentage: data.brokerpercentage || 0,
            settlementwith: data.settlementwith || 'REINSURER',
            status: data.status || 'ACTIVE',
            companycode,
            regcode,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_TREATY_REINSURER,
            payload
        )

        if (response.data?.statusCode === 200) {
            return {
                success: true,
                data: response.data?.response,
            }
        }

        const errors =
            response.data?.message?.map((m: { value: string }) => m.value) || []
        return { success: false, errors }
    },

    /**
     * Delete a treaty reinsurer
     */
    deleteReinsurer: async (
        treatyreinsurereid: number
    ): Promise<{ success: boolean; errors?: string[] }> => {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_TREATY_REINSURER,
            {
                treatyreinsurereid,
                companycode,
            }
        )

        if (response.data?.statusCode === 200) {
            return { success: true }
        }

        const errors =
            response.data?.message?.map((m: { value: string }) => m.value) || []
        return { success: false, errors }
    },

    /**
     * Delete a reinsurer distribution
     */
    deleteReinsurerDistribution: async (
        rireinsurerdistributionid: string | number
    ): Promise<{ success: boolean; errors?: string[] }> => {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_REINSURER_DISTRIBUTION,
            {
                rireinsurerdistributionid,
                companycode,
            }
        )

        if (response.data?.statusCode === 200) {
            return { success: true }
        }

        const errors =
            response.data?.message?.map((m: { value: string }) => m.value) || []
        return { success: false, errors }
    },

    /**
     * Get reinsurer commission setup
     */
    getReinsurerCommissionSetup: async (params: {
        rireinsurercommissionsetupid?: string
        rireinsurerdistributionid?: string
        treatycode?: string
        reinsurercode?: string
        setuptype?: string
        companycode?: string
        regcode?: string
    }): Promise<{
        commissions: Array<{
            rireinsurercommissionsetupid: string
            commissionrate: number
            setuptype: string
            minpercentage: number
            maxpercentage: number
            slidingscalebasis: string
            fromeffectivedate: string
            toeffectivedate: string
            isactive: boolean
        }>
    }> => {
        const { companycode, regcode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_COMMISSION_SETUP,
            {
                rireinsurercommissionsetupid:
                    params.rireinsurercommissionsetupid,
                rireinsurerdistributionid: params.rireinsurerdistributionid,
                treatycode: params.treatycode,
                reinsurercode: params.reinsurercode,
                setuptype: params.setuptype,
                companycode: params.companycode || companycode,
                regcode: params.regcode || regcode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return { commissions: response.data.response }
        }

        return { commissions: [] }
    },

    /**
     * Delete a reinsurer commission setup
     */
    deleteReinsurerCommissionSetup: async (
        rireinsurercommissionsetupid: string | number
    ): Promise<{ success: boolean; errors?: string[] }> => {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_REINSURER_COMMISSION_SETUP,
            {
                rireinsurercommissionsetupid,
                companycode,
            }
        )

        if (response.data?.statusCode === 200) {
            return { success: true }
        }

        const errors =
            response.data?.message?.map((m: { value: string }) => m.value) || []
        return { success: false, errors }
    },

    /**
     * Get reinsurer distribution
     */
    getReinsurerDistribution: async (params: {
        treatycode?: string
        reinsurercode?: string
        companycode?: string
    }): Promise<{
        data: TreatyReinsurerApiResponse[]
    }> => {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_REINSURER_DISTRIBUTION,
            {
                treatycode: params.treatycode,
                reinsurercode: params.reinsurercode,
                companycode: params.companycode || companycode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return { data: response.data.response }
        }

        return { data: [] }
    },

    /**
     * Save treaty with all details (composite API for new treaties)
     * Payload structure matches SaveTreatyWithDetails API
     */
    saveTreatyWithDetails: async (data: {
        treaty: {
            ritreatysetupid?: number
            treatycode: string | null
            treatyuin?: string
            treatyname: string
            treatytypecode: string
            treatycategory: string
            isreciprocal?: boolean
            isretrocession?: boolean
            fromeffectivedate: string
            toeffectivedate?: string
            fromuwdate?: string | null
            touwdate?: string | null
            businesstype: string
            reinsurancetype: string
            noticeperiodofcancellation?: number | null
            settlementfrequency?: string
            aggregateannualtreatylimit?: number | null
            cashcalllimit?: number | null
            ratebasis: string
            rate?: number | null
            basisforcalculation?: string | null
            accountingbasis: string
            currencycode: string
            premiumreserve?: number | null
            premiumreserveholdingperiod?: number | null
            lossreserve?: number | null
            lossreserveholdingperiod?: number | null
            status?: string
            approvalstatus?: string
            approvedby?: string | null
            approveddate?: string | null
            versionno?: number
            parenttreatyid?: number | null
            remarks?: string | null
            reinsurers: Array<{
                rireinsurerdistributionid?: number
                treatycode: string
                reinsurercode: string
                reinsurerrole: string
                participationpercent: number
                commissiontype: string
                fixedcommissionrate: number
                isprofitcommission: boolean
                brokeragepaidby?: string
                brokercode?: string
                brokerpercentage?: number
                settlementwith: string
                fromeffectivedate: string
                toeffectivedate?: string
                fromuwdate?: string | null
                touwdate?: string | null
                collateralflag?: boolean
                collateraltype?: string | null
                withheldpercentage?: number | null
                isactive: boolean
                commissions?: Array<{
                    rireinsurercommissionsetupid?: number
                    commissionrate: number
                    setuptype: string
                    minpercentage: number
                    maxpercentage: number
                    slidingscalebasis: string
                    fromuwdate: string
                    touwdate: string
                    isactive: boolean
                }>
            }>
        }
    }): Promise<{
        success: boolean
        data?: {
            treatyid: number | string
            treatycode: string
            reinsurercount: number
            totalshare: number
        }
        errors?: string[]
    }> => {
        const { companycode } = getSelectedConfig()

        const payload = {
            treaty: {
                ritreatysetupid: data.treaty.ritreatysetupid ?? 0,
                treatycode: data.treaty.treatycode,
                treatyuin: data.treaty.treatyuin || null,
                treatyname: data.treaty.treatyname,
                treatytypecode: data.treaty.treatytypecode,
                treatycategory: data.treaty.treatycategory,
                isreciprocal: data.treaty.isreciprocal ?? false,
                isretrocession: data.treaty.isretrocession ?? false,
                fromeffectivedate: data.treaty.fromeffectivedate,
                toeffectivedate: data.treaty.toeffectivedate ?? null,
                fromuwdate: data.treaty.fromuwdate ?? null,
                touwdate: data.treaty.touwdate ?? null,
                businesstype: data.treaty.businesstype,
                reinsurancetype: data.treaty.reinsurancetype,
                noticeperiodofcancellation:
                    data.treaty.noticeperiodofcancellation ?? null,
                settlementfrequency: data.treaty.settlementfrequency || null,
                aggregateannualtreatylimit:
                    data.treaty.aggregateannualtreatylimit ?? null,
                cashcalllimit: data.treaty.cashcalllimit ?? null,
                ratebasis: data.treaty.ratebasis,
                rate: data.treaty.rate ?? null,
                basisforcalculation: data.treaty.basisforcalculation || null,
                accountingbasis: data.treaty.accountingbasis,
                currencycode: data.treaty.currencycode,
                premiumreserve: data.treaty.premiumreserve ?? null,
                premiumreserveholdingperiod:
                    data.treaty.premiumreserveholdingperiod ?? null,
                lossreserve: data.treaty.lossreserve ?? null,
                lossreserveholdingperiod:
                    data.treaty.lossreserveholdingperiod ?? null,
                status: 'ACTV',
                approvalstatus: data.treaty.approvalstatus || 'DRAFT',
                approvedby: data.treaty.approvedby ?? null,
                approveddate: data.treaty.approveddate ?? null,
                versionno: data.treaty.versionno || 1,
                parenttreatyid: data.treaty.parenttreatyid ?? null,
                remarks: data.treaty.remarks || null,
                reinsurers: data.treaty.reinsurers.map((r) => ({
                    rireinsurerdistributionid: r.rireinsurerdistributionid ?? 0,
                    treatycode: r.treatycode,
                    reinsurercode: r.reinsurercode,
                    reinsurerrole: r.reinsurerrole,
                    participationpercent: r.participationpercent,
                    commissiontype: r.commissiontype,
                    fixedcommissionrate: r.fixedcommissionrate,
                    isprofitcommission: r.isprofitcommission,
                    brokeragepaidby: r.brokeragepaidby || 'reinsurer',
                    brokercode: r.brokercode || null,
                    brokerpercentage: r.brokerpercentage ?? null,
                    settlementwith: r.settlementwith,
                    fromeffectivedate: r.fromeffectivedate,
                    toeffectivedate: r.toeffectivedate ?? null,
                    fromuwdate: r.fromuwdate ?? null,
                    touwdate: r.touwdate ?? null,
                    collateralflag: r.collateralflag ?? false,
                    collateraltype: r.collateraltype ?? null,
                    withheldpercentage: r.withheldpercentage ?? null,
                    isactive: r.isactive,
                    commissions: (r.commissions || []).map((c) => ({
                        rireinsurercommissionsetupid:
                            c.rireinsurercommissionsetupid ?? 0,
                        commissionrate: c.commissionrate,
                        setuptype: c.setuptype,
                        minpercentage: c.minpercentage,
                        maxpercentage: c.maxpercentage,
                        slidingscalebasis: c.slidingscalebasis,
                        fromuwdate: c.fromuwdate,
                        touwdate: c.touwdate,
                        isactive: c.isactive,
                    })),
                })),
            },
            companycode,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_TREATY_WITH_DETAILS,
            payload
        )

        if (response.data?.statusCode === 200) {
            return {
                success: true,
                data: response.data?.response,
            }
        }

        const errors =
            response.data?.message?.map((m: { value: string }) => m.value) || []
        return { success: false, errors }
    },
}

// ============================================================================
// PROGRAM SERVICE
// ============================================================================

export const programService = {
    list: async (
        params: PaginationRequest & {
            status?: string
            lob?: string
        }
    ): Promise<PaginatedResponse<ReinsuranceProgram>> => {
        const { companycode } = getSelectedConfig()

        const requestPayload: Record<string, unknown> = {
            companycode,
        }

        // Add optional filters
        if (params.status) {
            requestPayload.status = params.status
        }
        if (params.lob) {
            requestPayload.lob = params.lob
        }

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PROGRAM_WITH_DETAILS,
            requestPayload
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const programs = response.data.response

            // Map API response to frontend format
            const mappedPrograms = programs.map(
                (p: {
                    riprogramsetupid: number | string
                    programcode: string
                    programname: string
                    programtype?: string
                    lob?: string
                    status?: string
                    accountingyearid?: string
                    fromeffectivedate?: string
                    toeffectivedate?: string
                    fromuwdate?: string
                    touwdate?: string
                    fromissuancedate?: string
                    toissuancedate?: string
                    riproportionalgroupcode?: string
                    rinonproportionalgroupcode?: string
                    approvalstatus?: string
                    remarks?: string
                    isactive?: boolean
                    cedingtypes?: unknown[]
                    commissionoverrides?: unknown[]
                    nonproportionaltreaties?: unknown[]
                }) => ({
                    id: String(p.riprogramsetupid),
                    programCode: p.programcode,
                    programName: p.programname,
                    lob: p.lob || '',
                    programType: p.programtype || '',
                    status: p.status || 'draft',
                    financialYearId: p.accountingyearid || '',
                    financialYear: '',
                    description: p.remarks || '',
                    isActive: p.isactive ?? true,
                    programPeriod: {
                        effectiveFrom: p.fromeffectivedate || '',
                        effectiveTo: p.toeffectivedate || '',
                        issuanceFrom: p.fromissuancedate || '',
                        issuanceTo: p.toissuancedate || '',
                    },
                    fromUwDate: p.fromuwdate || undefined,
                    toUwDate: p.touwdate || undefined,
                    riProportionalGroupCode:
                        p.riproportionalgroupcode || undefined,
                    cessionPatterns: (p.cedingtypes || []) as unknown[],
                    xlArrangements: (p.nonproportionaltreaties ||
                        []) as unknown[],
                })
            )

            return paginate(mappedPrograms, params, [
                'programCode',
                'programName',
            ])
        }

        return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
    },

    get: async (id: string): Promise<ReinsuranceProgram | undefined> => {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PROGRAM_WITH_DETAILS,
            {
                riprogramsetupid: Number(id),
                companycode,
            }
        )

        if (
            response.data?.statusCode === 200 &&
            response.data?.response?.length > 0
        ) {
            const p = response.data.response[0]
            return {
                id: String(p.riprogramsetupid),
                programType: p.programtype || 'standard',
                programCode: p.programcode,
                programName: p.programname,
                financialYearId: p.financialyearid || '',
                financialYear: p.financialyear || '',
                lob: p.lob || '',
                status: p.status || 'draft',
                description: p.remarks || '',
                programPeriod: {
                    effectiveFrom: p.fromeffectivedate || '',
                    effectiveTo: p.toeffectivedate || '',
                },
                fromEffectiveDate: p.fromeffectivedate || '',
                toEffectiveDate: p.toeffectivedate || '',
                fromIssuanceDate: p.fromissuancedate || '',
                toIssuanceDate: p.toissuancedate || '',
                riProportionalGroupCode: p.riproportionalgroupcode,
                riNonProportionalGroupCode: p.rinonproportionalgroupcode,
                approvalStatus: p.approvalstatus,
                isActive: p.isactive ?? true,
                cessionPatterns: p.cedingtypes || [],
                xlArrangements: p.nonproportionaltreaties || [],
                commissionOverrides: p.commissionoverrides || [],
                createdAt: new Date().toISOString(),
                createdBy: '',
                updatedAt: new Date().toISOString(),
                updatedBy: '',
            }
        }

        return undefined
    },

    getByStatus: async (status: string): Promise<ReinsuranceProgram[]> => {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PROGRAM_WITH_DETAILS,
            {
                status,
                companycode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(
                (p: {
                    riprogramsetupid: number | string
                    programcode: string
                    programname: string
                    lob?: string
                    status?: string
                    fromeffectivedate?: string
                    toeffectivedate?: string
                    fromuwdate?: string
                    touwdate?: string
                    fromissuancedate?: string
                    toissuancedate?: string
                    riproportionalgroupcode?: string
                    rinonproportionalgroupcode?: string
                    approvalstatus?: string
                    remarks?: string
                    isactive?: boolean
                    cedingtypes?: unknown[]
                    commissionoverrides?: unknown[]
                    nonproportionaltreaties?: unknown[]
                }) => ({
                    id: String(p.riprogramsetupid),
                    programCode: p.programcode,
                    programName: p.programname,
                    lob: p.lob || '',
                    status: p.status || 'draft',
                    fromEffectiveDate: p.fromeffectivedate || '',
                    toEffectiveDate: p.toeffectivedate || '',
                    fromUwDate: p.fromuwdate || undefined,
                    toUwDate: p.touwdate || undefined,
                    fromIssuanceDate: p.fromissuancedate || '',
                    toIssuanceDate: p.toissuancedate || '',
                    riProportionalGroupCode: p.riproportionalgroupcode,
                    riNonProportionalGroupCode: p.rinonproportionalgroupcode,
                    approvalStatus: p.approvalstatus,
                    description: p.remarks || '',
                    isActive: p.isactive ?? true,
                    cessionPatterns: (p.cedingtypes || []).length,
                    xlArrangements: (p.nonproportionaltreaties || []).length,
                    commissionOverrides: (p.commissionoverrides || []).length,
                })
            )
        }

        return []
    },

    lookup: async (): Promise<LookupOption[]> => {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.GET_PROGRAM_WITH_DETAILS,
            {
                companycode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map(
                (p: {
                    riprogramsetupid: string
                    programcode: string
                    programname: string
                }) => ({
                    value: p.riprogramsetupid,
                    label: `${p.programcode} - ${p.programname}`,
                })
            )
        }

        return []
    },

    save: async (data: {
        riprogramsetupid?: number
        programcode?: string | null
        programname: string
        programtype?: string
        currencycode?: string
        retentionpercentage?: number
        maxcessionlimit?: number
        accountingyearid?: string
        lob?: string
        fromeffectivedate?: string
        toeffectivedate?: string
        fromuwdate?: string
        touwdate?: string
        fromissuancedate?: string
        toissuancedate?: string
        riproportionalgroupcode?: string
        rinonproportionalgroupcode?: string
        status?: string
        approvalstatus?: string
        remarks?: string
        isactive?: boolean
        cedingtypes?: unknown[]
        commissionoverrides?: unknown[]
        nonproportionaltreaties?: unknown[]
    }): Promise<{
        success: boolean
        errors?: string[]
        data?: { riprogramsetupid: string; programcode: string }
    }> => {
        const { companycode, regcode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.SAVE_PROGRAM_WITH_DETAILS,
            {
                program: {
                    riprogramsetupid: data.riprogramsetupid || 0,
                    programcode: data.programcode,
                    programname: data.programname,
                    lob: data.lob,
                    programtype: data.programtype,
                    currencycode: data.currencycode,
                    retentionpercentage: data.retentionpercentage,
                    maxcessionlimit: data.maxcessionlimit,
                    accountingyearid: data.accountingyearid,
                    fromeffectivedate: data.fromeffectivedate,
                    toeffectivedate: data.toeffectivedate,
                    fromuwdate: data.fromuwdate,
                    touwdate: data.touwdate,
                    fromissuancedate: data.fromissuancedate,
                    toissuancedate: data.toissuancedate,
                    riproportionalgroupcode: data.riproportionalgroupcode,
                    rinonproportionalgroupcode: data.rinonproportionalgroupcode,
                    status: data.status || 'ACTV',
                    approvalstatus: data.approvalstatus || 'pending',
                    remarks: data.remarks,
                    isactive: data.isactive ?? true,
                    regcode,
                    companycode,
                    cedingtypes: data.cedingtypes || [],
                    commissionoverrides: data.commissionoverrides || [],
                    nonproportionaltreaties: data.nonproportionaltreaties || [],
                },
                companycode,
                regcode,
            }
        )

        if (response.data?.statusCode === 200) {
            return {
                success: true,
                data: {
                    riprogramsetupid: response.data.response.riprogramsetupid,
                    programcode: response.data.response.programcode,
                },
            }
        }

        const errors =
            response.data?.message?.map((m: { value: string }) => m.value) || []
        return { success: false, errors }
    },

    delete: async (
        id: string
    ): Promise<{ success: boolean; errors?: string[] }> => {
        const { companycode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.REINSURANCE.DELETE_PROGRAM_WITH_DETAILS,
            {
                riprogramsetupid: Number(id),
                companycode,
            }
        )

        if (response.data?.statusCode === 200) {
            return { success: true }
        }

        const errors =
            response.data?.message?.map((m: { value: string }) => m.value) || []
        return { success: false, errors }
    },
}

// ============================================================================
// FACULTATIVE PLACEMENT SERVICE
// ============================================================================

export const facultativeService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<FacultativePlacement>> => {
        await delay()
        return paginate(mockFacultativePlacements, params, [
            'placementCode',
            'policyNumber',
            'insuredName',
        ])
    },
    get: async (id: string): Promise<FacultativePlacement | undefined> => {
        await delay()
        return findById(mockFacultativePlacements, id)
    },
    getByStatus: async (status: string): Promise<FacultativePlacement[]> => {
        await delay()
        return mockFacultativePlacements.filter((f) => f.status === status)
    },
}

// ============================================================================
// RETROCESSION SERVICE
// ============================================================================

export const retrocessionService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RetrocessionArrangement>> => {
        await delay()
        return paginate(mockRetrocessions, params, [
            'arrangementCode',
            'arrangementName',
        ])
    },
    get: async (id: string): Promise<RetrocessionArrangement | undefined> => {
        await delay()
        return findById(mockRetrocessions, id)
    },
    getByStatus: async (status: string): Promise<RetrocessionArrangement[]> => {
        await delay()
        return mockRetrocessions.filter((r) => r.status === status)
    },
}

// ============================================================================
// TREATY OPENING BALANCE SERVICE
// ============================================================================

export const treatyOpeningBalanceService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<TreatyOpeningBalance>> => {
        await delay()
        return paginate(mockTreatyOpeningBalances, params, [
            'treatyName',
            'reinsurerName',
        ])
    },
    get: async (id: string): Promise<TreatyOpeningBalance | undefined> => {
        await delay()
        return findById(mockTreatyOpeningBalances, id)
    },
    getByTreaty: async (treatyId: string): Promise<TreatyOpeningBalance[]> => {
        await delay()
        return mockTreatyOpeningBalances.filter(
            (tob) => tob.treatyId === treatyId
        )
    },
}

// ============================================================================
// EXPORT ALL SERVICES
// ============================================================================

// ============================================================================
// PROPOSAL OVERRIDE SERVICE
// ============================================================================

export const proposalOverrideService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<ProposalOverride>> => {
        await delay()
        return paginate(mockProposalOverrides, params, [
            'overrideCode',
            'proposalNumber',
            'insuredName',
        ])
    },
    get: async (id: string): Promise<ProposalOverride | undefined> => {
        await delay()
        return findById(mockProposalOverrides, id)
    },
    getByStatus: async (status: string): Promise<ProposalOverride[]> => {
        await delay()
        return mockProposalOverrides.filter((p) => p.status === status)
    },
}

// ============================================================================
// ALTER CESSION SERVICE
// ============================================================================

export const alterCessionService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<AlterCession>> => {
        await delay()
        return paginate(mockAlterCessions, params, [
            'alterCode',
            'policyNumber',
            'insuredName',
        ])
    },
    get: async (id: string): Promise<AlterCession | undefined> => {
        await delay()
        return findById(mockAlterCessions, id)
    },
    getByStatus: async (status: string): Promise<AlterCession[]> => {
        await delay()
        return mockAlterCessions.filter((a) => a.status === status)
    },
}

// ============================================================================
// CATASTROPHIC EVENT SERVICE
// ============================================================================

export const catastrophicEventService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<CatastrophicEvent>> => {
        await delay()
        return paginate(mockCatastrophicEvents, params, [
            'eventCode',
            'eventName',
        ])
    },
    get: async (id: string): Promise<CatastrophicEvent | undefined> => {
        await delay()
        return findById(mockCatastrophicEvents, id)
    },
    getByStatus: async (status: string): Promise<CatastrophicEvent[]> => {
        await delay()
        return mockCatastrophicEvents.filter((e) => e.status === status)
    },
}

// ============================================================================
// RI CLAIM SERVICE
// ============================================================================

export const riClaimService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RiClaim>> => {
        await delay()
        return paginate(mockRiClaims, params, [
            'claimNumber',
            'policyNumber',
            'insuredName',
        ])
    },
    get: async (id: string): Promise<RiClaim | undefined> => {
        await delay()
        return findById(mockRiClaims, id)
    },
    getByStatus: async (status: string): Promise<RiClaim[]> => {
        await delay()
        return mockRiClaims.filter((c) => c.status === status)
    },
}

// ============================================================================
// RISK XL RECOVERY SERVICE
// ============================================================================

export const riskXlRecoveryService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RiskXlRecovery>> => {
        await delay()
        return paginate(mockRiskXlRecoveries, params, [
            'eventCode',
            'riProductName',
            'treatyName',
        ])
    },
    get: async (id: string): Promise<RiskXlRecovery | undefined> => {
        await delay()
        return findById(mockRiskXlRecoveries, id)
    },
    getByStatus: async (status: string): Promise<RiskXlRecovery[]> => {
        await delay()
        return mockRiskXlRecoveries.filter((r) => r.status === status)
    },
}

// ============================================================================
// STOP LOSS XL SERVICE
// ============================================================================

export const stopLossXlService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<StopLossXl>> => {
        await delay()
        return paginate(mockStopLossXl, params, [
            'financialYear',
            'treatyName',
            'riProductName',
        ])
    },
    get: async (id: string): Promise<StopLossXl | undefined> => {
        await delay()
        return findById(mockStopLossXl, id)
    },
    getByStatus: async (status: string): Promise<StopLossXl[]> => {
        await delay()
        return mockStopLossXl.filter((s) => s.status === status)
    },
}

// ============================================================================
// PLA SERVICE
// ============================================================================

export const plaService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<PreliminaryLossAdvice>> => {
        await delay()
        return paginate(mockPla, params, [
            'plaNumber',
            'claimNumber',
            'insuredName',
        ])
    },
    get: async (id: string): Promise<PreliminaryLossAdvice | undefined> => {
        await delay()
        return findById(mockPla, id)
    },
    getByStatus: async (status: string): Promise<PreliminaryLossAdvice[]> => {
        await delay()
        return mockPla.filter((p) => p.status === status)
    },
}

// ============================================================================
// CLA SERVICE
// ============================================================================

export const claService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<CashLossAdvice>> => {
        await delay()
        return paginate(mockCla, params, [
            'claNumber',
            'claimNumber',
            'insuredName',
        ])
    },
    get: async (id: string): Promise<CashLossAdvice | undefined> => {
        await delay()
        return findById(mockCla, id)
    },
    getByStatus: async (status: string): Promise<CashLossAdvice[]> => {
        await delay()
        return mockCla.filter((c) => c.status === status)
    },
}

// ============================================================================
// PROPORTIONAL TREATY ACCOUNTING
// ============================================================================

export const proportionalAccountingService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<ProportionalTreatyAccounting>> => {
        await delay()
        return paginate(mockProportionalAccounting, params, [
            'treatyCode',
            'treatyName',
            'financialYear',
        ])
    },
    get: async (
        id: string
    ): Promise<ProportionalTreatyAccounting | undefined> => {
        await delay()
        return findById(mockProportionalAccounting, id)
    },
    getByStatus: async (
        status: string
    ): Promise<ProportionalTreatyAccounting[]> => {
        await delay()
        return mockProportionalAccounting.filter((a) => a.status === status)
    },
}

// ============================================================================
// SETTLEMENTS
// ============================================================================

export const settlementService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<Settlement>> => {
        await delay()
        return paginate(mockSettlements, params, [
            'settlementNumber',
            'partyName',
        ])
    },
    get: async (id: string): Promise<Settlement | undefined> => {
        await delay()
        return findById(mockSettlements, id)
    },
    getByStatus: async (status: string): Promise<Settlement[]> => {
        await delay()
        return mockSettlements.filter((s) => s.status === status)
    },
}

// ============================================================================
// GL ENTRIES
// ============================================================================

export const glEntryService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<GlEntry>> => {
        await delay()
        return paginate(mockGlEntries, params, [
            'voucherNumber',
            'description',
            'treatyName',
        ])
    },
    get: async (id: string): Promise<GlEntry | undefined> => {
        await delay()
        return findById(mockGlEntries, id)
    },
    getByStatus: async (status: string): Promise<GlEntry[]> => {
        await delay()
        return mockGlEntries.filter((g) => g.status === status)
    },
}

// ============================================================================
// PORTFOLIO TRANSFERS
// ============================================================================

export const portfolioTransferService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<PortfolioTransfer>> => {
        await delay()
        return paginate(mockPortfolioTransfers, params, [
            'transferNumber',
            'outgoingTreatyName',
            'incomingTreatyName',
        ])
    },
    get: async (id: string): Promise<PortfolioTransfer | undefined> => {
        await delay()
        return findById(mockPortfolioTransfers, id)
    },
    getByStatus: async (status: string): Promise<PortfolioTransfer[]> => {
        await delay()
        return mockPortfolioTransfers.filter((p) => p.status === status)
    },
}

// ============================================================================
// STATEMENT OF ACCOUNT
// ============================================================================

export const statementOfAccountService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<StatementOfAccount>> => {
        await delay()
        return paginate(mockStatementsOfAccount, params, [
            'statementNumber',
            'partyName',
        ])
    },
    get: async (id: string): Promise<StatementOfAccount | undefined> => {
        await delay()
        return findById(mockStatementsOfAccount, id)
    },
    getByStatus: async (status: string): Promise<StatementOfAccount[]> => {
        await delay()
        return mockStatementsOfAccount.filter((s) => s.status === status)
    },
}

// ============================================================================
// CASH CALLS
// ============================================================================

export const cashCallService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<CashCall>> => {
        await delay()
        return paginate(mockCashCalls, params, [
            'cashCallNumber',
            'treatyName',
            'claimNumber',
        ])
    },
    get: async (id: string): Promise<CashCall | undefined> => {
        await delay()
        return findById(mockCashCalls, id)
    },
    getByStatus: async (status: string): Promise<CashCall[]> => {
        await delay()
        return mockCashCalls.filter((c) => c.status === status)
    },
}

// ============================================================================
// RI RECEIPTS
// ============================================================================

export const riReceiptService = {
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RiReceipt>> => {
        await delay()
        return paginate(mockRiReceipts, params, [
            'receiptNumber',
            'partyName',
            'treatyName',
        ])
    },
    get: async (id: string): Promise<RiReceipt | undefined> => {
        await delay()
        return findById(mockRiReceipts, id)
    },
    getByStatus: async (status: string): Promise<RiReceipt[]> => {
        await delay()
        return mockRiReceipts.filter((r) => r.status === status)
    },
}

// ============================================================================
// PARTNER SERVICE (UserManagement Integration)
// ============================================================================

interface PartnerApiResponse {
    partnerid: string
    partnercode: string
    partnername: string
    metadata: string | null
    isactive: boolean
    addedby?: string
    addeddate?: string
}

interface AddressApiResponse {
    useraddressid: number
    userid: string
    addresstype: string
    addressline1: string
    addressline2?: string
    addressline3?: string
    addressline4?: string
    addressline5?: string
    cityname: string
    statename?: string
    pincode: string
    countryname: string
    countrycode: string
    latitude?: number
    longitude?: number
    isprimary: boolean
    isactive: boolean
}

interface BankDetailApiResponse {
    userbankdetailid: number
    userid: string
    bankname: string
    branchname?: string
    bankaccountno: string
    accountholdername?: string
    ifsccode?: string
    isprimary: boolean
    isactive: boolean
    metadata?: Record<string, unknown>
}

export const partnerService = {
    // Get partner by code - fetches all partners and finds the matching one
    // (API doesn't support partnercode filter)
    getPartner: async (partnercode: string): Promise<PartnerMaster | null> => {
        try {
            // Fetch all partners (API doesn't support partnercode filter)
            const response = await apiClient.get(
                API_ENDPOINTS.USER_MANAGEMENT.GET_PARTNERS
            )
            if (
                response.data?.statusCode === 200 &&
                response.data?.response?.length > 0
            ) {
                const searchCode = partnercode.toLowerCase()
                // Find the partner by partnername (which matches reinsurer code)
                // API returns partnername as the identifier, not partnercode
                const matchingPartner = (
                    response.data.response as PartnerApiResponse[]
                ).find(
                    (p) =>
                        p.partnername?.toLowerCase() === searchCode ||
                        p.partnercode?.toLowerCase() === searchCode
                )
                if (matchingPartner) {
                    return {
                        partnerid: matchingPartner.partnerid,
                        partnercode:
                            matchingPartner.partnercode ||
                            matchingPartner.partnername,
                        partnername: matchingPartner.partnername,
                        metadata: matchingPartner.metadata
                            ? JSON.parse(matchingPartner.metadata)
                            : {},
                        isactive: matchingPartner.isactive,
                        addedby: matchingPartner.addedby,
                        addeddate: matchingPartner.addeddate,
                    } as PartnerMaster
                }
            }
            return null
        } catch (error) {
            console.error('Failed to get partner:', error)
            return null
        }
    },

    // Get all partners
    getPartners: async (
        filters?: Record<string, string>
    ): Promise<PartnerMaster[]> => {
        try {
            const queryParams = filters
                ? '?' +
                  Object.entries(filters)
                      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
                      .join('&')
                : ''
            const response = await apiClient.get(
                `${API_ENDPOINTS.USER_MANAGEMENT.GET_PARTNERS}${queryParams}`
            )
            if (response.data?.statusCode === 200 && response.data?.response) {
                return response.data.response.map(
                    (data: PartnerApiResponse) =>
                        ({
                            partnerid: data.partnerid,
                            partnercode: data.partnercode,
                            partnername: data.partnername,
                            metadata: data.metadata
                                ? JSON.parse(data.metadata)
                                : {},
                            isactive: data.isactive,
                            addedby: data.addedby,
                            addeddate: data.addeddate,
                        }) as PartnerMaster
                )
            }
            return []
        } catch (error) {
            console.error('Failed to get partners:', error)
            return []
        }
    },

    // Save partner (create or update)
    savePartner: async (partner: {
        partnerid?: string | null
        partnercode: string
        partnername: string
        metadata: PartnerMetadata
        isactive: boolean
    }): Promise<string | null> => {
        try {
            const isUpdate = !!partner.partnerid
            const endpoint = isUpdate
                ? API_ENDPOINTS.USER_MANAGEMENT.UPDATE_PARTNER
                : API_ENDPOINTS.USER_MANAGEMENT.CREATE_PARTNER

            const requestBody = isUpdate
                ? {
                      partnerid: partner.partnerid,
                      partnername: partner.partnername,
                      metadata: JSON.stringify(partner.metadata),
                      isactive: partner.isactive,
                  }
                : {
                      partnercode: partner.partnercode,
                      partnername: partner.partnername,
                      metadata: JSON.stringify(partner.metadata),
                      isactive: partner.isactive,
                  }

            const response = await apiClient.post(endpoint, requestBody)

            if (response.data?.statusCode === 200) {
                return response.data.response as string
            }
            throw new Error(
                response.data?.statusMsg || 'Failed to save partner'
            )
        } catch (error) {
            console.error('Failed to save partner:', error)
            throw error
        }
    },

    // Activate/Inactivate partner
    setPartnerActive: async (
        partnerid: string,
        isactive: boolean
    ): Promise<boolean> => {
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.USER_MANAGEMENT.ACTIVATE_PARTNER,
                {
                    partnerid,
                    isactive,
                }
            )
            return response.data?.statusCode === 200
        } catch (error) {
            console.error('Failed to update partner status:', error)
            return false
        }
    },

    // Delete partner
    deletePartner: async (partnerid: string): Promise<boolean> => {
        try {
            const response = await apiClient.delete(
                `${API_ENDPOINTS.USER_MANAGEMENT.DELETE_PARTNER}/${partnerid}`
            )
            return response.data?.statusCode === 200
        } catch (error) {
            console.error('Failed to delete partner:', error)
            return false
        }
    },
}

export const userAddressService = {
    // Get addresses by userid (partnercode)
    getAddresses: async (userid: string): Promise<UserAddress[]> => {
        const { companycode } = getSelectedConfig()
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.USER_MANAGEMENT.GET_USER_ADDRESS,
                {
                    userid,
                    companycode,
                }
            )
            if (response.data?.statusCode === 200 && response.data?.response) {
                return (response.data.response as AddressApiResponse[]).map(
                    (addr) => ({
                        useraddressid: addr.useraddressid,
                        userid: addr.userid,
                        addresstype:
                            addr.addresstype as UserAddress['addresstype'],
                        addressline1: addr.addressline1,
                        addressline2: addr.addressline2,
                        addressline3: addr.addressline3,
                        addressline4: addr.addressline4,
                        addressline5: addr.addressline5,
                        cityname: addr.cityname,
                        statename: addr.statename,
                        pincode: addr.pincode,
                        countryname: addr.countryname,
                        countrycode: addr.countrycode,
                        latitude: addr.latitude,
                        longitude: addr.longitude,
                        isprimary: addr.isprimary,
                        isactive: addr.isactive,
                    })
                )
            }
            return []
        } catch (error) {
            console.error('Failed to get addresses:', error)
            return []
        }
    },

    // Save address (create or update)
    saveAddress: async (
        address: Omit<UserAddress, 'useraddressid'> & { useraddressid?: number }
    ): Promise<number | null> => {
        const { companycode, regcode } = getSelectedConfig()
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.USER_MANAGEMENT.SAVE_USER_ADDRESS,
                {
                    userid: address.userid,
                    useraddresses: [
                        {
                            useraddressid: address.useraddressid || 0,
                            userid: address.userid,
                            addresstype: address.addresstype,
                            addressline1: address.addressline1,
                            addressline2: address.addressline2 || '',
                            addressline3: address.addressline3 || '',
                            addressline4: address.addressline4 || '',
                            addressline5: address.addressline5 || '',
                            cityname: address.cityname,
                            statename: address.statename || '',
                            pincode: address.pincode,
                            countryname: address.countryname,
                            countrycode: address.countrycode,
                            latitude: address.latitude || null,
                            longitude: address.longitude || null,
                            isprimary: address.isprimary,
                            isactive: address.isactive ?? true,
                            companycode,
                            regcode,
                            metadata: '',
                        },
                    ],
                }
            )
            if (response.data?.statusCode === 200) {
                return response.data.response as number // Returns useraddressid
            }
            throw new Error(
                response.data?.statusMsg || 'Failed to save address'
            )
        } catch (error) {
            console.error('Failed to save address:', error)
            throw error
        }
    },

    // Delete address
    deleteAddress: async (useraddressid: number): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.USER_MANAGEMENT.DELETE_USER_ADDRESS,
                {
                    useraddressid,
                    companycode,
                }
            )
            return response.data?.statusCode === 200
        } catch (error) {
            console.error('Failed to delete address:', error)
            return false
        }
    },
}

export const userBankDetailService = {
    // Get bank details by userid (partnercode)
    getBankDetails: async (userid: string): Promise<UserBankDetail[]> => {
        const { companycode } = getSelectedConfig()
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.USER_MANAGEMENT.GET_BANKS_BY_USER_ID,
                {
                    userid,
                    companycode,
                }
            )
            if (response.data?.statusCode === 200 && response.data?.response) {
                return (response.data.response as BankDetailApiResponse[]).map(
                    (bank) => ({
                        userbankdetailid: bank.userbankdetailid,
                        userid: bank.userid,
                        bankname: bank.bankname,
                        branchname: bank.branchname,
                        bankaccountno: bank.bankaccountno,
                        accountholdername: bank.accountholdername,
                        ifsccode: bank.ifsccode,
                        isprimary: bank.isprimary,
                        isactive: bank.isactive,
                        metadata: bank.metadata as UserBankDetail['metadata'],
                    })
                )
            }
            return []
        } catch (error) {
            console.error('Failed to get bank details:', error)
            return []
        }
    },

    // Save bank detail (create or update)
    saveBankDetail: async (
        bankDetail: Omit<UserBankDetail, 'userbankdetailid'> & {
            userbankdetailid?: number
        }
    ): Promise<number | null> => {
        const { companycode, regcode } = getSelectedConfig()
        const isUpdate = !!bankDetail.userbankdetailid
        const endpoint = isUpdate
            ? API_ENDPOINTS.USER_MANAGEMENT.UPDATE_BANK_DETAIL
            : API_ENDPOINTS.USER_MANAGEMENT.ADD_BANK_DETAILS
        try {
            const response = await apiClient.post(endpoint, {
                userbankdetailid: bankDetail.userbankdetailid || 0,
                userid: bankDetail.userid,
                bankname: bankDetail.bankname,
                branchname: bankDetail.branchname || null,
                bankaccountno: bankDetail.bankaccountno,
                accountholdername: bankDetail.accountholdername || null,
                ifsccode: bankDetail.ifsccode || null,
                isprimary: bankDetail.isprimary,
                isactive: bankDetail.isactive ?? true,
                metadata: bankDetail.metadata || null,
                companycode,
                regcode,
            })
            if (response.data?.statusCode === 200) {
                return response.data.response as number // Returns userbankdetailid
            }
            throw new Error(
                response.data?.statusMsg || 'Failed to save bank detail'
            )
        } catch (error) {
            console.error('Failed to save bank detail:', error)
            throw error
        }
    },

    // Delete bank detail
    deleteBankDetail: async (userbankdetailid: number): Promise<boolean> => {
        const { companycode } = getSelectedConfig()
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.USER_MANAGEMENT.DELETE_BANK_DETAIL,
                {
                    userbankdetailid,
                    companycode,
                }
            )
            return response.data?.statusCode === 200
        } catch (error) {
            console.error('Failed to delete bank detail:', error)
            return false
        }
    },
}

// ============================================================================
// RI COVERAGE GROUP MASTER SERVICE
// Manages RI coverage group master records
// ============================================================================

interface RICoverageGroupApiResponse {
    coveragegroupmasteruid: string
    coveragegroupcode: string
    coveragegroupname: string
    lob: string
    lobname?: string
    regcode: string
    companycode: string
    addeddate: string
    updateddate: string | null
    addedby: string
    updatedby: string | null
    isdeleted: boolean
    isactive?: boolean
}

export interface RICoverageGroupItem {
    id: string
    coveragegroupmasteruid: string
    coverageGroupCode: string
    coverageGroupName: string
    lineOfBusiness: string
    lineOfBusinessName?: string
    regcode: string
    companycode: string
    addedDate: string
    addedBy: string
    isDeleted: boolean
    isActive: boolean
}

const mapApiRICoverageGroup = (
    item: RICoverageGroupApiResponse,
    lobMap?: Map<string, string>
): RICoverageGroupItem => ({
    id: item.coveragegroupmasteruid || item.coveragegroupcode || '',
    coveragegroupmasteruid: item.coveragegroupmasteruid || '',
    coverageGroupCode: item.coveragegroupcode || '',
    coverageGroupName: item.coveragegroupname || '',
    lineOfBusiness: item.lob || '',
    lineOfBusinessName: item.lobname || lobMap?.get(item.lob) || item.lob || '',
    regcode: item.regcode || '',
    companycode: item.companycode || '',
    addedDate: item.addeddate || '',
    addedBy: item.addedby || '',
    isDeleted: item.isdeleted || false,
    isActive: item.isactive ?? true,
})

export const riCoverageGroupService = {
    /**
     * List all RI Coverage Groups (Master)
     */
    list: async (
        params: PaginationRequest
    ): Promise<PaginatedResponse<RICoverageGroupItem>> => {
        const { regcode, companycode } = getSelectedConfig()
        const { page = 1, pageSize = 10, searchTerm = '' } = params

        try {
            // Fetch LOB list to map codes to names
            let lobMap: Map<string, string> | undefined
            try {
                const lobData = await fetchLobSubLobMaster()
                lobMap = new Map(
                    lobData.map((item) => [item.lobvalue, item.lobdisplay])
                )
            } catch (error) {
                console.warn('Failed to fetch LOB list for mapping:', error)
            }

            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP,
                {
                    regcode,
                    companycode,
                }
            )

            if (response.data?.statusCode === 200) {
                const apiData = response.data.response || []

                // Log the first item to understand API structure
                if (apiData.length > 0) {
                    console.log(
                        'RI Coverage Group API Response Sample:',
                        apiData[0]
                    )
                }

                const mappedData = apiData.map(
                    (item: RICoverageGroupApiResponse) =>
                        mapApiRICoverageGroup(item, lobMap)
                )

                // Filter by search term
                let filteredData = mappedData
                if (searchTerm) {
                    const searchLower = searchTerm.toLowerCase()
                    filteredData = mappedData.filter(
                        (item: RICoverageGroupItem) =>
                            item.coverageGroupCode
                                .toLowerCase()
                                .includes(searchLower) ||
                            item.coverageGroupName
                                .toLowerCase()
                                .includes(searchLower) ||
                            item.lineOfBusiness
                                .toLowerCase()
                                .includes(searchLower) ||
                            item.lineOfBusinessName
                                ?.toLowerCase()
                                .includes(searchLower)
                    )
                }

                // Paginate
                const startIndex = (page - 1) * pageSize
                const endIndex = startIndex + pageSize
                const paginatedData = filteredData.slice(startIndex, endIndex)

                return {
                    data: paginatedData,
                    total: filteredData.length,
                    page,
                    pageSize,
                    totalPages: Math.ceil(filteredData.length / pageSize),
                }
            }

            return {
                data: [],
                total: 0,
                page,
                pageSize,
                totalPages: 0,
            }
        } catch (error) {
            console.error('Failed to fetch RI coverage groups:', error)
            return {
                data: [],
                total: 0,
                page,
                pageSize,
                totalPages: 0,
            }
        }
    },

    /**
     * Delete RI Coverage Group
     */
    delete: async (coveragegroupmasteruid: string): Promise<boolean> => {
        const { regcode, companycode } = getSelectedConfig()

        try {
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.DELETE_RI_COVERAGE_GROUP,
                {
                    coveragegroupmasteruid,
                    regcode,
                    companycode,
                }
            )

            return response.data?.statusCode === 200
        } catch (error) {
            console.error('Failed to delete RI coverage group:', error)
            return false
        }
    },
}

// ============================================================================
// RI COVERAGE GROUP MAPPING SERVICE
// Maps coverage groups to coverage codes for reinsurance
// ============================================================================

interface RICoverageGroupMappingApiResponse {
    ricoveragegroupmappingid: number
    coveragegroupcode: string
    coveragecode: string
    siinclusion: 'INCL' | 'EXCL'
    pmlpercentage: number | null
    regcode: string
    companycode: string
    metadata: string | null
    addeddate: string
    updateddate: string | null
    addedby: string
    updatedby: string | null
    isdeleted: boolean
    // Additional fields from coverage group master
    coveragegroupname?: string
    lob?: string
    coveragename?: string
}

export interface RICoverageGroupMappingItem {
    id: string
    ricoveragegroupmappingid: number
    coverageGroupCode: string
    coverageGroupName: string
    coverageCode: string
    coverageName: string
    lineOfBusiness: string
    siInclusion: 'INCL' | 'EXCL'
    pmlPercentage: number | null
    regcode: string
    companycode: string
    addedDate: string
    isDeleted: boolean
}

const mapApiRICoverageGroupMapping = (
    item: RICoverageGroupMappingApiResponse
): RICoverageGroupMappingItem => ({
    id: item.ricoveragegroupmappingid.toString(),
    ricoveragegroupmappingid: item.ricoveragegroupmappingid,
    coverageGroupCode: item.coveragegroupcode,
    coverageGroupName: item.coveragegroupname || item.coveragegroupcode,
    coverageCode: item.coveragecode,
    coverageName: item.coveragename || item.coveragecode,
    lineOfBusiness: item.lob || '',
    siInclusion: item.siinclusion || 'INCL',
    pmlPercentage: item.pmlpercentage,
    regcode: item.regcode,
    companycode: item.companycode,
    addedDate: item.addeddate,
    isDeleted: item.isdeleted,
})

export const riCoverageGroupMappingService = {
    /**
     * List all RI Coverage Group Mappings
     */
    list: async (
        params: PaginationRequest & {
            coveragegroupcode?: string
            coveragecode?: string
        }
    ): Promise<PaginatedResponse<RICoverageGroupMappingItem>> => {
        const { companycode, regcode } = getSelectedConfig()

        try {
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP_MAPPING,
                {
                    coveragegroupcode: params.coveragegroupcode || null,
                    coveragecode: params.coveragecode || null,
                    companycode,
                    regcode,
                }
            )

            if (response.data?.statusCode === 200 && response.data?.response) {
                const data = Array.isArray(response.data.response)
                    ? response.data.response
                    : [response.data.response]

                const mappedData = data.map(mapApiRICoverageGroupMapping)

                // Apply search filter if provided
                let filtered = mappedData
                if (params.searchTerm) {
                    const term = params.searchTerm.toLowerCase()
                    filtered = mappedData.filter(
                        (item: RICoverageGroupMappingItem) =>
                            item.coverageGroupCode
                                .toLowerCase()
                                .includes(term) ||
                            item.coverageGroupName
                                .toLowerCase()
                                .includes(term) ||
                            item.coverageCode.toLowerCase().includes(term) ||
                            item.lineOfBusiness.toLowerCase().includes(term)
                    )
                }

                return paginate(filtered, params, [
                    'coverageGroupCode',
                    'coverageGroupName',
                    'lineOfBusiness',
                ])
            }

            return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
        } catch (error) {
            console.error('Failed to fetch RI Coverage Group Mappings:', error)
            return { data: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }
        }
    },

    /**
     * Get a specific RI Coverage Group Mapping by ID
     */
    get: async (
        id: number
    ): Promise<RICoverageGroupMappingItem | undefined> => {
        const { companycode, regcode } = getSelectedConfig()

        try {
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP_MAPPING,
                {
                    ricoveragegroupmappingid: id,
                    companycode,
                    regcode,
                }
            )

            if (response.data?.statusCode === 200 && response.data?.response) {
                const data = Array.isArray(response.data.response)
                    ? response.data.response[0]
                    : response.data.response
                return mapApiRICoverageGroupMapping(data)
            }

            return undefined
        } catch (error) {
            console.error('Failed to fetch RI Coverage Group Mapping:', error)
            return undefined
        }
    },

    /**
     * Save RI Coverage Group Mapping(s) - supports bulk operations
     */
    save: async (
        mappings: Array<{
            ricoveragegroupmappingid?: number
            coveragegroupcode: string
            coveragecode: string
            siinclusion?: 'INCL' | 'EXCL'
            pmlpercentage?: number
        }>
    ): Promise<{
        success: boolean
        data?: RICoverageGroupMappingItem[]
        errors?: string[]
        warnings?: string[]
    }> => {
        const { companycode, regcode } = getSelectedConfig()

        try {
            const payload = mappings.map((m) => {
                const item: Record<string, unknown> = {
                    coveragegroupcode: m.coveragegroupcode,
                    coveragecode: m.coveragecode,
                    siinclusion: m.siinclusion || 'INCL',
                    pmlpercentage: m.pmlpercentage ?? null,
                    companycode,
                    regcode,
                }
                // Only include ricoveragegroupmappingid for updates (when it exists and > 0)
                if (
                    m.ricoveragegroupmappingid &&
                    m.ricoveragegroupmappingid > 0
                ) {
                    item.ricoveragegroupmappingid = m.ricoveragegroupmappingid
                }
                return item
            })

            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.SAVE_RI_COVERAGE_GROUP_MAPPING,
                payload
            )

            if (response.data?.statusCode === 200) {
                const savedData = response.data.response || []
                const mappedData = Array.isArray(savedData)
                    ? savedData.map(mapApiRICoverageGroupMapping)
                    : [mapApiRICoverageGroupMapping(savedData)]

                // Extract warnings
                const messages = response.data.message || []
                const warnings = messages
                    .filter((m: { type: string }) => m.type === 'WARNING')
                    .map((m: { value: string }) => m.value)

                return {
                    success: true,
                    data: mappedData,
                    warnings: warnings.length > 0 ? warnings : undefined,
                }
            }

            const messages = response.data?.message || []
            const errors = messages
                .filter((m: { type: string }) => m.type === 'ERROR')
                .map((m: { value: string }) => m.value)

            return {
                success: false,
                errors:
                    errors.length > 0
                        ? errors
                        : ['Failed to save RI Coverage Group Mapping'],
            }
        } catch (error) {
            console.error('Failed to save RI Coverage Group Mapping:', error)
            return {
                success: false,
                errors: ['An unexpected error occurred'],
            }
        }
    },

    /**
     * Delete RI Coverage Group Mapping
     */
    delete: async (
        id: number
    ): Promise<{ success: boolean; errors?: string[] }> => {
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.DELETE_RI_COVERAGE_GROUP_MAPPING,
                {
                    ricoveragegroupmappingid: id,
                }
            )

            if (
                response.data?.statusCode === 200 &&
                response.data?.response === true
            ) {
                return { success: true }
            }

            const messages = response.data?.message || []
            const errors = messages
                .filter((m: { type: string }) => m.type === 'ERROR')
                .map((m: { value: string }) => m.value)

            return {
                success: false,
                errors:
                    errors.length > 0
                        ? errors
                        : ['Failed to delete RI Coverage Group Mapping'],
            }
        } catch (error) {
            console.error('Failed to delete RI Coverage Group Mapping:', error)
            return {
                success: false,
                errors: ['An unexpected error occurred'],
            }
        }
    },
}

// ============================================================================
// KEYWORD SERVICE
// For fetching master keywords and keyword values (used in include conditions)
// ============================================================================

interface KeywordApiResponse {
    keywordcaption: string
    keyword: string
    keywordtype: string
}

interface KeywordValueApiResponse {
    keywordvalue: string
    keyworddisplay: string
    keyword: string
}

export const keywordService = {
    /**
     * Get master keywords for a given LOB and transaction
     */
    getMaster: async (params: {
        lob: string
        transactioncode: string
        companycode?: string
        regcode?: string
    }): Promise<{ value: string; label: string; type: string }[]> => {
        const { companycode, regcode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.KEYWORDS.GET_MASTER,
            {
                lob: params.lob,
                transactioncode: params.transactioncode,
                companycode: params.companycode || companycode,
                regcode: params.regcode || regcode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            return response.data.response.map((item: KeywordApiResponse) => ({
                value: item.keyword,
                label: item.keywordcaption || item.keyword,
                type: item.keywordtype,
            }))
        }

        return []
    },
}

export const keywordValueService = {
    /**
     * Get keyword values for a given keyword, LOB and transaction
     */
    getValues: async (params: {
        lob: string
        transactioncode: string
        keyword: string
        companycode?: string
        regcode?: string
    }): Promise<{ value: string; label: string; keyword: string }[]> => {
        const { companycode, regcode } = getSelectedConfig()

        console.log('[KeywordValueService] Fetching values with params:', {
            keyword: params.keyword,
            lob: params.lob,
            transactioncode: params.transactioncode,
        })

        const response = await apiClient.post(
            API_ENDPOINTS.KEYWORDS.GET_VALUES,
            {
                lob: params.lob,
                transactioncode: params.transactioncode,
                keyword: params.keyword,
                companycode: params.companycode || companycode,
                regcode: params.regcode || regcode,
            }
        )

        if (response.data?.statusCode === 200 && response.data?.response) {
            const allItems = response.data.response || []
            console.log(
                `[KeywordValueService] Received ${allItems.length} total items from API`
            )

            // Filter to only return values matching the requested keyword
            const filteredItems = allItems.filter(
                (item: KeywordValueApiResponse) => {
                    const matches = item.keyword === params.keyword
                    if (!matches) {
                        console.log(
                            `[KeywordValueService] Filtering out item with keyword: ${item.keyword} (requested: ${params.keyword})`
                        )
                    }
                    return matches
                }
            )

            console.log(
                `[KeywordValueService] After filtering: ${filteredItems.length} items match keyword "${params.keyword}"`
            )

            const mappedOptions = filteredItems.map(
                (item: KeywordValueApiResponse) => ({
                    value: item.keywordvalue,
                    label: item.keyworddisplay,
                    keyword: item.keyword,
                })
            )

            console.log(
                `[KeywordValueService] Returning ${mappedOptions.length} options:`,
                mappedOptions
            )

            return mappedOptions
        }

        console.log('[KeywordValueService] No valid response from API')
        return []
    },
}

// ============================================================================
// EXPORT ALL SERVICES
// ============================================================================

export const riMockServices = {
    country: countryService,
    currency: currencyService,
    reinsurer: reinsurerService,
    broker: brokerService,
    // UserManagement Partner Services
    partner: partnerService,
    userAddress: userAddressService,
    userBankDetail: userBankDetailService,
    lob: lobService,
    department: departmentService,
    product: productService,
    proportionalGroup: proportionalGroupService,
    nonProportionalGroup: nonProportionalGroupService,
    period: periodService,
    piGnpi: piGnpiService,
    ratingAuthority: ratingAuthorityService,
    ratingMaster: ratingMasterService,
    reinsurerRating: reinsurerRatingService,
    grading: gradingService,
    pmlConfiguration: pmlConfigurationService,
    treatyType: treatyTypeService,
    treaty: treatyService,
    program: programService,
    facultative: facultativeService,
    retrocession: retrocessionService,
    treatyOpeningBalance: treatyOpeningBalanceService,
    // Underwriting
    proposalOverride: proposalOverrideService,
    alterCession: alterCessionService,
    // Claims
    catastrophicEvent: catastrophicEventService,
    riClaim: riClaimService,
    riskXlRecovery: riskXlRecoveryService,
    stopLossXl: stopLossXlService,
    pla: plaService,
    cla: claService,
    // Accounting
    proportionalAccounting: proportionalAccountingService,
    settlement: settlementService,
    glEntry: glEntryService,
    portfolioTransfer: portfolioTransferService,
    statementOfAccount: statementOfAccountService,
    cashCall: cashCallService,
    riReceipt: riReceiptService,
    // RI Product Group Master (Map RI Group to Product)
    riProductGroupMaster: riProductGroupMasterService,
    // Product Coverage Group Mapping
    productCoverageGroupMapping: productCoverageGroupMappingService,
    // Product RI Coverage Group Mapping (new)
    productRiCoverageGroup: productRiCoverageGroupService,
    // RI Coverage Group Mapping
    riCoverageGroupMapping: riCoverageGroupMappingService,
    // RI Coverage Group Master
    riCoverageGroup: riCoverageGroupService,
    // Keywords (for include conditions)
    keyword: keywordService,
    keywordValue: keywordValueService,
}

export default riMockServices
