/**
 * Product Configuration Context
 * Provides dynamic product configuration from API throughout the Quote wizard
 *
 * Refactored: Uses useMemo for helper functions to reduce useCallback overhead
 */
import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useMemo,
    ReactNode,
} from 'react'
import {
    ProductConfig,
    ProductKeyword,
    ProductKeywordValue,
    CoverageSectionConfig,
    InsuredCategoryConfig,
    fetchProductConfig,
    fetchMappingKeywordGroupId,
    getKeywordsBySection,
    getAddonFlags,
    getAddonRelatedFields,
    getRepeaters,
    getRepeaterChildFields,
    getKeywordOptions,
    checkFieldVisibility,
    filterKeywordValues,
    getCoverageFields,
    getLocationFields,
    getPolicyFields,
    getHistoryFields,
    getClaimsRepeater,
    getProposerFields,
    getPageFields,
    // CAR/ENGR helpers
    getAllSections,
    getSectionFields,
    getRootFields,
    getChildFields,
    getFieldUIType,
    getVisibleDependentFields,
    evaluateFormula,
    evaluateDefaultValue,
    isCalculatedAgeField,
    // Datasource helpers
    getDynamicKeywordOptions,
    getDatasourceDependencies,
    usesDatasource,
} from '../services/productConfig'
import { calculateAge } from '../pages/NewBusiness/Shared/utils/validation'

interface ProductInfo {
    productId: number
    lob: string
    sublob: string
    productName?: string
    transactionCode?: string
    calcStep?: string
}

interface ProductConfigContextType {
    config: ProductConfig | null
    productInfo: ProductInfo | null
    loading: boolean
    error: string | null
    loadConfig: (
        productId: number,
        lob: string,
        sublob: string,
        productName?: string,
        transactionCode?: string,
        calcStep?: string,
        inputparams?: Record<string, string>
    ) => Promise<void>
    getMandatoryCoverage: () => CoverageSectionConfig | undefined
    // Helper functions
    getCoverageSections: () => CoverageSectionConfig[]
    getKeywordsBySection: (
        section: string,
        parentKeyword?: string
    ) => ProductKeyword[]
    getAddonFlags: (parentKeyword: string) => ProductKeyword[]
    getAddonRelatedFields: (addonKeyword: string) => ProductKeyword[]
    getRepeaters: (coverageCode: string) => ProductKeyword[]
    getRepeaterChildFields: (repeaterKeyword: string) => ProductKeyword[]
    getKeywordOptions: (keyword: string) => ProductKeywordValue[]
    getFilteredKeywordOptions: (
        keyword: string,
        formData: Record<string, string>
    ) => ProductKeywordValue[]
    checkFieldVisibility: (
        keyword: string,
        formData: Record<string, string>
    ) => boolean
    getCoverageFields: (coverageCode: string) => ProductKeyword[]
    getLocationFields: (
        locationType: 'MAND_LOC' | 'FLOAT_LOC'
    ) => ProductKeyword[]
    getKeywordByCode: (keyword: string) => ProductKeyword | undefined
    // New helper functions for other pages
    getPolicyFields: () => ProductKeyword[]
    getHistoryFields: () => ProductKeyword[]
    getClaimsRepeater: () => ProductKeyword | undefined
    getProposerFields: () => ProductKeyword[]
    getPageFields: (pageSections: string[]) => ProductKeyword[]
    // CAR/ENGR Dynamic helpers
    getAllSections: () => string[]
    getSectionFields: (
        sectionNames: string | string[],
        options?: {
            excludeRepeaters?: boolean
            excludeOutputs?: boolean
            excludeParentedFields?: boolean
            excludeAddons?: boolean
        }
    ) => ProductKeyword[]
    getRootFields: (sectionNames: string | string[]) => ProductKeyword[]
    getChildFields: (parentKeyword: string) => ProductKeyword[]
    getFieldUIType: (
        field: ProductKeyword
    ) =>
        | 'select'
        | 'multiselect'
        | 'yesno'
        | 'currency'
        | 'date'
        | 'daterange'
        | 'textarea'
        | 'number'
        | 'integer'
        | 'text'
        | 'gender'
        | 'calculatedAge'
        | 'inputMode'
    getVisibleDependentFields: (
        parentKeyword: string,
        parentValue: string
    ) => string[]
    evaluateFormula: (
        formula: string,
        formData: Record<string, string | number>
    ) => string | number
    // Default values helper - pass formData to evaluate formula-based defaults
    getDefaultValues: (
        sectionNames?: string | string[],
        formData?: Record<string, string>
    ) => Record<string, string>
    // Get default value for a single field (centralized logic)
    // Optional formData parameter enables formula evaluation for conditional/reference defaults
    getFieldDefaultValue: (
        keyword: string,
        formData?: Record<string, string>
    ) => string
    // Datasource helpers - for dynamic dropdown binding
    /** Get dropdown options from datasource (handles MAPPING and FILTERMAPPING) */
    getDynamicKeywordOptions: (
        keyword: string,
        formData: Record<string, string>,
        searchQuery?: string
    ) => ProductKeywordValue[]
    /** Get keywords that a field depends on for its dropdown options */
    getDatasourceDependencies: (keyword: string) => string[]
    /** Check if a field uses datasource for its options */
    usesDatasource: (keyword: string) => boolean
    /** Get insured category config for a coverage type (HLTH LOB) — excludes Total_* rows and null min/max */
    getInsuredCategories: (coveragetype: string) => InsuredCategoryConfig[]
    /** Get total member limit rows (Total_Primary, Total_Secondary) for a coverage type */
    getInsuredTotalLimits: (coveragetype: string) => InsuredCategoryConfig[]
}

