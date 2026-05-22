/**
 * Endorsement Types
 * Types for endorsement listing, workspace, and workflow operations
 * Aligned with backend endorsementinforesponse DTO
 */

import type {
    AllowedAction,
    WorkflowRequestMaster,
    WfRequestFlow,
} from './workflow.types'
import type { StpDetailItem } from './stpRules.types'

// ===== Endorsement Status =====
// Status values come from ENDORSEMENTREQUESTSTATUS master keyword - not hardcoded
export type EndorsementStatus = string

// ===== Endorsement Type (Transaction) =====
// From TransactionMaster - used to enrich endorsement list with transaction names
export type FinancialType = 'FIN' | 'NONFIN' | string

export interface EndorsementTypeOption {
    transactioncode: string
    transactionname: string
    financialtype: FinancialType
    /** Description text from transactionmaster.metadata JSON */
    description?: string
}

// ===== Audit Details =====
export interface EndorsementAuditDetails {
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
}

// ===== Workflow Details =====
/** Matches wfrequestinforesponsedto — common workflow response structure */
export interface EndorsementWorkflowDetails {
    wfrequestid: number
    wfrequestmaster: WorkflowRequestMaster
    wfrequestflow: WfRequestFlow[]
    allowedactions: AllowedAction[]
}

// ===== Endorsement Request Item =====
// Matches backend endorsementinforesponse DTO from BuySellTransaction
export interface EndorsementRequestItem {
    [key: string]: unknown // Index signature for Table compatibility

    // Core fields from endorsementrequest table
    endorsementid: string
    companyrequestnumber?: string
    lob: string
    sublob: string
    lobdisplay?: string // Enriched from LobSubLobMaster
    sublobdisplay?: string // Enriched from LobSubLobMaster
    policyid: string
    transactioncode: string // The endorsement type code from TransactionMaster
    transactionname?: string // Enriched from TransactionMaster lookup
    referenceid?: string
    status: string // from ENDORSEMENTREQUESTSTATUS
    statusname?: string // Enriched from master keywords
    wfstatus?: string // Overall workflow status (CMPL = workflow complete)
    paymentstatus?: string | null
    effectivedate: string
    completiondate?: string
    amount?: number
    inspectiondetails?: string
    journeycomplete?: string
    decisioncomplete?: string
    issuanceprocesscomplete?: string
    companycode?: string

    // From outputvalues/calcoutputvalues (JSON)
    outputvalues?: Record<string, unknown>
    calcoutputvalues?: Record<string, unknown>

    // Submitted form values as JSON string (from INPUTDETAILS infoRequired)
    inputstring?: string

    // Enriched from POLICYDETAILS infoRequired (if available)
    proposername?: string
    proposerphone?: string
    proposeremail?: string
    customerid?: string
    productid?: number
    productname?: string
    lobname?: string
    sublobname?: string

    // Premium impact calculated from calcoutputvalues
    premiumimpact?: number
    revisedpremium?: number

    // STP details from STPDETAILS infoRequired
    stpdetail?: StpDetailItem[] | null

    // Receipts from RECEIPTS infoRequired (array of receipt objects)
    receipts?: unknown[]

    // Payouts from PAYOUTS infoRequired (array of payout objects)
    payouts?: unknown[]

    // Accounting entries from ACCOUNTING infoRequired
    accounting?: import('@/types/accounts.types').AccountingEntry[]
    accountsentryids?: string[]

    // Workflow details from WORKFLOWDETAILS infoRequired
    workflowdetails?: EndorsementWorkflowDetails | EndorsementWorkflowDetails[]

    // Audit details from AUDITDETAILS infoRequired
    auditdetails?: EndorsementAuditDetails
}

// ===== Filter Parameters =====
export interface EndorsementFilterParams {
    status?: string | string[]
    transactioncode?: string | string[] // Backend uses transactioncode
    fromdate?: string
    todate?: string
    endorsementid?: string
    policyid?: string
    assignedto?: string
    wfrequestid?: number
    lob?: string
    sublob?: string
    productid?: number
    /** Pagination - start index (0-based) */
    STARTFROM?: number
    /** Pagination - number of records per page */
    NOOFRECORD?: number
}

// ===== Workspace Filters =====
export interface EndorsementWorkspaceFilters {
    /** User type - 'wf' for workflow */
    usertype: 'wf'
    /** Filter type: mytasks, pool, team */
    workspacefilter: 'mytasks' | 'pool' | 'team'
    /** Workflow role code */
    wfrolecode: string
    /** Workflow user ID */
    wfuserid: string
    /** Optional status filter */
    status?: string | string[]
    /** Optional transaction code filter */
    transactioncode?: string | string[]
}

