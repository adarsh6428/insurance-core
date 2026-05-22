/**
 * EndorsementTimeline - Visual timeline for endorsement status progression
 * Shows each status change with date, actor, and remarks
 */
import React, { useMemo } from 'react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { ApplicationTimeline } from '@/modules/product/components/ApplicationTimeline'
import type { TimelineEvent } from '@/modules/product/components/ApplicationTimeline'
import type { IGHIEndorsementRequest } from '../../types/ghiEndorsement.types'
import { EndorsementStatusBadge } from './EndorsementStatusBadge'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementTimelineProps {
    endorsement: IGHIEndorsementRequest
    isLoading?: boolean
    className?: string
}

// ============================================================================
// Helpers
// ============================================================================

function formatDateTime(dateStr: string | undefined): string {
    if (!dateStr) return '-'
    try {
        const date = new Date(dateStr)
        return new Intl.DateTimeFormat(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(date)
    } catch {
        return dateStr
    }
}

// ============================================================================
// Component
// ============================================================================

export const EndorsementTimeline: React.FC<IEndorsementTimelineProps> = ({
    endorsement,
    isLoading = false,
    className,
}) => {
    const { t } = useTranslation()

    // Build timeline events from endorsement data
    const events = useMemo((): TimelineEvent[] => {
        const timeline: TimelineEvent[] = []
        let eventId = 1

        // Draft / created event
        if (endorsement.submittedAt || endorsement.status === 'DRAFT') {
            timeline.push({
                id: eventId++,
                action: t(
                    'endorsement.timeline.created',
                    'Endorsement created'
                ),
                by: endorsement.submittedBy || '-',
                at: formatDateTime(endorsement.submittedAt),
                type: 'system',
            })
        }

        // Submitted event
        if (endorsement.status !== 'DRAFT' && endorsement.submittedAt) {
            timeline.push({
                id: eventId++,
                action: endorsement.remarks
                    ? `${t('endorsement.timeline.submitted', 'Submitted for review')} - ${endorsement.remarks}`
                    : t(
                          'endorsement.timeline.submitted',
                          'Submitted for review'
                      ),
                by: endorsement.submittedBy || '-',
                at: formatDateTime(endorsement.submittedAt),
                type: 'comment',
            })
        }

        // Pending UW event
        if (
            ['PENDING_UW', 'APPROVED', 'REJECTED', 'PROCESSED'].includes(
                endorsement.status
            )
        ) {
            timeline.push({
                id: eventId++,
                action: t(
                    'endorsement.timeline.pendingUW',
                    'Sent for UW review'
                ),
                by: 'System',
                at: formatDateTime(endorsement.submittedAt),
                type: 'warning',
            })
        }

        // Reviewed event (approve/reject)
        if (endorsement.reviewedAt && endorsement.reviewedBy) {
            const isApproved =
                endorsement.status === 'APPROVED' ||
                endorsement.status === 'PROCESSED'
            timeline.push({
                id: eventId++,
                action: isApproved
                    ? t(
                          'endorsement.timeline.approved',
                          'Approved by underwriter'
                      )
                    : t(
                          'endorsement.timeline.rejected',
                          'Rejected by underwriter'
                      ),
                by: endorsement.reviewedBy,
                at: formatDateTime(endorsement.reviewedAt),
                type: isApproved ? 'approval' : 'rejection',
            })
        }

        // Processed event
        if (endorsement.status === 'PROCESSED' && endorsement.processedAt) {
            timeline.push({
                id: eventId++,
                action: t(
                    'endorsement.timeline.processed',
                    'Endorsement processed and applied to policy'
                ),
                by: 'System',
                at: formatDateTime(endorsement.processedAt),
                type: 'approval',
            })
        }

        // Cancelled event
        if (endorsement.status === 'CANCELLED') {
            timeline.push({
                id: eventId++,
                action: t(
                    'endorsement.timeline.cancelled',
                    'Endorsement cancelled'
                ),
                by: endorsement.submittedBy || '-',
                at: formatDateTime(endorsement.submittedAt),
                type: 'rejection',
            })
        }

        return timeline
    }, [endorsement, t])

    return (
        <div className={clsx('space-y-3', className)}>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {t('endorsement.timeline.title', 'Endorsement Timeline')}
            </h4>

            {/* Current status badge */}
            <div className="flex items-center gap-2 mb-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                    {t('endorsement.currentStatus', 'Current Status')}:
                </span>
                <EndorsementStatusBadge status={endorsement.status} />
            </div>

            <ApplicationTimeline
                events={events}
                isLoading={isLoading}
                emptyMessage={t(
                    'endorsement.timeline.noEvents',
                    'No timeline events yet'
                )}
            />
        </div>
    )
}
