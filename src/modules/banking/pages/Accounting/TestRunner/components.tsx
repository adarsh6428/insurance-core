/**
 * TestRunner UI Components
 * Memoized badge and status icon components
 */

import { memo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    CheckCircle2,
    XCircle,
    Loader2,
    SkipForward,
    CreditCard,
    Wallet,
    ArrowRightLeft,
    ChevronRight,
    CheckSquare,
    Square,
} from 'lucide-react'
import type {
    StepStatus,
    ScenarioStatus,
    InstrumentType,
    PurposeType,
    MappingType,
    ScenarioResult,
} from './types'
import type { ParsedScenario } from './postmanParser'

// Badge style configurations (defined once, not recreated on each render)
const INSTRUMENT_STYLES = {
    PYGT: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    CHEQ: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
} as const

const PURPOSE_STYLES = {
    NWBS: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    CHDP: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
    MIXED: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
} as const

const MAPPING_STYLES = {
    FULL: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    PARTIAL:
        'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    NA: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500',
} as const

const MAPPING_LABELS = {
    FULL: 'Full',
    PARTIAL: 'Partial',
    NA: 'N/A',
} as const

// Base badge className
const BADGE_BASE =
    'inline-flex items-center gap-1 px-2 py-0.5 rounded text-2xs font-bold uppercase tracking-wider'

/** Instrument badge (PYGT/CHEQ) */
export const InstrumentBadge = memo<{ type: InstrumentType }>(({ type }) => (
    <span className={`${BADGE_BASE} ${INSTRUMENT_STYLES[type]}`}>
        {type === 'PYGT' ? (
            <Wallet className="w-3 h-3" />
        ) : (
            <CreditCard className="w-3 h-3" />
        )}
        {type}
    </span>
))
InstrumentBadge.displayName = 'InstrumentBadge'

/** Purpose badge (NWBS/CHDP/MIXED) */
export const PurposeBadge = memo<{ type: PurposeType }>(({ type }) => (
    <span className={`${BADGE_BASE} ${PURPOSE_STYLES[type]}`}>
        {type === 'MIXED' && <ArrowRightLeft className="w-3 h-3" />}
        {type}
    </span>
))
PurposeBadge.displayName = 'PurposeBadge'

/** Mapping badge (FULL/PARTIAL/NA) */
export const MappingBadge = memo<{ type: MappingType }>(({ type }) => (
    <span className={`${BADGE_BASE} ${MAPPING_STYLES[type]}`}>
        {MAPPING_LABELS[type]}
    </span>
))
MappingBadge.displayName = 'MappingBadge'

/** Step status icon */
export const StepStatusIcon = memo<{ status: StepStatus }>(({ status }) => {
    switch (status) {
        case 'success':
            return <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        case 'error':
            return <XCircle className="w-4 h-4 text-rose-500" />
        case 'running':
            return <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
        case 'skipped':
            return <SkipForward className="w-4 h-4 text-amber-500" />
        default:
            return (
                <div className="w-4 h-4 rounded-full border-2 border-slate-300 dark:border-slate-600" />
            )
    }
})
StepStatusIcon.displayName = 'StepStatusIcon'

/** Scenario status icon (for Run All) */
export const ScenarioStatusIcon = memo<{ status: ScenarioStatus }>(
    ({ status }) => {
        switch (status) {
            case 'completed':
                return <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            case 'failed':
                return <XCircle className="w-4 h-4 text-rose-500" />
            case 'running':
                return (
                    <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                )
            case 'skipped':
                return <SkipForward className="w-4 h-4 text-amber-500" />
            default:
                return null
        }
    }
)
ScenarioStatusIcon.displayName = 'ScenarioStatusIcon'

/** Scenario number badge */
export const ScenarioNumber = memo<{ number: number; isSelected?: boolean }>(
    ({ number, isSelected }) => (
        <span
            className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shadow-xs transition-all ${
                isSelected
                    ? 'bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-primary-500/30'
                    : 'bg-linear-to-br from-slate-100 to-slate-200 dark:from-slate-600 dark:to-slate-700 text-slate-600 dark:text-slate-200 border border-slate-200/50 dark:border-slate-500/30'
            }`}
        >
            {number}
        </span>
    )
)
ScenarioNumber.displayName = 'ScenarioNumber'

/** Badge group for scenario (instrument + purpose + mapping) */
export const ScenarioBadges = memo<{
    instrument: InstrumentType
    purpose: PurposeType
    mapping: MappingType
}>(({ instrument, purpose, mapping }) => (
    <div className="flex items-center gap-1.5 flex-wrap">
        <InstrumentBadge type={instrument} />
        <PurposeBadge type={purpose} />
        <MappingBadge type={mapping} />
    </div>
))
ScenarioBadges.displayName = 'ScenarioBadges'

/** Props for ScenarioCard */
export interface ScenarioCardProps {
    scenario: ParsedScenario
    scenarioIndex: number
    isSelected: boolean
    isChecked: boolean
    isRunning: boolean
    isRunningAll: boolean
    batchStatus?: ScenarioResult['status']
    executionStatus?: 'completed' | 'failed' | null
    showInstrumentBadge?: boolean
    onToggleSelection: (scenarioId: string) => void
    onSelect: (scenario: ParsedScenario) => void
}

/** Reusable scenario card for flat and grouped views */
export const ScenarioCard = memo<ScenarioCardProps>(
    ({
        scenario,
        scenarioIndex,
        isSelected,
        isChecked,
        isRunning,
        isRunningAll,
        batchStatus,
        executionStatus,
        showInstrumentBadge = true,
        onToggleSelection,
        onSelect,
    }) => {
        const { t } = useTranslation()

        return (
            <div
                className={`flex items-start gap-2 p-3 rounded-xl border-2 transition-all duration-200 ${
                    isSelected
                        ? 'border-primary-500 bg-primary-50 dark:bg-slate-700 dark:border-primary-400'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/50'
                } ${isRunning ? 'opacity-60' : ''}`}
            >
                {/* Selection checkbox */}
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation()
                        onToggleSelection(scenario.id)
                    }}
                    disabled={isRunning || isRunningAll}
                    className="shrink-0 mt-0.5 p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                >
                    {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-primary-500" />
                    ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                    )}
                </button>

                {/* Scenario content - clickable to view details */}
                <button
                    type="button"
                    onClick={() => onSelect(scenario)}
                    disabled={isRunning}
                    className="flex-1 text-left min-w-0"
                >
                    <div className="flex items-start justify-between gap-2">
                        <ScenarioNumber
                            number={scenarioIndex + 1}
                            isSelected={isSelected}
                        />
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                                {showInstrumentBadge && (
                                    <InstrumentBadge
                                        type={scenario.instrument}
                                    />
                                )}
                                <PurposeBadge type={scenario.purpose} />
                                <MappingBadge type={scenario.mapping} />
                            </div>
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                                {scenario.description}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {scenario.steps.length}{' '}
                                {t('accounting.testRunner.steps', 'steps')}
                            </p>
                        </div>

                        {/* Batch execution status */}
                        {batchStatus && (
                            <ScenarioStatusIcon status={batchStatus} />
                        )}

                        {/* Single execution status */}
                        {!batchStatus && isSelected && (
                            <ChevronRight className="w-5 h-5 text-primary-500 shrink-0" />
                        )}
                        {!batchStatus && executionStatus === 'completed' && (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        )}
                        {!batchStatus && executionStatus === 'failed' && (
                            <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                        )}
                    </div>
                </button>
            </div>
        )
    }
)
ScenarioCard.displayName = 'ScenarioCard'
