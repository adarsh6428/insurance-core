import type { Dispatch, SetStateAction } from 'react'
import type { RateTableFormData } from './RateTableStepper.types'
import type {
    AvailableRateTable,
    AvailableRateTableTemplate,
} from './RateTableServices.types'

export type PanelStep = 'select-rate-table' | 'select-template'

export interface BrowseTemplatesPanelProps {
    isOpen: boolean
    onClose: () => void
    setFormData: Dispatch<SetStateAction<RateTableFormData>>
    isEditMode?: boolean
    onJumpToUpload?: (
        ratetabletypeuid: string,
        ratetabledetailuid?: string | null
    ) => void
}

export interface BrowseStepIndicatorProps {
    step: PanelStep
    onBack: () => void
}

export interface RateTableSelectionListProps {
    rateTables: AvailableRateTable[]
    isLoading: boolean
    search: string
    selectedRateTable: AvailableRateTable | null
    onSelect: (rt: AvailableRateTable) => void
}

export interface TemplateSelectionListProps {
    templates: AvailableRateTableTemplate[]
    isLoading: boolean
    search: string
    selectedRateTableName: string
    selectedTemplate: AvailableRateTableTemplate | null
    onSelect: (t: AvailableRateTableTemplate) => void
}
