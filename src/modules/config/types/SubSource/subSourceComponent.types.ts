import type { ISubSource, ISectionConfig } from '../Source/source.types'

import type { ISubSourceKey } from './subSource.types'

/** Props for AddSubSourcePanel component */
export interface IAddSubSourcePanelProps {
    isOpen: boolean
    onClose: () => void
    onNext: (
        checkedSections?: Set<string>,
        templateMap?: Record<string, string>
    ) => void
    sourceName: string
    subSourceName: string
    onSubSourceNameChange: (value: string) => void
    keys: ISubSourceKey[]
    keyValues: Record<string, string>
    onKeyValueChange: (keyword: string, value: string) => void
    companycode: string
    isSaving?: boolean
    currentStep: string
    onStepChange: (stepId: string) => void
    /** Template sections to display (defaults to TEMPLATE_SECTIONS) */
    sections?: ISectionConfig[]
}

/** Props for SectionRow component in AddSubSourcePanel */
export interface IAddSubSourceSectionRowProps {
    groupCode: string
    label: string
    companycode: string
    isChecked: boolean
    onToggle: () => void
    selectedTemplate: string
    onTemplateChange: (value: string) => void
    /** Template type code for filtering (used by STP sections) */
    templatetypecode?: string | null
}

/** Props for KeyValueRow component in AddSubSourcePanel */
export interface IKeyValueRowProps {
    keyword: string
    comparor: string
    label?: string
    options?: { value: string; label: string }[]
    value: string
    onChange: (value: string) => void
}

/** Props for SubSourceEditModal component */
export interface ISubSourceEditModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (data: ISubSourceEditFormData) => void
    subSource: ISubSource | null
    keys: ISubSourceKey[]
    companycode: string
    /** Existing template assignments fetched from API (sectionKey → templateName) */
    existingTemplateMap?: Record<string, string | null>
    isSaving?: boolean
    /** Template sections to display (defaults to TEMPLATE_SECTIONS) */
    sections?: ISectionConfig[]
}

/** Form data returned by SubSourceEditModal on save */
export interface ISubSourceEditFormData {
    name: string
    keyValues: Record<string, string>
    sections: Record<string, { enabled: boolean; template: string | null }>
}

/** Props for the internal SectionRow component in SubSourceEditModal */
export interface ISectionRowProps {
    section: ISectionConfig
    enabled: boolean
    template: string | null
    onToggle: () => void
    onTemplateChange: (value: string | null) => void
    companycode: string
    index?: number
    t: (key: string, fallback: string) => string
}

/** Props for KeyValueField component in SubSourceEditModal (RHF-connected) */
export interface IKeyValueFieldProps {
    keyword: string
    comparor: string
    label?: string
    options?: { value: string; label: string }[]
    index: number
}

/** Props for SectionsManager component in SubSourceEditModal */
export interface ISectionsManagerProps {
    companycode: string
    /** Template sections to display (defaults to TEMPLATE_SECTIONS) */
    sections?: ISectionConfig[]
}

/** Props for SubSourceViewModal component */
export interface ISubSourceViewModalProps {
    isOpen: boolean
    onClose: () => void
    subSource: ISubSource | null
    /** Parent source name to display in the Source card */
    sourceName?: string
    /** Key values: each entry has a keyword label and one or more values */
    keyValues?: { keyword: string; values: string[] }[]
    /** Template mapping: sectionKey → templateName */
    templateMap?: Record<string, string | null>
    /** Template sections to display (defaults to TEMPLATE_SECTIONS) */
    sections?: ISectionConfig[]
}
