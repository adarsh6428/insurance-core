/**
 * Customer Service — Customer creation and detail management APIs
 *
 * Provides:
 *   - addCustomer               — Create/update customer via AddCustomer API (full DTO)
 *   - createCustomerAddress     — Save customer permanent + communication addresses
 *   - createCustomerBankDetails — Save customer bank account details
 *   - saveCustomerWithDetails   — Orchestrator: customer + address + bank in sequence
 *
 * All functions accept raw form keyword data and map to backend DTOs internally.
 * Keyword mappings follow the product config convention (PROPADDRESSLINE1, BANK_ACCOUNTNO, etc.)
 */
import { parse, isValid } from 'date-fns'
import apiClient from '@/utils/apiClient'
import { logger } from '@/utils/logger'

// ============================================
// API ENDPOINTS
// ============================================

const CUSTOMER_API = {
    ADD_CUSTOMER: 'customer/api/addcustomer',
    CREATE_ADDRESS: 'customer/api/customers/address',
    CREATE_BANK: 'customer/api/customers/bank/CreateCustomerBankDetails',
} as const

// ============================================
// TYPES — AddCustomer (createcustomerreq / customerresponse)
// ============================================

export interface CustomerIdentityDetail {
    doctype: string
    docnumber: string
}

export interface AddCustomerRequest {
    title?: string
    firstname: string
    lastname: string
    middlename?: string
    fullname: string
    emailid?: string
    mobileno?: string
    dob?: string
    gender?: string
    countrycode?: string
    smokingstatus?: boolean
    customertype?: string
    occupation?: string
    maritalstatus?: string
    taxstatus?: string
    emailbelongsto?: string
    phonenobelongsto?: string
    source?: string
    customerid?: string
    addedupdatedby?: string
    customeridentitydetailsrequests?: CustomerIdentityDetail[]
}

export interface AddCustomerResponse extends AddCustomerRequest {
    customerid: string
    isalreadyexits?: boolean
}

// ============================================
// TYPES — CreateCustomerAddress
// ============================================

interface CustomerAddressItem {
    addresstype: string
    addressline1: string
    addressline2?: string
    addressline3?: string
    addressline4?: string
    addressline5?: string
    cityname?: string
    statename?: string
    status: boolean
    countryname?: string
    pincode?: string
    createdby?: string
    effectivefrom?: string
}

interface CreateCustomerAddressRequest {
    customerid: string
    iscommunicationaddsame?: boolean
    customeraddresses: CustomerAddressItem[]
}

interface CustomerAddressResponseItem extends CustomerAddressItem {
    customeraddressid: number
}

export interface AddressResponse {
    customerid: string
    iscommunicationaddsame?: boolean
    customeraddresses: CustomerAddressResponseItem[]
}

// ============================================
// TYPES — CreateCustomerBankDetails
// ============================================

interface CustomerBankItem {
    acctype?: string
    accholdername?: string
    bankaccountno?: string
    ifsccode?: string
    micrcode?: string
    branchcode?: string
    bankname?: string
    isprimary?: boolean
    preferredcommunicationmode: string
}

interface CreateCustomerBankRequest {
    customerid: string
    bankdetails: CustomerBankItem[]
    createdby?: string
}

interface BankDetailResponseItem extends CustomerBankItem {
    customerbankdetailsid: number
    customerid: string
}

export interface BankDetailsResponse {
    customerid: string
    bankdetails: BankDetailResponseItem[]
}

// ============================================
// FORM KEYWORD → DTO MAPPING
// ============================================

/** Map proposal form keywords to permanent address DTO */
function buildPermanentAddress(
    formData: Record<string, unknown>
): CustomerAddressItem | null {
    const line1 = formData.PROPADDRESSLINE1 as string | undefined
    if (!line1) return null

    return {
        addresstype: 'PERMANENT',
        addressline1: line1,
        addressline2: (formData.PROPADDRESSLINE2 as string) || '',
        addressline3: (formData.PROPADDRESSLINE3 as string) || '',
        addressline4: '',
        addressline5: '',
        cityname: (formData.PROPCITY as string) || '',
        statename: (formData.PROPSTATE as string) || '',
        countryname: (formData.PROPCOUNTRY as string) || '',
        pincode: (formData.PROPOSERPINCODE as string) || '',
        status: true,
    }
}

/** Map proposal form keywords to communication address DTO */
function buildCommunicationAddress(
    formData: Record<string, unknown>
): CustomerAddressItem | null {
    const line1 = formData.PROPCOMMADDRESSLINE1 as string | undefined
    if (!line1) return null

    return {
        addresstype: 'COMMUNICATION',
        addressline1: line1,
        addressline2: (formData.PROPCOMMADDRESSLINE2 as string) || '',
        addressline3: (formData.PROPCOMMLANDMARK as string) || '',
        addressline4: '',
        addressline5: '',
        cityname: (formData.PROPCOMMCITY as string) || '',
        statename: (formData.PROPCOMMSTATE as string) || '',
        countryname: (formData.PROPCOMMCOUNTRY as string) || '',
        pincode: (formData.PROPCOMMPINCODE as string) || '',
        status: true,
    }
}

