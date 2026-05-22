import { useMemo } from 'react'

import type { TimelineEvent } from '@modules/product/components/ApplicationTimeline/ApplicationTimeline'

// =============================================================================
// Types
// =============================================================================

interface IWorkflowInfo {
    wfrequestid: number
    wfrequestmaster?: {
        currentstatecode?: string
        lastactioncategory?: string
        activestatus?: boolean
        [key: string]: unknown
    }
    allowedactions?: Array<unknown>
}

interface IQuotationWithWorkflow {
    quotationid: string
    planname?: string
    workflowinfo?: IWorkflowInfo[]
    wfstatus?: string
}

interface IUseGTLUWTimelineReturn {
    events: TimelineEvent[]
    currentStatus: string
    lastAction: string
    isLoading: boolean
}

// =============================================================================
// Helpers
// =============================================================================

function getEventType(
    actionCategory: string | undefined
): TimelineEvent['type'] {
    if (!actionCategory) return 'system'
    const upper = actionCategory.toUpperCase()
    if (upper === 'APPROVED' || upper === 'APPR') return 'approval'
    if (upper === 'REJECTED' || upper === 'REJT') return 'rejection'
    if (upper === 'REFSALE' || upper === 'REFUW') return 'warning'
    return 'system'
}

function buildTimelineEvents(
    quotations: IQuotationWithWorkflow[]
): TimelineEvent[] {
    const events: TimelineEvent[] = []
    let idCounter = 0

    for (const q of quotations) {
        const planLabel = q.planname || q.quotationid

        if (!q.workflowinfo || q.workflowinfo.length === 0) continue

        for (const wf of q.workflowinfo) {
            const master = wf.wfrequestmaster
            if (!master) continue

            idCounter += 1
            const actionCategory =
                master.lastactioncategory || master.currentstatecode || ''
            events.push({
                id: idCounter,
                action: `${planLabel}: ${actionCategory || 'Workflow initiated'}`,
                by: (master.createdby as string) || 'System',
                at: (master.createddate as string) || '',
                type: getEventType(actionCategory),
            })
        }
    }

    // Sort by date descending (most recent first)
    events.sort((a, b) => {
        if (!a.at || !b.at) return 0
        return new Date(b.at).getTime() - new Date(a.at).getTime()
    })

    return events
}

// =============================================================================
// Hook
// =============================================================================

export function useGTLUWTimeline(
    allQuotations: IQuotationWithWorkflow[] | undefined,
    isLoadingQuotations: boolean
): IUseGTLUWTimelineReturn {
    const events = useMemo<TimelineEvent[]>(() => {
        if (!allQuotations) return []
        return buildTimelineEvents(allQuotations)
    }, [allQuotations])

    const currentStatus = useMemo<string>(() => {
        if (events.length === 0) return ''
        return events[0].action
    }, [events])

    const lastAction = useMemo<string>(() => {
        if (events.length === 0) return ''
        return events[0].type
    }, [events])

    return { events, currentStatus, lastAction, isLoading: isLoadingQuotations }
}
