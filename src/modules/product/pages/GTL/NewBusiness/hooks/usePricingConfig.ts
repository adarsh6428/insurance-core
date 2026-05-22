/**
 * usePricingConfig - Hook for managing actuarial pricing configuration
 *
 * Provides default pricing config, update handlers, and edit permission
 * based on the current user role (UW can edit, Agent is read-only).
 */
import { useState, useCallback, useMemo } from 'react'

import { GTL_PRICING_CONFIG_DEFAULTS } from '../../constants/gtl'
import { useGTLStore } from '../../store/gtlStore'
import type { IGTLPricingConfig } from '../../types/gtl.types'

interface IUsePricingConfigReturn {
    pricingConfig: IGTLPricingConfig
    updatePricingConfig: (updates: Partial<IGTLPricingConfig>) => void
    resetToDefaults: () => void
    isEditable: boolean
    isDirty: boolean
}

function buildDefaultConfig(): IGTLPricingConfig {
    return {
        benefitOption: GTL_PRICING_CONFIG_DEFAULTS.BENEFIT_OPTION,
        emr: GTL_PRICING_CONFIG_DEFAULTS.EMR,
        retentionLimit: GTL_PRICING_CONFIG_DEFAULTS.RETENTION_LIMIT,
        commissionPercent: GTL_PRICING_CONFIG_DEFAULTS.COMMISSION_PERCENT,
        profitMarginBase: GTL_PRICING_CONFIG_DEFAULTS.PROFIT_MARGIN_BASE,
        profitMarginRider: GTL_PRICING_CONFIG_DEFAULTS.PROFIT_MARGIN_RIDER,
        premiumFrequency: GTL_PRICING_CONFIG_DEFAULTS.PREMIUM_FREQUENCY,
        fixedCostPerPolicy: GTL_PRICING_CONFIG_DEFAULTS.FIXED_COST_PER_POLICY,
        perMemberExpense: GTL_PRICING_CONFIG_DEFAULTS.PER_MEMBER_EXPENSE,
        stampDutyRate: GTL_PRICING_CONFIG_DEFAULTS.STAMP_DUTY_RATE,
        uwCostPerFCLMember: GTL_PRICING_CONFIG_DEFAULTS.UW_COST_PER_FCL_MEMBER,
        nra: GTL_PRICING_CONFIG_DEFAULTS.NRA,
        gstRate: GTL_PRICING_CONFIG_DEFAULTS.GST_RATE,
        riLoading: GTL_PRICING_CONFIG_DEFAULTS.RI_LOADING,
    }
}

export function usePricingConfig(
    initialConfig?: IGTLPricingConfig
): IUsePricingConfigReturn {
    const activeRole = useGTLStore((s) => s.activeRole)
    const [pricingConfig, setPricingConfig] = useState<IGTLPricingConfig>(
        initialConfig || buildDefaultConfig()
    )
    const [isDirty, setIsDirty] = useState(false)

    const isEditable = useMemo(() => activeRole === 'UW', [activeRole])

    const updatePricingConfig = useCallback(
        (updates: Partial<IGTLPricingConfig>) => {
            setPricingConfig((prev) => ({ ...prev, ...updates }))
            setIsDirty(true)
        },
        []
    )

    const resetToDefaults = useCallback(() => {
        setPricingConfig(buildDefaultConfig())
        setIsDirty(false)
    }, [])

    return {
        pricingConfig,
        updatePricingConfig,
        resetToDefaults,
        isEditable,
        isDirty,
    }
}
