import type { LobSubLobMasterItem } from '@/services/lobService'
import type { ITermConditionMasterResponse } from '../../../types/termsAndConditions.types'
import type { TermListView } from '../types'
import { TermColumnHeader } from './TermColumnHeader'
import { TermRow } from './TermRow'

export function TermList({
    items,
    onView,
    onEdit,
    onDelete,
    showHeader = false,
    view = 'all',
    lobSubLobData = [],
}: {
    items: ITermConditionMasterResponse[]
    onView: (item: ITermConditionMasterResponse) => void
    onEdit: (item: ITermConditionMasterResponse) => void
    onDelete: (item: ITermConditionMasterResponse) => void
    showHeader?: boolean
    view?: TermListView
    lobSubLobData?: LobSubLobMasterItem[]
}) {
    if (items.length === 0) return null
    return (
        <div>
            {showHeader && <TermColumnHeader view={view} />}
            {items.map((item, idx) => (
                <TermRow
                    key={item.termsconditionid}
                    item={item}
                    isEven={idx % 2 === 0}
                    onView={() => onView(item)}
                    onEdit={() => onEdit(item)}
                    onDelete={() => onDelete(item)}
                    view={view}
                    lobSubLobData={lobSubLobData}
                />
            ))}
        </div>
    )
}
