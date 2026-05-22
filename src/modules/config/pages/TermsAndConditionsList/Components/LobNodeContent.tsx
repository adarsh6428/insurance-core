import { Layers, Package } from 'lucide-react'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getSubLobDisplay } from '@/services/lobService'
import type { ITermConditionMasterResponse } from '../../../types/termsAndConditions.types'
import type { ILobNode } from './treeBuilder'
import { countSubLobNode } from './treeBuilder'
import { TermList } from './TermList'
import { SubGroup } from './SubGroup'

export function LobNodeContent({
    node,
    onView,
    onEdit,
    onDelete,
}: {
    node: ILobNode
    onView: (item: ITermConditionMasterResponse) => void
    onEdit: (item: ITermConditionMasterResponse) => void
    onDelete: (item: ITermConditionMasterResponse) => void
}) {
    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const subLobKeys = Object.keys(node.bySubLob).sort()
    const productKeys = Object.keys(node.byProduct).sort()

    return (
        <>
            <TermList
                items={node.items}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
                showHeader={node.items.length > 0}
                lobSubLobData={lobSubLobData}
            />

            {productKeys.length > 0 && (
                <div className="space-y-2.5 p-3">
                    {productKeys.map((pid) => (
                        <SubGroup
                            key={pid}
                            icon={Package}
                            label={pid}
                            count={node.byProduct[pid].length}
                            variant="emerald"
                        >
                            <TermList
                                items={node.byProduct[pid]}
                                onView={onView}
                                onEdit={onEdit}
                                onDelete={onDelete}
                                showHeader
                                lobSubLobData={lobSubLobData}
                            />
                        </SubGroup>
                    ))}
                </div>
            )}

            {subLobKeys.length > 0 && (
                <div className="space-y-2.5 p-3">
                    {subLobKeys.map((sl) => {
                        const subLobNode = node.bySubLob[sl]
                        const slProductKeys = Object.keys(
                            subLobNode.byProduct
                        ).sort()
                        return (
                            <SubGroup
                                key={sl}
                                icon={Layers}
                                label={getSubLobDisplay(lobSubLobData, sl)}
                                count={countSubLobNode(subLobNode)}
                                variant="purple"
                            >
                                <TermList
                                    items={subLobNode.items}
                                    onView={onView}
                                    onEdit={onEdit}
                                    onDelete={onDelete}
                                    showHeader={subLobNode.items.length > 0}
                                    lobSubLobData={lobSubLobData}
                                />
                                {slProductKeys.length > 0 && (
                                    <div className="space-y-2.5 p-3">
                                        {slProductKeys.map((pid) => (
                                            <SubGroup
                                                key={pid}
                                                icon={Package}
                                                label={pid}
                                                count={
                                                    subLobNode.byProduct[pid]
                                                        .length
                                                }
                                                variant="emerald"
                                            >
                                                <TermList
                                                    items={
                                                        subLobNode.byProduct[
                                                            pid
                                                        ]
                                                    }
                                                    onView={onView}
                                                    onEdit={onEdit}
                                                    onDelete={onDelete}
                                                    showHeader
                                                    lobSubLobData={
                                                        lobSubLobData
                                                    }
                                                />
                                            </SubGroup>
                                        ))}
                                    </div>
                                )}
                            </SubGroup>
                        )
                    })}
                </div>
            )}
        </>
    )
}
