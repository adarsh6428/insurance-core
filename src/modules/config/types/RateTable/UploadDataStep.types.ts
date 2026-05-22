import type {
    UploadValidationPhase,
    SplitRow,
    SplitSaveResult,
} from '@/modules/config/types/RateTable/RateTableServices.types'

export interface SubStepDef {
    id: string
    label: string
    description: string
    icon: React.ComponentType<{ className?: string }>
}

export interface SubStepSidebarProps {
    subSteps: SubStepDef[]
    activeSubStep: number
    visitedSteps: string[]
    onStepClick: (index: number) => void
}

export interface DownloadFormatStepProps {
    ratetablename: string
    onDownload: () => void
    isDownloading: boolean
    onContinueToUpload: () => void
}

export interface FileUploadZoneProps {
    isDragging: boolean
    onDragOver: (e: React.DragEvent) => void
    onDragLeave: () => void
    onDrop: (e: React.DragEvent) => void
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void
}

export interface FileSelectedCardProps {
    file: File
    validationPhase: UploadValidationPhase
    onReupload: () => void
    onUploadAndValidate: () => void
    onCheckStatus: () => void
    formatFileSize: (bytes: number) => string
}

export interface SplitConfigurationProps {
    splitRows: SplitRow[]
    parameterOptions: Array<{ value: string; label: string }>
    onAddRow: () => void
    onRemoveRow: (id: string) => void
    onRowChange: (
        id: string,
        field: 'parameter' | 'condition',
        value: string
    ) => void
    onCheckSplits: () => void
    onReupload: () => void
    splitSaveResult: SplitSaveResult | null
    isSavingSplit: boolean
    isEditingSplit: boolean
    onEditSplit: () => void
}
