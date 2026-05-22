import type { LucideIcon } from 'lucide-react'

import type { BadgeVariant } from '@/components/ui/Badge'

import { TransactionMaster } from './transactionMaster.types'

/**
 * UI-specific props for LOB and Sub-LOB row actions.
 */
export interface RowActionsProps {
    onAction?: (action: string) => void
}

/**
 * Props for the common row component used in LOB directory listings.
 */
export interface CommonRowProps {
    name: string
    code?: string
    productCount: number
    icon: LucideIcon
    color: string
    isSubLob?: boolean
    isExpanded?: boolean
    onToggle?: () => void
    onAction?: (action: string) => void
}

/**
 * Configuration action button properties for the Base Setup page.
 */
export interface ConfigAction {
    label: string
    onClick?: () => void
    variant?: BadgeVariant
}

/**
 * Properties for individual configuration items in Base Setup.
 */
export interface ConfigItemProps {
    label: string
    actions: ConfigAction[]
    icon?: LucideIcon
}

/**
 * Properties for configuration sections containing multiple setup items.
 */
export interface ConfigSectionProps {
    title: string
    icon: LucideIcon
    items: ConfigItemProps[]
    accentColor?: string
}

/**
 * Props for sub-items within an expanded transaction row.
 */
export interface SubItemProps {
    label: string
    actions: { label: string; onClick?: () => void; variant?: BadgeVariant }[]
}

/**
 * Props for rendering an individual transaction master row.
 */
export interface TransactionRowProps {
    transaction: TransactionMaster
}

/**
 * Props for a section of transactions grouped by their financial type.
 */
export interface FinancialTypeSectionProps {
    title: string
    transactions: TransactionMaster[]
    count?: number
}
/**
 * Props for the AddNewTransaction modal component.
 */
export interface AddNewTransactionProps {
    isOpen: boolean
    onClose: () => void
    activeLob: string | null
    activeSubLob?: string | null
    existingTransactions?: TransactionMaster[]
}
