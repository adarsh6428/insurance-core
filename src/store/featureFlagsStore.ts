/**
 * Feature Flags Store - Admin-controlled feature toggles
 *
 * Allows admins to enable/disable features when backend APIs are unavailable
 * or features are under maintenance.
 *
 * Usage:
 * ```tsx
 * const { isFeatureEnabled, toggleFeature } = useFeatureFlags();
 *
 * if (isFeatureEnabled('bankGuarantees')) {
 *   // Show BG features
 * }
 * ```
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Feature flag keys - add new features here
 */
export type FeatureKey =
    | 'receipts'
    | 'cashDeposits'
    | 'bankGuarantees'
    | 'creditLines'
    | 'bankMaster'
    | 'payouts'
    | 'paymentBatches'
    | 'refunds'
    | 'stampDuty'
    | 'generalLedger'

/**
 * Feature metadata for display in admin UI
 */
export interface FeatureInfo {
    key: FeatureKey
    labelKey: string
    descriptionKey: string
    module: 'banking' | 'product' | 'reinsurance'
    category: 'collections' | 'disbursements' | 'accounting' | 'other'
}

/**
 * Feature catalog with display information
 */
export const FEATURE_CATALOG: FeatureInfo[] = [
    // Collections
    {
        key: 'receipts',
        labelKey: 'featureFlags.features.receipts',
        descriptionKey: 'featureFlags.features.receiptsDesc',
        module: 'banking',
        category: 'collections',
    },
    {
        key: 'cashDeposits',
        labelKey: 'featureFlags.features.cashDeposits',
        descriptionKey: 'featureFlags.features.cashDepositsDesc',
        module: 'banking',
        category: 'collections',
    },
    {
        key: 'bankGuarantees',
        labelKey: 'featureFlags.features.bankGuarantees',
        descriptionKey: 'featureFlags.features.bankGuaranteesDesc',
        module: 'banking',
        category: 'collections',
    },
    {
        key: 'creditLines',
        labelKey: 'featureFlags.features.creditLines',
        descriptionKey: 'featureFlags.features.creditLinesDesc',
        module: 'banking',
        category: 'collections',
    },
    {
        key: 'bankMaster',
        labelKey: 'featureFlags.features.bankMaster',
        descriptionKey: 'featureFlags.features.bankMasterDesc',
        module: 'banking',
        category: 'collections',
    },
    // Disbursements
    {
        key: 'payouts',
        labelKey: 'featureFlags.features.payouts',
        descriptionKey: 'featureFlags.features.payoutsDesc',
        module: 'banking',
        category: 'disbursements',
    },
    {
        key: 'paymentBatches',
        labelKey: 'featureFlags.features.paymentBatches',
        descriptionKey: 'featureFlags.features.paymentBatchesDesc',
        module: 'banking',
        category: 'disbursements',
    },
    {
        key: 'refunds',
        labelKey: 'featureFlags.features.refunds',
        descriptionKey: 'featureFlags.features.refundsDesc',
        module: 'banking',
        category: 'disbursements',
    },
    // Accounting
    {
        key: 'stampDuty',
        labelKey: 'featureFlags.features.stampDuty',
        descriptionKey: 'featureFlags.features.stampDutyDesc',
        module: 'banking',
        category: 'accounting',
    },
    {
        key: 'generalLedger',
        labelKey: 'featureFlags.features.generalLedger',
        descriptionKey: 'featureFlags.features.generalLedgerDesc',
        module: 'banking',
        category: 'accounting',
    },
]

/**
 * Default feature states - all enabled by default
 */
const DEFAULT_FEATURE_STATES: Record<FeatureKey, boolean> = {
    receipts: true,
    cashDeposits: true,
    bankGuarantees: false, // Disabled - API not working
    creditLines: false, // Disabled - API not working
    bankMaster: true,
    payouts: true,
    paymentBatches: true,
    refunds: true,
    stampDuty: true,
    generalLedger: true,
}

interface FeatureFlagsState {
    /** Feature enabled/disabled states */
    features: Record<FeatureKey, boolean>

    /** Check if a feature is enabled */
    isFeatureEnabled: (key: FeatureKey) => boolean

    /** Toggle a feature on/off */
    toggleFeature: (key: FeatureKey) => void

    /** Enable a feature */
    enableFeature: (key: FeatureKey) => void

    /** Disable a feature */
    disableFeature: (key: FeatureKey) => void

    /** Set multiple features at once */
    setFeatures: (features: Partial<Record<FeatureKey, boolean>>) => void

    /** Reset to default states */
    resetToDefaults: () => void

    /** Get all features by category */
    getFeaturesByCategory: (category: FeatureInfo['category']) => FeatureInfo[]

    /** Get all features by module */
    getFeaturesByModule: (module: FeatureInfo['module']) => FeatureInfo[]
}

export const useFeatureFlags = create<FeatureFlagsState>()(
    persist(
        (set, get) => ({
            features: { ...DEFAULT_FEATURE_STATES },

            isFeatureEnabled: (key: FeatureKey) => {
                return get().features[key] ?? true
            },

            toggleFeature: (key: FeatureKey) => {
                set((state) => ({
                    features: {
                        ...state.features,
                        [key]: !state.features[key],
                    },
                }))
            },

            enableFeature: (key: FeatureKey) => {
                set((state) => ({
                    features: {
                        ...state.features,
                        [key]: true,
                    },
                }))
            },

            disableFeature: (key: FeatureKey) => {
                set((state) => ({
                    features: {
                        ...state.features,
                        [key]: false,
                    },
                }))
            },

            setFeatures: (features: Partial<Record<FeatureKey, boolean>>) => {
                set((state) => ({
                    features: {
                        ...state.features,
                        ...features,
                    },
                }))
            },

            resetToDefaults: () => {
                set({ features: { ...DEFAULT_FEATURE_STATES } })
            },

            getFeaturesByCategory: (category: FeatureInfo['category']) => {
                return FEATURE_CATALOG.filter((f) => f.category === category)
            },

            getFeaturesByModule: (module: FeatureInfo['module']) => {
                return FEATURE_CATALOG.filter((f) => f.module === module)
            },
        }),
        {
            name: 'feature-flags-storage',
            storage: createJSONStorage(() => sessionStorage),
            version: 1,
        }
    )
)

/**
 * Hook to check if multiple features are all enabled
 */
export function useAllFeaturesEnabled(keys: FeatureKey[]): boolean {
    const { isFeatureEnabled } = useFeatureFlags()
    return keys.every((key) => isFeatureEnabled(key))
}

/**
 * Hook to check if any of the features is enabled
 */
export function useAnyFeatureEnabled(keys: FeatureKey[]): boolean {
    const { isFeatureEnabled } = useFeatureFlags()
    return keys.some((key) => isFeatureEnabled(key))
}

export default useFeatureFlags
