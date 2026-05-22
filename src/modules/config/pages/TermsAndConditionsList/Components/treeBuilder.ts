import type { ITermConditionMasterResponse } from '../../../types/termsAndConditions.types'
import { sortByDisplayOrder } from '../utils'

// ── Tree types for hierarchical grouping ──

export interface ICoverageNode {
    items: ITermConditionMasterResponse[]
    byLob: Record<string, ILobNode>
}

export interface ISubLobNode {
    items: ITermConditionMasterResponse[]
    byProduct: Record<string, ITermConditionMasterResponse[]>
}

export interface ILobNode {
    items: ITermConditionMasterResponse[]
    bySubLob: Record<string, ISubLobNode>
    byProduct: Record<string, ITermConditionMasterResponse[]>
}

export interface IGenericNode {
    items: ITermConditionMasterResponse[]
    byLob: Record<string, ILobNode>
}

/** Count all items within a sub-lob node */
export function countSubLobNode(node: ISubLobNode): number {
    return (
        node.items.length +
        Object.values(node.byProduct).reduce((s, a) => s + a.length, 0)
    )
}

/** Count all items within a LOB node (direct + sub-lob + product) */
export function countLobNode(node: ILobNode): number {
    return (
        node.items.length +
        Object.values(node.bySubLob).reduce(
            (s, n) => s + countSubLobNode(n),
            0
        ) +
        Object.values(node.byProduct).reduce((s, a) => s + a.length, 0)
    )
}

/** Classify an item into a LOB node: SubLOB → Product priority */
function classifyIntoLobNode(
    lobNode: ILobNode,
    item: ITermConditionMasterResponse
) {
    if (item.sublob) {
        if (!lobNode.bySubLob[item.sublob])
            lobNode.bySubLob[item.sublob] = { items: [], byProduct: {} }
        const subLobNode = lobNode.bySubLob[item.sublob]

        if (item.productid) {
            const prodKey = String(item.productid)
            if (!subLobNode.byProduct[prodKey])
                subLobNode.byProduct[prodKey] = []
            subLobNode.byProduct[prodKey].push(item)
        } else {
            subLobNode.items.push(item)
        }
        return
    }

    if (item.productid) {
        const prodKey = String(item.productid)
        if (!lobNode.byProduct[prodKey]) lobNode.byProduct[prodKey] = []
        lobNode.byProduct[prodKey].push(item)
        return
    }

    lobNode.items.push(item)
}

/** Build the full tree: Coverage → LOB → SubLOB / Product */
export function buildTree(items: ITermConditionMasterResponse[]) {
    const generic: IGenericNode = { items: [], byLob: {} }
    const byCoverage: Record<string, ICoverageNode> = {}

    for (const item of sortByDisplayOrder(items)) {
        if (item.coveragecode) {
            const covKey = item.coveragecode
            if (!byCoverage[covKey])
                byCoverage[covKey] = { items: [], byLob: {} }
            const covNode = byCoverage[covKey]

            if (!item.lob) {
                covNode.items.push(item)
                continue
            }

            const lobKey = item.lob
            if (!covNode.byLob[lobKey])
                covNode.byLob[lobKey] = {
                    items: [],
                    bySubLob: {},
                    byProduct: {},
                }

            classifyIntoLobNode(covNode.byLob[lobKey], item)
            continue
        }

        if (!item.lob) {
            generic.items.push(item)
            continue
        }

        const lobKey = item.lob
        if (!generic.byLob[lobKey])
            generic.byLob[lobKey] = {
                items: [],
                bySubLob: {},
                byProduct: {},
            }

        classifyIntoLobNode(generic.byLob[lobKey], item)
    }

    return { generic, byCoverage }
}
