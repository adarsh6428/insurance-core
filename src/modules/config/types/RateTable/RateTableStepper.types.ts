// ============================================================================
// Types
// ============================================================================

import type { Dispatch, SetStateAction } from 'react'

import type { RateTableConfig } from '..'

export interface DependencyField {
    id: string
    category: 'input' | 'custom' | 'output'
    fieldName: string
    dataType: string
    requirement: 'mandatory' | 'optional'
    conditionType: string
    isNullable: boolean
    customFieldName?: string
    customDataType?: string
    prioritySequence?: number
    priorityScore?: number
}

export interface FetchField {
    id: string
    fieldName: string
    dataType: string
    comparer?: string
    ismandatory?: boolean
    isnullable?: boolean
    inputorcustom?: string
}

export type TemplateMode = 'customize' | 'sameAsTemplate' | null

export interface RateTableFormData {
    ratetablename: string
    saveAsTemplate: boolean
    maxMatch: boolean
    editableByUW: boolean
    dependencies: DependencyField[]
    fetchFields: FetchField[]
    sequenceOrder?: Array<{ ratetabledependencyuid: string; colindex: number }>
    templateMode?: TemplateMode
    selectedTemplateTypeUid?: string | null
    isFromBrowseTemplate?: boolean
}

export type RateTablePanelMode =
    | 'add'
    | 'edit'
    | 'view'
    | 'upload'
    | 'copy'
    | 'bulkReplace'

export interface RateTableFormProps {
    isOpen: boolean
    onClose: () => void
    editingRateTable?: RateTableConfig | null
    onSave?: (data: RateTableFormData) => void
    panelMode?: RateTablePanelMode
    source?: string
    editableby?: string
}

export interface StepComponentProps {
    formData?: RateTableFormData
    setFormData?: Dispatch<SetStateAction<RateTableFormData>>
    errors?: Record<string, string>
    savedRateTableId?: string | number | null
    editingRateTable?: RateTableConfig | null
    panelMode?: RateTablePanelMode
    onViewRateTableToggle?: (visible: boolean) => void
    onUploadIdsChange?: (ids: {
        ratetabletypeuid: string
        ratetabledetailuid: string
    }) => void
    onGoToStep?: (stepId: string) => void
}

export interface SequenceRow {
    id: string
    keywordName: string
    dataType: string
    conditionType: string
    priorityScore: number
    prioritySequence: number
}
