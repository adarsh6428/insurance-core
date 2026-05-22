/**
 * Shared hook for premium calculation with consistent error handling
 * - Shows detailed errors in modal
 * - Sets generic error message for inline display
 * - Used by all LOBs (Fire, Health, Engineering, etc.)
 */
import { useState, useCallback, useRef, useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { useUIStore, type MessageModalData } from '@/store'
import { storage } from '@/hooks/useStorage'
import { logger } from '@/utils'
import {
    calculateQuote,
    parsePremiumResponse,
    parseResponseMessages,
    getCalculationValidationErrors,
    getAllCalculationValidationErrors,
    type ParsedPremiumData,
    type QuoteCalculationResponse,
} from '@/services/quoteCalculationService'
export type { ParsedPremiumData }
import { buildFilteredApiParams } from '../utils'
import type { TFunction } from '@/context/LanguageContext'

interface UsePremiumCalculationProps {
    lob?: string
    sublob?: string
    productId?: number
    /** Form data — optional when inside FormProvider (reads from useFormContext) */
    formData?: Record<string, unknown>
    onPremiumCalculated?: (
        data: ParsedPremiumData,
        totalWithTaxes: number
    ) => void
    /** Custom calculate function (e.g., GHI premium adapter). Replaces standard pipeline when set. */
    customCalculate?: () => Promise<ParsedPremiumData>
}

interface UsePremiumCalculationReturn {
    premiumData: ParsedPremiumData | null
    premiumLoading: boolean
    premiumError: string | null
    calculatePremium: () => Promise<void>
    setPremiumData: React.Dispatch<
        React.SetStateAction<ParsedPremiumData | null>
    >
}

/**
 * Handle API response errors - show modal with details, return generic error message
 */
function handleCalculationErrors(
    response: QuoteCalculationResponse,
    showModal: (data: MessageModalData) => void,
    t: TFunction
): string {
    // First check for validation errors in validationresult array
    const calcErrors = getCalculationValidationErrors(response)
    if (calcErrors.length > 0) {
        // Show all validation errors in modal
        showModal({
            type: 'error',
            title: t('premium.validationFailed', 'Validation Failed'),
            message: t(
                'premium.validationErrorsFound',
                '{{count}} validation error(s) found',
                { count: calcErrors.length }
            ),
            details: calcErrors.map((e) => e.message),
        })
        // Return generic message for inline display
        return t(
            'premium.validationFailed',
            'Validation failed. Please check your inputs.'
        )
    }

    // Parse message array for other errors/warnings
    const messages = parseResponseMessages(response)
    const errorMsg = messages.find((m) => m.type === 'error')
    const warningMsg = messages.find((m) => m.type === 'warning')
    const primaryMsg = errorMsg || warningMsg || messages[0]

    if (primaryMsg) {
        // Show detailed error in modal
        showModal({
            type: primaryMsg.type,
            title: primaryMsg.title,
            message: primaryMsg.message,
            details: primaryMsg.details,
        })
        // Return generic message for inline display
        return t(
            'premium.calculationFailed',
            'Premium calculation failed. Please review your inputs.'
        )
    }

    // Fallback error
    showModal({
        type: 'error',
        title: t('premium.calculationError', 'Quote Calculation Failed'),
        message: t(
            'premium.calculationErrorMessage',
            'Failed to calculate premium. Please try again.'
        ),
    })
    return t('premium.calculationFailed', 'Failed to calculate premium')
}

/**
 * Shared hook for premium calculation
 * Provides consistent error handling across LOBs:
 * - Shows detailed errors in modal
 * - Sets generic error for inline display in PremiumBreakdown
 */
export function usePremiumCalculation({
    lob,
    sublob,
    productId,
    formData: propsFormData,
    onPremiumCalculated,
    customCalculate,
}: UsePremiumCalculationProps): UsePremiumCalculationReturn {
    const { t } = useTranslation()
    const { config: productConfig, checkFieldVisibility } = useProductConfig()
    const { showModal } = useUIStore()

    // Resolve formData: props take precedence, fallback to FormProvider context
    const formContext = useFormContext()
    const formData =
        propsFormData ??
        (formContext?.getValues() as Record<string, unknown>) ??
        {}

    // State - derive initial value from formData if available
    const [premiumData, setPremiumData] = useState<ParsedPremiumData | null>(
        () => {
            const external = (formData as Record<string, unknown>).premiumData
            return external && typeof external === 'object'
                ? (external as ParsedPremiumData)
                : null
        }
    )
    const [premiumLoading, setPremiumLoading] = useState(false)
    const [premiumError, setPremiumError] = useState<string | null>(null)

    // Track the formData.premiumData for sync
    const formDataPremium = (formData as Record<string, unknown>)
        .premiumData as ParsedPremiumData | undefined

    // Sync premiumData state with formData.premiumData when it changes externally
    // This handles cases like: server sync loads data, modal edit clears premium, etc.
    useEffect(() => {
        // If formData has premium data and local state doesn't, sync from formData
        if (formDataPremium && !premiumData) {
            setPremiumData(formDataPremium)
        }
        // If formData premium was cleared (undefined) and we have local state, clear it
        else if (formDataPremium === undefined && premiumData) {
            setPremiumData(null)
        }
        // If both have data but different references (formData was re-synced), prefer formData
        else if (
            formDataPremium &&
            premiumData &&
            formDataPremium !== premiumData
        ) {
            // Check if the data is actually different by comparing key values
            if (
                formDataPremium.finalPremium !== premiumData.finalPremium ||
                formDataPremium.totalPremium !== premiumData.totalPremium
            ) {
                setPremiumData(formDataPremium)
            }
        }
    }, [formDataPremium, premiumData])

    // Use refs for frequently-changing values to avoid callback recreation
    const formDataRef = useRef(formData)
    formDataRef.current = formData

    const onPremiumCalculatedRef = useRef(onPremiumCalculated)
    onPremiumCalculatedRef.current = onPremiumCalculated

    const customCalculateRef = useRef(customCalculate)
    customCalculateRef.current = customCalculate

    // Guard against concurrent calls (double-click protection)
    const isCalculatingRef = useRef(false)

    const calculatePremium = useCallback(async () => {
        // Prevent concurrent calculations (handles rapid double-clicks
        // before React state update disables the button)
        if (isCalculatingRef.current) return
        isCalculatingRef.current = true

        // Custom calculate is self-contained — skip standard param check
        if (!customCalculateRef.current && (!lob || !sublob || !productId)) {
            setPremiumError(
                t('premium.missingConfig', 'Missing product configuration')
            )
            isCalculatingRef.current = false
            return
        }

        setPremiumLoading(true)
        setPremiumError(null)

        try {
            // Custom calculate path (e.g., GHI premium adapter)
            if (customCalculateRef.current) {
                const parsed = await customCalculateRef.current()
                setPremiumData(parsed)
                if (parsed && onPremiumCalculatedRef.current) {
                    const totalPayable =
                        parsed.totalPayablePremium ||
                        parsed.grossPremium ||
                        parsed.finalPremium + parsed.totalTax + parsed.stampDuty
                    onPremiumCalculatedRef.current(
                        parsed,
                        Math.ceil(totalPayable)
                    )
                }
                return
            }

            // At this point, lob, sublob, and productId are guaranteed to be defined (checked above)
            const currentLob = lob as string
            const currentSublob = sublob as string
            const currentProductId = productId as number

            // Use ref for current form data to avoid stale closures
            const currentFormData = formDataRef.current

            // Build filtered API params — same pipeline as suggestions
            const inputparams = buildFilteredApiParams({
                lob: currentLob,
                formData: currentFormData,
                productConfig,
                checkFieldVisibility,
            })

            // Add PR_ID (Product ID) - required by API for all save/validate operations
            inputparams['PR_ID'] = currentProductId

            // Get quotationid from storage for existing quotes
            const selectedConfig = storage.getData<{ quotationid?: string }>(
                'selectedConfig'
            )
            const quotationId = selectedConfig?.quotationid

            // Call API
            const response = await calculateQuote(
                currentLob,
                currentSublob,
                currentProductId,
                inputparams,
                quotationId
            )

            if (response.statusCode === 200 && response.response) {
                // Check for calculation validation errors first
                const calcErrors = getCalculationValidationErrors(response)
                if (calcErrors.length > 0) {
                    const errorMessage = handleCalculationErrors(
                        response,
                        showModal,
                        t
                    )
                    setPremiumError(errorMessage)
                    return
                }

                // Parse premium response
                const parsed = parsePremiumResponse(
                    response,
                    productConfig?.coverageMap
                )
                setPremiumData(parsed)

                // Warn when API returns 200 but premium keywords are missing/empty
                if (!parsed) {
                    // Check for soft validation errors (onerror:"continue") that were
                    // skipped earlier — they explain why no premium was produced
                    const allErrors =
                        getAllCalculationValidationErrors(response)
                    if (allErrors.length > 0) {
                        showModal({
                            type: 'error',
                            title: t(
                                'premium.validationFailed',
                                'Validation Failed'
                            ),
                            message: t(
                                'premium.validationErrorsFound',
                                '{{count}} validation error(s) found',
                                { count: allErrors.length }
                            ),
                            details: allErrors.map((e) => e.message),
                        })
                        setPremiumError(
                            t(
                                'premium.validationFailed',
                                'Validation failed. Please check your inputs.'
                            )
                        )
                        return
                    }

                    logger.error(
                        'usePremiumCalculation',
                        'Premium output keywords (PR/TOTAL) are empty or missing in calcoutput. Check product formula configuration.',
                        response.response?.calcoutput
                    )
                    setPremiumError(
                        t(
                            'premium.unableToDisplay',
                            'Unable to display premium. Please try again or contact support.'
                        )
                    )
                    return
                }

                // Notify parent with calculated premium via ref
                // Use totalPayablePremium (rounded gross premium) or calculate from grossPremium
                if (parsed && onPremiumCalculatedRef.current) {
                    const totalPayable =
                        parsed.totalPayablePremium ||
                        parsed.grossPremium ||
                        parsed.finalPremium + parsed.totalTax + parsed.stampDuty
                    onPremiumCalculatedRef.current(
                        parsed,
                        Math.ceil(totalPayable)
                    )
                }
            } else {
                // Non-200 response — show error from response
                const errorMessage = handleCalculationErrors(
                    response,
                    showModal,
                    t
                )
                setPremiumError(errorMessage)
            }
        } catch (err) {
            const errorMessage =
                err instanceof Error
                    ? err.message
                    : t(
                          'premium.calculationFailed',
                          'Failed to calculate premium'
                      )
            setPremiumError(errorMessage)
        } finally {
            setPremiumLoading(false)
            isCalculatingRef.current = false
        }
    }, [
        lob,
        sublob,
        productId,
        checkFieldVisibility,
        productConfig,
        showModal,
        t,
        customCalculate,
    ])

    return {
        premiumData,
        premiumLoading,
        premiumError,
        calculatePremium,
        setPremiumData,
    }
}
