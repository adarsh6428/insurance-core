/**
 * Partner Configuration Types
 * Type definitions for Partner Management (Insurance Broker) configuration
 */

// ============================================================================
// Partner Master
// ============================================================================

/** Partner master record from GET /partnermanagement */
export interface IPartnerMaster {
    partnerid: string
    partnername: string
    partnercode: string
    partnerkey: string | null
    channeltype: string | null
    companycode: string | null
    isactive: boolean
    issetupcompleted: boolean
    effectivefromepoch: number | null
    effectivetoepoch: number | null
    metadata: string | null
    addedby: string | null
    addeddate: string | null
    updatedby: string | null
    updateddate: string | null
    attributes: IPartnerAttribute[] | null
}

/** Partner attribute record from GET /partnermanagement/{partnerid}/attributes */
export interface IPartnerAttribute {
    partnerattributeid: string
    partnerid: string
    attributetype: string
    attributedetail: string | null
    addedby: string | null
    addeddate: string | null
    updatedby: string | null
    updateddate: string | null
}

// ============================================================================
// Request Types
// ============================================================================

/** Request body for POST /partnermanagement/create */
export interface ICreatePartnerRequest {
    partnername: string
    partnercode: string
    metadata?: string
}

/** Request body for POST /partnermanagement/update */
export interface IUpdatePartnerRequest {
    partnerid: string
    partnername: string
    effectivefromepoch?: number | null
    effectivetoepoch?: number | null
    metadata?: string
}

/** Request body for POST /partnermanagement/activate-inactivate */
export interface IActivatePartnerRequest {
    partnerid: string
    isactive: boolean
    partnerkey?: string
    channeltype?: string
    companycode?: string
}

/** Request body for POST /partnermanagement/{partnerid}/addupdateattribute */
export interface IAddUpdateAttributeRequest {
    attributetype: string
    attributedetail: string
}

/** Query params for GET /partnermanagement */
export interface IGetPartnersParams {
    partnerkey?: string
    isactive?: boolean | null
    partnername?: string
}

// ============================================================================
// Component Props Types
// ============================================================================

export interface IPartnerEditorProps {
    isOpen: boolean
    onClose: () => void
    onSave: () => void
    editPartner?: IPartnerMaster | null
}

export interface IPartnerAttributeEditorProps {
    isOpen: boolean
    partnerId: string
    partnerName: string
    onClose: () => void
}

export interface IPartnerBasicInfoContentProps {
    partnerId: string
    onSubmitSuccess?: () => void
}

export interface IPartnerInfoContentProps {
    partnerId: string
}

/** Contact entry for partner contacts (stored in metadata) */
export interface IPartnerContact {
    contactType: string
    name: string
    title: string
    email: string
    phone: string
}

/** Partner type options */
export type PartnerType =
    | 'INSURER'
    | 'REINSURER'
    | 'AGENT'
    | 'BROKER'
    | 'AGGREGATOR'
    | 'SERVICE_PROVIDER'
    | string

/** Operational status options */
export type PartnerOperationalStatus =
    | 'ACTIVE'
    | 'INACTIVE'
    | 'SUSPENDED'
    | 'BLOCKED'
    | 'DUE_FOR_RENEWAL'
    | string

/** Agreement type options */
export type PartnerAgreementType =
    | 'BROKERAGE'
    | 'UNDERWRITING'
    | 'TPA'
    | 'DISTRIBUTION'
    | string

export interface IPartnerFormData {
    // API-level fields
    partnername: string
    partnercode: string
    partnerkey: string
    channeltype: string
    companycode: string
    effectivefromepoch: string
    effectivetoepoch: string

    // I. Legal Entity Information (stored in metadata JSON)
    fullLegalName: string
    tradeName: string
    registrationNumber: string
    entityActivity: string
    licenseId: string
    licenseIssueDate: string
    licenseExpiryDate: string
    taxId: string
    jurisdiction: string
    nationalAddress: string
    websiteUrl: string

    // II. Contact Information (stored in metadata as contacts array)
    contacts: IPartnerContact[]

    // III. Partnership Agreement Details (stored in metadata JSON)
    insurerCode: string
    partnerType: string
    operationalStatus: string
    renewalDate: string
    agreementType: string
    commissionModelRef: string
}

// ============================================================================
// Partner Attribute Panel Types
// ============================================================================

/** Step configuration for the attribute stepper wizard */
export interface IAttributeStepConfig {
    id: string
    label: string
    description: string
    icon: React.ReactNode
    /** Whether this step uses a structured form instead of key-value editor */
    isStructured?: boolean
}

/** Key-value pair for non-structured attribute steps */
export interface IKeyValuePair {
    key: string
    value: string
}

/** Props for the KeyValueEditor component */
export interface IKeyValueEditorProps {
    pairs: IKeyValuePair[]
    onChange: (pairs: IKeyValuePair[]) => void
    propertyOptions: { value: string; label: string }[]
    disabled?: boolean
}

/** Props for the ContactCard component */
export interface IContactCardProps {
    contact: IPartnerContact
    index: number
    onChange: (
        index: number,
        field: keyof IPartnerContact,
        value: string
    ) => void
    onRemove: (index: number) => void
    disabled?: boolean
}

/** Structured form data for partner attribute steps */
export interface IStructuredFormData {
    [key: string]: unknown
}

/** Onboarding document entry for partner onboarding checklist */
export interface IOnboardingDocument {
    docType: string
    label: string
    fileName: string
    status: 'pending' | 'uploaded' | 'verified'
    notes: string
    docId: string
    docPath: string
}

/** Props for the OnboardingDocCard component */
export interface IOnboardingDocCardProps {
    doc: IOnboardingDocument
    index: number
    onChange: (
        index: number,
        field: keyof IOnboardingDocument,
        value: string
    ) => void
    onRemove: (index: number) => void
    disabled?: boolean
    statusIcon: (status: string) => React.ReactNode
    partnerId: string
}

/** Known attribute types for partner configuration */
export type PartnerAttributeType =
    | 'LEGAL_ENTITY'
    | 'CONTACTS'
    | 'AGREEMENT'
    | 'ONBOARDING_DOCS'
    | 'CONFIG'
    | 'JOUR'
    | 'PRODACCESS'
    | 'PRODCONFIG'
    | 'PROPOSAL'
    | 'CONT'
    | string
