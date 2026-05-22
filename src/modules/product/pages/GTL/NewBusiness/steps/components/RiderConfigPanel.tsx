/**
 * RiderConfigPanel - Rider toggle and configuration for GTL plans
 *
 * Toggle switches for each rider (ADB, ATPD, CI, TI, WOP, SpouseCover, ChildEdu)
 * with per-rider config: sum assured, waiting period, and premium preview.
 */
import clsx from 'clsx'
import { ChevronDown, Shield, ToggleLeft, ToggleRight } from 'lucide-react'
import React, { useState, useCallback } from 'react'

import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import {
    GTL_RIDER_CODES,
    GTL_RIDER_LABELS,
    GTL_RIDER_SA_TYPES,
} from '../../../constants/gtl'
import type {
    IGTLRiderConfig,
    IGTLRiderSAConfig,
} from '../../../types/gtl.types'

import { DesignationMappingTable } from './DesignationMappingTable'

interface IRiderConfigPanelProps {
    riderConfigs: Record<string, IGTLRiderConfig>
    onRiderToggle: (code: string, enabled: boolean) => void
    onRiderConfigChange: (
        code: string,
        updates: Partial<IGTLRiderConfig>
    ) => void
    baseSumAssured?: number
    readOnly?: boolean
}

const RIDER_ORDER = [
    GTL_RIDER_CODES.ADB,
    GTL_RIDER_CODES.ATPD,
    GTL_RIDER_CODES.CI,
    GTL_RIDER_CODES.TI,
    GTL_RIDER_CODES.WOP,
    GTL_RIDER_CODES.ADD,
    GTL_RIDER_CODES.TPD,
    GTL_RIDER_CODES.HCB,
    GTL_RIDER_CODES.SPOUSE_COVER,
    GTL_RIDER_CODES.CHILD_EDU,
]

const RIDER_DESCRIPTIONS: Record<string, string> = {
    ADB: 'Additional benefit on accidental death, paid over and above base SA.',
    ATPD: 'Lump sum on total and permanent disability due to accident.',
    CI: 'Lump sum on diagnosis of specified critical illnesses.',
    TI: 'Advance partial payment of SA on terminal illness diagnosis.',
    WOP: 'Waives future premiums on disability of the policyholder.',
    ADD: 'Lump sum benefit for accidental death or dismemberment.',
    TPD: 'Lump sum benefit on total permanent disability from any cause.',
    HCB: 'Daily cash benefit during hospitalization.',
    SPOUSECOVER: 'Life cover for the spouse of the insured member.',
    CHILDEDU: 'Education benefit for children on death of the insured member.',
}

const RIDER_SA_TYPE_OPTIONS = [
    { value: GTL_RIDER_SA_TYPES.MULTIPLE_OF_BASE, label: 'Multiple of Base' },
    { value: GTL_RIDER_SA_TYPES.FLAT, label: 'Flat Amount' },
    { value: GTL_RIDER_SA_TYPES.DESIGNATION, label: 'Designation' },
    { value: GTL_RIDER_SA_TYPES.CUSTOM_UPLOAD, label: 'Custom Upload' },
]

const MULTIPLIER_PRESETS = [1, 1.5, 2, 3, 4, 5]

