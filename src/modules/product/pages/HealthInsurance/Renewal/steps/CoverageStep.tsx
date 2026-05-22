/**
 * CoverageStep — Step 3: Toggle coverages and add-ons for renewal
 */
import { useState } from 'react'
import {
    Shield,
    Plus,
    X,
    ArrowRight,
    ArrowLeft,
    Sparkles,
    ChevronDown,
    ChevronUp,
    CheckCircle2,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import type { IHealthCoverItem } from '../../types/health.types'

function formatINR(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
    }).format(amount)
}

interface CoverageStepProps {
    covers: (IHealthCoverItem & {
        isNew?: boolean
        isRemoved?: boolean
        description?: string
    })[]
    onToggle: (code: string) => void
    onNext: () => void
    onPrev: () => void
}

export const CoverageStep = ({
    covers,
    onToggle,
    onNext,
    onPrev,
}: CoverageStepProps) => {
    const { t } = useTranslation()
    const [expandedSections, setExpandedSections] = useState<Set<string>>(
        new Set(['BASE', 'ADDON'])
    )

    const baseCovers = covers.filter((c) => c.category === 'BASE')
    const addons = covers.filter((c) => c.category === 'ADDON')
    const riders = covers.filter((c) => c.category === 'RIDER')

    const activeCount = covers.filter((c) => c.status === 'ACTIVE').length
    const totalAddonPremium = covers
        .filter((c) => c.category !== 'BASE' && c.status === 'ACTIVE')
        .reduce((sum, c) => sum + c.premium, 0)
    const basePremium = covers
        .filter((c) => c.category === 'BASE' && c.status === 'ACTIVE')
        .reduce((sum, c) => sum + c.premium, 0)

    const toggleSection = (section: string) => {
        setExpandedSections((prev) => {
            const next = new Set(prev)
            if (next.has(section)) next.delete(section)
            else next.add(section)
            return next
        })
    }

    const renderCoverageGroup = (
        title: string,
        sectionKey: string,
        items: (IHealthCoverItem & { isNew?: boolean; description?: string })[],
        canToggle: boolean
    ) => {
        const isExpanded = expandedSections.has(sectionKey)
        const activeInGroup = items.filter((c) => c.status === 'ACTIVE').length
        const groupPremium = items
            .filter((c) => c.status === 'ACTIVE')
            .reduce((sum, c) => sum + c.premium, 0)

        return (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                {/* Section Header */}
                <button
                    type="button"
                    onClick={() => toggleSection(sectionKey)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
                >
                    <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-primary-500" />
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {title}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400 bg-slate-200 dark:bg-slate-600 px-1.5 py-0.5 rounded-full">
                            {activeInGroup} / {items.length}
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        {groupPremium > 0 && (
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {formatINR(groupPremium)}/yr
                            </span>
                        )}
                        {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                    </div>
                </button>

                {/* Items */}
                {isExpanded && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                        {items.map((cover) => {
                            const isActive = cover.status === 'ACTIVE'
                            return (
                                <div
                                    key={cover.code}
                                    className={`px-4 py-3.5 transition-colors ${
                                        isActive
                                            ? 'bg-white dark:bg-slate-800'
                                            : 'bg-slate-50/50 dark:bg-slate-800/30'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                {isActive && (
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                                )}
                                                <h5
                                                    className={`text-sm font-semibold leading-snug ${
                                                        isActive
                                                            ? 'text-slate-800 dark:text-slate-200'
                                                            : 'text-slate-500 dark:text-slate-400'
                                                    }`}
                                                >
                                                    {cover.name}
                                                </h5>
                                                {cover.isNew && (
                                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 uppercase tracking-wider">
                                                        <Sparkles className="w-2.5 h-2.5" />
                                                        New
                                                    </span>
                                                )}
                                            </div>
                                            {cover.description && (
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mb-1.5 max-w-lg">
                                                    {cover.description}
                                                </p>
                                            )}
                                            <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-500">
                                                <span>
                                                    Limit:{' '}
                                                    <span className="font-medium text-slate-600 dark:text-slate-400">
                                                        {cover.coverageLimit}
                                                    </span>
                                                </span>
                                                {cover.waitingPeriod && (
                                                    <span>
                                                        Waiting:{' '}
                                                        <span className="font-medium text-slate-600 dark:text-slate-400">
                                                            {
                                                                cover.waitingPeriod
                                                            }
                                                        </span>
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0">
                                            <span
                                                className={`text-xs font-semibold tabular-nums ${
                                                    isActive
                                                        ? 'text-emerald-600 dark:text-emerald-400'
                                                        : 'text-slate-400'
                                                }`}
                                            >
                                                {formatINR(cover.premium)}/yr
                                            </span>
                                            {canToggle && (
                                                <button
                                                    onClick={() =>
                                                        onToggle(cover.code)
                                                    }
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                                        isActive
                                                            ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 hover:bg-red-100'
                                                            : 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 border border-primary-200 dark:border-primary-800 hover:bg-primary-100'
                                                    }`}
                                                >
                                                    {isActive ? (
                                                        <>
                                                            <X className="w-3 h-3" />{' '}
                                                            Remove
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Plus className="w-3 h-3" />{' '}
                                                            Add
                                                        </>
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        )
    }

    return (
        <div className="space-y-5">
            {/* Header with Summary */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                        {t(
                            'health.renewal.coverageAddons',
                            'Coverage & Add-ons'
                        )}
                    </h3>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>{activeCount} active</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        Total: {formatINR(basePremium + totalAddonPremium)}/yr
                    </span>
                </div>
            </div>

            {/* Coverage Groups */}
            {baseCovers.length > 0 &&
                renderCoverageGroup(
                    'Included Coverages',
                    'BASE',
                    baseCovers,
                    true
                )}
            {addons.length > 0 &&
                renderCoverageGroup('Add-on Covers', 'ADDON', addons, true)}
            {riders.length > 0 &&
                renderCoverageGroup(
                    'Riders & Optional Covers',
                    'RIDER',
                    riders,
                    true
                )}

            {/* Coverage Summary Tags */}
            {activeCount > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4">
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium mb-2">
                        {activeCount} covers selected ·{' '}
                        {formatINR(basePremium + totalAddonPremium)}/yr total
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {covers
                            .filter((c) => c.status === 'ACTIVE')
                            .map((c) => (
                                <span
                                    key={c.code}
                                    className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium ${
                                        c.category === 'BASE'
                                            ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                                            : c.category === 'RIDER'
                                              ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400'
                                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                    }`}
                                >
                                    {c.name}
                                </span>
                            ))}
                    </div>
                </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-2">
                <Button
                    variant="ghost"
                    size="lg"
                    icon={<ArrowLeft />}
                    onClick={onPrev}
                >
                    {t('common.back', 'Back')}
                </Button>
                <Button
                    variant="primary"
                    size="lg"
                    icon={<ArrowRight />}
                    iconPosition="right"
                    onClick={onNext}
                >
                    {t('health.renewal.calculatePremium', 'Calculate Premium')}
                </Button>
            </div>
        </div>
    )
}
