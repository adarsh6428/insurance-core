/**
 * ApplicationTimeline - Reusable timeline component for displaying application events
 *
 * @example
 * ```tsx
 * import { ApplicationTimeline } from '@/modules/product/components/ApplicationTimeline';
 *
 * <ApplicationTimeline
 *   events={[
 *     { id: 1, action: 'Application submitted', by: 'John Doe', at: '2024-01-15 10:30 AM', type: 'system' },
 *     { id: 2, action: 'Comment added', by: 'Jane Smith', at: '2024-01-15 11:00 AM', type: 'comment' },
 *     { id: 3, action: 'Approved', by: 'Manager', at: '2024-01-16 02:00 PM', type: 'approval' },
 *   ]}
 *   isLoading={false}
 *   emptyMessage="No timeline events"
 * />
 * ```
 */
export { ApplicationTimeline, default } from './ApplicationTimeline'
export type {
    TimelineEvent,
    ApplicationTimelineProps,
} from './ApplicationTimeline'
