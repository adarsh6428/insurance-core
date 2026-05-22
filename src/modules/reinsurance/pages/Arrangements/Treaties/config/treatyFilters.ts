/**
 * Filter options configuration for treaties
 */
import type { TFunction } from '@/context/LanguageContext'
import type { TreatyFilter } from '../hooks'

interface FilterOption {
    label: string
    value: TreatyFilter
}

export function getTreatyFilterOptions(t: TFunction): FilterOption[] {
    return [
        {
            label: t('reinsurance.pages.treaties.allTreaties', 'All Treaties'),
            value: 'all',
        },
        {
            label: t('reinsurance.pages.riGroups.proportional', 'Proportional'),
            value: 'proportional',
        },
        {
            label: t('reinsurance.pages.riGroups.nonProportional', 'Non-Proportional'),
            value: 'non_proportional',
        },
    ]
}