const ProductConfigContext = createContext<ProductConfigContextType | null>(
    null
)

export const ProductConfigProvider: React.FC<{ children: ReactNode }> = ({
    children,
}) => {
    const [config, setConfig] = useState<ProductConfig | null>(null)
    const [productInfo, setProductInfo] = useState<ProductInfo | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // Track current loading request to prevent duplicate calls
    const loadingKeyRef = React.useRef<string | null>(null)

    // Refs mirror state so loadConfig can read current values without being a dep
    const configRef = React.useRef<ProductConfig | null>(null)
    const productInfoRef = React.useRef<ProductInfo | null>(null)
    configRef.current = config
    productInfoRef.current = productInfo

    const loadConfig = useCallback(
        async (
            productId: number,
            lob: string,
            sublob: string,
            productName?: string,
            transactionCode?: string,
            calcStep?: string,
            inputparams?: Record<string, string>
        ) => {
            // Create a unique key for this config request
            const configKey = `${productId}-${lob}-${sublob}-${transactionCode || 'ISSU'}-${calcStep || 'NBQUOTE'}`

            // Skip if we already have this exact config loaded (use refs — always current, no instability)
            if (
                productInfoRef.current?.productId === productId &&
                productInfoRef.current?.lob === lob &&
                productInfoRef.current?.sublob === sublob &&
                productInfoRef.current?.transactionCode ===
                    (transactionCode || 'ISSU') &&
                productInfoRef.current?.calcStep === (calcStep || 'NBQUOTE') &&
                configRef.current
            ) {
                return
            }

            // Skip if this exact request is already in progress
            if (loadingKeyRef.current === configKey) {
                return
            }

            loadingKeyRef.current = configKey
            setLoading(true)
            setError(null)

            try {
                // For proposal flow, fetch mapping keyword group ID first
                let fkkeywordgroupid: string | undefined
                if (calcStep === 'PROP') {
                    const mappingResult = await fetchMappingKeywordGroupId({
                        productId,
                        lob,
                        sublob,
                        transactionCode: transactionCode || 'ISSU',
                        calcStep: calcStep || 'PROP',
                    })
                    if (mappingResult) {
                        fkkeywordgroupid = mappingResult
                    }
                }

                const productConfig = await fetchProductConfig(
                    productId,
                    lob,
                    sublob,
                    transactionCode,
                    calcStep,
                    inputparams,
                    fkkeywordgroupid
                )
                setConfig(productConfig)
                setProductInfo({
                    productId,
                    lob,
                    sublob,
                    productName: productConfig.productName || productName,
                    transactionCode: transactionCode || 'ISSU',
                    calcStep: calcStep || 'NBQUOTE',
                })
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Failed to load product configuration'
                )
            } finally {
                setLoading(false)
                loadingKeyRef.current = null
            }
        },
        []
    ) // Stable ref — dedup uses refs, not closed-over state

    // Memoize all helper functions together - only recreated when config changes
    const helpers = useMemo(() => {
        // Return empty/default implementations when no config
        if (!config) {
            return {
                getCoverageSections: () => [] as CoverageSectionConfig[],
                getMandatoryCoverage: () => undefined,
                getKeywordByCode: () => undefined,
                getKeywordsBySection: () => [] as ProductKeyword[],
                getAddonFlags: () => [] as ProductKeyword[],
                getAddonRelatedFields: () => [] as ProductKeyword[],
                getRepeaters: () => [] as ProductKeyword[],
                getRepeaterChildFields: () => [] as ProductKeyword[],
                getKeywordOptions: () => [] as ProductKeywordValue[],
                getFilteredKeywordOptions: () => [] as ProductKeywordValue[],
                checkFieldVisibility: () => true,
                getCoverageFields: () => [] as ProductKeyword[],
                getLocationFields: () => [] as ProductKeyword[],
                getPolicyFields: () => [] as ProductKeyword[],
                getHistoryFields: () => [] as ProductKeyword[],
                getClaimsRepeater: () => undefined,
                getProposerFields: () => [] as ProductKeyword[],
                getPageFields: () => [] as ProductKeyword[],
                getAllSections: () => [] as string[],
                getSectionFields: () => [] as ProductKeyword[],
                getRootFields: () => [] as ProductKeyword[],
                getChildFields: () => [] as ProductKeyword[],
                getFieldUIType: () => 'text' as const,
                getVisibleDependentFields: () => [] as string[],
                evaluateFormula: (formula: string) => formula,
                getDefaultValues: () => ({}) as Record<string, string>,
                getFieldDefaultValue: () => '',
                // Datasource helpers - empty implementations when no config
                getDynamicKeywordOptions: (
                    _keyword: string,
                    _formData: Record<string, string>,
                    _searchQuery?: string
                ) => [] as ProductKeywordValue[],
                getDatasourceDependencies: () => [] as string[],
                usesDatasource: () => false,
                getInsuredCategories: () => [] as InsuredCategoryConfig[],
                getInsuredTotalLimits: () => [] as InsuredCategoryConfig[],
            }
        }

        // Create all helper functions with config bound
        return {
            getCoverageSections: (): CoverageSectionConfig[] => {
                return Object.values(config.coverageSections).sort(
                    (a, b) => a.order - b.order
                )
            },

            getMandatoryCoverage: (): CoverageSectionConfig | undefined => {
                const sections = Object.values(config.coverageSections).sort(
                    (a, b) => a.order - b.order
                )
                return sections.find((s) => s.isMandatory) || sections[0]
            },

            getKeywordByCode: (keyword: string): ProductKeyword | undefined => {
                return config.keywords.find((k) => k.keyword === keyword)
            },

            getKeywordsBySection: (
                section: string,
                parentKeyword?: string
            ): ProductKeyword[] => {
                return getKeywordsBySection(config, section, parentKeyword)
            },

            getAddonFlags: (parentKeyword: string): ProductKeyword[] => {
                return getAddonFlags(config, parentKeyword)
            },

            getAddonRelatedFields: (addonKeyword: string): ProductKeyword[] => {
                return getAddonRelatedFields(config, addonKeyword)
            },

            getRepeaters: (coverageCode: string): ProductKeyword[] => {
                return getRepeaters(config, coverageCode)
            },

            getRepeaterChildFields: (
                repeaterKeyword: string
            ): ProductKeyword[] => {
                return getRepeaterChildFields(config, repeaterKeyword)
            },

            getKeywordOptions: (keyword: string): ProductKeywordValue[] => {
                return getKeywordOptions(config, keyword)
            },

            getFilteredKeywordOptions: (
                keyword: string,
                formData: Record<string, string>
            ): ProductKeywordValue[] => {
                return filterKeywordValues(config, keyword, formData)
            },

            checkFieldVisibility: (
                keyword: string,
                formData: Record<string, string>
            ): boolean => {
                return checkFieldVisibility(config, keyword, formData)
            },

            getCoverageFields: (coverageCode: string): ProductKeyword[] => {
                return getCoverageFields(config, coverageCode)
            },

            getLocationFields: (
                locationType: 'MAND_LOC' | 'FLOAT_LOC'
            ): ProductKeyword[] => {
                return getLocationFields(config, locationType)
            },

            getPolicyFields: (): ProductKeyword[] => {
                return getPolicyFields(config)
            },

            getHistoryFields: (): ProductKeyword[] => {
                return getHistoryFields(config)
            },

            getClaimsRepeater: (): ProductKeyword | undefined => {
                return getClaimsRepeater(config)
            },

            getProposerFields: (): ProductKeyword[] => {
                return getProposerFields(config)
            },

            getPageFields: (pageSections: string[]): ProductKeyword[] => {
                return getPageFields(config, pageSections)
            },

            getAllSections: (): string[] => {
                return getAllSections(config)
            },

            getSectionFields: (
                sectionNames: string | string[],
                options?: {
                    excludeRepeaters?: boolean
                    excludeOutputs?: boolean
                    excludeParentedFields?: boolean
                }
            ): ProductKeyword[] => {
                return getSectionFields(config, sectionNames, options)
            },

            getRootFields: (
                sectionNames: string | string[]
            ): ProductKeyword[] => {
                return getRootFields(config, sectionNames)
            },

            getChildFields: (parentKeyword: string): ProductKeyword[] => {
                return getChildFields(config, parentKeyword)
            },

            getFieldUIType: (
                field: ProductKeyword
            ):
                | 'select'
                | 'multiselect'
                | 'yesno'
                | 'currency'
                | 'date'
                | 'daterange'
                | 'textarea'
                | 'number'
                | 'integer'
                | 'text'
                | 'gender'
                | 'calculatedAge'
                | 'inputMode' => {
                const options = getKeywordOptions(config, field.keyword)
                return getFieldUIType(field, options.length > 0, options)
            },

            getVisibleDependentFields: (
                parentKeyword: string,
                parentValue: string
            ): string[] => {
                return getVisibleDependentFields(
                    config,
                    parentKeyword,
                    parentValue
                )
            },

            evaluateFormula: (
                formula: string,
                formData: Record<string, string | number>
            ): string | number => {
                return evaluateFormula(formula, formData)
            },

            // Get default values for multiple fields (batch operation)
            // Uses evaluateDefaultValue() - the single source of truth for default logic
            // Uses workingValues accumulator pattern to handle field dependencies
            getDefaultValues: (
                sectionNames?: string | string[],
                formData?: Record<string, string>
            ): Record<string, string> => {
                const defaults: Record<string, string> = {}

                // Get fields - either from specific sections or all fields
                // Sort by keysequence to ensure dependencies are evaluated in correct order
                // NOTE: Include ALL fields (including those with parentkeyword) to ensure child fields
                // get their defaults. Child fields are shown/hidden based on parent value, but still
                // need their defaults in formData for when they become visible.
                const fields = (
                    sectionNames
                        ? getSectionFields(config, sectionNames)
                        : config.keywords
                )
                    .slice()
                    .sort((a, b) => (a.keysequence || 0) - (b.keysequence || 0))

                // Build map of DOB fields → age fields for auto-calculation
                const dobToAgeMap = new Map<string, string>()
                fields.forEach((field) => {
                    if (isCalculatedAgeField(field) && field.parentkeyword) {
                        dobToAgeMap.set(field.parentkeyword, field.keyword)
                    }
                })

                // Use workingValues to accumulate computed defaults
                // This allows dependent fields (like POLICYENDDATE depending on PR_PT)
                // to see the computed values from earlier fields
                const workingValues = { ...(formData || {}) }

                fields.forEach((field) => {
                    const options = getKeywordOptions(
                        config,
                        field.keyword
                    ).map((opt) => ({
                        value: opt.keywordvalue,
                        label: opt.keyworddisplay,
                        defaultSelected: opt.defaultselected,
                    }))

                    const value = evaluateDefaultValue(
                        field,
                        options,
                        workingValues
                    )
                    if (value !== '') {
                        defaults[field.keyword] = value
                        // Add to workingValues so subsequent fields can use this value
                        workingValues[field.keyword] = value
                    }
                })

                // Calculate age for any DOB fields that have values (from defaults OR existing formData)
                // This ensures age is calculated for both new quotes and saved quotes
                dobToAgeMap.forEach((ageField, dobField) => {
                    const dobValue = workingValues[dobField]
                    if (dobValue && !workingValues[ageField]) {
                        const age = calculateAge(dobValue)
                        if (age > 0) {
                            defaults[ageField] = String(age)
                            workingValues[ageField] = String(age)
                        }
                    }
                })

                return defaults
            },

            // Get default value for a single field
            // Uses evaluateDefaultValue() - the single source of truth for default logic
            // Optional formData enables evaluation of conditional/field-reference formulas
            getFieldDefaultValue: (
                keyword: string,
                formData?: Record<string, string>
            ): string => {
                const field = config.keywords.find((k) => k.keyword === keyword)
                if (!field) return ''

                const options = getKeywordOptions(config, keyword).map(
                    (opt) => ({
                        value: opt.keywordvalue,
                        label: opt.keyworddisplay,
                        defaultSelected: opt.defaultselected,
                    })
                )

                // Pass formData to enable formula evaluation when available
                return evaluateDefaultValue(field, options, formData)
            },

            // Datasource helpers - for dynamic dropdown binding based on fieldvaluedata
            // Get dropdown options from datasource (handles MAPPING and FILTERMAPPING)
            getDynamicKeywordOptions: (
                keyword: string,
                formData: Record<string, string>,
                searchQuery?: string
            ): ProductKeywordValue[] => {
                return getDynamicKeywordOptions(
                    config,
                    keyword,
                    formData,
                    searchQuery
                )
            },

            // Get keywords that a field depends on for its dropdown options
            getDatasourceDependencies: (keyword: string): string[] => {
                const field = config.keywords.find((k) => k.keyword === keyword)
                if (!field) return []
                return getDatasourceDependencies(field)
            },

            // Check if a field uses datasource for its options
            usesDatasource: (keyword: string): boolean => {
                const field = config.keywords.find((k) => k.keyword === keyword)
                if (!field) return false
                return usesDatasource(field)
            },

            // Get insured category config for a coverage type (HLTH LOB)
            // Filters out Total_* rows and rows with null min/max (those are for total limit validation)
            getInsuredCategories: (
                coveragetype: string
            ): InsuredCategoryConfig[] => {
                if (!config.insuredCategories?.length) return []
                return config.insuredCategories.filter(
                    (ic) =>
                        ic.coveragetype.toUpperCase() ===
                            coveragetype.toUpperCase() &&
                        !ic.category.startsWith('Total_') &&
                        ic.mincount != null &&
                        ic.maxcount != null
                )
            },

            // Get total member limit rows (Total_Primary, Total_Secondary) for a coverage type
            getInsuredTotalLimits: (
                coveragetype: string
            ): InsuredCategoryConfig[] => {
                if (!config.insuredCategories?.length) return []
                return config.insuredCategories.filter(
                    (ic) =>
                        ic.coveragetype.toUpperCase() ===
                            coveragetype.toUpperCase() &&
                        ic.category.startsWith('Total_')
                )
            },
        }
    }, [config])

    // Combine state with memoized helpers
    const contextValue: ProductConfigContextType = useMemo(
        () => ({
            config,
            productInfo,
            loading,
            error,
            loadConfig,
            ...helpers,
        }),
        [config, productInfo, loading, error, loadConfig, helpers]
    )

    return (
        <ProductConfigContext.Provider value={contextValue}>
            {children}
        </ProductConfigContext.Provider>
    )
}

export const useProductConfig = (): ProductConfigContextType => {
    const context = useContext(ProductConfigContext)
    if (!context) {
        throw new Error(
            'useProductConfig must be used within a ProductConfigProvider'
        )
    }
    return context
}
