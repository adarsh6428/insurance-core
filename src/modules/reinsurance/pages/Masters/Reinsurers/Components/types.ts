/**
 * Reinsurer Component Types
 * Aligned with Reinsurance_MS API structure and UserManagement Partner APIs
 */
import type { AddressType, PartnerSubType } from '@/types/reinsurance'

export interface ReinsurerFormData {
    // Basic Info (Reinsurance_MS)
    reinsurerCode: string
    reinsurerName: string
    reinsurerType: string | null
    reinsurerSubType: string
    isActive: boolean

    // Partner Info (UserManagement)
    partnerId: string | null
    partnerSubType: PartnerSubType | ''
    countryCode: string
    currencyCode: string
    website: string
    panNo: string
    gstNo: string
    tanNo: string

    // Registered Address (stored in partner metadata)
    addressType: AddressType
    addressLine1: string
    addressLine2: string
    cityName: string
    stateName: string
    pinCode: string
    countryName: string
    addressCountryCode: string

    // Regulatory Info (Reinsurance_MS)
    irdaiRegistrationNo: string
    registrationDate: string

    // Capacity Info (Reinsurance_MS)
    maxCapacity: number
    retentionCapacity: number

    // Internal tracking
    reinsurerId: number | null
    reinsurercredithistoryid: string | null
}

// FRN (Filing Reference Number) Form Data
export interface FRNFormData {
    frnmasterid: string
    frnnumber: string
    validfrom: string
    validto: string
}

// FRN Master record from API
export interface FRNMaster {
    frnmasterid: string
    reinsurercode: string
    frnnumber: string
    validfrom: string
    validto: string | null
    metadata: string | null
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
    isdeleted: boolean
}

// Reinsurer Rating Form Data
export interface ReinsurerRatingFormData {
    reinsurercredithistoryid: string
    agencyCode: string
    ratingCode: string
    effectiveFrom: string
    effectiveTo: string
    remarks: string
}

// Reinsurer Rating record from API
export interface ReinsurerRatingRecord {
    reinsurercredithistoryid: string
    reinsurercode: string
    agencycode: string
    ratingcode: string
    effectivefrom: string
    effectiveto: string | null
    remarks: string | null
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
    isdeleted: boolean
}

// Pending Bank Account for Add mode (stored locally before reinsurer is saved)
export interface PendingBankAccount {
    tempId: string
    accountType: 'SAVINGS' | 'CURRENT'
    bankCode: string
    bankName: string
    branchCode: string
    branchName: string
    accountNumber: string
    accountName: string
    ibanNumber: string
    swiftCode: string
    ifscCode: string
    isDefault: boolean
}

// Pending Contact for Add mode (stored locally before reinsurer is saved)
export interface PendingContact {
    tempId: string
    addressType: 'GENERAL' | 'CLAIMS' | 'UNDERWRITING' | 'ACCOUNTING'
    contactPersonName: string
    designation: string
    telephone: string
    mobile: string
    fax: string
    email: string
    isPrimary: boolean
}

// Pending FRN for Add mode (stored locally before reinsurer is saved)
export interface PendingFRN {
    tempId: string
    frnnumber: string
    validfrom: string
    validto: string
}

// Pending Rating for Add mode (stored locally before reinsurer is saved)
export interface PendingRating {
    tempId: string
    agencyCode: string
    agencyName: string
    ratingCode: string
    ratingName: string
    effectiveFrom: string
    effectiveTo: string
    remarks: string
}

export interface ReinsurerContactFormData {
    addressType: 'GENERAL' | 'CLAIMS' | 'UNDERWRITING' | 'ACCOUNTING'
    contactPersonName: string
    designation: string
    telephone: string
    mobile: string
    fax: string
    email: string
    isPrimary: boolean
}

export interface ReinsurerBankAccountFormData {
    accountType: 'SAVINGS' | 'CURRENT'
    bankCode: string
    bankName: string
    branchCode: string
    branchName: string
    accountNumber: string
    accountName: string
    currencyId: number | null
    ibanNumber: string
    swiftCode: string
    ifscCode: string
    isDefault: boolean
    status: 'ACTIVE' | 'INACTIVE'
}
