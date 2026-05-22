/**
 * useCustomMappingWizard Hook
 * Manages the custom mapping wizard state for cession rules and program mappings
 */
import { useQuery } from '@tanstack/react-query'
import { useCallback, useState, useEffect } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/store/authStore'

import {
    getConditionFields,
    getAvailablePrograms,
    getCessionRules,
    getProgramMappings,
    saveCessionRules,
    saveProgramMappings,
} from '../services/reinsuranceProductService'
import {
    IReinsuranceProduct,
    IWizardStep,
    ICessionRule,
    ICessionProgramMapping,
    ICessionCondition,
    IParameterVariation,
} from '../types'

interface UseCustomMappingWizardProps {
    product: IReinsuranceProduct | null
    isOpen: boolean
    onClose: () => void
    onSaveSuccess: () => void
}

export function useCustomMappingWizard({
    product,
    isOpen,
    onClose,
    onSaveSuccess,
}: UseCustomMappingWizardProps) {
    const { t } = useTranslation()
    const { companycode, regcode } = getSelectedConfig()
    // Wizard step state
    const [currentStep, setCurrentStep] = useState(0)
    const [steps, setSteps] = useState<IWizardStep[]>([
        {
            id: 'cession-setup',
            title: t(
                'reinsurance.reinsuranceProduct.wizard.cessionSetup',
                'Cession Setup'
            ),
            description: t(
                'reinsurance.reinsuranceProduct.wizard.cessionSetupDesc',
                'Define cession eligibility rules'
            ),
            isComplete: false,
            hasErrors: false,
        },
        {
            id: 'program-mapping',
            title: t(
                'reinsurance.reinsuranceProduct.wizard.programMapping',
                'Program Mapping'
            ),
            description: t(
                'reinsurance.reinsuranceProduct.wizard.programMappingDesc',
                'Map programs to cessions'
            ),
            isComplete: false,
            hasErrors: false,
        },
    ])

    // Cession rules state
    const [cessionRules, setCessionRules] = useState<ICessionRule[]>([])

    // Program mappings state
    const [programMappings, setProgramMappings] = useState<
        ICessionProgramMapping[]
    >([])

    // Saving state
    const [isSaving, setIsSaving] = useState(false)
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})

    // Fetch condition fields
    const { data: conditionFields = [] } = useQuery({
        queryKey: ['ri', 'conditionFields', companycode],
        queryFn: () => getConditionFields({ companycode, regcode }),
        staleTime: 5 * 60 * 1000, // 5 minutes
        enabled: isOpen,
    })

    // Fetch available programs
    const { data: availablePrograms = [] } = useQuery({
        queryKey: ['ri', 'programs', product?.lobcode, companycode],
        queryFn: () =>
            getAvailablePrograms({ companycode, regcode }, product?.lobcode),
        staleTime: 30 * 1000,
        enabled: isOpen && !!product,
    })

    // Load existing data when modal opens
    useEffect(() => {
        if (isOpen && product) {
            loadExistingData()
        } else if (!isOpen) {
            // Reset state when modal closes
            resetState()
        }
    }, [isOpen, product])

    const loadExistingData = async () => {
        if (!product) return

        try {
            const context = { companycode, regcode }

            // Load cession rules
            const existingRules = await getCessionRules(
                context,
                product.productid
            )
            if (existingRules.length > 0) {
                setCessionRules(existingRules)

                // Load program mappings
                const existingMappings = await getProgramMappings(
                    context,
                    product.productid
                )
                // Enrich mappings with cession names
                const enrichedMappings = existingMappings.map((mapping) => {
                    const rule = existingRules.find(
                        (r) => r.id === mapping.cessionId
                    )
                    return {
                        ...mapping,
                        cessionName: rule?.name || '',
                        ruleCount: rule?.conditions.length || 0,
                    }
                })
                setProgramMappings(enrichedMappings)
            } else {
                // Initialize with one empty cession
                addCession()
            }
        } catch (error) {
            console.error('Failed to load existing data:', error)
            // Initialize with one empty cession
            addCession()
        }
    }

    const resetState = () => {
        setCurrentStep(0)
        setSteps((prev) =>
            prev.map((s) => ({ ...s, isComplete: false, hasErrors: false }))
        )
        setCessionRules([])
        setProgramMappings([])
        setFormErrors({})
    }

    // ========================================================================
    // Cession Management
    // ========================================================================

    const addCession = useCallback(() => {
        const newCession: ICessionRule = {
            id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: `Cession ${cessionRules.length + 1}`,
            conditions: [
                {
                    id: `cond-${Date.now()}`,
                    logic: 'WHERE',
                    field: '',
                    operator: 'equals',
                    value: '',
                    sequence: 0,
                },
            ],
            fromDate: '',
            toDate: '',
            isExpanded: true,
            sequence: cessionRules.length,
        }

        setCessionRules((prev) => [...prev, newCession])
    }, [cessionRules.length])

    const updateCession = useCallback(
        (cessionId: string, updates: Partial<ICessionRule>) => {
            setCessionRules((prev) =>
                prev.map((c) => (c.id === cessionId ? { ...c, ...updates } : c))
            )
        },
        []
    )

    const deleteCession = useCallback((cessionId: string) => {
        setCessionRules((prev) => prev.filter((c) => c.id !== cessionId))
        // Also remove from program mappings
        setProgramMappings((prev) =>
            prev.filter((m) => m.cessionId !== cessionId)
        )
    }, [])

    const toggleCessionExpanded = useCallback((cessionId: string) => {
        setCessionRules((prev) =>
            prev.map((c) =>
                c.id === cessionId ? { ...c, isExpanded: !c.isExpanded } : c
            )
        )
    }, [])

    // ========================================================================
    // Condition Management
    // ========================================================================

    const addCondition = useCallback((cessionId: string) => {
        setCessionRules((prev) =>
            prev.map((c) => {
                if (c.id !== cessionId) return c

                const newCondition: ICessionCondition = {
                    id: `cond-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    logic: 'AND',
                    field: '',
                    operator: 'equals',
                    value: '',
                    sequence: c.conditions.length,
                }

                return { ...c, conditions: [...c.conditions, newCondition] }
            })
        )
    }, [])

    const updateCondition = useCallback(
        (
            cessionId: string,
            conditionId: string,
            updates: Partial<ICessionCondition>
        ) => {
            setCessionRules((prev) =>
                prev.map((c) => {
                    if (c.id !== cessionId) return c

                    return {
                        ...c,
                        conditions: c.conditions.map((cond) =>
                            cond.id === conditionId
                                ? { ...cond, ...updates }
                                : cond
                        ),
                    }
                })
            )
        },
        []
    )

    const deleteCondition = useCallback(
        (cessionId: string, conditionId: string) => {
            setCessionRules((prev) =>
                prev.map((c) => {
                    if (c.id !== cessionId) return c

                    const updatedConditions = c.conditions.filter(
                        (cond) => cond.id !== conditionId
                    )

                    // Update first condition to WHERE if it was removed
                    if (
                        updatedConditions.length > 0 &&
                        updatedConditions[0].logic !== 'WHERE'
                    ) {
                        updatedConditions[0] = {
                            ...updatedConditions[0],
                            logic: 'WHERE',
                        }
                    }

                    return { ...c, conditions: updatedConditions }
                })
            )
        },
        []
    )

    // ========================================================================
    // Program Mapping Management
    // ========================================================================

    const initializeProgramMappings = useCallback(() => {
        // Create program mapping entries for each cession
        const newMappings: ICessionProgramMapping[] = cessionRules.map(
            (cession) => {
                // Check if mapping already exists
                const existing = programMappings.find(
                    (m) => m.cessionId === cession.id
                )
                if (existing) return existing

                return {
                    cessionId: cession.id,
                    cessionName: cession.name,
                    ruleCount: cession.conditions.length,
                    hasVariation: false,
                    programId: undefined,
                    programCode: undefined,
                    fromDate: cession.fromDate,
                    toDate: cession.toDate,
                    variations: [],
                }
            }
        )

        setProgramMappings(newMappings)
    }, [cessionRules, programMappings])

    const updateProgramMapping = useCallback(
        (cessionId: string, updates: Partial<ICessionProgramMapping>) => {
            setProgramMappings((prev) =>
                prev.map((m) =>
                    m.cessionId === cessionId ? { ...m, ...updates } : m
                )
            )
        },
        []
    )

    const toggleVariation = useCallback(
        (cessionId: string, hasVariation: boolean) => {
            setProgramMappings((prev) =>
                prev.map((m) => {
                    if (m.cessionId !== cessionId) return m

                    if (hasVariation) {
                        // Switch to variations mode
                        return {
                            ...m,
                            hasVariation: true,
                            programId: undefined,
                            programCode: undefined,
                            variations: m.variations?.length
                                ? m.variations
                                : [
                                      {
                                          id: `var-${Date.now()}`,
                                          parameterValue: '',
                                          programId: '',
                                          programCode: '',
                                          fromDate: m.fromDate || '',
                                          toDate: m.toDate || '',
                                      },
                                  ],
                        }
                    } else {
                        // Switch to single program mode
                        return {
                            ...m,
                            hasVariation: false,
                            parameterType: undefined,
                            variations: [],
                        }
                    }
                })
            )
        },
        []
    )

    const addVariation = useCallback((cessionId: string) => {
        setProgramMappings((prev) =>
            prev.map((m) => {
                if (m.cessionId !== cessionId) return m

                const newVariation: IParameterVariation = {
                    id: `var-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    parameterValue: '',
                    programId: '',
                    programCode: '',
                    fromDate: m.fromDate || '',
                    toDate: m.toDate || '',
                }

                return {
                    ...m,
                    variations: [...(m.variations || []), newVariation],
                }
            })
        )
    }, [])

    const updateVariation = useCallback(
        (
            cessionId: string,
            variationId: string,
            updates: Partial<IParameterVariation>
        ) => {
            setProgramMappings((prev) =>
                prev.map((m) => {
                    if (m.cessionId !== cessionId) return m

                    return {
                        ...m,
                        variations: m.variations?.map((v) =>
                            v.id === variationId ? { ...v, ...updates } : v
                        ),
                    }
                })
            )
        },
        []
    )

    const deleteVariation = useCallback(
        (cessionId: string, variationId: string) => {
            setProgramMappings((prev) =>
                prev.map((m) => {
                    if (m.cessionId !== cessionId) return m

                    return {
                        ...m,
                        variations: m.variations?.filter(
                            (v) => v.id !== variationId
                        ),
                    }
                })
            )
        },
        []
    )

    // ========================================================================
    // Navigation
    // ========================================================================

    const validateStep = useCallback(
        (stepIndex: number): Record<string, string> => {
            const errors: Record<string, string> = {}

            if (stepIndex === 0) {
                // Validate cession rules
                if (cessionRules.length === 0) {
                    errors.cessions = t(
                        'reinsurance.validation.atLeastOneCession',
                        'At least one cession is required'
                    )
                } else {
                    cessionRules.forEach((cession, idx) => {
                        if (!cession.name.trim()) {
                            errors[`cession_${idx}_name`] = t(
                                'common.required',
                                'Required'
                            )
                        }
                        if (cession.conditions.length === 0) {
                            errors[`cession_${idx}_conditions`] = t(
                                'reinsurance.validation.atLeastOneCondition',
                                'At least one condition is required'
                            )
                        } else {
                            cession.conditions.forEach((cond, condIdx) => {
                                if (!cond.field) {
                                    errors[
                                        `cession_${idx}_cond_${condIdx}_field`
                                    ] = t('common.required', 'Required')
                                }
                            })
                        }
                    })
                }
            } else if (stepIndex === 1) {
                // Validate program mappings
                programMappings.forEach((mapping, idx) => {
                    if (mapping.hasVariation) {
                        if (!mapping.parameterType) {
                            errors[`mapping_${idx}_parameterType`] = t(
                                'common.required',
                                'Required'
                            )
                        }
                        if (!mapping.variations?.length) {
                            errors[`mapping_${idx}_variations`] = t(
                                'reinsurance.validation.atLeastOneVariation',
                                'At least one variation is required'
                            )
                        }
                    } else {
                        if (!mapping.programId) {
                            errors[`mapping_${idx}_program`] = t(
                                'common.required',
                                'Required'
                            )
                        }
                    }
                })
            }

            return errors
        },
        [cessionRules, programMappings, t]
    )

    const handleNext = useCallback(() => {
        const errors = validateStep(currentStep)

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors)
            setSteps((prev) =>
                prev.map((step, idx) =>
                    idx === currentStep ? { ...step, hasErrors: true } : step
                )
            )
            return
        }

        setFormErrors({})
        setSteps((prev) =>
            prev.map((step, idx) =>
                idx === currentStep
                    ? { ...step, isComplete: true, hasErrors: false }
                    : step
            )
        )

        // Initialize program mappings when moving to step 2
        if (currentStep === 0) {
            initializeProgramMappings()
        }

        setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1))
    }, [currentStep, steps.length, validateStep, initializeProgramMappings])

    const handleBack = useCallback(() => {
        setCurrentStep((prev) => Math.max(prev - 1, 0))
    }, [])

    const handleStepClick = useCallback(
        (stepIndex: number) => {
            if (stepIndex < currentStep || steps[stepIndex].isComplete) {
                setCurrentStep(stepIndex)
            }
        },
        [currentStep, steps]
    )

    // ========================================================================
    // Save Operations
    // ========================================================================

    const handleSaveWithoutMapping = useCallback(async () => {
        if (!product) return

        const errors = validateStep(0)
        if (Object.keys(errors).length > 0) {
            setFormErrors(errors)
            return
        }

        setIsSaving(true)
        try {
            const success = await saveCessionRules(
                { companycode, regcode },
                {
                    productid: product.productid,
                    cessionRules: cessionRules.map((rule) => ({
                        id: rule.id.startsWith('temp-') ? undefined : rule.id,
                        cessionname: rule.name,
                        conditions: rule.conditions,
                        fromeffectivedate: rule.fromDate,
                        toeffectivedate: rule.toDate,
                        sequence: rule.sequence,
                    })),
                    companycode,
                    regcode,
                }
            )

            if (success) {
                onSaveSuccess()
            } else {
                setFormErrors({
                    general: t('common.error.save', 'Failed to save'),
                })
            }
        } catch (error) {
            console.error('Failed to save cession rules:', error)
            setFormErrors({ general: t('common.error.save', 'Failed to save') })
        } finally {
            setIsSaving(false)
        }
    }, [
        product,
        cessionRules,
        companycode,
        regcode,
        validateStep,
        onSaveSuccess,
        t,
    ])

    const handleSaveComplete = useCallback(async () => {
        if (!product) return

        // Validate both steps
        const step0Errors = validateStep(0)
        const step1Errors = validateStep(1)
        const allErrors = { ...step0Errors, ...step1Errors }

        if (Object.keys(allErrors).length > 0) {
            setFormErrors(allErrors)
            // Navigate to first step with errors
            if (Object.keys(step0Errors).length > 0) {
                setCurrentStep(0)
            }
            return
        }

        setIsSaving(true)
        try {
            // Save cession rules first
            const cessionSuccess = await saveCessionRules(
                { companycode, regcode },
                {
                    productid: product.productid,
                    cessionRules: cessionRules.map((rule) => ({
                        id: rule.id.startsWith('temp-') ? undefined : rule.id,
                        cessionname: rule.name,
                        conditions: rule.conditions,
                        fromeffectivedate: rule.fromDate,
                        toeffectivedate: rule.toDate,
                        sequence: rule.sequence,
                    })),
                    companycode,
                    regcode,
                }
            )

            if (!cessionSuccess) {
                setFormErrors({
                    general: t(
                        'common.error.save',
                        'Failed to save cession rules'
                    ),
                })
                return
            }

            // Save program mappings
            const mappingSuccess = await saveProgramMappings(
                { companycode, regcode },
                {
                    productid: product.productid,
                    programMappings: programMappings.map((mapping) => ({
                        cessionRuleId: mapping.cessionId,
                        hasVariation: mapping.hasVariation,
                        parameterType: mapping.parameterType,
                        programId: mapping.hasVariation
                            ? undefined
                            : mapping.programId,
                        fromDate: mapping.hasVariation
                            ? undefined
                            : mapping.fromDate,
                        toDate: mapping.hasVariation
                            ? undefined
                            : mapping.toDate,
                        variations: mapping.hasVariation
                            ? mapping.variations?.map((v) => ({
                                  parameterValue: v.parameterValue,
                                  programId: v.programId,
                                  fromDate: v.fromDate,
                                  toDate: v.toDate,
                              }))
                            : undefined,
                    })),
                    companycode,
                    regcode,
                }
            )

            if (mappingSuccess) {
                onSaveSuccess()
            } else {
                setFormErrors({
                    general: t(
                        'common.error.save',
                        'Failed to save program mappings'
                    ),
                })
            }
        } catch (error) {
            console.error('Failed to save:', error)
            setFormErrors({ general: t('common.error.save', 'Failed to save') })
        } finally {
            setIsSaving(false)
        }
    }, [
        product,
        cessionRules,
        programMappings,
        companycode,
        regcode,
        validateStep,
        onSaveSuccess,
        t,
    ])

    return {
        // Product
        product,

        // Wizard state
        currentStep,
        steps,
        handleNext,
        handleBack,
        handleStepClick,

        // Cession rules
        cessionRules,
        addCession,
        updateCession,
        deleteCession,
        toggleCessionExpanded,

        // Conditions
        conditionFields,
        addCondition,
        updateCondition,
        deleteCondition,

        // Program mappings
        programMappings,
        availablePrograms,
        updateProgramMapping,
        toggleVariation,
        addVariation,
        updateVariation,
        deleteVariation,

        // Save
        isSaving,
        formErrors,
        handleSaveWithoutMapping,
        handleSaveComplete,

        // Close
        onClose,
    }
}
