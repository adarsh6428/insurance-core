/**
 * Broker Component Types
 * Aligned with Reinsurance_MS API structure
 */
import type { BrokerType } from '@/types/reinsurance'
import type {
    BrokerBankAccount,
    BrokerContact,
} from '@/services/reinsurance/mockService'

// ============================================================================
// BROKER FORM TYPES
// ============================================================================

export interface BrokerFormData {
    brokerCode: string
    brokerName: string
    brokerType: BrokerType
    licenseNumber: string
    licenseValidFrom: string
    licenseValidTo: string
    remarks: string
    isActive: boolean
    // Tax & Identification (stored in metadata.tax)
    gstNo: string
    panNo: string
    tanNo: string
    taxCountryCode: string // Country for taxation (stored in metadata.countrycode)
    currency: string
    // Address fields (stored in metadata.address)
    addressLine1: string
    addressLine2: string
    cityName: string
    stateName: string
    pinCode: string
    countryCode: string // Address country code (stored in metadata.address.countrycode)
    countryName: string // Address country name (stored in metadata.address.country)
}

// ============================================================================
// BANK ACCOUNT FORM TYPES
// ============================================================================

export interface BankAccountFormData {
    accountType: BrokerBankAccount['accountType']
    bankName: string
    branchName: string
    accountNumber: string
    accountHolderName: string
    ifscCode: string
    swiftCode: string
    iban: string
    currency: string
    isPrimary: boolean
    isActive: boolean
}

// ============================================================================
// CONTACT FORM TYPES
// ============================================================================

export interface ContactFormData {
    contactType: BrokerContact['contactType']
    contactPerson: string
    email: string
    phone: string
    mobile: string
    fax: string
    isPrimary: boolean
    isActive: boolean
}

// ============================================================================
// PENDING LIST TYPES (for add mode before broker is saved)
// ============================================================================

export interface PendingBankAccount {
    tempId: string
    accountType: BrokerBankAccount['accountType']
    bankName: string
    branchName: string
    accountNumber: string
    accountHolderName: string
    ifscCode: string
    swiftCode: string
    iban: string
    isPrimary: boolean
}

export interface PendingContact {
    tempId: string
    contactType: BrokerContact['contactType']
    contactPerson: string
    email: string
    phone: string
    mobile: string
    fax: string
    isPrimary: boolean
}
