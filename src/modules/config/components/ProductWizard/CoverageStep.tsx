/**
 * Coverage Step
 * Third step of the Product Wizard - Risk Items and Coverage configuration
 */

import { useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    Shield,
    Layers,
    Trash2,
    AlertCircle,
    Building2,
    Car,
    Flame,
    Droplets,
    Zap,
    Wind,
    Package,
    Search,
} from 'lucide-react'
import { clsx } from 'clsx'
import type { ProductWizardFormData } from '../../schemas/productWizard.schema'

// ============================================================================
// Predefined Coverage Types (for demo)
// ============================================================================

const COVERAGE_TEMPLATES = [
    { id: 'fire', name: 'Fire & Lightning', icon: Flame, color: 'orange' },
    { id: 'flood', name: 'Flood', icon: Droplets, color: 'blue' },
    { id: 'storm', name: 'Storm & Tempest', icon: Wind, color: 'cyan' },
    { id: 'earthquake', name: 'Earthquake', icon: Zap, color: 'amber' },
    {
        id: 'building',
        name: 'Building Damage',
        icon: Building2,
        color: 'slate',
    },
    { id: 'vehicle', name: 'Vehicle Coverage', icon: Car, color: 'emerald' },
    {
        id: 'contents',
        name: 'Contents Coverage',
        icon: Package,
        color: 'violet',
    },
    { id: 'riot', name: 'Riot & Strike', icon: AlertCircle, color: 'rose' },
]

const RISK_ITEM_TEMPLATES = [
    { id: 'building', name: 'Building', icon: Building2 },
    { id: 'machinery', name: 'Machinery', icon: Zap },
    { id: 'stock', name: 'Stock', icon: Package },
    { id: 'contents', name: 'Contents', icon: Layers },
    { id: 'vehicle', name: 'Vehicle', icon: Car },
]

// ============================================================================
// Coverage Card Component
// ============================================================================

interface CoverageCardProps {
    id: string
    name: string
    icon: React.ElementType
    color: string
    selected: boolean
    onToggle: () => void
}

function CoverageCard({
    name,
    icon: Icon,
    color,
    selected,
    onToggle,
}: CoverageCardProps) {
    const colorClasses: Record<
        string,
        { bg: string; border: string; icon: string }
    > = {
        orange: {
            bg: 'bg-orange-50 dark:bg-orange-900/20',
            border: 'border-orange-500',
            icon: 'bg-orange-500 text-white',
        },
        blue: {
            bg: 'bg-blue-50 dark:bg-blue-900/20',
            border: 'border-blue-500',
            icon: 'bg-blue-500 text-white',
        },
        cyan: {
            bg: 'bg-cyan-50 dark:bg-cyan-900/20',
            border: 'border-cyan-500',
            icon: 'bg-cyan-500 text-white',
        },
        amber: {
            bg: 'bg-amber-50 dark:bg-amber-900/20',
            border: 'border-amber-500',
            icon: 'bg-amber-500 text-white',
        },
        slate: {
            bg: 'bg-slate-50 dark:bg-slate-700/50',
            border: 'border-slate-500',
            icon: 'bg-slate-500 text-white',
        },
        emerald: {
            bg: 'bg-emerald-50 dark:bg-emerald-900/20',
            border: 'border-emerald-500',
            icon: 'bg-emerald-500 text-white',
        },
        violet: {
            bg: 'bg-primary-50 dark:bg-primary-900-20',
            border: 'border-primary-500',
            icon: 'bg-primary-500 text-white',
        },
        rose: {
            bg: 'bg-rose-50 dark:bg-rose-900/20',
            border: 'border-rose-500',
            icon: 'bg-rose-500 text-white',
        },
    }

    const colors = colorClasses[color] || colorClasses.violet

    return (
        <button
            type="button"
            onClick={onToggle}
            className={clsx(
                'relative p-4 rounded-xl border-2 transition-all duration-200 text-left',
                selected
                    ? `${colors.border} ${colors.bg}`
                    : 'border-gray-200 dark:border-slate-600 hover:border-gray-300'
            )}
        >
            <div
                className={clsx(
                    'w-10 h-10 rounded-lg flex items-center justify-center mb-3',
                    selected
                        ? colors.icon
                        : 'bg-gray-100 dark:bg-slate-700 text-gray-500'
                )}
            >
                <Icon className="w-5 h-5" />
            </div>
            <div className="font-medium text-gray-900 dark:text-white text-sm">
                {name}
            </div>
            {selected && (
                <div
                    className={clsx(
                        'absolute top-3 right-3 w-5 h-5 rounded-full flex items-center justify-center',
                        colors.icon
                    )}
                >
                    <svg
                        className="w-3 h-3 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={3}
                            d="M5 13l4 4L19 7"
                        />
                    </svg>
                </div>
            )}
        </button>
    )
}

// ============================================================================
// Risk Item Chip Component
// ============================================================================

interface RiskItemChipProps {
    name: string
    icon: React.ElementType
    selected: boolean
    onToggle: () => void
}

