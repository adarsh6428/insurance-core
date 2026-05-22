/**
 * Formula Component Types
 * Prop interfaces for Formula UI components.
 */

import type React from 'react'
import type { LucideIcon } from 'lucide-react'

import type { ICodeEditorHandle } from '@/components/ui/CodeEditor'
import type { SelectOption } from '@/components/ui/form-inputs/Select'
import type { IOverflowAction } from '@/components/ui/OverflowActionsMenu'

import type {
    IKeywordLookups,
    FunctionSet,
    KeywordCategory,
    TriggerChar,
} from './formulaEditor.types'
import type { ICategorizedKeywords } from './formulaKeyword.types'
import type {
    ICalculationFormula,
    FormulaTabKey,
} from './calculationFormula.types'

import type { IGetAllFormulaParams } from './formulaApi.types'
import type {
    IVariesOnItem,
    IUseAddFormulaFormOptions,
} from './formulaForm.types'
import type { IFormulaTemplateItem } from './formulaTemplate.types'
import type { Formula } from './formula.types'

// ============================================================================
// FormulaTextarea
// ============================================================================

export interface IFormulaTextareaProps {
    value: string
    onChange: (value: string) => void
    onBlur?: () => void
    error?: string
    /** Ref to the CodeEditor imperative handle */
    editorRef?: React.RefObject<ICodeEditorHandle | null>
    onInsertOperator: (op: string) => void
    lookups: IKeywordLookups
    categorizedData?: ICategorizedKeywords
    /** Hide the operators toolbar */
    hideOperators?: boolean
    /** Hide the live preview */
    hidePreview?: boolean
    /** Which built-in function sets to show. Default: ['csharp', 'js'] (both). Pass [] to hide all built-in functions. */
    functionSets?: FunctionSet[]
    /** Which keyword categories to enable. Default: all four. Controls which trigger buttons show and which keywords appear. */
    enabledCategories?: KeywordCategory[]
}

// ============================================================================
// FormulaListComponents (VariesOnEditor & VariesOnPopover)
// ============================================================================

export interface IVariesOnEditorProps {
    /** Header label — defaults to "Varies On" */
    label?: string
    /** Current items */
    items: IVariesOnItem[]
    /** Change callback */
    onChange: (items: IVariesOnItem[]) => void
    /** Dropdown options for the keyword select */
    keywordOptions: SelectOption[]
    /** Disable all editing */
    readOnly?: boolean
    /** Show direction toggle per row (default: true) */
    showDirection?: boolean
    /** Show zeroise switch per row (default: true) */
    showZeroise?: boolean
    /** Placeholder text for the keyword select */
    keywordPlaceholder?: string
    /** Enable drag-and-drop reordering (default: false) */
    draggable?: boolean
}

export interface IVariesOnPopoverProps {
    items: IVariesOnItem[]
    onChange: (items: IVariesOnItem[]) => void
    keywordOptions: SelectOption[]
    /** Called when user clicks Save — persists variesOn via API */
    onSave?: () => void
    /** Whether the save is in progress */
    isSaving?: boolean
}

// ============================================================================
// KeywordSidebar
// ============================================================================

export interface IKeywordSidebarProps {
    categorizedData: ICategorizedKeywords | undefined
    isLoading: boolean
    formulaValue?: string
    onInsertKeyword: (insertion: string) => void
    onRemoveKeyword?: (insertion: string) => void
    /** Called when user clicks hide — parent controls visibility */
    onHide?: () => void
    /** API params used to fetch rate tables when Tables mode is active */
    apiParams?: IGetAllFormulaParams
}

// ============================================================================
// FormulaCard
// ============================================================================

export interface IFormulaCardProps {
    item: ICalculationFormula
    isUsed: boolean
    dependents: string[]
    keywordLookups: IKeywordLookups
    onEdit?: (id: string) => void
}

// ============================================================================
// FormulaTabBar
// ============================================================================

export interface IFormulaTabConfig {
    id: FormulaTabKey
    label: string
    icon: LucideIcon
}

export type EditabilityFilter = 'all' | 'editable' | 'non-editable'

export interface IEditabilityCounts {
    all: number
    editable: number
    nonEditable: number
}

export interface IFormulaTabBarProps {
    activeTab: FormulaTabKey
    onTabChange: (tab: FormulaTabKey) => void
    enabledTabs: Set<FormulaTabKey>
    getDisabledReason: (tab: FormulaTabKey) => string | null
    tabCounts: Record<FormulaTabKey, number>
    primaryActions: Array<{
        key: string
        label: string
        icon: LucideIcon
        onClick: () => void
        isPrimary?: boolean
        disabled?: boolean
    }>
    overflowActions: IOverflowAction[]
    isDirty: boolean
    editabilityFilter: EditabilityFilter
    onEditabilityFilterChange: (filter: EditabilityFilter) => void
    editabilityCounts: IEditabilityCounts
}

// ============================================================================
// AddGroupPanel
// ============================================================================

export interface IAddGroupPanelProps {
    isOpen: boolean
    onClose: () => void
    apiParams: IGetAllFormulaParams
    activeTab: FormulaTabKey
}

// ============================================================================
// AddFormulaForm
// ============================================================================

export type IAddFormulaFormProps = IUseAddFormulaFormOptions

// ============================================================================
// AddFormulaPanel
// ============================================================================

