import React, { useState, useCallback, useRef } from 'react'
import { MapPin, Trash2, ChevronDown, ChevronUp, Shield } from 'lucide-react'
import { Input, Select } from '@/components/ui'
import { CURRENCY_CONFIG } from '@/constants/currency'
import { getCoverageIcon } from '@/pages/NewBusiness/Shared/utils/iconMapping'
import {
    DynamicSectionRenderer,
    DynamicRepeater,
    REPEATER_COLOR_SCHEMES,
} from '@/pages/NewBusiness/Shared/components'
import { useEnsureDefaults } from '@/pages/NewBusiness/Shared/hooks'
import type {
    ProductKeyword,
    CoverageSectionConfig,
} from '@/services/productConfig'
import type { FireLocation } from '@/pages/NewBusiness/Shared/types'
import { handleNumericKeyDown } from './useLocationHelpers'
import { CoverageAddons } from './CoverageAddons'
import type { KeywordOption } from './types'

interface LocationCardProps {
    location: FireLocation
    index: number
    coverageSections: CoverageSectionConfig[]
    locationAddressFields: ProductKeyword[]
    updateLocation: (id: string, updates: Partial<FireLocation>) => void
    removeLocation: (id: string) => void
    // ProductConfig helpers
    getKeywordOptions: (keyword: string) => KeywordOption[]
    getRepeaters: (coverageCode: string) => ProductKeyword[]
    getRepeaterChildFields: (repeaterKeyword: string) => ProductKeyword[]
    getAddonFlags: (coverageKeyword: string) => ProductKeyword[]
    getAddonRelatedFields: (addonKeyword: string) => ProductKeyword[]
    getSectionFields: (
        sections: string | string[],
        options?: { excludeAddons?: boolean }
    ) => ProductKeyword[]
    getFieldDefaultValue: (
        keyword: string,
        formData?: Record<string, string>
    ) => string
    checkFieldVisibility: (
        keyword: string,
        formData: Record<string, string>
    ) => boolean
    // Location helpers
    getRepeaterItems: (
        locationId: string,
        repeaterKeyword: string
    ) => Array<{ id: string; values: Record<string, string> }>
    addRepeaterItem: (locationId: string, repeaterKeyword: string) => void
    removeRepeaterItem: (
        locationId: string,
        repeaterKeyword: string,
        itemId: string
    ) => void
    updateRepeaterItemField: (
        locationId: string,
        repeaterKeyword: string,
        itemId: string,
        fieldKeyword: string,
        value: string
    ) => void
    isAddonSelected: (locationId: string, addonKeyword: string) => boolean
    toggleAddon: (locationId: string, addonKeyword: string) => void
    getAddonFieldValue: (locationId: string, fieldKeyword: string) => string
    updateAddonValue: (
        locationId: string,
        fieldKeyword: string,
        value: string
    ) => void
}

