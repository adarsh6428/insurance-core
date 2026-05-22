/**
 * Shared workflow metadata parser.
 * Extracts workflow state from API responses (quotation/proposal/endorsement).
 * Used by parseQuotationData and parseProposalData to avoid duplication.
 */
import type {
    WorkflowInfoEntry,
    WorkflowRole,
    QuotationMetadata,
} from '@/services/productConfig/types'

interface WorkflowSourceData {
    workflowinfo?: WorkflowInfoEntry[] | null
    wfstatus?: string | null
    journeystatus?: string | null
}

/**
 * Parse workflow info from any API response into QuotationMetadata fields.
 * Handles role dedup, action aggregation, and journey status detection.
 */
export function parseWorkflowMetadata(
    source: WorkflowSourceData
): Partial<QuotationMetadata> {
    const metadata: Partial<QuotationMetadata> = {}
    const workflowInfos = source.workflowinfo
    const wfstatus = source.wfstatus ?? undefined
    const journeystatus = source.journeystatus ?? undefined

    // Extract workflow bucket data from ALL workflow entries
    const allCurrentRoles: WorkflowRole[] = []
    workflowInfos?.forEach((wf) => {
        const roles = wf.wfrequestmaster?.currentroles || []
        allCurrentRoles.push(...roles)
    })

    // Dedupe roles
    const currentRoles = allCurrentRoles.filter(
        (role, idx, arr) =>
            arr.findIndex((r) => r.rolecode === role.rolecode) === idx
    )

    // Aggregate all allowed actions
    const allAllowedActions =
        workflowInfos?.flatMap((wf) => {
            const rawActions = wf.allowedactions || []
            return rawActions.map((action) =>
                typeof action === 'string' ? action : action.actioncode
            )
        }) || []
    const allowedActions = [...new Set(allAllowedActions)]
    const hasAllowedActions = allowedActions.length > 0

    // lastactioncategory from owner's perspective
    const lastactioncategory = workflowInfos?.find(
        (wf) => wf.wfrequestmaster?.lastactioncategory !== undefined
    )?.wfrequestmaster?.lastactioncategory

    // Store workflow info in metadata
    if (workflowInfos && workflowInfos.length > 0) {
        metadata.wfstatus = wfstatus
        metadata.workflowInfos = workflowInfos
        metadata.workflowCurrentRoles = currentRoles
        metadata.workflowAllowedActions = allowedActions
    }

    if (lastactioncategory !== undefined) {
        metadata.lastactioncategory = lastactioncategory
    }

    metadata.journeystatus = journeystatus

    // Determine quote submission state
    const isBeyondQuoteStage =
        journeystatus &&
        ['PROPOSAL', 'PAYMENT', 'POLICY'].includes(journeystatus.toUpperCase())
    const isWorkflowComplete =
        workflowInfos && workflowInfos.length > 0 && !hasAllowedActions

    if (isBeyondQuoteStage || isWorkflowComplete) {
        metadata.quoteSubmitted = true
    } else if (hasAllowedActions) {
        metadata.quoteSubmitted = false
    }

    return metadata
}
