import type {
    ProductKeyword,
    CoverageSectionConfig,
} from '@/services/productConfig'
import type { FireLocation } from '@/pages/NewBusiness/Shared/types'

// Re-export shared repeater types for backward compatibility
export type {
    RepeaterItem,
    RepeaterColorScheme as ColorScheme,
} from '@/pages/NewBusiness/Shared/components'

/** Props for location-related components */
export interface LocationComponentProps {
    location: FireLocation
    updateLocation: (id: string, updates: Partial<FireLocation>) => void
    readOnly?: boolean
}

/** Keyword option with default selection flag */
export interface KeywordOption {
    keywordvalue: string
    keyworddisplay: string
    defaultselected?: boolean
}

/** Props for coverage field rendering */
export interface CoverageFieldProps extends LocationComponentProps {
    coverageSection: CoverageSectionConfig
    getRepeaters: (coverageCode: string) => ProductKeyword[]
    getRepeaterChildFields: (repeaterKeyword: string) => ProductKeyword[]
    getAddonFlags: (coverageKeyword: string) => ProductKeyword[]
    getAddonRelatedFields: (addonKeyword: string) => ProductKeyword[]
    getKeywordOptions: (keyword: string) => KeywordOption[]
    getFieldDefaultValue: (
        keyword: string,
        formData?: Record<string, string>
    ) => string
}
