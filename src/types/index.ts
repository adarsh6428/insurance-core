// Re-export user types (defined separately to avoid circular dependencies)
export type { UserRole } from './user.types'
import type { UserRole } from './user.types'

/** API error shape for catch blocks */
export interface ApiError {
    response?: {
        status?: number
        data?: {
            statusMsg?: string
            message?: string
            statusCode?: number
        }
    }
    message?: string
}

// User type
export interface User {
    id: string
    name: string
    email: string
    role: UserRole
    avatar?: string
    department?: string
    branchCode?: string
    /** True when logged in via the demo quick-login buttons */
    isDemoUser?: boolean
}

// Application Status
export type ApplicationStatus =
    | 'draft'
    | 'quote_generated'
    | 'submitted'
    | 'pending_documents'
    | 'pending_payment'
    | 'under_review'
    | 'referred_to_uw'
    | 'referred_to_ho'
    | 'counter_offer'
    | 'approved'
    | 'rejected'
    | 'issued'

// Line of Business
export interface LOB {
    code: string
    name: string
    icon: string
    description: string
    products: Product[]
}

// Product
export interface Product {
    id: number
    code: string
    name: string
    lob: string
    sublob: string
    description: string
    icon: string
    isActive: boolean
}

// Application/Quote
export interface Application {
    id: string
    applicationNumber: string
    product: Product
    status: ApplicationStatus
    proposerName: string
    proposerEmail: string
    proposerPhone: string
    sumInsured: number
    premium?: number
    createdAt: Date
    updatedAt: Date
    createdBy: User
    assignedTo?: User
    data: Record<string, unknown>
    documents: Document[]
    comments: Comment[]
    stpRules: STPRule[]
    workflow: WorkflowStep[]
}

// Document
export interface Document {
    id: string
    name: string
    type: string
    url: string
    uploadedAt: Date
    uploadedBy: User
    status: 'pending' | 'approved' | 'rejected'
}

// Comment
export interface Comment {
    id: string
    text: string
    author: User
    createdAt: Date
    type: 'comment' | 'system' | 'request'
    attachments?: string[]
}

// STP Rule
export interface STPRule {
    id: string
    code: string
    name: string
    description: string
    severity: 'info' | 'warning' | 'error'
    triggered: boolean
    value?: string
    threshold?: string
}

// Workflow Step
export interface WorkflowStep {
    id: string
    name: string
    status: 'pending' | 'in_progress' | 'completed' | 'skipped'
    completedAt?: Date
    completedBy?: User
    notes?: string
}

// Terms & Conditions
export interface TermCondition {
    id: string
    code: string
    title: string
    description: string
    type: 'standard' | 'special' | 'warranty' | 'exclusion' | 'clause'
    isMandatory: boolean
    isEditable: boolean
}

// Loading Parameter
export interface LoadingParameter {
    id: string
    name: string
    type: 'percentage' | 'flat'
    value: number
    reason: string
    appliedBy: User
    appliedAt: Date
}

// Coverage Section (from original wizard)
export interface CoverageSection {
    code: string
    name: string
    shortName?: string
    icon: string
    color: string
    order: number
    isMandatory: boolean
    isSelected: boolean
    fields: FormField[]
    addons: Addon[]
}

// Form Field
export interface FormField {
    keyword: string
    caption: string
    type:
        | 'text'
        | 'number'
        | 'decimal'
        | 'date'
        | 'select'
        | 'checkbox'
        | 'textarea'
    dataType: string
    isMandatory: boolean
    defaultValue?: string
    options?: { label: string; value: string }[]
    minValue?: number
    maxValue?: number
    minLength?: number
    maxLength?: number
    regex?: string
    section: string
    isVisible: boolean
    isEditable: boolean
}

// Addon
export interface Addon {
    code: string
    name: string
    isSelected: boolean
    sumInsured?: number
    percentage?: number
    limit?: number
}

// Location (for CPIP)
export interface Location {
    id: string
    type: 'mandatory' | 'floater'
    index: number
    address: string
    city: string
    state: string
    pincode: string
    coverages: Record<string, boolean>
    data: Record<string, unknown>
}

// Access Control
export interface Permission {
    resource: string
    actions: ('create' | 'read' | 'update' | 'delete')[]
}

export interface RolePermissions {
    role: UserRole
    permissions: Permission[]
    visibleFields: string[]
    editableFields: string[]
}

// Theme
export interface ThemeConfig {
    name: string
    code: string
    logo: string
    primaryColor: string
    secondaryColor: string
    companyName: string
}

// API Response
export interface APIResponse<T> {
    statusCode: number
    statusMsg: string
    response: T
}

// Keyword from API
export interface ProductKeyword {
    id?: string | number
    keyword: string
    keywordcaption: string
    keywordtype?: string
    keywordvalue?: string
    keywordvalueid?: string
    keyworddisplay: string
    keyworddatatype: string
    parentkeyword?: string
    keysequence: number
    defaultvalue?: string
    ismandatory: boolean
    keywordsection: string
    coveragecode?: string
    metadata?: string
    options?: { label: string; value: string }[]
}

// Re-export workflow types
export * from './workflow.types'

// Re-export comments types
export * from './comments.types'

// Re-export quote types (validation, form data, etc.)
export * from './quote.types'

// Re-export accounts types
export * from './accounts.types'

// Re-export policy types
export * from './policy.types'

// Re-export proposal types
export * from './proposal.types'

// Re-export master data types (from dedicated types file, not service, to avoid circular dependency)
export type { MasterKeywordValue, MasterDataMap } from './masterData.types'
export { FINANCE_MASTER_KEYWORDS } from './masterData.types'

// Re-export accounting config types
export * from './accountingConfig.types'

// Re-export module types
export * from './module.types'

// Re-export reinsurance types
export * from './reinsurance'

// Re-export bulk upload types
export * from './bulkUpload.types'

// Re-export endorsement types
export * from './endorsement.types'

// Re-export customer types
export * from './customer.types'
