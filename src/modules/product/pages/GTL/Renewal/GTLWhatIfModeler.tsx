/**
 * GTLWhatIfModeler - Scenario modeling UI for GTL renewal negotiations
 *
 * Base scenario (current) + up to 3 custom scenarios side by side.
 * Each scenario has adjustable parameters for lives, SA, rate per mille,
 * and occupation mix. Shows bar chart and comparison table below.
 */
import { ArrowLeft, Plus, BarChart3, Download } from 'lucide-react'
import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { Button, IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { getRenewalComparison } from '../services/gtlRenewalService'
import type { IGTLRenewalComparison } from '../services/gtlRenewalService'

import { WhatIfScenarioCard } from './components/WhatIfScenarioCard'
import { useWhatIfModeling } from './hooks/useWhatIfModeling'

// ============================================================================
// Component
// ============================================================================

export const GTLWhatIfModeler: React.FC = () => {
    const { t } = useTranslation()
    const { policyId } = useParams<{ policyId: string }>()
    const navigate = useNavigate()
    const [isLoading, setIsLoading] = useState(true)
    const [comparison, setComparison] = useState<IGTLRenewalComparison | null>(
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
                    'GTLWhatIfModeler',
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
    const baseLives = comparison?.memberCount ?? 0
    const baseTotalSA = comparison?.totalSA ?? 0
    // Derive base rate per mille from premium and SA
    const baseRatePerMille =
        baseTotalSA > 0
            ? Math.round((basePremium / (baseTotalSA / 1000)) * 100) / 100
            : 1.5

    const {
        scenarios,
        comparisonData,
        addScenario,
        removeScenario,
        updateScenario,
        calculateScenario,
        canAddScenario,
    } = useWhatIfModeling({
        basePremium,
        baseLives,
        baseTotalSA,
        baseRatePerMille,
    })

    const handleBack = useCallback(() => {
        navigate(`/product/gtl/renewal/compare/${policyId}`)
    }, [navigate, policyId])

    const handleExport = useCallback(() => {
        toast.success(t('gtl.renewal.exportStarted', 'Exporting comparison...'))
        logger.info('GTLWhatIfModeler', 'Export triggered')
    }, [t])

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
        <ErrorBoundary label="GTL What If Modeler">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <IconButton
                            icon={<ArrowLeft />}
                            variant="ghost"
                            onClick={handleBack}
                            className="text-gray-500! hover:text-gray-700! dark:text-gray-400! dark:hover:text-gray-200!"
                        />
                        <div>
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                                {t(
                                    'gtl.renewal.whatIfModeler',
                                    'What-If Modeler'
                                )}
                            </h1>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                {comparison?.companyName ?? ''} &mdash;{' '}
                                {t(
                                    'gtl.renewal.scenarioAnalysis',
                                    'Scenario Analysis'
                                )}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<Download />}
                            onClick={handleExport}
                        >
                            {t('gtl.renewal.export', 'Export')}
                        </Button>
                        {canAddScenario && (
                            <Button
                                variant="ghost"
                                size="sm"
                                icon={<Plus />}
                                onClick={addScenario}
                                className="text-indigo-700! dark:text-indigo-300! bg-indigo-50! dark:bg-indigo-900/30! border! border-indigo-200! dark:border-indigo-800! hover:bg-indigo-100! dark:hover:bg-indigo-900/50!"
                            >
                                {t('gtl.renewal.addScenario', 'Add Scenario')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Baseline Policy Info */}
                {comparison && (
                    <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-4 mb-6">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                            <div>
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                    {t('gtl.renewal.policyNumber', 'Policy')}
                                </span>
                                <p className="font-semibold text-gray-900 dark:text-white">
                                    {comparison.policyNumber}
                                </p>
                            </div>
                            <div>
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                    {t(
                                        'gtl.renewal.currentPremium',
                                        'Current Premium'
                                    )}
                                </span>
                                <p className="font-semibold text-gray-900 dark:text-white">
                                    {formatAmount(basePremium)}
                                </p>
                            </div>
                            <div>
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                    {t('gtl.renewal.lives', 'Lives')}
                                </span>
                                <p className="font-semibold text-gray-900 dark:text-white">
                                    {baseLives.toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                    {t(
                                        'gtl.renewal.baseRate',
                                        'Rate per Mille'
                                    )}
                                </span>
                                <p className="font-semibold text-gray-900 dark:text-white">
                                    {baseRatePerMille.toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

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
                                'gtl.renewal.premiumComparison',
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
                                    'gtl.renewal.detailedComparison',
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
                                                'gtl.renewal.parameter',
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
        </ErrorBoundary>
    )
}
