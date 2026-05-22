export type DynamicControlType = 'Text' | 'Number' | 'Dropdown' | 'Date' | 'DOB'

export interface DynamicField {
    controlId: string
    keyword: string
    label: string
    sequence: number
    controlType: DynamicControlType
    fieldSize: number
    defaultValue: string
    isDisabled: boolean
    isVisible: boolean
    fieldType: string | null
    options: { value: string; label: string }[]
    isLoadingOptions: boolean
}

export interface IUWAddRowPanelProps {
    isOpen: boolean
    onClose: () => void
    editingRow?: Record<string, unknown> | null
}

export interface UWAddRowFormData {
    rows: Record<string, string>[]
}
