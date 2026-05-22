import type { RateTableValidationStatus } from "./RateTableServices.types";

export interface ValidationStatusCardProps {
    stats: RateTableValidationStatus;
    onReupload: () => void;
    onSaveTable: () => void;
    onDownloadRecords: (type: 'uploaded' | 'success' | 'failed') => void;
    isSaving: boolean;
    isDownloading: boolean;
}
export interface StatusProps {
    count: number;
    label: string;
    colorScheme: 'primary' | 'emerald' | 'rose';
    onDownload: () => void;
    isDownloading: boolean;
}