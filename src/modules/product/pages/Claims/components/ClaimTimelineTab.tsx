import React, { useMemo } from 'react'
import { Clock } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'
import { getApprovalStatusLabel } from '@/services/claimService'
import type { ClaimItem } from '@/services/claimService'

interface IClaimTimelineTabProps {
    claim: ClaimItem
}

export const ClaimTimelineTab: React.FC<IClaimTimelineTabProps> = ({
    claim,
}) => {
    const { t } = useTranslation()

    const events = useMemo(() => {
        const items: Array<{
            date: string
            label: string
            description: string
            type: string
        }> = []
        if (claim.auditdetails?.addeddate) {
            items.push({
                date: claim.auditdetails.addeddate,
                label: t('claims.timeline.claimIntimated', 'Claim Intimated'),
                description: t(
                    'claims.timeline.claimIntimatedDesc',
                    'Claim {{id}} was intimated',
                    { id: claim.claimid }
                ),
                type: 'create',
            })
        }
        if (claim.reserves) {
            claim.reserves.forEach((r) => {
                if (r.createdon) {
                    items.push({
                        date: r.createdon,
                        label: `${t('claims.timeline.reserve', 'Reserve')} ${getApprovalStatusLabel(r.approvalstatus || 'PEND')}`,
                        description: `${r.reservetype} reserve of ${r.amount ? formatAmount(r.amount) : '-'}`,
                        type: 'reserve',
                    })
                }
            })
        }
        if (claim.surveys) {
            claim.surveys.forEach((s) => {
                if (s.surveydate) {
                    items.push({
                        date: s.surveydate,
                        label: `${t('claims.timeline.survey', 'Survey')} ${s.status || t('claims.timeline.initiated', 'Initiated')}`,
                        description: t(
                            'claims.timeline.surveyDesc',
                            '{{type}} survey by {{name}}',
                            {
                                type: s.surveytype,
                                name:
                                    s.surveyorname ||
                                    t('common.unknown', 'Unknown'),
                            }
                        ),
                        type: 'survey',
                    })
                }
            })
        }
        if (claim.auditdetails?.updateddate) {
            items.push({
                date: claim.auditdetails.updateddate,
                label: t('claims.timeline.lastUpdated', 'Last Updated'),
                description: t(
                    'claims.timeline.updatedBy',
                    'Updated by {{name}}',
                    {
                        name:
                            claim.auditdetails.updatedby ||
                            t('common.system', 'System'),
                    }
                ),
                type: 'update',
            })
        }
        items.sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        )
        return items
    }, [claim])

    if (events.length === 0) {
        return (
            <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                <Clock className="w-10 h-10 mx-auto mb-3" />
                <p className="text-sm">
                    {t('claims.timeline.noEvents', 'No timeline events')}
                </p>
            </div>
        )
    }

    return (
        <div className="relative pl-6">
            <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-slate-200 dark:bg-slate-700" />
            {events.map((event, idx) => (
                <div
                    key={`${event.date}-${idx}`}
                    className="relative mb-6 last:mb-0"
                >
                    <div className="absolute -left-4 top-1 w-3 h-3 rounded-full bg-primary-500 dark:bg-primary-400 border-2 border-white dark:border-slate-900" />
                    <div className="ml-4">
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            {formatDate(event.date)}
                        </p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {event.label}
                        </p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {event.description}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    )
}
