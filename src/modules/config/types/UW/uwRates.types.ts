// ============ API Response Types ============

export interface IKeywordValueItem {
    keyword: string
    keywordvalue: string
    keyworddisplay: string
    keyvalsequence?: number
    metadata?: string
}

export interface IProductMasterRow {
    productid: number
    productname: string
    productcode: string
    productuin?: string
    lob: string
    sublob: string
    shortform?: string
    status?: string
    transactioncode?: string
    calcstep?: string
}

// ============ Tree Node Types ============

export interface IProductNode {
    productid: number
    productname: string
    productcode: string
    transactioncode?: string
    calcstep?: string
}

export interface ISubLobNode {
    subLobValue: string
    subLobDisplay: string
    lob: string
    products: IProductNode[]
}

export interface ILobNode {
    lobValue: string
    lobDisplay: string
    subLobs: ISubLobNode[]
}

// ============ Component Props Types ============

type ViewItemHandler = (
    lob: string,
    sublob: string | null,
    productid: number | null,
    productname: string | null,
    transactioncode: string | null,
    calcstep: string | null
) => void

export interface IActiveSelection {
    lob: string | null
    sublob: string | null
    productid: number | null
}

export interface IProductTableProps {
    products: IProductNode[]
    lobValue: string
    subLobValue: string
    activeSelection?: IActiveSelection
    onViewItem: ViewItemHandler
}

export interface ISubLobAccordionProps {
    subLob: ISubLobNode
    subKey: string
    lobValue: string
    isExpanded: boolean
    isEven?: boolean
    activeSelection?: IActiveSelection
    onToggle: (v: string) => void
    onViewItem: ViewItemHandler
}

export interface ILobAccordionProps {
    lob: ILobNode
    isExpanded: boolean
    expandedSubLobs: Set<string>
    activeSelection?: IActiveSelection
    onToggleLob: (v: string) => void
    onToggleSubLob: (v: string) => void
    onViewItem: ViewItemHandler
}
