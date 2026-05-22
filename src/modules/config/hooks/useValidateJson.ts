import { useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'

/**
 * Hook that returns a validate handler for a JSON text field.
 * Call `validateJson(value)` with the raw string to parse.
 */
export function useValidateJson() {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedbackContext()

    const validateJson = useCallback(
        (value: string) => {
            const trimmed = value.trim()
            if (!trimmed) {
                showError(
                    t('config.suitability.emptyJson', 'Metadata field is empty')
                )
                return
            }
            try {
                JSON.parse(trimmed)
                showSuccess(t('config.suitability.validJson', 'Valid JSON'))
            } catch {
                showError(
                    t(
                        'config.suitability.invalidJson',
                        'Invalid JSON in metadata field'
                    )
                )
            }
        },
        [t, showSuccess, showError]
    )

    return validateJson
}