/** Map bank repeater records to bank detail DTOs */
function buildBankDetails(
    formData: Record<string, unknown>
): CustomerBankItem[] {
    const repeaters = formData.repeaters as
        | Record<string, Array<Record<string, string>>>
        | undefined
    const bankRecords = repeaters?.BANKREPEATER
    if (!bankRecords?.length) return []

    return bankRecords.map((record) => ({
        acctype: record.BANK_ACCOUNTTYPE || '',
        accholdername: record.BANK_ACCOUNTNAME || '',
        // TEMP: Demo — send random 16-digit account number instead of user input
        bankaccountno: Array.from({ length: 16 }, () =>
            Math.floor(Math.random() * 10)
        ).join(''),
        // bankaccountno: record.BANK_ACCOUNTNO || '',
        ifsccode: record.BANK_IFSC || '',
        branchcode: record.BANK_BRANCH || '',
        bankname: record.BANK_NAME || '',
        isprimary: record.BANK_ISPRIMARY === 'Y',
        preferredcommunicationmode: 'E',
    }))
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Create/update a customer via AddCustomer API.
 * Maps proposal form keywords to the full createcustomerreq DTO.
 * Includes identity details (PAN, Aadhaar) when available.
 */
export async function addCustomer(
    formData: Record<string, unknown>
): Promise<AddCustomerResponse> {
    const firstName = (formData.PROPOSERFIRSTNAME as string) || ''
    const middleName = (formData.PROPOSERMIDDLENAME as string) || ''
    const lastName = (formData.PROPOSERLASTNAME as string) || ''
    const fullname =
        [firstName, middleName, lastName].filter(Boolean).join(' ').trim() ||
        (formData.PROPOSERNAME as string) ||
        ''

    if (!fullname) {
        throw new Error('Proposer name is required to create customer')
    }

    const str = (key: string): string | undefined => {
        const v = formData[key]
        return typeof v === 'string' && v.trim() ? v.trim() : undefined
    }

    // Identity documents (PAN, Aadhaar)
    const identityDetails: CustomerIdentityDetail[] = []
    const pan = str('PROPOSERPANNUM') || str('PROPOSERPAN')
    if (pan) identityDetails.push({ doctype: 'pancard', docnumber: pan })
    const aadhaar = str('PROPOSERAADHAAR')
    if (aadhaar)
        identityDetails.push({ doctype: 'aadharcard', docnumber: aadhaar })

    // DOB: convert to ISO format yyyy-MM-ddTHH:mm:ss.fffZ
    // Form stores as dd-MM-yyyy (e.g. '15-06-1985'), may also be yyyy-MM-dd
    const rawDob = str('PROPOSERDOB')
    let dob = ''
    if (rawDob) {
        // Try dd-MM-yyyy first (form display format), then yyyy-MM-dd (input format)
        let parsed = parse(rawDob, 'dd-MM-yyyy', new Date())
        if (!isValid(parsed)) parsed = parse(rawDob, 'yyyy-MM-dd', new Date())
        if (!isValid(parsed)) parsed = new Date(rawDob)
        dob = isValid(parsed) ? parsed.toISOString() : ''
    }

    // Gender: backend GenderValidator expects single lowercase char (m/f/o)
    // Form may store as 'Male'/'Female'/'Other' or 'M'/'F'/'O'/'T'
    const GENDER_MAP: Record<string, string> = {
        male: 'm',
        female: 'f',
        other: 'o',
        transgender: 'o',
        m: 'm',
        f: 'f',
        o: 'o',
        t: 'o',
    }
    const rawGender = (str('PROPOSERGENDER') || '').toLowerCase()
    const gender = GENDER_MAP[rawGender] || rawGender.charAt(0) || ''

    const request: AddCustomerRequest = {
        firstname: firstName,
        middlename: middleName || undefined,
        lastname: lastName,
        fullname,
        emailid: str('PROPOSEREMAIL') || '',
        // TEMP: Demo — send random 10-digit number instead of user input
        mobileno: `9${Math.floor(100000000 + Math.random() * 900000000)}`,
        // mobileno: str('PROPOSERPHONE') || str('PROPOSERCONTACTNUM') || '',
        dob,
        gender,
        title: str('PROPOSERTITLE'),
        countrycode: str('PROPOSERCOUNTRYCODE') || '+91',
        occupation: str('PROPOCCUPATION') || 'salaried',
        maritalstatus: str('PROPOSERMARITALSTATUS'),
        taxstatus: str('PROPTAXSTATUS') || 'individual',
        emailbelongsto: str('PROPEMAILBELONGSTO') || 'self',
        phonenobelongsto: str('PROPPHONEBELONGSTO') || 'self',
        customertype: 'Customer',
        source: 'PROPOSAL',
        ...(identityDetails.length > 0 && {
            customeridentitydetailsrequests: identityDetails,
        }),
    }

    const response = await apiClient.post(CUSTOMER_API.ADD_CUSTOMER, request)

    // API returns GenericAPIResponse: { statusCode, response: [customerresponse], ... }
    const apiResponse = response.data
    const customerData = Array.isArray(apiResponse.response)
        ? apiResponse.response[0]
        : (apiResponse.response ?? apiResponse)

    return customerData as AddCustomerResponse
}

/**
 * Create customer addresses (permanent + communication).
 * Skips silently if no address data is present in formData.
 */
export async function createCustomerAddress(
    customerId: string,
    formData: Record<string, unknown>
): Promise<AddressResponse | null> {
    const addresses: CustomerAddressItem[] = []

    const permanent = buildPermanentAddress(formData)
    if (permanent) addresses.push(permanent)

    const isSameAddress =
        formData.PROPCOMMSAMEASPERMADD === 'Y' ||
        formData.PROPCOMMSAMEASPERMADD === true

    if (isSameAddress && permanent) {
        // Communication = copy of permanent with different type
        addresses.push({ ...permanent, addresstype: 'COMMUNICATION' })
    } else {
        const communication = buildCommunicationAddress(formData)
        if (communication) addresses.push(communication)
    }

    if (addresses.length === 0) return null

    const request: CreateCustomerAddressRequest = {
        customerid: customerId,
        iscommunicationaddsame: isSameAddress,
        customeraddresses: addresses,
    }

    const response = await apiClient.post(CUSTOMER_API.CREATE_ADDRESS, request)

    // Unwrap GenericAPIResponse
    const apiResponse = response.data
    const addressData = apiResponse.response ?? apiResponse
    return (
        Array.isArray(addressData) ? addressData[0] : addressData
    ) as AddressResponse
}

/**
 * Create customer bank details from repeater data.
 * Skips silently if no bank records exist in formData.
 */
export async function createCustomerBankDetails(
    customerId: string,
    formData: Record<string, unknown>
): Promise<BankDetailsResponse | null> {
    const bankDetails = buildBankDetails(formData)
    if (bankDetails.length === 0) return null

    const request: CreateCustomerBankRequest = {
        customerid: customerId,
        bankdetails: bankDetails,
    }

    const response = await apiClient.post(CUSTOMER_API.CREATE_BANK, request)

    // Unwrap GenericAPIResponse
    const apiResponse = response.data
    const bankData = apiResponse.response ?? apiResponse
    return (
        Array.isArray(bankData) ? bankData[0] : bankData
    ) as BankDetailsResponse
}

// ============================================
// ORCHESTRATOR
// ============================================

export interface SaveCustomerResult {
    customerid: string
    addressSaved: boolean
    bankSaved: boolean
}

/**
 * Full customer creation flow:
 *   1. Create customer record (name, email, mobile, PAN)
 *   2. Save addresses (permanent + communication)
 *   3. Save bank details (from repeater)
 *
 * Steps 2 & 3 are best-effort — failures are logged but don't block the flow.
 * Returns customerid on success, null on customer creation failure.
 */
export async function saveCustomerWithDetails(
    formData: Record<string, unknown>
): Promise<SaveCustomerResult | null> {
    // Step 1: Create customer (required)
    const customerResponse = await addCustomer(formData)
    const customerId = customerResponse.customerid

    if (!customerId) {
        logger.warn('CustomerService', 'AddCustomer returned no customerid')
        return null
    }

    logger.info('CustomerService', `Customer created: ${customerId}`)

    // Debug: check what address/bank data is available
    logger.info('CustomerService', 'Address data check', {
        hasAddressLine1: !!formData.PROPADDRESSLINE1,
        hasRepeaters: !!formData.repeaters,
        hasBankRepeater: !!(formData.repeaters as Record<string, unknown>)
            ?.BANKREPEATER,
    })

    // Step 2 & 3: Address + Bank (best-effort, parallel)
    const [addressResult, bankResult] = await Promise.allSettled([
        createCustomerAddress(customerId, formData),
        createCustomerBankDetails(customerId, formData),
    ])

    const addressSaved =
        addressResult.status === 'fulfilled' && !!addressResult.value
    const bankSaved = bankResult.status === 'fulfilled' && !!bankResult.value

    if (addressResult.status === 'rejected') {
        logger.warn(
            'CustomerService',
            `CreateCustomerAddress failed: ${addressResult.reason}`
        )
    }
    if (bankResult.status === 'rejected') {
        logger.warn(
            'CustomerService',
            `CreateCustomerBankDetails failed: ${bankResult.reason}`
        )
    }

    logger.info('CustomerService', 'Customer details saved', {
        customerId,
        addressSaved,
        bankSaved,
    })

    return { customerid: customerId, addressSaved, bankSaved }
}
