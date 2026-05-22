/**
 * Reinsurance Status Badge Component
 */
import { Check, X, Clock, AlertCircle, FileText, Ban } from 'lucide-react'

type StatusType =
    | 'active'
    | 'inactive'
    | 'draft'
    | 'pending'
    | 'pending_approval'
    | 'approved'
    | 'rejected'
    | 'confirmed'
    | 'cancelled'
    | 'expired'
    | 'open'
    | 'closed'
    | 'in_progress'
    | 'completed'
    | 'settled'

interface StatusConfig {
    bg: string
    text: string
    icon: React.ComponentType<{ className?: string }>
}

const statusConfigs: Record<StatusType, StatusConfig> = {
    active: {
        bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-300',
        icon: Check,
    },
    inactive: {
        bg: 'bg-gray-100 dark:bg-gray-800',
        text: 'text-gray-600 dark:text-gray-400',
        icon: Ban,
    },
    draft: {
        bg: 'bg-slate-100 dark:bg-slate-800',
        text: 'text-slate-700 dark:text-slate-300',
        icon: FileText,
    },
    pending: {
        bg: 'bg-amber-100 dark:bg-amber-900/30',
        text: 'text-amber-700 dark:text-amber-300',
        icon: Clock,
    },
    pending_approval: {
        bg: 'bg-amber-100 dark:bg-amber-900/30',
        text: 'text-amber-700 dark:text-amber-300',
        icon: Clock,
    },
    approved: {
        bg: 'bg-blue-100 dark:bg-blue-900/30',
        text: 'text-blue-700 dark:text-blue-300',
        icon: Check,
    },
    rejected: {
        bg: 'bg-red-100 dark:bg-red-900/30',
        text: 'text-red-700 dark:text-red-300',
        icon: X,
    },
    confirmed: {
        bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-300',
        icon: Check,
    },
    cancelled: {
        bg: 'bg-red-100 dark:bg-red-900/30',
        text: 'text-red-700 dark:text-red-300',
        icon: Ban,
    },
    expired: {
        bg: 'bg-gray-100 dark:bg-gray-800',
        text: 'text-gray-600 dark:text-gray-400',
        icon: AlertCircle,
    },
    open: {
        bg: 'bg-blue-100 dark:bg-blue-900/30',
        text: 'text-blue-700 dark:text-blue-300',
        icon: AlertCircle,
    },
    closed: {
        bg: 'bg-slate-100 dark:bg-slate-800',
        text: 'text-slate-700 dark:text-slate-300',
        icon: Check,
    },
    in_progress: {
        bg: 'bg-amber-100 dark:bg-amber-900/30',
        text: 'text-amber-700 dark:text-amber-300',
        icon: Clock,
    },
    completed: {
        bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-300',
        icon: Check,
    },
    settled: {
        bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-300',
        icon: Check,
    },
}

interface RiStatusBadgeProps {
    status: string
    label?: string
    showIcon?: boolean
    size?: 'sm' | 'md'
}

export function RiStatusBadge({
    status,
    label,
    showIcon = true,
    size = 'md',
}: RiStatusBadgeProps) {
    const normalizedStatus = status
        .toLowerCase()
        .replace(/ /g, '_') as StatusType
    const config = statusConfigs[normalizedStatus] || statusConfigs.draft
    const Icon = config.icon

    const displayText =
        label ??
        status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

    const sizeClasses =
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
    const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'

    return (
        <span
            className={`inline-flex items-center gap-1.5 ${sizeClasses} font-medium rounded-full ${config.bg} ${config.text}`}
        >
            {showIcon && <Icon className={iconSize} />}
            {displayText}
        </span>
    )
}

// Simple active/inactive badge
interface ActiveBadgeProps {
    isActive: boolean
    size?: 'sm' | 'md'
}

export function ActiveBadge({ isActive, size = 'md' }: ActiveBadgeProps) {
    return (
        <RiStatusBadge status={isActive ? 'active' : 'inactive'} size={size} />
    )
}

export default RiStatusBadge
