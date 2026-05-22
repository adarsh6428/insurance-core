/**
 * Table cell for treaty category chip (Proportional/Non-Proportional)
 */
import type { Treaty } from '@/types/reinsurance'
import { useTranslation } from '@/context/LanguageContext'

interface TreatyCategoryCellProps {
    treaty: Treaty
}

export function TreatyCategoryCell({ treaty }: TreatyCategoryCellProps) {
    const { t } = useTranslation()

    const isProportional = treaty.treatyType === 'proportional'
    const categoryLabel = isProportional
        ? t('reinsurance.pages.treaties.proportional', 'Proportional')
        : t('reinsurance.pages.treaties.nonProportional', 'Non-Proportional')

    return (
        <span
            className={`inline-flex w-fit px-2 py-0.5 text-xs font-medium rounded-full ${
                isProportional
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900-20 dark:text-blue-300'
                    : 'bg-purple-100 text-purple-700 dark:bg-purple-900-20 dark:text-purple-300'
            }`}
        >
            {categoryLabel}
        </span>
    )
}
