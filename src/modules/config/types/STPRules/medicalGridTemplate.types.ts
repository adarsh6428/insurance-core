import type { IMedicalParameterSet, IMedicalGrid } from './medicalGrid.types'

export interface IMedicalGridEditData {
    medicalgriduid: string
    medicalparametersetuid: string
    medicalparametersetgridmappinguid: string
}

export interface MedicalGridTemplatePanelProps {
    isOpen: boolean
    onClose: () => void
    lob: string
    templateuid?: string | null
    editData?: IMedicalGridEditData | null
    forceEditMode?: boolean
}

export interface ParameterSetStepProps {
    parameterSets: IMedicalParameterSet[]
    isLoading: boolean
    selectedUid: string | null
    onSelect: (uid: string) => void
    search: string
    onSearchChange: (value: string) => void
}

export interface MedicalGridStepProps {
    medicalGrids: IMedicalGrid[]
    isLoading: boolean
    selectedUid: string | null
    onSelect: (uid: string) => void
    search: string
    onSearchChange: (value: string) => void
}
