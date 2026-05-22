/**
 * PolicyInfoStep - Policy configuration for Fire LOB
 *
 * ARCHITECTURE:
 * - Uses DynamicSectionRenderer for dynamic field rendering
 * - Section name from API: POLICYBASICINFO
 * - All fields come dynamically from GetProductInitialData API
 * - NO HARDCODED FIELDS - everything from API
 */
import React, { useCallback, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { FileText } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import type { FireFormData } from '../../../Shared/types'

// Section name from API (verified via GetProductInitialData)
const SECTION = 'POLICYBASICINFO'

interface PolicyInfoStepProps {
    formData?: FireFormData
    updateFormData?: (updates: Partial<FireFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const PolicyInfoStep: React.FC<PolicyInfoStepProps> = ({
    formData: formDataProp,
    updateFormData: updateFormDataProp,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const {
        config,
        getSectionFields,
        getDefaultValues,
        getMandatoryCoverage,
        checkFieldVisibility,
    } = useProductConfig()

    // Dual-mode: resolve form data and updater from props or FormProvider context
    const formContext = useFormContext<FireFormData>()
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<FireFormData>) => {
            if (updateFormDataProp) {
                updateFormDataProp(updates)
            } else {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormDataProp, formContext]
    )

    // Get mandatory coverage for initializing new locations
    const mandatoryCov = getMandatoryCoverage()

    // Helper to build initial coverageData with default values from API
    // Uses getDefaultValues which properly handles formula evaluation and dependencies
    // Now includes coverage section defaults (e.g., SFSP_CONSTRUCTION) for mandatory locations
    // Note: If getDefaultValues returns partial results due to timing (config not yet loaded),
    // LocationCard's useEffect will fill in missing defaults when it renders
    const buildInitialCoverageData = useCallback(
        (coverageSectionCode?: string): Record<string, string> => {
            // Get all defaults for RISKLOCATIONADDRESS section with proper dependency handling
            const defaults = getDefaultValues(['RISKLOCATIONADDRESS'])

            // Also initialize defaults for the coverage section fields (e.g., SFSP section)
            // This ensures fields like SFSP_CONSTRUCTION have default values in coverageData
            if (coverageSectionCode) {
                const coverageSectionDefaults = getDefaultValues(
                    [coverageSectionCode],
                    defaults
                )
                // Get section fields, excluding addons (handled separately)
                // Note: getSectionFields already excludes output fields by default (excludeOutputs: true)
                const coverageSectionFields = getSectionFields(
                    [coverageSectionCode],
                    { excludeAddons: true }
                )

                coverageSectionFields.forEach((field) => {
                    // Only set default if field is visible and has a default value
                    if (
                        checkFieldVisibility(field.keyword, defaults) &&
                        coverageSectionDefaults[field.keyword]
                    ) {
                        defaults[field.keyword] =
                            coverageSectionDefaults[field.keyword]
                    }
                })
            }

            return defaults
        },
        [getDefaultValues, getSectionFields, checkFieldVisibility]
    )

    // Build default coverages object with mandatory coverage enabled
    const buildDefaultCoverages = useCallback((): Record<string, boolean> => {
        const coverages: Record<string, boolean> = {}
        if (mandatoryCov) {
            coverages[mandatoryCov.keyword] = true
        }
        return coverages
    }, [mandatoryCov])

    // Handle field change - store with original API keyword
    const handleFieldChange = useCallback(
        (keyword: string, value: string) => {
            // Handle policy type changes - manage locations and floater flag
            // Check for POLICYTYPE keyword (case-insensitive)
            const isPolicyTypeField =
                keyword.toUpperCase() === 'POLICYTYPE' ||
                keyword.toUpperCase() === 'POLICY_TYPE'

            if (isPolicyTypeField) {
                const isFloater = value.includes('FLOATER')

                // Read fresh formData inside handler to avoid stale closure
                const currentFormData: FireFormData =
                    formDataProp ?? (formContext.getValues() as FireFormData)
                // Auto-manage locations based on policy type
                const currentLocations = currentFormData.locations || []
                const mandatoryLocs = currentLocations.filter(
                    (l) => l.type === 'mandatory'
                )
                const floaterLocs = currentLocations.filter(
                    (l) => l.type === 'floater'
                )

                // Build updated locations array
                const updatedLocations = [...currentLocations]

                if (value === 'FLOATER') {
                    // Floater Only: Ensure at least one floater location exists
                    // Floater locations get mandatory coverage enabled with its section defaults
                    if (floaterLocs.length === 0) {
                        updatedLocations.push({
                            id: `floater_${Date.now()}`,
                            type: 'floater' as const,
                            address: '',
                            city: '',
                            state: '',
                            pincode: '',
                            coverages: buildDefaultCoverages(),
                            coverageData: buildInitialCoverageData(
                                mandatoryCov?.code
                            ),
                        })
                    }
                } else if (value === 'MANDATORY') {
                    // Mandatory Only: Ensure at least one mandatory location exists
                    // Mandatory locations get mandatory coverage enabled with its section defaults
                    if (mandatoryLocs.length === 0) {
                        updatedLocations.push({
                            id: `mandatory_${Date.now()}`,
                            type: 'mandatory' as const,
                            address: '',
                            city: '',
                            state: '',
                            pincode: '',
                            coverages: buildDefaultCoverages(),
                            coverageData: buildInitialCoverageData(
                                mandatoryCov?.code
                            ),
                        })
                    }
                } else if (value === 'MANDATORY_WITH_FLOATER') {
                    // Both: Ensure at least one mandatory AND one floater location exist
                    // Both location types get mandatory coverage enabled with its section defaults
                    if (mandatoryLocs.length === 0) {
                        updatedLocations.push({
                            id: `mandatory_${Date.now()}`,
                            type: 'mandatory' as const,
                            address: '',
                            city: '',
                            state: '',
                            pincode: '',
                            coverages: buildDefaultCoverages(),
                            coverageData: buildInitialCoverageData(
                                mandatoryCov?.code
                            ),
                        })
                    }
                    if (floaterLocs.length === 0) {
                        updatedLocations.push({
                            id: `floater_${Date.now() + 1}`,
                            type: 'floater' as const,
                            address: '',
                            city: '',
                            state: '',
                            pincode: '',
                            coverages: buildDefaultCoverages(),
                            coverageData: buildInitialCoverageData(
                                mandatoryCov?.code
                            ),
                        })
                    }
                }

                // Batch all updates together to avoid race conditions
                resolvedUpdateFormData({
                    [keyword]: value,
                    floaterFlag: isFloater ? 'Y' : 'N',
                    locations: updatedLocations,
                } as Partial<FireFormData>)
                return // Early return since we've handled everything
            }

            // For non-policy-type fields, just store the value
            // NOTE: DynamicSectionRenderer handles computed field recalculation automatically
            resolvedUpdateFormData({
                [keyword]: value,
            } as Partial<FireFormData>)
        },
        [
            formDataProp,
            formContext,
            resolvedUpdateFormData,
            buildDefaultCoverages,
            buildInitialCoverageData,
            mandatoryCov?.code,
        ]
    )

    // Memoize policy fields computation
    const policyFields = useMemo(
        () => getSectionFields(SECTION),
        [getSectionFields]
    )
    const hasPolicyFields = policyFields.length > 0

    // Get form values as Record for DynamicSectionRenderer
    // Props take precedence; fallback to context snapshot (re-reads on each render when in context mode)
    const values = (formDataProp ??
        formContext.getValues()) as unknown as Record<string, string>

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('quote.fire.policyInfo.title', 'Policy Information')}
                subtitle={t(
                    'quote.fire.policyInfo.subtitle',
                    'Configure policy dates and coverage type'
                )}
            />

            <Section
                title={t(
                    'quote.fire.policyInfo.configTitle',
                    'Policy Configuration'
                )}
                icon={<FileText className="w-5 h-5" />}
                iconColor="text-blue-600"
            >
                {hasPolicyFields ? (
                    <DynamicSectionRenderer
                        sections={SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-slate-700 rounded-lg">
                        <p>
                            {t(
                                'quote.fire.policyInfo.noFields',
                                'No fields configured for policy section.'
                            )}
                        </p>
                        <p className="text-sm mt-2">
                            {t(
                                'quote.fire.policyInfo.configHint',
                                'Configure keywords with'
                            )}{' '}
                            <code className="bg-gray-100 dark:bg-slate-700 px-1 rounded">
                                keywordsection = 'POLICYBASICINFO'
                            </code>
                        </p>
                    </div>
                )}
            </Section>
        </div>
    )
}

export default PolicyInfoStep
