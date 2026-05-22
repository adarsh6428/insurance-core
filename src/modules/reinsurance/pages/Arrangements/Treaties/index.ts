// Main component
export { Treaties as default, Treaties } from './Treaties'

// Hooks for reuse
export { useTreatiesList, useTreatyActions, type TreatyFilter } from './hooks'

// Components for reuse
export {
    TreatyCategoryCell,
    TreatyCodeCell,
    TreatyNameCell,
    TreatyPeriodCell,
    TreatySummaryCards,
    TreatyTypeCell,
} from './components'

// Config for reuse
export { getTreatyColumns, getTreatyFilterOptions } from './config'

// Utils for reuse
export {
    calculateTotalPremium,
    formatCurrency,
    formatTreatyDate,
    getTreatyIconBgColor,
    getTreatyTypeColor,
    getTreatyTypeLabel,
} from './utils'
