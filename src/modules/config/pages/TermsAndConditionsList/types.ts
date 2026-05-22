import type { LucideIcon } from 'lucide-react'
import type {
    ITermConditionMasterResponse,
    TermType,
} from '../../types/termsAndConditions.types'
import type { LobSubLobMasterItem } from '@/services/lobService'

export type TermListView = 'all' | 'lob' | 'product'

export interface TermTypeConfig {
    icon: LucideIcon
    sectionVariant: 'blue' | 'amber' | 'emerald'
    badgeVariant: 'info' | 'warning' | 'success'
    statIconBg: string
    statIconColor: string
    accentBorderLeft: string
    labelKey: string
    fallback: string
    addLabelKey: string
    addFallback: string
}

export interface TermListHandlers {
    onView: (item: ITermConditionMasterResponse) => void
    onEdit: (item: ITermConditionMasterResponse) => void
    onDelete: (item: ITermConditionMasterResponse) => void
    onAdd: (termType?: TermType) => void
}

export interface StepContentProps extends TermListHandlers {
    items: ITermConditionMasterResponse[]
    searchText: string
}

export interface TermListProps {
    items: ITermConditionMasterResponse[]
    onView: (item: ITermConditionMasterResponse) => void
    onEdit: (item: ITermConditionMasterResponse) => void
    onDelete: (item: ITermConditionMasterResponse) => void
    showHeader?: boolean
    view?: TermListView
    lobSubLobData?: LobSubLobMasterItem[]
}
