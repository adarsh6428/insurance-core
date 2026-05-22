import type { LucideIcon } from 'lucide-react'
import type {
    UseFormRegister,
    UseFormSetValue,
    UseFormWatch,
    FieldErrors,
} from 'react-hook-form'

import type {
    ISectionConfig,
    ISource,
    ISubSource,
    ISourceColumnDefinition,
    TSourcePanelType,
} from './source.types'

/** Props for SourceConfig page component */
export interface ISourceConfigProps {
    isSTP?: boolean
    partnerKey?: string
}

/** Single action button config for ActBtns */
export interface IActionBtnConfig {
    key: string
    title: string
    icon: LucideIcon
    hoverClass: string
    onClick?: () => void
}

/** Props for ActBtns component */
export interface IActBtnsProps {
    onMap?: () => void
    onEdit?: () => void
    onDelete?: () => void
    onSubSource?: () => void
    onGenerateKeys?: () => void
}

/** Props for TmplPill component */
export interface ITmplPillProps {
    name: string | null
    override?: boolean
    parent?: string | null
}

/** Props for SourceTable component */
export interface ISourceTableProps {
    paginatedData: ISource[]
    filteredCount: number
    currentPage: number
    pageSize: number
    onPageChange: (page: number) => void
    tblPanel: Record<string, TSourcePanelType>
    togglePanel: (id: string, panel: TSourcePanelType) => void
    getSubSources: (id: string) => ISubSource[]
    onEditSource: (s: ISource) => void
    onDeleteSource: (s: ISource) => void
    onMapTemplate: (s: ISource) => void
    onSubSource: (s: ISource) => void
    mandatoryColumns: ISourceColumnDefinition[]
    additionalColumns: ISourceColumnDefinition[]
}

/** Props for SourceFormModal component */
export interface ISourceFormModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: () => void
    mandatoryColumns: ISourceColumnDefinition[]
    additionalColumns: ISourceColumnDefinition[]
    register: UseFormRegister<Record<string, string>>
    setValue: UseFormSetValue<Record<string, string>>
    watch: UseFormWatch<Record<string, string>>
    errors: FieldErrors<Record<string, string>>
    dynamicOptions: Record<string, { value: string; label: string }[]>
    isSaving: boolean
    isEditing: boolean
}

/** Props for SourceTemplateModal component */
export interface ISourceTemplateModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: () => void
    source: ISource | null
    companycode: string
    pendingMap: Record<string, string | null>
    activatedSections: Set<string>
    searchMap: Record<string, string>
    editingSections: Set<string>
    savedMap: Record<string, string | null>
    hasChanged: boolean
    mappedCount: number
    isLoadingAssignments: boolean
    isSavingTemplate: boolean
    activateSection: (key: string) => void
    handleDropdownSelect: (sectionKey: string) => (value: string) => void
    handleStartEdit: (key: string) => void
    handleSearch: (key: string, term: string) => void
    sections?: ISectionConfig[]
}

/** Props for SourceHierarchyPanel component */
export interface ISourceHierarchyPanelProps {
    source: ISource
    subSources: ISubSource[]
}

/** Props for SourceParamsPanel component */
export interface ISourceParamsPanelProps {
    source: ISource
    additionalColumns: ISourceColumnDefinition[]
}

/** Props for SourceSubSourcesPanel component */
export interface ISourceSubSourcesPanelProps {
    source: ISource
    subSources: ISubSource[]
}

/** Props for DefineKeysPanel component */
export interface IDefineKeysPanelProps {
    isOpen: boolean
    onClose: () => void
    sourceName?: string
    keyRows: { keyword: string; comparor: string }[]
    keyRowErrors: { keyword?: string; comparor?: string }[]
    addKeyRow: () => void
    updateKeyRow: (
        index: number,
        field: 'keyword' | 'comparor',
        value: string
    ) => void
    removeKeyRow: (index: number) => void
    onSave: () => void
    isSavingKeys: boolean
    isLoadingKeys: boolean
    comparorOptions: { value: string; label: string }[]
    isLoadingComparor: boolean
    keywordOptions: { value: string; label: string }[]
}

/** Props for PanelFooterActions reusable component */
export type {
    IPanelFooterAction,
    IPanelFooterActionsProps,
} from '@/components/ui/PanelFooterActions'

/** Props for SectionRow component inside SourceTemplateModal */
export interface ISectionRowProps {
    groupCode: string
    templatetypecode?: string | null
    companycode: string
    label: string
    index: number
    activated: boolean
    activateSection: () => void
    sectionValue: string | null
    savedValue: string | null
    isEditing: boolean
    onSelect: (value: string) => void
    onStartEdit: () => void
    searchTerm: string
    onSearch: (term: string) => void
    t: (key: string, fallback: string) => string
}
