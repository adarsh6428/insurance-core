/**
 * WhatIfModeler - Scenario modeling UI for renewal negotiations
 *
 * Base scenario (current) + up to 3 custom scenarios.
 * Each scenario has adjustable parameters and "Calculate" button.
 * Shows bar chart and comparison table below.
 */
import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { ArrowLeft, Plus, BarChart3 } from 'lucide-react'
import { SectionLoader } from '@/components/ui/loading'
import { formatAmount } from '@/utils/formatters'
import { logger } from '@/utils/logger'
import { getRenewalComparison } from '../services/ghiRenewalService'
import type { IRenewalComparison } from '../services/ghiRenewalService'
import { useWhatIfModeling } from './hooks/useWhatIfModeling'
import { WhatIfScenarioCard } from './components/WhatIfScenarioCard'

// ============================================================================
// Component
// ============================================================================

export const WhatIfModeler: React.FC = () => {
    const { t } = useTranslation()
    const { policyId } = useParams<{ policyId: string }>()
    const navigate = useNavigate()
    const [isLoading, setIsLoading] = useState(true)
    const [comparison, setComparison] = useState<IRenewalComparison | null>(
        null
    )

    useEffect(() => {
        if (!policyId) return
        let cancelled = false

        async function load() {
            setIsLoading(true)
            try {
                const data = await getRenewalComparison(policyId!)
                if (!cancelled) setComparison(data)
            } catch (error) {
                logger.error(
                    'WhatIfModeler',
                    'Failed to load policy data',
                    error
                )
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [policyId])

    const basePremium = comparison?.currentPremium ?? 0
    const siRow = comparison?.rows.find(
        (r) => r.label === 'Sum Insured (per life)'
    )
    const baseSI = siRow
        ? parseInt(String(siRow.currentValue).replace(/[^0-9]/g, ''), 10) ||
          500000
        : 500000

    const {
        scenarios,
        comparisonData,
        addScenario,
        removeScenario,
        updateScenario,
        calculateScenario,
        canAddScenario,
    } = useWhatIfModeling({ basePremium, baseSumInsured: baseSI })

    const handleBack = useCallback(() => {
        navigate(`/product/ghi/renewal/${policyId}/compare`)
    }, [navigate, policyId])

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-6">
                <SectionLoader />
            </div>
        )
    }

    // Find max premium for bar chart scaling
    const calculatedPremiums = scenarios
        .filter((s) => s.calculatedPremium !== null)
        .map((s) => s.calculatedPremium as number)
    const maxPremium =
        calculatedPremiums.length > 0
            ? Math.max(...calculatedPremiums) * 1.1
            : basePremium * 1.5

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                            {t('ghi.renewal.whatIfModeler', 'What-If Modeler')}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                            {comparison?.companyName ?? ''} &mdash;{' '}
                            {t(
                                'ghi.renewal.scenarioAnalysis',
                                'Scenario Analysis'
                            )}
                        </p>
                    </div>
                </div>
                {canAddScenario && (
                    <button
                        type="button"
                        onClick={addScenario}
                        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                    >
                        <Plus className="h-4 w-4" />
                        {t('ghi.renewal.addScenario', 'Add Scenario')}
                    </button>
                )}
            </div>

            {/* Scenario Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {scenarios.map((scenario) => (
                    <WhatIfScenarioCard
                        key={scenario.id}
                        scenario={scenario}
                        basePremium={basePremium}
                        onUpdate={(updates) =>
                            updateScenario(scenario.id, updates)
                        }
                        onCalculate={() => calculateScenario(scenario.id)}
                        onRemove={
                            scenario.isBase
                                ? undefined
                                : () => removeScenario(scenario.id)
                        }
                    />
                ))}
            </div>

            {/* Bar Chart */}
            {calculatedPremiums.length >= 2 && (
                <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-5 mb-6">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-indigo-500" />
                        {t(
                            'ghi.renewal.premiumComparison',
                            'Premium Comparison'
                        )}
                    </h3>
                    <div className="flex items-end gap-4 h-48">
                        {scenarios
                            .filter((s) => s.calculatedPremium !== null)
                            .map((scenario) => {
                                const premium =
                                    scenario.calculatedPremium as number
                                const heightPercent =
                                    maxPremium > 0
                                        ? (premium / maxPremium) * 100
                                        : 0
                                const barColor = scenario.isBase
                                    ? 'bg-gray-400 dark:bg-gray-500'
                                    : premium < basePremium
                                      ? 'bg-emerald-500'
                                      : premium > basePremium
                                        ? 'bg-red-400'
                                        : 'bg-indigo-500'

                                return (
                                    <div
                                        key={scenario.id}
                                        className="flex-1 flex flex-col items-center"
                                    >
                                        <span className="text-xs font-medium text-gray-900 dark:text-white mb-1">
                                            {formatAmount(premium)}
                                        </span>
                                        <div className="w-full flex justify-center">
                                            <div
                                                className={`w-12 rounded-t-md ${barColor} transition-all duration-500`}
                                                style={{
                                                    height: `${heightPercent}%`,
                                                    minHeight: '8px',
                                                }}
                                            />
                                        </div>
                                        <span className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 truncate max-w-full text-center">
                                            {scenario.label}
                                        </span>
                                    </div>
                                )
                            })}
                    </div>
                </div>
            )}

            {/* Comparison Table */}
            {comparisonData.length > 0 && (
                <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                    <div className="px-5 py-3 border-b border-gray-200 dark:border-slate-700">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                            {t(
                                'ghi.renewal.detailedComparison',
                                'Detailed Comparison'
                            )}
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-slate-900/50">
                                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'ghi.renewal.parameter',
                                            'Parameter'
                                        )}
                                    </th>
                                    {comparisonData[0]?.values.map((v) => {
                                        const scenario = scenarios.find(
                                            (s) => s.id === v.scenarioId
                                        )
                                        return (
                                            <th
                                                key={v.scenarioId}
                                                className="px-4 py-2.5 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase"
                                            >
                                                {scenario?.label ??
                                                    v.scenarioId}
                                            </th>
                                        )
                                    })}
                                </tr>
                            </thead>
                            <tbody>
                                {comparisonData.map((row) => (
                                    <tr
                                        key={row.parameter}
                                        className="border-t border-gray-100 dark:border-slate-700"
                                    >
                                        <td className="px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                                            {row.parameter}
                                        </td>
                                        {row.values.map((v) => (
                                            <td
                                                key={v.scenarioId}
                                                className="px-4 py-2.5 text-sm text-gray-900 dark:text-white text-center"
                                            >
                                                {v.value}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}