function RiskItemChip({
    name,
    icon: Icon,
    selected,
    onToggle,
}: RiskItemChipProps) {
    return (
        <button
            type="button"
            onClick={onToggle}
            className={clsx(
                'flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all',
                selected
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20 text-primary-700 dark:text-primary-300'
                    : 'border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-400 hover:border-gray-300'
            )}
        >
            <Icon className="w-4 h-4" />
            <span className="font-medium text-sm">{name}</span>
            {selected && (
                <svg
                    className="w-4 h-4 ml-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                    />
                </svg>
            )}
        </button>
    )
}

// ============================================================================
// Main Component
// ============================================================================

export default function CoverageStep() {
    const { t } = useTranslation()
    const { watch, setValue } = useFormContext<ProductWizardFormData>()
    const [coverageSearch, setCoverageSearch] = useState('')

    const riskItems: string[] = watch('riskItems') ?? []
    const coverages: string[] = watch('coverages') ?? []

    const toggleRiskItem = (itemId: string) => {
        const newRiskItems = riskItems.includes(itemId)
            ? riskItems.filter((id: string) => id !== itemId)
            : [...riskItems, itemId]
        setValue('riskItems', newRiskItems, { shouldDirty: true })
    }

    const toggleCoverage = (coverageId: string) => {
        const newCoverages = coverages.includes(coverageId)
            ? coverages.filter((id: string) => id !== coverageId)
            : [...coverages, coverageId]
        setValue('coverages', newCoverages, { shouldDirty: true })
    }

    const filteredCoverages = COVERAGE_TEMPLATES.filter((c) =>
        c.name.toLowerCase().includes(coverageSearch.toLowerCase())
    )

    return (
        <div className="space-y-8">
            {/* Risk Items Section */}
            <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-primary-500" />
                    {t('config.wizard.coverage.riskItemsTitle', 'Risk Items')}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    {t(
                        'config.wizard.coverage.riskItemsDesc',
                        'Select the types of risk items this product will cover'
                    )}
                </p>

                <div className="flex flex-wrap gap-3">
                    {RISK_ITEM_TEMPLATES.map((item) => (
                        <RiskItemChip
                            key={item.id}
                            name={item.name}
                            icon={item.icon}
                            selected={riskItems.includes(item.id)}
                            onToggle={() => toggleRiskItem(item.id)}
                        />
                    ))}
                </div>

                {riskItems.length > 0 && (
                    <div className="mt-3 text-sm text-primary-600 dark:text-primary-400">
                        {riskItems.length}{' '}
                        {t(
                            'config.wizard.coverage.itemsSelected',
                            'items selected'
                        )}
                    </div>
                )}
            </div>

            {/* Coverages Section */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                            <Shield className="w-5 h-5 text-primary-500" />
                            {t(
                                'config.wizard.coverage.coveragesTitle',
                                'Coverages'
                            )}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {t(
                                'config.wizard.coverage.coveragesDesc',
                                'Select the coverage types for this product'
                            )}
                        </p>
                    </div>

                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            value={coverageSearch}
                            onChange={(e) => setCoverageSearch(e.target.value)}
                            placeholder={t(
                                'config.wizard.coverage.searchCoverages',
                                'Search coverages...'
                            )}
                            className="pl-9 pr-4 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {filteredCoverages.map((coverage) => (
                        <CoverageCard
                            key={coverage.id}
                            id={coverage.id}
                            name={coverage.name}
                            icon={coverage.icon}
                            color={coverage.color}
                            selected={coverages.includes(coverage.id)}
                            onToggle={() => toggleCoverage(coverage.id)}
                        />
                    ))}
                </div>

                {filteredCoverages.length === 0 && (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        {t(
                            'config.wizard.coverage.noCoveragesFound',
                            'No coverages found matching your search'
                        )}
                    </div>
                )}

                {coverages.length > 0 && (
                    <div className="mt-4 p-4 bg-primary-50 dark:bg-primary-900-20 rounded-xl border border-primary-200 dark:border-primary-800">
                        <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300 font-medium mb-2">
                            <Shield className="w-4 h-4" />
                            {coverages.length}{' '}
                            {t(
                                'config.wizard.coverage.coveragesSelected',
                                'coverages selected'
                            )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {coverages.map((id: string) => {
                                const coverage = COVERAGE_TEMPLATES.find(
                                    (c) => c.id === id
                                )
                                if (!coverage) return null
                                const Icon = coverage.icon
                                return (
                                    <span
                                        key={id}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 rounded-lg text-sm text-gray-700 dark:text-gray-200"
                                    >
                                        <Icon className="w-3.5 h-3.5" />
                                        {coverage.name}
                                        <button
                                            onClick={() => toggleCoverage(id)}
                                            className="ml-1 text-gray-400 hover:text-rose-500"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </span>
                                )
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Info Box */}
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-800 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                        <h4 className="font-medium text-amber-900 dark:text-amber-200">
                            {t(
                                'config.wizard.coverage.noteTitle',
                                'Coverage Configuration'
                            )}
                        </h4>
                        <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                            {t(
                                'config.wizard.coverage.noteDesc',
                                'Detailed coverage settings including sum insured limits, deductibles, and sub-covers can be configured after the product is created from the Coverage Management section.'
                            )}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
