import type { RateTableValidationStatus } from './RateTableServices.types'

export interface SaveResultSummaryProps {
    stats: RateTableValidationStatus
    onReupload: () => void
    isSaveSuccessful: boolean
}
