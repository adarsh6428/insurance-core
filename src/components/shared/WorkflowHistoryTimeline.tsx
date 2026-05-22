/**
 * WorkflowHistoryTimeline - Reusable workflow history accordion timeline
 * Used by ServiceRequestDetailView, EndorsementDetailView, and other detail pages
 * Shows all workflow rounds as an accordion timeline with flow steps
 */
import {
    ThumbsUp,
    ThumbsDown,
    Play,
    ArrowRight,
    GitBranch,
    Circle,
    Hash,
    User,
    Shield,
    Clock,
} from 'lucide-react'
import React from 'react'

import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { useTranslation } from '@/context/LanguageContext'
import { useFormatDate } from '@/utils/formatters'
import type { WfRequestFlow, WorkflowInfoItem } from '@/types/workflow.types'

// ===== Internal helpers =====

const getActionColor = (action: string, isLatest: boolean) => {
    const upper = (action || '').toUpperCase()
    if (upper === 'APPR' || upper === 'APPROVE')
        return {
            bg: 'bg-emerald-100 dark:bg-emerald-900/30',
            text: 'text-emerald-600 dark:text-emerald-400',
            line: 'bg-emerald-300 dark:bg-emerald-700',
            border: 'border-emerald-200 dark:border-emerald-800',
        }
    if (upper === 'REJT' || upper === 'RJCT' || upper === 'REJECT')
        return {
            bg: 'bg-rose-100 dark:bg-rose-900/30',
            text: 'text-rose-600 dark:text-rose-400',
            line: 'bg-rose-300 dark:bg-rose-700',
            border: 'border-rose-200 dark:border-rose-800',
        }
    if (upper === 'NEEW' || upper === 'NEW')
        return {
            bg: 'bg-blue-100 dark:bg-blue-900/30',
            text: 'text-blue-600 dark:text-blue-400',
            line: 'bg-blue-300 dark:bg-blue-700',
            border: 'border-blue-200 dark:border-blue-800',
        }
    if (isLatest)
        return {
            bg: 'bg-amber-100 dark:bg-amber-900/30',
            text: 'text-amber-600 dark:text-amber-400',
            line: 'bg-amber-300 dark:bg-amber-700',
            border: 'border-amber-200 dark:border-amber-800',
        }
    return {
        bg: 'bg-slate-100 dark:bg-slate-700',
        text: 'text-slate-500 dark:text-slate-400',
        line: 'bg-slate-300 dark:bg-slate-600',
        border: 'border-slate-200 dark:border-slate-700',
    }
}

const getActionIcon = (action: string) => {
    const upper = (action || '').toUpperCase()
    if (upper === 'APPR' || upper === 'APPROVE')
        return <ThumbsUp className="w-4 h-4" />
    if (upper === 'REJT' || upper === 'RJCT' || upper === 'REJECT')
        return <ThumbsDown className="w-4 h-4" />
    if (upper === 'NEEW' || upper === 'NEW') return <Play className="w-4 h-4" />
    if (upper.startsWith('REF')) return <ArrowRight className="w-4 h-4" />
    return <GitBranch className="w-4 h-4" />
}

// ===== Props =====

export interface WorkflowHistoryTimelineProps {
    /** Array of workflow info items (WorkflowInfoItem from workflow.types or compatible shape) */
    entries: WorkflowInfoItem[]
}

// ===== Component =====

export const WorkflowHistoryTimeline: React.FC<
    WorkflowHistoryTimelineProps
