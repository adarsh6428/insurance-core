/**
 * Motor Premium Hook
 * Debounced premium recalculation with loading/error state
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { MOTOR_PREMIUM_DEBOUNCE_MS } from '../../constants/motor'
import { motorQuotationService } from '../../services/motorQuotationService'
import type {
    IMotorFormData,
    IMotorPremiumBreakdown,
} from '../../types/motor.types'

interface IUseMotorPremiumReturn {
    premiumBreakdown: IMotorPremiumBreakdown | null
    isCalculating: boolean
    hasError: boolean
    recalculate: (
        quotationId: string,
        formData: Partial<IMotorFormData>
    ) => void
}

const useMotorPremium = (
    onResult?: (breakdown: IMotorPremiumBreakdown) => void
): IUseMotorPremiumReturn => {
    const [premiumBreakdown, setPremiumBreakdown] =
        useState<IMotorPremiumBreakdown | null>(null)
    const [isCalculating, setIsCalculating] = useState(false)
    const [hasError, setHasError] = useState(false)

    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const recalculate = useCallback(
        (quotationId: string, formData: Partial<IMotorFormData>) => {
            // Clear previous debounce
            if (debounceRef.current) clearTimeout(debounceRef.current)

            debounceRef.current = setTimeout(async () => {
                setIsCalculating(true)
                setHasError(false)
                try {
                    const result =
                        await motorQuotationService.validateAndCalculate({
                            quotationid: quotationId,
                            formData,
                        })
                    setPremiumBreakdown(result)
                    onResult?.(result)
                } catch {
                    setHasError(true)
                } finally {
                    setIsCalculating(false)
                }
            }, MOTOR_PREMIUM_DEBOUNCE_MS)
        },
        [onResult]
    )

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [])

    return { premiumBreakdown, isCalculating, hasError, recalculate }
}

export { useMotorPremium }