export const LocationCard: React.FC<LocationCardProps> = React.memo(
    ({
        location,
        index,
        coverageSections,
        locationAddressFields,
        updateLocation,
        removeLocation,
        getKeywordOptions,
        getRepeaters,
        getRepeaterChildFields,
        getAddonFlags,
        getAddonRelatedFields,
        getSectionFields,
        getFieldDefaultValue,
        checkFieldVisibility,
        getRepeaterItems,
        addRepeaterItem,
        removeRepeaterItem,
        updateRepeaterItemField,
        isAddonSelected,
        toggleAddon,
        getAddonFieldValue,
        updateAddonValue,
    }) => {
        const [isExpanded, setIsExpanded] = useState(true)
        const [expandedCoverages, setExpandedCoverages] = useState<
            Record<string, boolean>
        >({})

        const isMandatory = location.type === 'mandatory'
        const selectedCoverages = coverageSections.filter(
            (cov) => location.coverages[cov.keyword]
        )

        // Get enabled coverage section codes for default initialization
        const enabledCoverageCodes = selectedCoverages.map((c) => c.code)

        // Ref to track latest coverageData - avoids stale closure in useEnsureDefaults callback
        const coverageDataRef = useRef(location.coverageData)
        coverageDataRef.current = location.coverageData // Always update to latest on every render

        // Ensure defaults for RISKLOCATIONADDRESS + all enabled coverage sections
        // This handles timing issues where getDefaultValues may return empty during initial creation
        useEnsureDefaults({
            entityId: location.id,
            sectionNames: ['RISKLOCATIONADDRESS', ...enabledCoverageCodes],
            currentValues: location.coverageData || {},
            onUpdate: (defaults) => {
                // Use coverageDataRef.current to get latest coverageData, avoiding stale closure
                updateLocation(location.id, {
                    coverageData: { ...coverageDataRef.current, ...defaults },
                })
            },
        })

        const toggleLocation = useCallback(() => {
            setIsExpanded((prev) => !prev)
        }, [])

        const toggleCoverage = useCallback(
            (coverageCode: string) => {
                const section = coverageSections.find(
                    (c) => c.keyword === coverageCode
                )
                if (section?.isMandatory && location.coverages[coverageCode])
                    return

                const isTogglingOn = !location.coverages[coverageCode]
                const updates: Partial<FireLocation> = {
                    coverages: {
                        ...location.coverages,
                        [coverageCode]: isTogglingOn,
                    },
                }

                // When toggling ON a coverage, initialize its section field defaults
                // IMPORTANT: Check field visibility before setting defaults to avoid sending hidden fields to API
                if (isTogglingOn && section?.code) {
                    const sectionFields = getSectionFields(section.code, {
                        excludeAddons: true,
                    }).sort(
                        (a, b) => (a.keysequence || 0) - (b.keysequence || 0)
                    ) // Sort by sequence for dependency order
                    const newDefaults: Record<
                        string,
                        | string
                        | Record<string, unknown>
                        | Record<string, string>[]
                    > = { ...location.coverageData }

                    // Build working values for visibility checking (string values only)
                    const workingValues: Record<string, string> = {}
                    Object.entries(newDefaults).forEach(([k, v]) => {
                        if (typeof v === 'string') workingValues[k] = v
                    })

                    sectionFields.forEach((field) => {
                        // Only set default if field is visible based on current workingValues
                        if (
                            checkFieldVisibility(field.keyword, workingValues)
                        ) {
                            const currentValue = newDefaults[field.keyword]
                            if (!currentValue || currentValue === '') {
                                const defaultValue = getFieldDefaultValue(
                                    field.keyword
                                )
                                if (defaultValue) {
                                    newDefaults[field.keyword] = defaultValue
                                    workingValues[field.keyword] = defaultValue
                                }
                            }
                        }
                    })
                    updates.coverageData = newDefaults
                }

                updateLocation(location.id, updates)
            },
            [
                coverageSections,
                location,
                updateLocation,
                getSectionFields,
                getFieldDefaultValue,
                checkFieldVisibility,
            ]
        )

        const handleRemove = useCallback(
            (e: React.MouseEvent) => {
                e.stopPropagation()
                removeLocation(location.id)
            },
            [location.id, removeLocation]
        )

        const handleCoverageDataChange = useCallback(
            (fieldKeyword: string, value: string) => {
                updateLocation(location.id, {
                    coverageData: {
                        ...location.coverageData,
                        [fieldKeyword]: value,
                    },
                })
            },
            [location.id, location.coverageData, updateLocation]
        )

        /** Render coverage fields (config fields + repeaters + addons) */
        const renderCoverageFields = (
            coverageSection: CoverageSectionConfig
        ) => {
            const coverageCode = coverageSection.code
            const repeaters = getRepeaters(coverageCode)
            const addons = getAddonFlags(coverageSection.keyword)

            // Get coverage section fields (e.g., SFSP section for Fire coverage)
            // These are the config fields like SFSP_CONSTRUCTION, SFSP_DELETEFLOOD, etc.
            const sectionFields = getSectionFields(coverageCode)
            const hasSectionFields = sectionFields.length > 0

            // Build combined values for DynamicSectionRenderer:
            // - Coverage flags from location.coverages (converted to 'Y'/'N' for visibility checks)
            // - String values from location.coverageData
            const combinedValues: Record<string, string> = {}

            // Add coverage flags as 'Y'/'N' strings (needed for field visibility like LOP_FLAG = Y -> show LOP_INDEMNITYPERIOD)
            Object.entries(location.coverages || {}).forEach(([key, value]) => {
                combinedValues[key] = value ? 'Y' : 'N'
            })

            // Add string values from coverageData
            Object.entries(location.coverageData || {}).forEach(
                ([key, value]) => {
                    if (typeof value === 'string') {
                        combinedValues[key] = value
                    }
                }
            )

            return (
                <div className="space-y-4">
                    {/* Repeater sections (e.g., Building Details) */}
                    {repeaters.map((repeater, idx) => (
                        <DynamicRepeater
                            key={repeater.keyword}
                            repeaterField={repeater}
                            items={getRepeaterItems(
                                location.id,
                                repeater.keyword
                            )}
                            childFields={getRepeaterChildFields(
                                repeater.keyword
                            )}
                            colorScheme={
                                REPEATER_COLOR_SCHEMES[
                                    idx % REPEATER_COLOR_SCHEMES.length
                                ]
                            }
                            onAddItem={() =>
                                addRepeaterItem(location.id, repeater.keyword)
                            }
                            onRemoveItem={(itemId) =>
                                removeRepeaterItem(
                                    location.id,
                                    repeater.keyword,
                                    itemId
                                )
                            }
                            onUpdateField={(itemId, fieldKeyword, value) =>
                                updateRepeaterItemField(
                                    location.id,
                                    repeater.keyword,
                                    itemId,
                                    fieldKeyword,
                                    value
                                )
                            }
                            getOptions={getKeywordOptions}
                            allowEmpty={true}
                        />
                    ))}

                    {/* Add-on Covers */}
                    <CoverageAddons
                        locationId={location.id}
                        addons={addons}
                        isAddonSelected={(addonKeyword) =>
                            isAddonSelected(location.id, addonKeyword)
                        }
                        onToggleAddon={(addonKeyword) =>
                            toggleAddon(location.id, addonKeyword)
                        }
                        getAddonRelatedFields={getAddonRelatedFields}
                        getAddonFieldValue={(fieldKeyword) =>
                            getAddonFieldValue(location.id, fieldKeyword)
                        }
                        onUpdateAddonValue={(fieldKeyword, value) =>
                            updateAddonValue(location.id, fieldKeyword, value)
                        }
                    />

                    {/* Coverage Configuration Fields (from coverage section like SFSP) */}
                    {/* Rendered after Add-ons as per UI requirement */}
                    {/* excludeAddons=true because addon fields are rendered separately by CoverageAddons */}
                    {hasSectionFields && (
                        <DynamicSectionRenderer
                            sections={coverageCode}
                            values={combinedValues}
                            onChange={(keyword, value) =>
                                handleCoverageDataChange(keyword, value)
                            }
                            columns={4}
                            includeParentedFields={true}
                            excludeAddons={true}
                        />
                    )}
                </div>
            )
        }

        return (
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden mb-4">
                {/* Location Header */}
                <div
                    className={`p-4 flex items-center justify-between cursor-pointer ${
                        isMandatory
                            ? 'bg-linear-to-r from-primary-600 to-primary-700 text-white'
                            : 'bg-linear-to-r from-emerald-500 to-teal-500 text-white'
                    }`}
                    onClick={toggleLocation}
                >
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <MapPin className="w-5 h-5" />
                            <span className="font-semibold">
                                {isMandatory ? 'Mandatory' : 'Floater'} Location{' '}
                                {index + 1}
                            </span>
                            {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                            ) : (
                                <ChevronDown className="w-4 h-4" />
                            )}
                        </div>
                        {selectedCoverages.length > 0 && (
                            <div className="flex gap-1 mt-2 flex-wrap">
                                {selectedCoverages.map((cov) => (
                                    <span
                                        key={cov.keyword}
                                        className="px-2 py-0.5 text-xs rounded-full text-white font-medium shadow-xs"
                                        style={{
                                            backgroundColor:
                                                cov.color || '#6b7280',
                                            textShadow:
                                                '0 1px 1px rgba(0,0,0,0.2)',
                                        }}
                                    >
                                        {cov.shortName || cov.name}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                    <button
                        onClick={handleRemove}
                        className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>

                {/* Location Body */}
                {isExpanded && (
                    <div className="p-4 space-y-4">
                        {/* Location Details */}
                        <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4">
                            <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                                Location Details
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {locationAddressFields.map((field) => {
                                    const options = getKeywordOptions(
                                        field.keyword
                                    )
                                    const coverageDataValue =
                                        location.coverageData?.[field.keyword]
                                    const fieldValue =
                                        typeof coverageDataValue === 'string'
                                            ? coverageDataValue
                                            : ''
                                    const keywordType = field.keywordtype || ''
                                    const keywordDataType =
                                        field.keyworddatatype || ''

                                    const isWideField =
                                        field.keyword.includes('ADDRESS') ||
                                        field.keyword.includes('DESCRIPTION') ||
                                        field.keyword.includes('REMARKS')
                                    const wrapperClass = isWideField
                                        ? 'lg:col-span-2'
                                        : ''

                                    const hasRupee =
                                        field.keyword.includes('_AMT') ||
                                        field.keyword.includes('AMOUNT') ||
                                        field.keyword.includes('_SI')

                                    // List type (dropdown)
                                    if (
                                        keywordType === 'List' ||
                                        options.length > 0
                                    ) {
                                        return (
                                            <div
                                                key={field.keyword}
                                                className={wrapperClass}
                                            >
                                                <Select
                                                    label={field.keywordcaption}
                                                    required={field.ismandatory}
                                                    options={options.map(
                                                        (opt) => ({
                                                            value: opt.keywordvalue,
                                                            label: opt.keyworddisplay,
                                                        })
                                                    )}
                                                    value={fieldValue}
                                                    onChange={(value) =>
                                                        handleCoverageDataChange(
                                                            field.keyword,
                                                            value as string
                                                        )
                                                    }
                                                />
                                            </div>
                                        )
                                    }

                                    // DOB type - date input
                                    if (keywordType === 'DOB') {
                                        return (
                                            <div
                                                key={field.keyword}
                                                className={wrapperClass}
                                            >
                                                <Input
                                                    label={field.keywordcaption}
                                                    type="date"
                                                    required={field.ismandatory}
                                                    value={fieldValue}
                                                    onChange={(e) =>
                                                        handleCoverageDataChange(
                                                            field.keyword,
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        )
                                    }

                                    // Integer/Decimal type - number input
                                    const isIntegerType =
                                        keywordType === 'Integer' ||
                                        keywordDataType === 'Integer'
                                    const isDecimalType =
                                        keywordType === 'Decimal' ||
                                        keywordDataType === 'Decimal'
                                    if (isIntegerType || isDecimalType) {
                                        return (
                                            <div
                                                key={field.keyword}
                                                className={wrapperClass}
                                            >
                                                <Input
                                                    label={field.keywordcaption}
                                                    type="number"
                                                    step={
                                                        isIntegerType
                                                            ? '1'
                                                            : '0.01'
                                                    }
                                                    required={field.ismandatory}
                                                    value={fieldValue}
                                                    onChange={(e) =>
                                                        handleCoverageDataChange(
                                                            field.keyword,
                                                            e.target.value
                                                        )
                                                    }
                                                    onKeyDown={(e) =>
                                                        handleNumericKeyDown(
                                                            e,
                                                            isIntegerType
                                                        )
                                                    }
                                                    placeholder={
                                                        field.keywordcaption
                                                    }
                                                    min={field.keyminvalue}
                                                    max={field.keymaxvalue}
                                                    leftIcon={
                                                        hasRupee ? (
                                                            <span className="text-gray-500 dark:text-gray-400 text-sm">
                                                                {
                                                                    CURRENCY_CONFIG.symbol
                                                                }
                                                            </span>
                                                        ) : undefined
                                                    }
                                                />
                                            </div>
                                        )
                                    }

                                    // Default: String type - text input
                                    return (
                                        <div
                                            key={field.keyword}
                                            className={wrapperClass}
                                        >
                                            <Input
                                                label={field.keywordcaption}
                                                type="text"
                                                required={field.ismandatory}
                                                value={fieldValue}
                                                onChange={(e) =>
                                                    handleCoverageDataChange(
                                                        field.keyword,
                                                        e.target.value
                                                    )
                                                }
                                                placeholder={
                                                    field.keywordcaption
                                                }
                                                minLength={field.minlength}
                                                maxLength={field.maxlength}
                                                leftIcon={
                                                    hasRupee ? (
                                                        <span className="text-gray-500 dark:text-gray-400 text-sm">
                                                            {
                                                                CURRENCY_CONFIG.symbol
                                                            }
                                                        </span>
                                                    ) : undefined
                                                }
                                            />
                                        </div>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Coverages Selection - Only for Mandatory locations */}
                        {isMandatory && coverageSections.length > 0 && (
                            <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4">
                                <h4 className="font-medium text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
                                    <Shield className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                    Select Coverages
                                </h4>
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                    {coverageSections.map((cov) => {
                                        const isSelected =
                                            location.coverages[cov.keyword]
                                        const CovIcon = getCoverageIcon(
                                            cov.icon
                                        )
                                        const sectionColor =
                                            cov.color || '#6b7280'

                                        return (
                                            <div
                                                key={cov.keyword}
                                                onClick={() =>
                                                    toggleCoverage(cov.keyword)
                                                }
                                                className={`p-3 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 ${
                                                    isSelected
                                                        ? 'border-green-500 dark:border-green-400 bg-linear-to-br from-green-50 to-emerald-50 dark:from-slate-700 dark:to-slate-800'
                                                        : 'border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 hover:border-gray-300 dark:hover:border-slate-500'
                                                } ${cov.isMandatory ? 'ring-1 ring-primary-300 dark:ring-primary-600' : ''}`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                                                        style={{
                                                            backgroundColor:
                                                                isSelected
                                                                    ? sectionColor
                                                                    : `${sectionColor}15`,
                                                            color: isSelected
                                                                ? 'white'
                                                                : sectionColor,
                                                        }}
                                                    >
                                                        <CovIcon className="w-5 h-5" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 block truncate">
                                                            {cov.name}
                                                        </span>
                                                        {cov.isMandatory && (
                                                            <span className="text-xs text-primary-600 dark:text-primary-400 font-medium">
                                                                (Mandatory)
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>

                                {/* Coverage Details */}
                                {selectedCoverages.length > 0 && (
                                    <div className="mt-4 space-y-3">
                                        {selectedCoverages.map((cov) => {
                                            const CovIcon = getCoverageIcon(
                                                cov.icon
                                            )
                                            const covKey = `${location.id}_${cov.keyword}`
                                            const isExpCov =
                                                expandedCoverages[covKey]

                                            return (
                                                <div
                                                    key={cov.keyword}
                                                    className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden"
                                                >
                                                    <div
                                                        className="p-3 bg-gray-100 dark:bg-slate-800 flex items-center justify-between cursor-pointer"
                                                        onClick={() =>
                                                            setExpandedCoverages(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    [covKey]:
                                                                        !prev[
                                                                            covKey
                                                                        ],
                                                                })
                                                            )
                                                        }
                                                        style={{
                                                            borderLeft: `4px solid ${cov.color}`,
                                                        }}
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <CovIcon
                                                                className="w-4 h-4"
                                                                style={{
                                                                    color: cov.color,
                                                                }}
                                                            />
                                                            <span className="font-medium dark:text-gray-200">
                                                                {cov.name}
                                                            </span>
                                                        </div>
                                                        {isExpCov ? (
                                                            <ChevronUp className="w-4 h-4" />
                                                        ) : (
                                                            <ChevronDown className="w-4 h-4" />
                                                        )}
                                                    </div>
                                                    {isExpCov && (
                                                        <div className="p-4">
                                                            {renderCoverageFields(
                                                                cov
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        )
    }
)

LocationCard.displayName = 'LocationCard'
