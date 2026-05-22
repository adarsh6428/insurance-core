/**
 * useProductTestingV1 Hook
 * Wizard step navigation + form state + validate & calculate.
 *
 * Relies on ProductConfigContext (via ProductConfigProvider wrapper) for:
 * - Config loading (loadConfig)
 * - Field helpers (getAllSections, getSectionFields, checkFieldVisibility, etc.)
 * - Default value computation (getDefaultValues)
 *
 * DynamicSectionRenderer handles all cascade logic (formula recalc, visibility
 * reset, value dependency reset, datasource auto-select, DOB→Age) internally.
 */

import { useCallback, useMemo, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuthStore, getApiBaseUrl } from '@/store/authStore'
import type { SelectedConfig } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { ProductKeyword } from '@/services/productConfig/types'
import type { RepeaterRecord } from '@/components/shared/DynamicSectionRenderer'
import { API_ENDPOINTS } from '@/constants/api'
import {
    getSecureSessionItem,
    SECURE_STORAGE_KEYS,
} from '@/utils/secureStorage'
import { storage } from '@/hooks/useStorage'
import {
    validateAndCalculate,
    type ValidateAndCalculateResponse,
} from '../services/testingService'
import {
    convertToTypedValue,
    buildKeywordMap,
} from '@/services/quoteCalculationService'

/**
 * Get effective config by merging auth store selectedConfig with sessionStorage fallback.
 * UW flows may not set productid in the auth store, but sessionStorage has it.
 */
function getEffectiveConfig(selectedConfig: SelectedConfig): SelectedConfig {
    const sessionConfig =
        storage.getData<Partial<SelectedConfig>>('selectedConfig')
    return {
        ...selectedConfig,
        productid: selectedConfig.productid || sessionConfig?.productid || null,
        productname:
            selectedConfig.productname || sessionConfig?.productname || null,
        lob: selectedConfig.lob || sessionConfig?.lob || null,
        sublob: selectedConfig.sublob || sessionConfig?.sublob || null,
        transactioncode:
            selectedConfig.transactioncode ||
            sessionConfig?.transactioncode ||
            null,
        calcstep: selectedConfig.calcstep || sessionConfig?.calcstep || null,
    }
}

// ============================================================================
// Types
// ============================================================================

export type TestingFormData = Record<string, unknown> & {
    repeaters: Record<string, RepeaterRecord[]>
}

export type { RepeaterRecord }

// ============================================================================
// Helpers
// ============================================================================

/**
 * Check if a default value string is a server-side expression
 */
