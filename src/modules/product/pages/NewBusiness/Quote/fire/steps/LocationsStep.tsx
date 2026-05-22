import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import {
    MapPin,
    Plus,
    Building,
    Globe,
    Layers,
    Shield,
    ChevronDown,
    ChevronUp,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useProductConfig } from '@/context/ProductConfigContext'
import { getCoverageIcon } from '@/pages/NewBusiness/Shared/utils/iconMapping'
import {
    DynamicSectionRenderer,
    DynamicRepeater,
    REPEATER_COLOR_SCHEMES,
} from '@/pages/NewBusiness/Shared/components'
import type {
    FireFormData,
    FireLocation,
} from '@/pages/NewBusiness/Shared/types'
import type { CoverageSectionConfig } from '@/services/productConfig'
import { LocationCard, useLocationHelpers, CoverageAddons } from './components'

interface LocationsStepProps {
    formData?: FireFormData
    updateFormData?: (updates: Partial<FireFormData>) => void
    addLocation: (type: 'mandatory' | 'floater') => void
    removeLocation: (id: string) => void
    updateLocation: (id: string, updates: Partial<FireLocation>) => void
    readOnly?: boolean
}

export const LocationsStep: React.FC<LocationsStepProps> = ({
    formData: formDataProp,
    addLocation,
    removeLocation,
    updateLocation,
    readOnly = false,
}) => {
    // Dual-mode: use FormProvider context when formData not provided
    const formContext = useFormContext<FireFormData>()
    // Watch specific fields for reactivity
    const contextLocations = formContext.watch('locations') as FireLocation[]
    const contextPolicyType = formContext.watch('POLICYTYPE') as string

    // Resolved values: props take precedence, fallback to context
    const locations: FireLocation[] = useMemo(
        () => formDataProp?.locations ?? contextLocations ?? [],
        [formDataProp?.locations, contextLocations]
    )
    const policyTypeRaw: string = formDataProp
        ? ((formDataProp as unknown as Record<string, string>)['POLICYTYPE'] ??
          'MANDATORY')
        : (contextPolicyType ?? 'MANDATORY')
    const {
        config,
        getCoverageSections,
        getAddonFlags,
        getAddonRelatedFields,
        getRepeaters,
        getRepeaterChildFields,
        getKeywordOptions,
        getSectionFields,
        getFieldDefaultValue,
        getDefaultValues,
        checkFieldVisibility,
    } = useProductConfig()

    const [expandedCoverages, setExpandedCoverages] = useState<
        Record<string, boolean>
    >({})

    // Memoize coverage sections from API
    const coverageSections = useMemo(
        () => getCoverageSections(),
        [getCoverageSections]
    )

    // Memoize location address fields dynamically from RISKLOCATIONADDRESS section
    // Note: getSectionFields already excludes output fields and sorts by keysequence
    const locationAddressFields = useMemo(
        () => getSectionFields(['RISKLOCATIONADDRESS']),
        [getSectionFields]
    )

    // Memoize filtered locations
    const mandatoryLocations = useMemo(
        () => locations.filter((l) => l.type === 'mandatory'),
        [locations]
    )
    const floaterLocations = useMemo(
        () => locations.filter((l) => l.type === 'floater'),
        [locations]
    )

    // Memoize policy type derived values
    const policyType = policyTypeRaw || 'MANDATORY'
    const { showMandatory, showFloater } = useMemo(
        () => ({
            showMandatory: policyType !== 'FLOATER',
            showFloater:
                policyType === 'FLOATER' ||
                policyType === 'MANDATORY_WITH_FLOATER',
        }),
        [policyType]
    )

    // Memoize policy type label for display
    const policyTypeInfo = useMemo(() => {
        switch (policyType) {
            case 'FLOATER':
                return {
                    text: 'Floater Only',
                    color: 'from-emerald-500 to-teal-500',
                    icon: Globe,
                }
            case 'MANDATORY_WITH_FLOATER':
                return {
                    text: 'Mandatory + Floater',
                    color: 'from-primary-600 to-emerald-500',
                    icon: Layers,
                }
            default:
                return {
                    text: 'Mandatory Only',
                    color: 'from-primary-600 to-primary-700',
                    icon: Building,
                }
        }
    }, [policyType])

    // Use location helpers hook
    const {
        getRepeaterItems,
        addRepeaterItem,
        removeRepeaterItem,
        updateRepeaterItemField,
        isAddonSelected,
        toggleAddon,
        getAddonFieldValue,
        updateAddonValue,
    } = useLocationHelpers({
        locations,
        updateLocation,
        getRepeaterChildFields,
        getAddonRelatedFields,
        getFieldDefaultValue,
    })

    // Initialize first mandatory coverage if config loaded
    // Also initializes coverage section defaults (e.g., SFSP_CONSTRUCTION)
    useEffect(() => {
        if (coverageSections.length > 0) {
            locations.forEach((loc) => {
                const mandatoryCov = coverageSections.find((c) => c.isMandatory)
                if (mandatoryCov && !loc.coverages[mandatoryCov.keyword]) {
                    // Get defaults for the mandatory coverage section
                    const sectionDefaults = getDefaultValues(
                        [mandatoryCov.code],
                        loc.coverageData as Record<string, string>
                    )

                    updateLocation(loc.id, {
                        coverages: {
                            ...loc.coverages,
                            [mandatoryCov.keyword]: true,
                        },
                        // Also merge coverage section defaults with existing coverageData
                        coverageData: {
                            ...loc.coverageData,
                            ...sectionDefaults,
                        },
                    })
                }
            })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [coverageSections, locations.length])

    // Toggle floater coverage for all floater locations
    const toggleFloaterCoverage = useCallback(
        (coverageKeyword: string, isSelected: boolean) => {
            const isTogglingOn = !isSelected
            const section = coverageSections.find(
                (c) => c.keyword === coverageKeyword
            )

            floaterLocations.forEach((loc) => {
                const updates: Partial<FireLocation> = {
                    coverages: {
                        ...loc.coverages,
                        [coverageKeyword]: isTogglingOn,
                    },
                }

                // When toggling ON, initialize section field defaults
                if (isTogglingOn && section?.code) {
                    const sectionFields = getSectionFields(section.code, {
                        excludeAddons: true,
                    }).sort(
                        (a, b) => (a.keysequence || 0) - (b.keysequence || 0)
                    )
                    const newDefaults: Record<
                        string,
                        | string
                        | Record<string, unknown>
                        | Record<string, string>[]
                    > = { ...loc.coverageData }

                    // Build working values for visibility checking
                    const workingValues: Record<string, string> = {}
                    Object.entries(newDefaults).forEach(([k, v]) => {
                        if (typeof v === 'string') workingValues[k] = v
                    })

                    sectionFields.forEach((field) => {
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

                updateLocation(loc.id, updates)
            })
        },
        [
            floaterLocations,
            updateLocation,
            coverageSections,
            getSectionFields,
            getFieldDefaultValue,
            checkFieldVisibility,
        ]
    )

    // Handle floater coverage data change - updates all floater locations
    const handleFloaterCoverageDataChange = useCallback(
        (fieldKeyword: string, value: string) => {
            floaterLocations.forEach((loc) => {
                updateLocation(loc.id, {
                    coverageData: {
                        ...loc.coverageData,
                        [fieldKeyword]: value,
                    },
                })
            })
        },
        [floaterLocations, updateLocation]
    )

    // Render floater coverage fields (shared across all floater locations)
    const renderFloaterCoverageFields = (
        coverageSection: CoverageSectionConfig
    ) => {
        const firstFloater = floaterLocations[0]
        if (!firstFloater) return null

        const coverageCode = coverageSection.code
        const repeaters = getRepeaters(coverageCode)
        const addons = getAddonFlags(coverageSection.keyword)
        const sectionFields = getSectionFields(coverageCode)
        const hasSectionFields = sectionFields.length > 0

        // Build combined values for DynamicSectionRenderer
        const combinedValues: Record<string, string> = {}

        // Add coverage flags as 'Y'/'N' strings
        Object.entries(firstFloater.coverages || {}).forEach(([key, value]) => {
            combinedValues[key] = value ? 'Y' : 'N'
        })

        // Add string values from coverageData
        Object.entries(firstFloater.coverageData || {}).forEach(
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
                            firstFloater.id,
                            repeater.keyword
                        )}
                        childFields={getRepeaterChildFields(repeater.keyword)}
                        colorScheme={
                            REPEATER_COLOR_SCHEMES[
                                idx % REPEATER_COLOR_SCHEMES.length
                            ]
                        }
                        onAddItem={() => {
                            // Add repeater item to all floater locations with SAME ID
                            const sharedId = `${repeater.keyword}_${Date.now()}`
                            const childFields = getRepeaterChildFields(
                                repeater.keyword
                            )
                            const initialValues: Record<string, string> = {}
                            childFields.forEach((f) => {
                                initialValues[f.keyword] = getFieldDefaultValue(
                                    f.keyword
                                )
                            })
                            const newItem = { id: sharedId, ...initialValues }

                            floaterLocations.forEach((loc) => {
                                const existingItems =
                                    (loc.coverageData[
                                        repeater.keyword
                                    ] as Array<Record<string, string>>) || []
                                updateLocation(loc.id, {
                                    coverageData: {
                                        ...loc.coverageData,
                                        [repeater.keyword]: [
                                            ...existingItems,
                                            newItem,
                                        ],
                                    },
                                })
                            })
                        }}
                        onRemoveItem={(itemId) => {
                            // Remove repeater item from all floater locations
                            floaterLocations.forEach((loc) =>
                                removeRepeaterItem(
                                    loc.id,
                                    repeater.keyword,
                                    itemId
                                )
                            )
                        }}
                        onUpdateField={(itemId, fieldKeyword, value) => {
                            // Update repeater field in all floater locations
                            floaterLocations.forEach((loc) =>
                                updateRepeaterItemField(
                                    loc.id,
                                    repeater.keyword,
                                    itemId,
                                    fieldKeyword,
                                    value
                                )
                            )
                        }}
                        getOptions={getKeywordOptions}
                        allowEmpty={true}
                    />
                ))}

                {/* Add-on Covers */}
                <CoverageAddons
                    locationId={firstFloater.id}
                    addons={addons}
                    isAddonSelected={(addonKeyword) =>
                        isAddonSelected(firstFloater.id, addonKeyword)
                    }
                    onToggleAddon={(addonKeyword) => {
                        // Toggle addon for all floater locations
                        floaterLocations.forEach((loc) =>
                            toggleAddon(loc.id, addonKeyword)
                        )
                    }}
                    getAddonRelatedFields={getAddonRelatedFields}
                    getAddonFieldValue={(fieldKeyword) =>
                        getAddonFieldValue(firstFloater.id, fieldKeyword)
                    }
                    onUpdateAddonValue={(fieldKeyword, value) => {
                        // Update addon value for all floater locations
                        floaterLocations.forEach((loc) =>
                            updateAddonValue(loc.id, fieldKeyword, value)
                        )
                    }}
                />

                {/* Coverage Configuration Fields */}
                {hasSectionFields && (
                    <DynamicSectionRenderer
                        sections={coverageCode}
                        values={combinedValues}
                        onChange={handleFloaterCoverageDataChange}
                        columns={4}
                        includeParentedFields={true}
                        excludeAddons={true}
                    />
                )}
            </div>
        )
    }

    // Show message if no config loaded
    if (!config) {
        return (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <p>Loading configuration...</p>
            </div>
        )
    }

    const PolicyIcon = policyTypeInfo.icon

    return (
        <div className="space-y-4">
            {/* Header with Policy Type Indicator */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
                        Risk Locations & Coverages
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Add locations and select coverages for each
                    </p>
                </div>
                <div
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full bg-linear-to-r ${policyTypeInfo.color} text-white shadow-md`}
                >
                    <PolicyIcon className="w-4 h-4" />
                    <span className="text-sm font-medium">
                        {policyTypeInfo.text}
                    </span>
                </div>
            </div>

            {/* Mandatory Locations */}
            {showMandatory && (
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-xs transition-all duration-300 hover:shadow-md">
                    <div className="bg-linear-to-r from-primary-600 to-primary-700 text-white p-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Building className="w-5 h-5" />
                            <span className="font-semibold">
                                Mandatory Locations
                            </span>
                            <span className="px-2 py-0.5 bg-white/20 text-sm rounded-full">
                                {mandatoryLocations.length}
                            </span>
                        </div>
                        {!readOnly && (
                            <Button
                                variant="glass"
                                size="sm"
                                onClick={() => addLocation('mandatory')}
                                icon={<Plus className="w-4 h-4" />}
                            >
                                Add Location
                            </Button>
                        )}
                    </div>
                    <div className="p-4 bg-white dark:bg-slate-900">
                        {mandatoryLocations.length === 0 ? (
                            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary-100 dark:bg-slate-800 flex items-center justify-center">
                                    <MapPin className="w-8 h-8 text-primary-500 dark:text-primary-400" />
                                </div>
                                <p className="font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    No mandatory locations added
                                </p>
                                <p className="text-sm mb-4">
                                    Click the button below to add your first
                                    location
                                </p>
                                {!readOnly && (
                                    <Button
                                        size="sm"
                                        className="bg-linear-to-r from-primary-600 to-primary-700 text-white border-0"
                                        onClick={() => addLocation('mandatory')}
                                        icon={<Plus className="w-4 h-4" />}
                                    >
                                        Add First Location
                                    </Button>
                                )}
                            </div>
                        ) : (
                            mandatoryLocations.map((loc, idx) => (
                                <LocationCard
                                    key={loc.id}
                                    location={loc}
                                    index={idx}
                                    coverageSections={coverageSections}
                                    locationAddressFields={
                                        locationAddressFields
                                    }
                                    updateLocation={updateLocation}
                                    removeLocation={removeLocation}
                                    getKeywordOptions={getKeywordOptions}
                                    getRepeaters={getRepeaters}
                                    getRepeaterChildFields={
                                        getRepeaterChildFields
                                    }
                                    getAddonFlags={getAddonFlags}
                                    getAddonRelatedFields={
                                        getAddonRelatedFields
                                    }
                                    getSectionFields={getSectionFields}
                                    getFieldDefaultValue={getFieldDefaultValue}
                                    checkFieldVisibility={checkFieldVisibility}
                                    getRepeaterItems={getRepeaterItems}
                                    addRepeaterItem={addRepeaterItem}
                                    removeRepeaterItem={removeRepeaterItem}
                                    updateRepeaterItemField={
                                        updateRepeaterItemField
                                    }
                                    isAddonSelected={isAddonSelected}
                                    toggleAddon={toggleAddon}
                                    getAddonFieldValue={getAddonFieldValue}
                                    updateAddonValue={updateAddonValue}
                                />
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* Floater Locations */}
            {showFloater && (
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-xs transition-all duration-300 hover:shadow-md">
                    <div className="bg-linear-to-r from-emerald-500 to-teal-500 text-white p-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Globe className="w-5 h-5" />
                            <span className="font-semibold">
                                Floater Locations
                            </span>
                            <span className="px-2 py-0.5 bg-white/20 text-sm rounded-full">
                                {floaterLocations.length}
                            </span>
                        </div>
                        {!readOnly && (
                            <Button
                                variant="glass"
                                size="sm"
                                onClick={() => addLocation('floater')}
                                icon={<Plus className="w-4 h-4" />}
                            >
                                Add Location
                            </Button>
                        )}
                    </div>
                    <div className="p-4 space-y-4 bg-white dark:bg-slate-900">
                        {/* Shared Floater Coverages */}
                        {floaterLocations.length > 0 && (
                            <div className="bg-emerald-50 dark:bg-slate-800 border border-emerald-200 dark:border-emerald-700 rounded-lg p-4">
                                <h5 className="font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2 mb-3">
                                    <Shield className="w-4 h-4" />
                                    Floater Coverages (applies to all floater
                                    locations)
                                </h5>
                                <p className="text-sm text-emerald-600 dark:text-emerald-400 mb-3">
                                    Select coverages that apply to all floater
                                    locations
                                </p>

                                {/* Floater Coverage Selection Grid */}
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                    {coverageSections
                                        .filter((cov) => cov.bothLocations)
                                        .map((cov) => {
                                            const firstFloater =
                                                floaterLocations[0]
                                            const isSelected =
                                                firstFloater?.coverages?.[
                                                    cov.keyword
                                                ] || false
                                            const CovIcon = getCoverageIcon(
                                                cov.icon
                                            )
                                            const sectionColor =
                                                cov.color || '#6b7280'

                                            return (
                                                <div
                                                    key={cov.keyword}
                                                    onClick={() =>
                                                        toggleFloaterCoverage(
                                                            cov.keyword,
                                                            isSelected
                                                        )
                                                    }
                                                    className={`p-3 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${
                                                        isSelected
                                                            ? 'border-green-500 dark:border-green-400 bg-linear-to-br from-green-50 to-emerald-50 dark:from-slate-700 dark:to-slate-800'
                                                            : 'border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 hover:border-gray-300 dark:hover:border-slate-500'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div
                                                            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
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
                                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                            {cov.name}
                                                        </span>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                </div>

                                {/* Floater Coverage Details */}
                                {floaterLocations.length > 0 && (
                                    <div className="mt-4 space-y-3">
                                        {coverageSections
                                            .filter(
                                                (cov) =>
                                                    cov.bothLocations &&
                                                    floaterLocations[0]
                                                        ?.coverages?.[
                                                        cov.keyword
                                                    ]
                                            )
                                            .map((cov) => {
                                                const CovIcon = getCoverageIcon(
                                                    cov.icon
                                                )
                                                const covKey = `floater_shared_${cov.keyword}`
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
                                                        {isExpCov &&
                                                            floaterLocations[0] && (
                                                                <div className="p-4">
                                                                    {renderFloaterCoverageFields(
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

                        {/* Floater Location Addresses */}
                        {floaterLocations.length > 0 && (
                            <div className="mb-2 flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-medium">
                                <MapPin className="w-4 h-4" />
                                Floater Location Addresses
                            </div>
                        )}

                        {floaterLocations.length === 0 ? (
                            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-100 dark:bg-slate-800 flex items-center justify-center">
                                    <Globe className="w-8 h-8 text-emerald-500 dark:text-emerald-400" />
                                </div>
                                <p className="font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    No floater locations added
                                </p>
                                <p className="text-sm mb-4">
                                    Click the button below to add your first
                                    floater location
                                </p>
                                {!readOnly && (
                                    <Button
                                        size="sm"
                                        className="bg-linear-to-r from-emerald-500 to-teal-500 text-white border-0"
                                        onClick={() => addLocation('floater')}
                                        icon={<Plus className="w-4 h-4" />}
                                    >
                                        Add First Floater Location
                                    </Button>
                                )}
                            </div>
                        ) : (
                            floaterLocations.map((loc, idx) => (
                                <LocationCard
                                    key={loc.id}
                                    location={loc}
                                    index={idx}
                                    coverageSections={coverageSections}
                                    locationAddressFields={
                                        locationAddressFields
                                    }
                                    updateLocation={updateLocation}
                                    removeLocation={removeLocation}
                                    getKeywordOptions={getKeywordOptions}
                                    getRepeaters={getRepeaters}
                                    getRepeaterChildFields={
                                        getRepeaterChildFields
                                    }
                                    getAddonFlags={getAddonFlags}
                                    getAddonRelatedFields={
                                        getAddonRelatedFields
                                    }
                                    getSectionFields={getSectionFields}
                                    getFieldDefaultValue={getFieldDefaultValue}
                                    checkFieldVisibility={checkFieldVisibility}
                                    getRepeaterItems={getRepeaterItems}
                                    addRepeaterItem={addRepeaterItem}
                                    removeRepeaterItem={removeRepeaterItem}
                                    updateRepeaterItemField={
                                        updateRepeaterItemField
                                    }
                                    isAddonSelected={isAddonSelected}
                                    toggleAddon={toggleAddon}
                                    getAddonFieldValue={getAddonFieldValue}
                                    updateAddonValue={updateAddonValue}
                                />
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
