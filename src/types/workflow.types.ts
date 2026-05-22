/**
 * Workflow Types
 * Types for workflow actions, assignments, and status management
 */

/**
 * Allowed workflow action from API
 */
export interface AllowedAction {
    wfreqallowedactionid: number
    wfrequestflowid: number
    actioncode: string
    actionname: string
}

/**
 * Workflow request master details
 */
export interface WorkflowRequestMaster {
    wfrequestid: number
    refno: string
    refnotype: string
    processtypecode: string
    lob?: string
    sublob?: string
    productid?: number
    calcstep?: string
    transactioncode?: string
    requestdetails?: string | null
    currentstatecode: string
    currentroles: WorkflowRole[]
    status: string
    lastactioncode: string | null
    lastactionbyuserid: string | null
    lastactionbyrolecode: string | null
    additionalproperty?: string | null
    addeddate: string
    updateddate?: string
    metadata: Record<string, unknown> | null
    lastactioncategory?: string | null
}

/**
 * Workflow request flow step from API (wfrequestflowdto)
 */
export interface WfRequestFlow {
    wfrequestflowid: number
    wfrequestid: number
    statecode: string
    calcstep?: string
    transactioncode?: string
    actionrighttype?: string
    uirighttype?: string
    triggeringactioncode: string
    triggeringtransitionid: string
    parentid?: number | null
    rolecode?: string
    userid?: string
    allowedroles?: WorkflowRole[]
    actiontakencode?: string | null
    actionbyrolecode?: string
    actionbyuserid?: string
    preactionstatus: string
    postactionstatus?: string
    isactive: boolean
}

/**
 * Workflow info item from API (wfrequestinforesponsedto)
 * Common structure returned by all workflow-enabled modules
 */
export interface WorkflowInfoItem {
    wfrequestid: number
    wfrequestmaster: WorkflowRequestMaster
    wfrequestflow: WfRequestFlow[]
    allowedactions: AllowedAction[]
}

/**
 * Role assignment in workflow
 */
export interface WorkflowRole {
    rolecode: string
    userid: string[]
}

/**
 * Parsed workflow info for UI consumption
 */
export interface ParsedWorkflowInfo {
    wfrequestid: number
    refnotype: string
    processtypecode?: string
    currentStatecode: string
    currentRoles: WorkflowRole[]
    status: string
    lastActionCode: string | null
    lastActionBy: string | null
    allowedActions: AllowedAction[]
}

/**
 * Helper to find workflow info matching user's role
 * Returns the first workflow where user's role is in currentRoles
 */
export function findWorkflowForRole(
    workflows: ParsedWorkflowInfo[] | null | undefined,
    userRole: string | undefined
): ParsedWorkflowInfo | null {
    if (!workflows || !userRole) return null
    return (
        workflows.find((wf) =>
            wf.currentRoles?.some((r) => r.rolecode === userRole)
        ) || null
    )
}

/**
 * Workflow action codes used in the system
 */
export type WorkflowActionCode =
    | 'REFUW' // Refer to Underwriter
    | 'REFHOUW' // Refer to Head of Underwriting
    | 'REFSALE' // Refer to Sales
    | 'REJT' // Reject
    | 'SNBKUW' // Send Back to UW
    | 'APPR' // Approve
    | 'HOLD' // Hold
    | 'CNCL' // Cancel

/**
 * Action button configuration for dynamic rendering
 */
export interface ActionButtonConfig {
    actioncode: string
    actionname: string
    variant?: 'primary' | 'outline' | 'danger' | 'success' | 'ghost'
    icon?: string
}
