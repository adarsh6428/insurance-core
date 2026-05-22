/**
 * EndorsementTimeline - Visual timeline for GTL endorsement status progression
 * Shows: Created -> Submitted -> Under Review -> Approved/Rejected -> Processed
 */
import { clsx } from 'clsx'
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { ApplicationTimeline } from '@modules/product/components/ApplicationTimeline/ApplicationTimeline'
import type { TimelineEvent } from '@modules/product/components/ApplicationTimeline/ApplicationTimeline'

import type { IGTLEndorsementRequest } from '../../services/gtlEndorsementService'

import { EndorsementStatusBadge } from './EndorsementStatusBadge'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementTimelineProps {
    endorsement: IGTLEndorsementRequest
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

    const events = useMemo((): TimelineEvent[] => {
        const timeline: TimelineEvent[] = []
        let eventId = 1

        // Draft / created event
        if (endorsement.submittedAt || endorsement.status === 'DRAFT') {
            timeline.push({
                id: eventId++,
                action: t(
                    'gtl.endorsement.timeline.created',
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
                    ? `${t('gtl.endorsement.timeline.submitted', 'Submitted for review')} - ${endorsement.remarks}`
                    : t(
                          'gtl.endorsement.timeline.submitted',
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
                endorsement.status || ''
            )
        ) {
            timeline.push({
                id: eventId++,
                action: t(
                    'gtl.endorsement.timeline.pendingUW',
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
                          'gtl.endorsement.timeline.approved',
                          'Approved by underwriter'
                      )
                    : t(
                          'gtl.endorsement.timeline.rejected',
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
                    'gtl.endorsement.timeline.processed',
                    'Endorsement processed and applied to policy'
                ),
                by: 'System',
                at: formatDateTime(endorsement.processedAt),
                type: 'approval',
            })
        }

        return timeline
    }, [endorsement, t])

    return (
        <div className={clsx('space-y-3', className)}>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {t('gtl.endorsement.timeline.title', 'Endorsement Timeline')}
            </h4>

            <div className="flex items-center gap-2 mb-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                    {t('gtl.endorsement.currentStatus', 'Current Status')}:
                </span>
                <EndorsementStatusBadge
                    status={endorsement.status || 'DRAFT'}
                />
            </div>

            <ApplicationTimeline
                events={events}
                isLoading={isLoading}
                emptyMessage={t(
                    'gtl.endorsement.timeline.noEvents',
                    'No timeline events yet'
                )}
            />
        </div>
    )
}