function isExpression(value: string): boolean {
    if (!value) return false
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return false
    if (/^-?\d+(\.\d+)?$/.test(value)) return false
    if (/^(TODAY|DATE)\s*\(/i.test(value)) return false
    if (/^@\w+|[+\-*/()]/.test(value)) return true
    return false
}

// ============================================================================
// Constants
// ============================================================================

export const WIZARD_STEPS = [
    { id: 1, name: 'Input Form', key: 'form' },
    { id: 2, name: 'Review & Calculate', key: 'review' },
    { id: 3, name: 'Results', key: 'results' },
] as const

export type WizardStepKey = (typeof WIZARD_STEPS)[number]['key']

// ============================================================================
// Hook
// ============================================================================

export function useProductTesting() {
    const { selectedConfig: rawSelectedConfig } = useAuthStore()
    const selectedConfig = useMemo(
        () => getEffectiveConfig(rawSelectedConfig),
        [rawSelectedConfig]
    )
    const { showToast } = useUIStore()
    const { t } = useTranslation()

    // ProductConfigContext — all field helpers and config
    const {
        config,
        loading: configLoading,
        error: configError,
        loadConfig,
        getAllSections,
        checkFieldVisibility,
        getDefaultValues,
    } = useProductConfig()

    // Wizard step state
    const [currentStep, setCurrentStep] = useState(1)

    // RHF form state
    const form = useForm<TestingFormData>({
        defaultValues: { repeaters: {} } as TestingFormData,
    })

    // Trigger re-render when form values change via subscription
    const [formRevision, setFormRevision] = useState(0)
    useEffect(() => {
        const subscription = form.watch(() => {
            setFormRevision((r) => r + 1)
        })
        return () => subscription.unsubscribe()
    }, [form])

    // Read form values on each revision
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const formData = useMemo(
        () => form.getValues() as TestingFormData,
        [formRevision]
    )

    // Backward-compat views derived from formData
    const inputValues = useMemo(() => {
        if (!formData || typeof formData !== 'object') return {}
        const result: Record<string, unknown> = {}
        for (const [key, val] of Object.entries(formData)) {
            if (key === 'repeaters') continue
            result[key] = val
        }
        return result
    }, [formData])

    const repeaterData = useMemo(
        () => (formData?.repeaters as Record<string, RepeaterRecord[]>) ?? {},
        [formData]
    )

    const [isCalculating, setIsCalculating] = useState(false)
    const [calcRequestJson, setCalcRequestJson] = useState<string>('')
    const [calcResponseJson, setCalcResponseJson] = useState<string>('')
    const [calcCurlCommand, setCalcCurlCommand] = useState<string>('')
    const [calcResponse, setCalcResponse] =
        useState<ValidateAndCalculateResponse | null>(null)

    // Error fields for validation highlighting
    const [errorFields, setErrorFields] = useState<Set<string>>(new Set())

    // DOM ref for step container — enables DOM-scoped validation
    const stepContainerRef = useRef<HTMLDivElement>(null)

    // ─── Load config via ProductConfigProvider when selectedConfig changes
    const configLoadedRef = useRef(false)
    useEffect(() => {
        if (configLoadedRef.current) return
        configLoadedRef.current = true
        loadConfig(
            Number(selectedConfig.productid),
            selectedConfig.lob || '',
            selectedConfig.sublob || '',
            selectedConfig.productname || '',
            selectedConfig.transactioncode || 'ISSU',
            selectedConfig.calcstep || 'NBQUOTE'
        )
    }, [selectedConfig, loadConfig])

    // ─── Build formData as strings for dependency checks and validation
    const formDataAsStrings = useMemo((): Record<string, string> => {
        const result: Record<string, string> = {}
        for (const [key, val] of Object.entries(formData)) {
            if (key === 'repeaters') continue
            result[key] = val !== undefined && val !== null ? String(val) : ''
        }
        return result
    }, [formData])

    // ─── Identify repeater keywords and child fields from config
    const repeaterKeywords = useMemo((): Set<string> => {
        if (!config) return new Set()
        return new Set(
            config.keywords
                .filter((k) => k.keywordtype === 'Repeater')
                .map((k) => k.keyword)
        )
    }, [config])

    const childFieldsByRepeater = useMemo((): Record<
        string,
        ProductKeyword[]
    > => {
        if (!config) return {}
        const result: Record<string, ProductKeyword[]> = {}
        for (const kw of config.keywords) {
            if (
                kw.parentkeyword &&
                repeaterKeywords.has(kw.parentkeyword) &&
                kw.keywordtype !== 'Repeater'
            ) {
                if (!result[kw.parentkeyword]) result[kw.parentkeyword] = []
                result[kw.parentkeyword].push(kw)
            }
        }
        for (const key of Object.keys(result)) {
            result[key].sort(
                (a, b) => (a.keysequence || 0) - (b.keysequence || 0)
            )
        }
        return result
    }, [config, repeaterKeywords])

    const childKeywords = useMemo((): Set<string> => {
        const set = new Set<string>()
        for (const children of Object.values(childFieldsByRepeater)) {
            for (const child of children) {
                set.add(child.keyword)
            }
        }
        return set
    }, [childFieldsByRepeater])

    // Disabled fields
    const disabledFields = useMemo((): Set<string> => {
        if (!config) return new Set()
        return new Set(
            config.keywords
                .filter(
                    (k) =>
                        k.defaultuibehavior?.toUpperCase() === 'DISABLE' ||
                        k.defaultuibehavior?.toUpperCase() === 'DISABLED'
                )
                .map((k) => k.keyword)
        )
    }, [config])

    // ─── Apply defaults + initial repeaters when config loads
    const formInitializedRef = useRef(false)
    useEffect(() => {
        if (!config || formInitializedRef.current) return
        formInitializedRef.current = true

        // Compute defaults using ProductConfigContext's accumulator
        const defaults = getDefaultValues()

        // Filter out server-side expressions
        const cleanDefaults: Record<string, string> = {}
        for (const [kw, val] of Object.entries(defaults)) {
            if (!isExpression(val)) {
                cleanDefaults[kw] = val
            }
        }

        // Auto-create first record for each repeater
        const initialRepeaters: Record<string, RepeaterRecord[]> = {}
        const repeaters = config.keywords.filter(
            (k) => k.keywordtype === 'Repeater'
        )
        for (const rep of repeaters) {
            const record: RepeaterRecord = {
                id: Date.now().toString() + '_' + rep.keyword,
            }
            const children = config.keywords.filter(
                (k) =>
                    k.parentkeyword === rep.keyword &&
                    k.keywordtype !== 'Repeater'
            )
            for (const child of children) {
                if (child.defaultvalue && !isExpression(child.defaultvalue)) {
                    record[child.keyword] = child.defaultvalue
                } else {
                    const childOpts = config.keywordValues[child.keyword] || []
                    const defaultKv = childOpts.find((kv) => kv.defaultselected)
                    if (defaultKv) {
                        record[child.keyword] = defaultKv.keywordvalue
                    }
                }
            }
            initialRepeaters[rep.keyword] = [record]
        }

        form.reset({
            ...cleanDefaults,
            repeaters: initialRepeaters,
        } as TestingFormData)
    }, [config, form, getDefaultValues])

    // ─── Simplified onChange handler
    // DynamicSectionRenderer handles all cascades via stableOnChange
    const handleFieldChange = useCallback(
        (keyword: string, value: string) => {
            form.setValue(keyword as never, value as never)

            // Invalidate calculation results on any field edit
            if (calcResponse !== null) {
                setCalcResponse(null)
                setCalcRequestJson('')
                setCalcResponseJson('')
            }

            // Clear error for this field
            setErrorFields((prev) => {
                if (prev.size === 0) return prev
                const next = new Set(prev)
                next.delete(keyword)
                return next.size !== prev.size ? next : prev
            })
        },
        [form, calcResponse]
    )

    // ─── Repeater change handler (for DynamicSectionRenderer)
    const handleRepeaterChange = useCallback(
        (repeaterKeyword: string, records: RepeaterRecord[]) => {
            const currentRepeaters =
                (form.getValues() as TestingFormData).repeaters || {}
            form.setValue(
                'repeaters' as never,
                {
                    ...currentRepeaters,
                    [repeaterKeyword]: records,
                } as never
            )

            // Invalidate calculation results
            if (calcResponse !== null) {
                setCalcResponse(null)
                setCalcRequestJson('')
                setCalcResponseJson('')
            }
        },
        [form, calcResponse]
    )

    // ─── Check field visibility using ProductConfigContext
    const isFieldVisible = useCallback(
        (keyword: string): boolean => {
            return checkFieldVisibility(keyword, formDataAsStrings)
        },
        [checkFieldVisibility, formDataAsStrings]
    )

    // ─── Group keywords by section
    const keywordsBySection = useCallback((): Record<
        string,
        ProductKeyword[]
    > => {
        if (!config) return {}
        const grouped: Record<string, ProductKeyword[]> = {}
        for (const kw of config.keywords) {
            const section = kw.keywordsection || 'General'
            if (!grouped[section]) grouped[section] = []
            grouped[section].push(kw)
        }
        for (const section of Object.keys(grouped)) {
            grouped[section].sort(
                (a, b) => (a.keysequence || 0) - (b.keysequence || 0)
            )
        }
        return grouped
    }, [config])

    // ─── Get all section names (for DynamicSectionRenderer)
    const allSections = useMemo(() => getAllSections(), [getAllSections])

    // ─── Get filled field count for review summary
    const getFilledFieldCount = useCallback((): {
        filled: number
        total: number
    } => {
        if (!config) return { filled: 0, total: 0 }
        const visibleKeywords = config.keywords.filter((kw) =>
            isFieldVisible(kw.keyword)
        )
        const total = visibleKeywords.length
        const filled = visibleKeywords.filter((kw) => {
            const v = inputValues[kw.keyword]
            return v !== undefined && v !== null && String(v).trim() !== ''
        }).length
        return { filled, total }
    }, [config, inputValues, isFieldVisible])

    // ─── Get mandatory field validation errors (regular + repeater child fields)
    const getMandatoryErrors = useCallback((): string[] => {
        if (!config) return []
        const errors: string[] = []
        const errFieldSet = new Set<string>()

        for (const kw of config.keywords) {
            if (!kw.ismandatory) continue
            if (kw.defaultuibehavior?.toUpperCase() === 'HIDE') {
                // HIDE-default fields: skip validation unless a dependency made them visible
                const fieldDeps =
                    (config.fieldDependencies?.length ?? 0) > 0
                        ? config.fieldDependencies.filter(
                              (d) => d.actionedkeyword === kw.keyword
                          )
                        : (config.dependencies?.filter(
                              (d) =>
                                  d.actionedkeyword === kw.keyword &&
                                  !d.actionedkeywordvalue
                          ) ?? [])
                if (fieldDeps.length === 0 || !isFieldVisible(kw.keyword))
                    continue
            }
            if (!isFieldVisible(kw.keyword)) continue
            if (repeaterKeywords.has(kw.keyword)) continue
            if (childKeywords.has(kw.keyword)) continue

            const val = inputValues[kw.keyword]
            if (
                val === undefined ||
                val === null ||
                String(val).trim() === ''
            ) {
                errors.push(kw.keywordcaption || kw.keyword)
                errFieldSet.add(kw.keyword)
            }
        }

        // Validate repeater child fields
        for (const [repeaterKeyword, children] of Object.entries(
            childFieldsByRepeater
        )) {
            const repeaterKw = config.keywords.find(
                (k) => k.keyword === repeaterKeyword
            )
            if (repeaterKw?.defaultuibehavior?.toUpperCase() === 'HIDE')
                continue
            if (!isFieldVisible(repeaterKeyword)) continue

            const records = repeaterData[repeaterKeyword] || []
            const mandatoryChildren = children.filter((child) => {
                if (!child.ismandatory) return false
                if (child.defaultuibehavior?.toUpperCase() === 'HIDE')
                    return false
                const io = child.inputoroutput?.toUpperCase()
                if (io === 'O' || io === 'OUTPUT' || io === 'SYSTEM')
                    return false
                return true
            })

            for (let i = 0; i < records.length; i++) {
                const record = records[i]
                for (const child of mandatoryChildren) {
                    const val = record[child.keyword]
                    if (
                        val === undefined ||
                        val === null ||
                        String(val).trim() === ''
                    ) {
                        const label = child.keywordcaption || child.keyword
                        const repeaterLabel =
                            repeaterKw?.keywordcaption || repeaterKeyword
                        errors.push(`${repeaterLabel} #${i + 1} → ${label}`)
                        errFieldSet.add(child.keyword)
                    }
                }
            }
        }

        // NOTE: Do NOT call setErrorFields here — this runs on every render via useMemo.
        // Error highlighting is only set during explicit validation (validateStep).
        return errors
    }, [
        config,
        inputValues,
        repeaterData,
        isFieldVisible,
        repeaterKeywords,
        childKeywords,
        childFieldsByRepeater,
    ])

    // ─── Validation

    const validateField = useCallback(
        (
            fieldConfig: ProductKeyword,
            formValues: Record<string, string>,
            errors: Set<string>
        ) => {
            if (fieldConfig.parentkeyword) return
            if (fieldConfig.defaultuibehavior?.toUpperCase() === 'HIDE') {
                // HIDE-default fields: skip validation unless a dependency made them visible
                const fieldDeps =
                    (config?.fieldDependencies?.length ?? 0) > 0
                        ? config!.fieldDependencies.filter(
                              (d) => d.actionedkeyword === fieldConfig.keyword
                          )
                        : (config?.dependencies?.filter(
                              (d) =>
                                  d.actionedkeyword === fieldConfig.keyword &&
                                  !d.actionedkeywordvalue
                          ) ?? [])
                if (
                    fieldDeps.length === 0 ||
                    !isFieldVisible(fieldConfig.keyword)
                )
                    return
            }
            if (!isFieldVisible(fieldConfig.keyword)) return

            const keyword = fieldConfig.keyword

            // Repeater validation — validate children even if repeater itself is not mandatory
            if (fieldConfig.keywordtype === 'Repeater') {
                const records = repeaterData[keyword] || []
                if (records.length === 0) {
                    if (fieldConfig.ismandatory) {
                        errors.add(keyword)
                    }
                    return
                }
                const cFields = childFieldsByRepeater[keyword] || []
                for (let i = 0; i < records.length; i++) {
                    for (const child of cFields) {
                        if (!child.ismandatory) continue
                        if (child.defaultuibehavior?.toUpperCase() === 'HIDE')
                            continue
                        if (!isFieldVisible(child.keyword)) continue
                        const val = records[i][child.keyword]
                        if (!val || String(val).trim() === '') {
                            errors.add(`${keyword}.${i}.${child.keyword}`)
                        }
                    }
                }
                return
            }

            // Non-repeater: skip if not mandatory
            if (!fieldConfig.ismandatory) return

            // Standard mandatory check
            const val = formValues[keyword]
            if (val === null || val === undefined) {
                errors.add(keyword)
                return
            }
            const strValue = String(val).trim()
            if (
                strValue === '' ||
                strValue === 'undefined' ||
                strValue === 'null'
            ) {
                errors.add(keyword)
            }
        },
        [isFieldVisible, repeaterData, childFieldsByRepeater]
    )

    const validateCurrentStep = useCallback(
        (allFields = false): Set<string> => {
            const errors = new Set<string>()
            const formValues = formDataAsStrings

            if (allFields) {
                if (config?.keywords) {
                    for (const kw of config.keywords) {
                        validateField(kw, formValues, errors)
                    }
                }
                return errors
            }

            // DOM-scoped validation
            if (!stepContainerRef.current) return errors

            const fieldElements =
                stepContainerRef.current.querySelectorAll('[data-keyword]')

            const repeaterKws = new Set(
                config?.keywords
                    .filter((k) => k.keywordtype === 'Repeater')
                    .map((k) => k.keyword) ?? []
            )

            fieldElements.forEach((el) => {
                const keyword = el.getAttribute('data-keyword')
                if (!keyword) return

                const htmlEl = el as HTMLElement
                if (
                    htmlEl.offsetParent === null &&
                    htmlEl.style.position !== 'fixed'
                )
                    return

                // Skip fields nested inside a repeater container
                if (!repeaterKws.has(keyword)) {
                    let ancestor = htmlEl.parentElement
                    while (ancestor && ancestor !== stepContainerRef.current) {
                        const ancestorKw =
                            ancestor.getAttribute?.('data-keyword')
                        if (ancestorKw && repeaterKws.has(ancestorKw)) return
                        ancestor = ancestor.parentElement
                    }
                }

                const fieldConfig = config?.keywords.find(
                    (k) => k.keyword === keyword
                )

                if (fieldConfig) {
                    if (!isFieldVisible(keyword)) return

                    // Repeaters: always validate (children may be mandatory even if repeater isn't)
                    if (fieldConfig.keywordtype === 'Repeater') {
                        validateField(fieldConfig, formValues, errors)
                        return
                    }

                    if (!fieldConfig.ismandatory) return

                    if (fieldConfig.keywordtype === 'List') {
                        validateField(fieldConfig, formValues, errors)
                        return
                    }

                    const inputs = el.querySelectorAll(
                        'input, select, textarea'
                    )
                    let domValue: string | undefined
                    for (const input of inputs) {
                        const inputParent = input.closest('[data-keyword]')
                        if (inputParent === el) {
                            domValue = (input as HTMLInputElement).value
                            break
                        }
                    }
                    const value =
                        domValue !== undefined && domValue !== ''
                            ? domValue
                            : formValues[keyword]

                    if (value === null || value === undefined) {
                        errors.add(keyword)
                        return
                    }
                    const strValue = String(value).trim()
                    if (
                        strValue === '' ||
                        strValue === 'undefined' ||
                        strValue === 'null'
                    ) {
                        errors.add(keyword)
                    }
                } else {
                    const isMandatory =
                        el.getAttribute('data-mandatory') === 'true'
                    if (!isMandatory) return
                    const inputs = el.querySelectorAll(
                        'input, select, textarea'
                    )
                    let domValue = ''
                    for (const input of inputs) {
                        domValue = (input as HTMLInputElement).value
                        break
                    }
                    if (!domValue || domValue.trim() === '') {
                        errors.add(keyword)
                    }
                }
            })

            return errors
        },
        [config, formDataAsStrings, validateField, isFieldVisible]
    )

    const scrollToError = useCallback((errorKeyword: string) => {
        const container = stepContainerRef.current
        if (!container) return
        let el = container.querySelector(`[data-keyword="${errorKeyword}"]`)
        if (!el && errorKeyword.includes('.')) {
            const baseKw = errorKeyword.split('.').pop()!
            el = container.querySelector(`[data-keyword="${baseKw}"]`)
        }
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, [])

    const validateStep = useCallback(
        (step: number): { valid: boolean; message?: string } => {
            if (step === 1) {
                const errors = validateCurrentStep()
                if (errors.size > 0) {
                    setErrorFields(errors)
                    scrollToError(Array.from(errors)[0])

                    const seen = new Set<string>()
                    const labels: string[] = []
                    for (const kw of errors) {
                        const baseKw = kw.includes('.')
                            ? kw.split('.').pop()!
                            : kw
                        if (seen.has(baseKw)) continue
                        seen.add(baseKw)
                        labels.push(
                            config?.keywords?.find((k) => k.keyword === baseKw)
                                ?.keywordcaption || baseKw
                        )
                    }

                    return {
                        valid: false,
                        message: t(
                            'config.testing.mandatoryFieldsRequired',
                            'Please fill mandatory fields: {{fields}}',
                            {
                                fields:
                                    labels.slice(0, 5).join(', ') +
                                    (labels.length > 5
                                        ? ` (+${labels.length - 5} more)`
                                        : ''),
                            }
                        ),
                    }
                }
                setErrorFields(new Set())
            }
            return { valid: true }
        },
        [validateCurrentStep, scrollToError, config, t]
    )

    // ─── Wizard navigation
    const goToStep = useCallback((step: number) => {
        if (step >= 1 && step <= WIZARD_STEPS.length) {
            setCurrentStep(step)
        }
    }, [])

    const nextStep = useCallback(() => {
        const validation = validateStep(currentStep)
        if (!validation.valid) {
            showToast(
                validation.message ||
                    t(
                        'config.testing.pleaseCompleteStep',
                        'Please complete this step'
                    ),
                'error'
            )
            return
        }
        if (currentStep < WIZARD_STEPS.length) {
            setCurrentStep(currentStep + 1)
        }
    }, [currentStep, validateStep, showToast])

    const prevStep = useCallback(() => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1)
        }
    }, [currentStep])

    // ─── Validate and Calculate
    const handleValidateAndCalculate = useCallback(async () => {
        setIsCalculating(true)
        setCalcResponse(null)

        const allValues = form.getValues() as TestingFormData
        const { repeaters: currentRepeaters, ...fieldValues } = allValues

        // Build string map of all values for visibility checks
        const currentStrings = Object.entries(fieldValues).reduce(
            (acc, [k, v]) => {
                acc[k] = v !== undefined && v !== null ? String(v) : ''
                return acc
            },
            {} as Record<string, string>
        )

        // Build keyword map for type conversion
        const keywordMap = config
            ? buildKeywordMap(config.keywords)
            : new Map<string, ProductKeyword>()

        // Filter out hidden regular fields and convert values to proper types
        const visibleFieldValues: Record<string, unknown> = {}
        for (const [key, value] of Object.entries(fieldValues)) {
            if (checkFieldVisibility(key, currentStrings)) {
                visibleFieldValues[key] = convertToTypedValue(
                    value,
                    keywordMap.get(key)
                )
            }
        }

        // Flatten repeater data into the input params for API
        const flatRepeaters: Record<string, unknown> = {}
        for (const [keyword, records] of Object.entries(
            currentRepeaters || {}
        )) {
            if (records.length > 0) {
                flatRepeaters[keyword] = records.map((r) => {
                    const { id: _id, ...fields } = r
                    // Filter hidden child fields and convert to proper types
                    const filtered: Record<string, unknown> = {}
                    for (const [fieldKey, fieldValue] of Object.entries(
                        fields
                    )) {
                        if (checkFieldVisibility(fieldKey, currentStrings)) {
                            filtered[fieldKey] = convertToTypedValue(
                                fieldValue,
                                keywordMap.get(fieldKey)
                            )
                        }
                    }
                    return filtered
                })
            }
        }

        const requestPayload = {
            lob: selectedConfig.lob || '',
            sublob: selectedConfig.sublob || '',
            companycode: selectedConfig.companycode || '',
            productid: selectedConfig.productid
                ? Number(selectedConfig.productid)
                : null,
            inputparams: {
                ...visibleFieldValues,
                ...flatRepeaters,
                PR_ID: selectedConfig.productid
                    ? Number(selectedConfig.productid)
                    : null,
                savequote: 'true',
            },
            appcode: selectedConfig.appcode || 'INSURANCEAPP',
        }

        setCalcRequestJson(JSON.stringify(requestPayload, null, 2))

        // Build cURL command from current auth state
        const baseUrl = getApiBaseUrl()
        const fullUrl = `${baseUrl}/${API_ENDPOINTS.MOTOR.VALIDATE_AND_CALCULATE}`
        const token = getSecureSessionItem<string>(
            SECURE_STORAGE_KEYS.ACCESS_TOKEN
        )
        const authState = useAuthStore.getState()
        const user = authState.user
        const regcode = selectedConfig.regcode || ''
        const appcode = selectedConfig.appcode || 'INSURANCEAPP'
        const escapedBody = JSON.stringify(requestPayload).replace(
            /'/g,
            "'\\''"
        )

        const curlParts = [
            `curl -X POST '${fullUrl}'`,
            `  -H 'Content-Type: application/json'`,
            ...(token ? [`  -H 'Authorization: Bearer ${token}'`] : []),
            ...(token
                ? [`  -H 'APIKey: ${import.meta.env.VITE_API_KEY || ''}'`]
                : []),
            ...(regcode ? [`  -H 'RegCode: ${regcode}'`] : []),
            ...(appcode ? [`  -H 'AppCode: ${appcode}'`] : []),
            ...(user?.id
                ? [`  -H 'id: ${user.id}'`, `  -H 'userid: ${user.id}'`]
                : []),
            ...(user?.role ? [`  -H 'rolecode: ${user.role}'`] : []),
            `  -d '${escapedBody}'`,
        ]
        setCalcCurlCommand(curlParts.join(' \\\n'))

        try {
            const result = await validateAndCalculate(requestPayload)
            setCalcResponse(result)
            setCalcResponseJson(JSON.stringify(result, null, 2))

            if (result.statusCode === 200) {
                showToast(
                    t(
                        'config.testing.calcSuccessToast',
                        'Validation and calculation completed successfully'
                    ),
                    'success'
                )
                setCurrentStep(3)
            } else {
                showToast(
                    t(
                        'config.testing.calcFailedToast',
                        'Validation failed. Check response for details.'
                    ),
                    'error'
                )
            }
        } catch (error) {
            const errMsg =
                error instanceof Error
                    ? error.message
                    : t('config.testing.unknownError', 'Unknown error occurred')
            setCalcResponseJson(JSON.stringify({ error: errMsg }, null, 2))
            showToast(
                t('config.testing.calcError', 'Calculation failed: {{error}}', {
                    error: errMsg,
                }),
                'error'
            )
        } finally {
            setIsCalculating(false)
        }
    }, [selectedConfig, form, showToast, checkFieldVisibility, config])

    // ─── Reset form
    const handleReset = useCallback(() => {
        if (!config) return
        const defaults = getDefaultValues()

        // Filter out server-side expressions
        const cleanDefaults: Record<string, string> = {}
        for (const [kw, val] of Object.entries(defaults)) {
            if (!isExpression(val)) {
                cleanDefaults[kw] = val
            }
        }

        // Re-create initial repeater records
        const initRepeaters: Record<string, RepeaterRecord[]> = {}
        const reps = config.keywords.filter((k) => k.keywordtype === 'Repeater')
        for (const rep of reps) {
            const record: RepeaterRecord = {
                id: Date.now().toString() + '_' + rep.keyword,
            }
            const children = config.keywords.filter(
                (k) =>
                    k.parentkeyword === rep.keyword &&
                    k.keywordtype !== 'Repeater'
            )
            for (const child of children) {
                if (child.defaultvalue && !isExpression(child.defaultvalue)) {
                    record[child.keyword] = child.defaultvalue
                } else {
                    const childOpts = config.keywordValues[child.keyword] || []
                    const defaultKv = childOpts.find((kv) => kv.defaultselected)
                    if (defaultKv) {
                        record[child.keyword] = defaultKv.keywordvalue
                    }
                }
            }
            initRepeaters[rep.keyword] = [record]
        }

        form.reset({
            ...cleanDefaults,
            repeaters: initRepeaters,
        } as TestingFormData)

        setCalcRequestJson('')
        setCalcResponseJson('')
        setCalcResponse(null)
        setErrorFields(new Set())
        setCurrentStep(1)
    }, [config, form, getDefaultValues])

    return {
        // RHF form instance + DOM ref
        form,
        stepContainerRef,

        // Config state (replaces initialDataQuery)
        configLoading,
        configError,
        configReady: !!config,

        // Wizard navigation
        currentStep,
        goToStep,
        nextStep,
        prevStep,
        validateStep,
        totalSteps: WIZARD_STEPS.length,

        // Section info (for DynamicSectionRenderer)
        allSections,

        // Form values + change handlers (for DynamicSectionRenderer)
        formDataAsStrings,
        handleFieldChange,
        handleRepeaterChange,

        // Data for ReviewSummary
        keywordsBySection,
        isFieldVisible,
        getFilledFieldCount,
        getMandatoryErrors,
        inputValues,
        repeaterKeywords,
        childKeywords,
        repeaterData,

        // Form state
        errorFields,
        disabledFields,

        // Calculate
        isCalculating,
        calcRequestJson,
        calcResponseJson,
        calcCurlCommand,
        calcResponse,
        handleValidateAndCalculate,
        handleReset,
    }
}
