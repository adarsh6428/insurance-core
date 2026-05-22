/**
 * Product Suggestion Types
 * Types for product suggestion/suitability configuration
 */

export interface ISuggestionMethod {
    prodsuggestmethodid: string
    lob: string
    sublob?: string
    suggestionmethod: string
    displaytext: string
    metadata?: Record<string, unknown>
    dependency: boolean
    filtercondition?: string
    addedby?: string
    updatedby?: string
    status: string
    isdeleted?: boolean
    companycode: string
}

export interface ISuggestionGrid {
    prodsuggestgridid: string
    prodsuggestmethodid: string
    metadata?: Array<Record<string, unknown>>
    setcode: string
    jsonsizeinkb?: number
    addedby?: string
    updatedby?: string
    status: string
    isdeleted?: boolean
    companycode: string
}

export interface ISuggestionDependency {
    prodsuggestdependencyid: string
    prodsuggestmethodid: string
    dependencykeyword: string
    datatype: string
    comparer: string
    chkfieldsource: boolean
    companycode: string
    addedby?: string
    addedon?: string
    modifiedby?: string
    modifiedon?: string
    isdeleted?: boolean
}

export interface ISuggestionSet {
    prodsuggestsetid: string
    setcode: string
    productid: number
    suggestcode: string
    suggestname: string
    sequenceno: number
    addlcondition?: string
    metadata?: Record<string, unknown>
    isdeleted?: boolean
    status: string
    addedby?: string
    updatedby?: string
    companycode: string
    regcode: string
}

export interface ISuggestionDetail {
    prodsuggestdetailid: string
    setcodes?: string
    suggestcodes?: string
    prodtype: string
    productid: number
    suggestmethodid: string
    keyword: string
    keywordvalue: string
    keywordtype: 'STRING' | 'REPEATER'
    sequenceno: number
    usepackageconfigonly: boolean
    isformula: boolean
    addlcondition?: string
    regcode: string
    companycode: string
    addedby?: string
    addedon?: string
    modifiedby?: string
    modifiedon?: string
    isdeleted?: boolean
}

export interface ISaveSuggestionMethodRequest {
    prodsuggestmethodid?: string
    lob: string
    sublob?: string
    suggestionmethod: string
    displaytext: string
    metadata?: Record<string, unknown>
    dependency: boolean
    filtercondition?: string
    status: string
    isdeleted?: boolean
}

export interface ISaveSuggestionGridRequest {
    prodsuggestgridid?: string
    prodsuggestmethodid: string
    metadata?: Array<Record<string, unknown>>
    setcode: string
    status: string
    isdeleted?: boolean
}

export interface ISaveSuggestionDependencyRequest {
    prodsuggestdependencyid?: string
    prodsuggestmethodid: string
    dependencykeyword: string
    datatype: string
    comparer: string
    chkfieldsource: boolean
}

export interface ISaveSuggestionSetRequest {
    prodsuggestsetid?: string
    setcode: string
    productid: number
    suggestcode: string
    suggestname: string
    sequenceno: number
    addlcondition?: string
    metadata?: Record<string, unknown>
    status: string
    regcode: string
    isdeleted?: boolean
}

export interface ISaveSuggestionDetailRequest {
    prodsuggestdetailid?: string
    setcodes?: string
    suggestcodes?: string
    prodtype: string
    productid: number
    suggestmethodid: string
    keyword: string
    keywordvalue: string
    keywordtype: 'STRING' | 'REPEATER'
    sequenceno: number
    usepackageconfigonly: boolean
    isformula: boolean
    addlcondition?: string
    regcode: string
    isdeleted?: boolean
}

// ============================================================================
// Component Props Types
// ============================================================================

export type AddScope = 'specific' | 'allSets' | 'allGrids'

export interface IScopeConfig {
    setcodes: string | undefined
    suggestcodes: string | undefined
    label: string
}

export interface IKeywordEditorProps {
    keyword?: ISuggestionDetail | null
    set: ISuggestionSet
    suggestmethodid: string
    scope?: IScopeConfig
    onSave: (data: ISaveSuggestionDetailRequest) => void
    onClose: () => void
}

export interface ISuggestionMethodEditorProps {
    method?: ISuggestionMethod | null
    onSave: (data: ISaveSuggestionMethodRequest) => void
    onClose: () => void
}

export interface ISuggestionGridEditorProps {
    grid?: ISuggestionGrid | null
    methodId?: string
    onSave: (data: ISaveSuggestionGridRequest) => void
    onClose: () => void
}

export interface ISuggestionSetEditorProps {
    set?: ISuggestionSet | null
    setcode: string
    onSave: (data: ISaveSuggestionSetRequest) => void
    onClose: () => void
}

export interface IGridsPanelProps {
    method: ISuggestionMethod
    onBack: () => void
}

export interface IMethodCardProps {
    method: ISuggestionMethod
    onSelect: () => void
    onEdit: () => void
    onDelete: () => void
    onManageDependencies: () => void
}

export interface ISetsInlineViewProps {
    method: ISuggestionMethod
    grid: ISuggestionGrid
    onBackToMethods: () => void
    onBackToGrids: () => void
}

export interface IDependenciesModalProps {
    method: ISuggestionMethod
    onClose: () => void
}

export interface IUseKeywordDetailsReturn {
    keywords: ISuggestionDetail[]
    isLoading: boolean
    winnerIds: Set<string>
    filteredSpecific: ISuggestionDetail[]
    filteredDefault: ISuggestionDetail[]
    hasResults: boolean
    getScopeConfig: (scope: AddScope) => IScopeConfig
}