export const RiderConfigPanel: React.FC<IRiderConfigPanelProps> = ({
    riderConfigs,
    onRiderToggle,
    onRiderConfigChange,
    baseSumAssured = 0,
    readOnly,
}) => {
    const { t } = useTranslation()
    const [expandedRider, setExpandedRider] = useState<string | null>(null)

    const enabledCount = Object.values(riderConfigs).filter(
        (r) => r.enabled
    ).length

    const handleToggle = useCallback(
        (code: string) => {
            if (readOnly) return
            const current = riderConfigs[code]
            const newEnabled = !current?.enabled
            onRiderToggle(code, newEnabled)
            // Auto-expand when enabling, collapse when disabling
            setExpandedRider(
                newEnabled ? code : (prev) => (prev === code ? null : prev)
            )
        },
        [riderConfigs, onRiderToggle, readOnly]
    )

    const toggleExpand = useCallback((code: string) => {
        setExpandedRider((prev) => (prev === code ? null : code))
    }, [])

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                        {t('gtl.wizard.plans.ridersAddons', 'Riders & Add-ons')}
                    </h4>
                </div>
                {enabledCount > 0 && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-100 dark:bg-slate-600 text-primary-700 dark:text-primary-300">
                        {enabledCount}{' '}
                        {t('gtl.wizard.plans.enabled', 'enabled')}
                    </span>
                )}
            </div>

            <div className="space-y-2">
                {RIDER_ORDER.map((code) => {
                    const config = riderConfigs[code]
                    const isEnabled = config?.enabled ?? false
                    const isExpanded = expandedRider === code
                    const label = GTL_RIDER_LABELS[code] || code
                    const description = RIDER_DESCRIPTIONS[code]

                    return (
                        <div
                            key={code}
                            className={clsx(
                                'rounded-lg border overflow-hidden transition-all',
                                isEnabled
                                    ? 'border-primary-300 dark:border-primary-500/50'
                                    : 'border-gray-200 dark:border-slate-700'
                            )}
                        >
                            {/* Rider header */}
                            <div
                                className={clsx(
                                    'flex items-center justify-between px-3 py-2.5 cursor-pointer select-none transition-colors',
                                    isEnabled
                                        ? 'bg-primary-50/50 dark:bg-slate-700/50'
                                        : 'bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-750'
                                )}
                                onClick={() => toggleExpand(code)}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    {/* Toggle */}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            handleToggle(code)
                                        }}
                                        disabled={readOnly}
                                        className="flex-shrink-0"
                                        aria-label={`Toggle ${label}`}
                                    >
                                        {isEnabled ? (
                                            <ToggleRight className="w-6 h-6 text-primary-500" />
                                        ) : (
                                            <ToggleLeft className="w-6 h-6 text-gray-400 dark:text-gray-500" />
                                        )}
                                    </button>

                                    <div className="min-w-0">
                                        <span
                                            className={clsx(
                                                'text-sm font-medium',
                                                isEnabled
                                                    ? 'text-gray-900 dark:text-gray-100'
                                                    : 'text-gray-600 dark:text-gray-400'
                                            )}
                                        >
                                            {label}
                                        </span>
                                        <span className="text-[10px] text-gray-400 dark:text-gray-500 ml-2">
                                            {code}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 flex-shrink-0">
                                    {/* Rider premium preview */}
                                    {isEnabled &&
                                        config?.premium !== undefined &&
                                        config.premium > 0 && (
                                            <span className="text-xs font-medium text-green-600 dark:text-green-400">
                                                {formatAmount(config.premium)}
                                            </span>
                                        )}
                                    <ChevronDown
                                        className={clsx(
                                            'w-4 h-4 text-gray-400 transition-transform',
                                            isExpanded && 'rotate-180'
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Expanded config */}
                            {isExpanded && (
                                <div className="px-4 py-3 bg-white dark:bg-slate-800 border-t border-gray-100 dark:border-slate-700 space-y-3">
                                    {description && (
                                        <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                            {description}
                                        </p>
                                    )}

                                    {isEnabled && (
                                        <div className="space-y-3">
                                            {/* Rider SA Type selector */}
                                            <div>
                                                <label className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium block mb-1">
                                                    {t(
                                                        'gtl.wizard.plans.riderSAType',
                                                        'SA Type'
                                                    )}
                                                </label>
                                                <select
                                                    value={
                                                        config?.saConfig
                                                            ?.saType ||
                                                        GTL_RIDER_SA_TYPES.MULTIPLE_OF_BASE
                                                    }
                                                    onChange={(e) => {
                                                        const newSaType = e
                                                            .target
                                                            .value as IGTLRiderSAConfig['saType']
                                                        onRiderConfigChange(
                                                            code,
                                                            {
                                                                saConfig: {
                                                                    ...(config?.saConfig || {
                                                                        saType: GTL_RIDER_SA_TYPES.MULTIPLE_OF_BASE,
                                                                    }),
                                                                    saType: newSaType,
                                                                },
                                                            }
                                                        )
                                                    }}
                                                    disabled={readOnly}
                                                    className="w-full text-xs border border-gray-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 disabled:opacity-50"
                                                >
                                                    {RIDER_SA_TYPE_OPTIONS.map(
                                                        (opt) => (
                                                            <option
                                                                key={opt.value}
                                                                value={
                                                                    opt.value
                                                                }
                                                            >
                                                                {opt.label}
                                                            </option>
                                                        )
                                                    )}
                                                </select>
                                            </div>

                                            {/* Conditional SA input based on rider SA type */}
                                            {(config?.saConfig?.saType ===
                                                GTL_RIDER_SA_TYPES.MULTIPLE_OF_BASE ||
                                                !config?.saConfig?.saType) && (
                                                <div>
                                                    <label className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium block mb-1">
                                                        {t(
                                                            'gtl.wizard.plans.riderMultiplier',
                                                            'Multiplier'
                                                        )}
                                                    </label>
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex gap-1.5 flex-wrap">
                                                            {MULTIPLIER_PRESETS.map(
                                                                (m) => (
                                                                    <button
                                                                        key={m}
                                                                        type="button"
                                                                        onClick={() => {
                                                                            if (
                                                                                readOnly
                                                                            )
                                                                                return
                                                                            onRiderConfigChange(
                                                                                code,
                                                                                {
                                                                                    sumAssured:
                                                                                        baseSumAssured *
                                                                                        m,
                                                                                    saConfig:
                                                                                        {
                                                                                            ...(config?.saConfig || {
                                                                                                saType: GTL_RIDER_SA_TYPES.MULTIPLE_OF_BASE,
                                                                                            }),
                                                                                            saType: GTL_RIDER_SA_TYPES.MULTIPLE_OF_BASE,
                                                                                            multiplier:
                                                                                                m,
                                                                                        },
                                                                                }
                                                                            )
                                                                        }}
                                                                        disabled={
                                                                            readOnly
                                                                        }
                                                                        className={clsx(
                                                                            'px-2.5 py-1 text-xs font-medium rounded-md border transition-colors',
                                                                            config
                                                                                ?.saConfig
                                                                                ?.multiplier ===
                                                                                m
                                                                                ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                                                                                : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800',
                                                                            readOnly &&
                                                                                'cursor-not-allowed opacity-60'
                                                                        )}
                                                                    >
                                                                        {m}x
                                                                    </button>
                                                                )
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-xs text-gray-400">
                                                                or
                                                            </span>
                                                            <input
                                                                type="number"
                                                                value={
                                                                    config
                                                                        ?.saConfig
                                                                        ?.multiplier ??
                                                                    ''
                                                                }
                                                                onChange={(
                                                                    e
                                                                ) => {
                                                                    if (
                                                                        readOnly
                                                                    )
                                                                        return
                                                                    const val =
                                                                        Number(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    onRiderConfigChange(
                                                                        code,
                                                                        {
                                                                            sumAssured:
                                                                                baseSumAssured *
                                                                                val,
                                                                            saConfig:
                                                                                {
                                                                                    ...(config?.saConfig || {
                                                                                        saType: GTL_RIDER_SA_TYPES.MULTIPLE_OF_BASE,
                                                                                    }),
                                                                                    saType: GTL_RIDER_SA_TYPES.MULTIPLE_OF_BASE,
                                                                                    multiplier:
                                                                                        val,
                                                                                },
                                                                        }
                                                                    )
                                                                }}
                                                                disabled={
                                                                    readOnly
                                                                }
                                                                step="0.5"
                                                                min="0.1"
                                                                placeholder="Custom"
                                                                className="w-20 text-xs border border-gray-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 disabled:opacity-50"
                                                            />
                                                            <span className="text-xs text-gray-500">
                                                                x
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {config?.saConfig?.saType ===
                                                GTL_RIDER_SA_TYPES.FLAT && (
                                                <div>
                                                    <label className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium block mb-1">
                                                        {t(
                                                            'gtl.wizard.plans.riderSA',
                                                            'Sum Assured'
                                                        )}
                                                    </label>
                                                    <input
                                                        type="number"
                                                        value={
                                                            config?.sumAssured ??
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            onRiderConfigChange(
                                                                code,
                                                                {
                                                                    sumAssured:
                                                                        Number(
                                                                            e
                                                                                .target
                                                                                .value
                                                                        ),
                                                                    saConfig: {
                                                                        ...(config?.saConfig || {
                                                                            saType: GTL_RIDER_SA_TYPES.FLAT,
                                                                        }),
                                                                        flatAmount:
                                                                            Number(
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            ),
                                                                    },
                                                                }
                                                            )
                                                        }
                                                        disabled={readOnly}
                                                        placeholder="Enter amount"
                                                        className="w-full text-xs border border-gray-300 dark:border-slate-600 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 disabled:opacity-50"
                                                    />
                                                </div>
                                            )}

                                            {config?.saConfig?.saType ===
                                                GTL_RIDER_SA_TYPES.DESIGNATION && (
                                                <DesignationMappingTable
                                                    mappings={
                                                        config?.saConfig
                                                            ?.designationMappings ||
                                                        []
                                                    }
                                                    onMappingsChange={(
                                                        updated
                                                    ) => {
                                                        onRiderConfigChange(
                                                            code,
                                                            {
                                                                saConfig: {
                                                                    ...(config?.saConfig || {
                                                                        saType: GTL_RIDER_SA_TYPES.DESIGNATION,
                                                                    }),
                                                                    designationMappings:
                                                                        updated,
                                                                },
                                                            }
                                                        )
                                                    }}
                                                    readOnly={readOnly}
                                                />
                                            )}

                                            {config?.saConfig?.saType ===
                                                GTL_RIDER_SA_TYPES.CUSTOM_UPLOAD && (
                                                <p className="text-[11px] text-gray-500 dark:text-gray-400 italic">
                                                    {t(
                                                        'gtl.wizard.plans.riderCustomUploadNote',
                                                        'SA per member from upload template.'
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {!isEnabled && (
                                        <p className="text-xs text-gray-400 dark:text-gray-500 italic">
                                            {t(
                                                'gtl.wizard.plans.enableRider',
                                                'Enable this rider to configure its parameters.'
                                            )}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