// ===== Info Required =====
export interface EndorsementInfoRequired {
    ENDORSEMENTDETAILS?: Record<string, unknown>
    POLICYDETAILS?: Record<string, unknown>
    CUSTOMERDETAILS?: { BASICDETAILS?: Record<string, unknown> }
    CALCOUTPUTVALUES?: Record<string, unknown>
    OUTPUTDETAILS?: Record<string, unknown>
    WORKFLOWDETAILS?: {
        WFREQUESTMASTER?: Record<string, unknown>
        WFREQUESTFLOW?: Record<string, unknown>
        ALLOWEDACTIONS?: Record<string, unknown>
    }
    AUDITDETAILS?: Record<string, unknown>
    INPUTDETAILS?: Record<string, unknown>
    ORIGINALINPUTDETAILS?: Record<string, unknown>
    INSPECTIONDETAILS?: Record<string, unknown>
    STPDETAILS?: Record<string, unknown>
    RECEIPTS?: {
        INSTRUMENTDETAILS?: Record<string, unknown>
        POLICYRECEIPT?: Record<string, unknown>
    }
    PAYOUTS?: {
        PAYOUTDETAILS?: Record<string, unknown>
    }
    ACCOUNTING?: {
        ACCOUNTINGDETAILS?: Record<string, unknown>
    }
    TIMELINE?: Record<string, unknown>
    COMMENTS?: Record<string, unknown>
}

// ===== Assignment Parameters =====
export interface EndorsementAssignmentParams {
    /** Endorsement ID to assign */
    endorsementId: string
    /** User making the assignment */
    userId: string
    /** User ID to assign to (empty string = release to pool) */
    assignToUserId: string
    /** Role code of the user being assigned to */
    assignToRoleCode: string
    /** Workflow request ID (required) */
    wfRequestId: number
    /** Process type code from workflow details (e.g. 'ENDR') */
    processTypeCode?: string
}

// ===== Action Parameters =====
export interface EndorsementActionParams {
    /** Endorsement ID */
    endorsementId: string
    /** User executing the action */
    userId: string
    /** Role code of the user */
    roleCode: string
    /** Action code (APPR, REJT, HOLD, etc.) */
    actionCode: string
    /** Workflow request ID (optional) */
    wfRequestId?: number
    /** Process type code from workflow details (e.g. 'ENDR') */
    processTypeCode?: string
    /** Optional remarks/reason */
    remarks?: string
    /** Optional rejection reason */
    rejectionReason?: string
    /** Optional next action */
    nextAction?: string
    /** Optional target date */
    targetDate?: string
}

// ===== Workflow Response =====
export interface EndorsementWorkflowResponse {
    endorsementid: string
    endorsementstatus?: string
    wfrequestid: number | null
    allowedactions: AllowedAction[]
}

// ===== Action Codes =====
export const ENDORSEMENT_ACTION_CODES = {
    APPROVE: 'APPR',
    REJECT: 'REJT',
    HOLD: 'HOLD',
    RESUME: 'RSME',
    SEND_BACK: 'SNBK',
    REASSIGN: 'RESG',
    REFER_L1: 'REFL1',
    REFER_L2: 'REFL2',
    REFER_HO: 'REFHO',
    REFER_UW: 'REFUW',
    PROCEED: 'PRCD',
    ESCALATE: 'ESCL',
    RETURN_TO_POOL: 'RTPL',
    SUBMIT: 'SBMT',
    CANCEL: 'CNCL',
} as const

export type EndorsementActionCode =
    (typeof ENDORSEMENT_ACTION_CODES)[keyof typeof ENDORSEMENT_ACTION_CODES]

// ===== Endorsement Initiation =====

/** Policy available for endorsement (from user-filtered policy list) */
export interface IPolicyForEndorsement {
    policyId: string
    policyNo: string
    productId: number
    productName: string
    lob: string
    sublob: string
    proposerName: string
    // Extra fields for sidebar display
    policystatus?: string
    effectivedate?: string
    policyenddate?: string
    suminsured?: number
    totalpremium?: number
    agentname?: string
    issuancedate?: string
}

/** Parameters for SubmitEndorsement API */
export interface ISubmitEndorsementParams {
    lob: string
    sublob: string
    endorsementid: string | null
    policyid: string
    transactioncode: string
    actioncode: string
    userid: string
    onlyeligibilitycheck: boolean
    effectivedate: string
    request: Record<string, unknown>
    executeendorsement?: boolean
}

/** Response from SubmitEndorsement API */
export interface ISubmitEndorsementResponse {
    endorsementid?: string | null
    wfrequestid?: number | null
    allowedactions?: AllowedAction[]
    validationresult?: import('@/types/stpRules.types').StpDetailItem[]
}

/** Legacy params — kept for backward compat */
export interface IEndorsementInitiationParams {
    policyId: string
    transactionCode: string
    effectiveDate?: string
    formData: Record<string, string>
}