> = ({ entries }) => {
    const { t } = useTranslation()
    const formatDate = useFormatDate()

    if (!entries || entries.length === 0) return null

    interface TimelineEntry {
        id: string
        date: string
        statecode: string
        actioncode: string
        rolecode: string
        userid: string
        status: string
        isLatest: boolean
        flows: WfRequestFlow[]
    }

    const timeline: TimelineEntry[] = entries.map((wf, idx) => {
        const m = wf.wfrequestmaster
        return {
            id: String(m?.wfrequestid ?? idx),
            date: m?.addeddate || '',
            statecode: m?.currentstatecode || '—',
            actioncode: m?.lastactioncode || '',
            rolecode: m?.lastactionbyrolecode || '',
            userid: m?.lastactionbyuserid || '',
            status: m?.status || '',
            isLatest: idx === entries.length - 1,
            flows: wf.wfrequestflow || [],
        }
    })

    const latestId = timeline.length > 0 ? timeline[timeline.length - 1].id : ''

    return (
        <Accordion defaultOpen={[latestId]} className="space-y-0">
            {({ isOpen, toggle }) =>
                timeline.map((entry, index) => {
                    const colors = getActionColor(
                        entry.actioncode,
                        entry.isLatest
                    )
                    const isLast = index === timeline.length - 1
                    return (
                        <div key={entry.id} className="relative flex gap-4">
                            {/* Timeline connector */}
                            <div className="flex flex-col items-center">
                                <div
                                    className={`w-9 h-9 rounded-full ${colors.bg} flex items-center justify-center ${colors.text} shrink-0 z-10 ring-4 ring-white dark:ring-slate-900`}
                                >
                                    {getActionIcon(entry.actioncode)}
                                </div>
                                {!isLast && (
                                    <div
                                        className={`w-0.5 flex-1 min-h-[32px] ${colors.line}`}
                                    />
                                )}
                            </div>

                            {/* Accordion card */}
                            <div className="flex-1 pb-6">
                                <AccordionItem
                                    id={entry.id}
                                    isOpen={isOpen(entry.id)}
                                    onToggle={() => toggle(entry.id)}
                                    className={`bg-white dark:bg-slate-800 border ${colors.border} rounded-lg shadow-xs overflow-hidden`}
                                    headerClassName="p-4"
                                    bodyClassName="px-4 pb-4"
                                    header={
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                    {entry.statecode}
                                                </span>
                                                {entry.actioncode && (
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${colors.bg} ${colors.text}`}
                                                    >
                                                        {entry.actioncode}
                                                    </span>
                                                )}
                                                {entry.status && (
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                                        {entry.status}
                                                    </span>
                                                )}
                                                {entry.isLatest &&
                                                    timeline.length > 1 && (
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                                                            {t(
                                                                'workflow.latest',
                                                                'Latest'
                                                            )}
                                                        </span>
                                                    )}
                                            </div>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                                                <span>#{entry.id}</span>
                                                {entry.userid && (
                                                    <span>{entry.userid}</span>
                                                )}
                                                {entry.date && (
                                                    <span>
                                                        {formatDate(entry.date)}
                                                    </span>
                                                )}
                                                {entry.flows.length > 0 && (
                                                    <span>
                                                        {entry.flows.length}{' '}
                                                        {entry.flows.length ===
                                                        1
                                                            ? 'step'
                                                            : 'steps'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    }
                                >
                                    <div className="border-t border-slate-100 dark:border-slate-700/50 pt-3">
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                                            <div className="flex items-center gap-1.5">
                                                <Hash className="w-3 h-3" />
                                                <span>
                                                    {t(
                                                        'workflow.requestId',
                                                        'Request ID'
                                                    )}
                                                    :{' '}
                                                    <span className="font-medium text-slate-700 dark:text-slate-300">
                                                        {entry.id}
                                                    </span>
                                                </span>
                                            </div>
                                            {entry.userid && (
                                                <div className="flex items-center gap-1.5">
                                                    <User className="w-3 h-3" />
                                                    <span>
                                                        {t('workflow.by', 'By')}
                                                        :{' '}
                                                        <span className="font-medium text-slate-700 dark:text-slate-300">
                                                            {entry.userid}
                                                        </span>
                                                    </span>
                                                </div>
                                            )}
                                            {entry.rolecode && (
                                                <div className="flex items-center gap-1.5">
                                                    <Shield className="w-3 h-3" />
                                                    <span>
                                                        {t(
                                                            'workflow.role',
                                                            'Role'
                                                        )}
                                                        :{' '}
                                                        <span className="font-medium text-slate-700 dark:text-slate-300">
                                                            {entry.rolecode}
                                                        </span>
                                                    </span>
                                                </div>
                                            )}
                                            {entry.date && (
                                                <div className="flex items-center gap-1.5">
                                                    <Clock className="w-3 h-3" />
                                                    <span className="font-medium text-slate-700 dark:text-slate-300">
                                                        {formatDate(entry.date)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                        {entry.flows.length > 0 && (
                                            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50">
                                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                                                    {t(
                                                        'workflow.flowSteps',
                                                        'Flow Steps'
                                                    )}
                                                </p>
                                                <div className="space-y-1.5">
                                                    {[...entry.flows]
                                                        .sort(
                                                            (a, b) =>
                                                                a.wfrequestflowid -
                                                                b.wfrequestflowid
                                                        )
                                                        .map((flow) => {
                                                            const flowAction = (
                                                                flow.actiontakencode ||
                                                                flow.triggeringactioncode ||
                                                                ''
                                                            ).toUpperCase()
                                                            const fc =
                                                                getActionColor(
                                                                    flowAction,
                                                                    false
                                                                )
                                                            return (
                                                                <div
                                                                    key={
                                                                        flow.wfrequestflowid
                                                                    }
                                                                    className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"
                                                                >
                                                                    <div
                                                                        className={`w-5 h-5 rounded-full ${fc.bg} flex items-center justify-center ${fc.text} shrink-0`}
                                                                    >
                                                                        {getActionIcon(
                                                                            flow.actiontakencode ||
                                                                                flow.triggeringactioncode ||
                                                                                ''
                                                                        )}
                                                                    </div>
                                                                    <span className="font-medium text-slate-700 dark:text-slate-300">
                                                                        {
                                                                            flow.statecode
                                                                        }
                                                                    </span>
                                                                    {flow.triggeringactioncode && (
                                                                        <span
                                                                            className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${fc.bg} ${fc.text}`}
                                                                        >
                                                                            {
                                                                                flow.triggeringactioncode
                                                                            }
                                                                        </span>
                                                                    )}
                                                                    {flow.isactive && (
                                                                        <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                                                                            <Circle className="w-1.5 h-1.5 fill-current" />
                                                                            {t(
                                                                                'workflow.active',
                                                                                'Active'
                                                                            )}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )
                                                        })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </AccordionItem>
                            </div>
                        </div>
                    )
                })
            }
        </Accordion>
    )
}
