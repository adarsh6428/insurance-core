import type { TimelineEvent } from '@/modules/product/components/ApplicationTimeline'

export interface InfoItemProps {
    icon?: React.ReactNode
    label: string
    value: string | React.ReactNode
    className?: string
}

export interface SectionCardProps {
    icon: React.ReactNode
    iconColor?: string
    title: string
    subtitle?: React.ReactNode
    children: React.ReactNode
    className?: string
    action?: React.ReactNode
}

export interface QuickStatProps {
    icon: React.ReactNode
    label: string
    value: string
    subValue?: string
    trend?: 'up' | 'down' | 'neutral'
    accentColor?: string
}

export type { TimelineEvent }