export interface IAddFormulaPanelProps {
    isOpen: boolean
    onClose: () => void
    editFormulaId: string | null
    isEditMode: boolean
    productId: number
    apiParams: IGetAllFormulaParams
    activeTab: FormulaTabKey
    existingFormula?: ICalculationFormula | null
    formulasgroupid?: string | null
}

// ============================================================================
// ChangeFormulaTemplatePanel
// ============================================================================

export interface IChangeFormulaTemplatePanelProps {
    isOpen: boolean
    onClose: () => void
    apiParams: IGetAllFormulaParams
}

// ============================================================================
// TemplateFormulasModal
// ============================================================================

export interface ITemplateFormulasModalProps {
    isOpen: boolean
    onClose: () => void
    template: IFormulaTemplateItem | null
    apiParams: IGetAllFormulaParams
    onApplyTemplate: (isformuladefined: boolean) => void
    isSaving?: boolean
}

// ============================================================================
// StandardFormulaPanel
// ============================================================================

export interface IStandardFormulaPanelProps {
    isOpen: boolean
    onClose: () => void
    formulakeyword: string
    onSelectFormula: (formula: Formula) => void
    lookups?: IKeywordLookups
}

// ============================================================================
// AddFormulaChoiceModal
// ============================================================================

export interface IAddFormulaChoiceModalProps {
    isOpen: boolean
    onClose: () => void
    onStartFromScratch: () => void
    onSelectFromTemplates: () => void
}

// ============================================================================
// UploadFormulaPanel
// ============================================================================

export interface IUploadFormulaPanelProps {
    isOpen: boolean
    onClose: () => void
    apiParams: {
        productid: string
        lob: string
        sublob: string
        transactioncode: string
        calcstep: string
        prodtype: string
        riderid: string | null
        versionid: string
    }
    companycode: string
    regcode: string
}

// ============================================================================
// CustomFormulaDisplay
// ============================================================================

export interface ICustomFormulaDisplayProps {
    formula: string
    lookups: IKeywordLookups
}

// ============================================================================
// FormulaEditor
// ============================================================================

export interface IFormulaEditorProps {
    productId: number
    formula: Formula | null
    onClose: () => void
}

export type FormulaEditorTabId = 'formula' | 'settings' | 'conditions'

// ============================================================================
// CustomFormulaDisplay (internal tokenizer types)
// ============================================================================

export type TokenKind =
    | 'validInput'
    | 'validSystem'
    | 'validBracket'
    | 'validOpkw'
    | 'validIdent'
    | 'invalid'
    | 'function'
    | 'number'
    | 'operator'
    | 'paren'
    | 'plain'

export interface IToken {
    text: string
    kind: TokenKind
}

// ============================================================================
// FormulaListComponents (internal types)
// ============================================================================

export interface IDirectionToggleProps {
    value: 'Straight' | 'Reverse'
    onChange: (dir: 'Straight' | 'Reverse') => void
    disabled?: boolean
}

export interface IVariesOnRowContentProps {
    item: IVariesOnItem
    index: number
    keywordOptions: SelectOption[]
    onUpdate: (index: number, updated: IVariesOnItem) => void
    onAdd: () => void
    onRemove: (index: number) => void
    canRemove: boolean
    readOnly?: boolean
    showDirection: boolean
    showZeroise: boolean
    keywordPlaceholder: string
    draggable: boolean
    dragHandleProps?: Record<string, unknown>
    isDragging?: boolean
}

export interface ISortableRowProps {
    id: string
    item: IVariesOnItem
    index: number
    keywordOptions: SelectOption[]
    onUpdate: (index: number, updated: IVariesOnItem) => void
    onAdd: () => void
    onRemove: (index: number) => void
    canRemove: boolean
    readOnly?: boolean
    showDirection: boolean
    showZeroise: boolean
    keywordPlaceholder: string
}

// ============================================================================
// KeywordSidebar (internal types)
// ============================================================================

export type SidebarMode = 'keywords' | 'tables'
export type KeywordTabKey = 'function' | 'system' | 'input' | 'output'

export interface IKeywordTab {
    id: KeywordTabKey
    label: string
    icon: React.ReactNode
    dataKey: keyof ICategorizedKeywords
    prefix: string
    suffix: string
    badgeVariant: 'info' | 'primary' | 'success' | 'warning' | 'secondary'
}

// ============================================================================
// TablesSlidepanel (internal types)
// ============================================================================

export interface ITablesSlidepanelProps {
    isOpen: boolean
    onClose: () => void
    apiParams: IGetAllFormulaParams
    formulaValue?: string
    onInsertTable: (insertion: string) => void
}

export type RateRow = Record<string, unknown>

// ============================================================================
// FormulaTextarea (internal types)
// ============================================================================

export interface ITriggerMeta {
    label: string
    titleKey: string
    title: string
    color: string
    insertChar: string
}

// ============================================================================
// formulaCompletions (internal types)
// ============================================================================

export interface ITriggerPattern {
    char: TriggerChar
    regex: RegExp
}

// ============================================================================
// formulaLanguageExtension (internal types)
// ============================================================================

export type FormulaTokenType =
    | 'keyword'
    | 'typeName'
    | 'string'
    | 'macroName'
    | 'atom'
    | 'invalid'
    | 'variableName'
    | 'number'
    | 'operator'
    | 'paren'
    | 'comment'
    | null
