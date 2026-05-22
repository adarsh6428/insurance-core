/**
 * UW Decision Support Panel
 * AI-assisted underwriting decision support — demo mode only.
 * Shows risk assessment, test recommendations, decision options,
 * product guidance, communications, and similar cases.
 */
import React, { useState } from 'react'
import { clsx } from 'clsx'
import {
    Shield,
    FlaskConical,
    Scale,
    Mail,
    History,
    AlertTriangle,
    ChevronDown,
    ChevronRight,
    Clock,
    FileText,
    Users,
    Activity,
    Sparkles,
    Lock,
    Pencil,
    Target,
    Info,
    CheckCircle,
    XCircle,
} from 'lucide-react'

import { Badge } from '@/components/ui/Badge'

import {
    DEMO_UW_DATA,
    type RiskSeverity,
    type TestRequirement,
    type TestYieldLevel,
    type DecisionOption,
} from './demoData'

// ─── Constants ───────────────────────────────────────────────────────────────

const SEVERITY_CONFIG: Record<
    RiskSeverity,
    { variant: 'danger' | 'warning' | 'info' | 'success'; label: string }
> = {
    critical: { variant: 'danger', label: 'Critical' },
    high: { variant: 'danger', label: 'High' },
    medium: { variant: 'warning', label: 'Medium' },
    low: { variant: 'info', label: 'Low' },
}

const REQUIREMENT_CONFIG: Record<
    TestRequirement,
    { variant: 'danger' | 'warning' | 'info'; label: string }
> = {
    mandatory: { variant: 'danger', label: 'Mandatory' },
    conditional: { variant: 'warning', label: 'Conditional' },
    suggested: { variant: 'info', label: 'Suggested' },
}

const YIELD_CONFIG: Record<TestYieldLevel, { color: string }> = {
    High: { color: 'text-emerald-600 dark:text-emerald-400' },
    Moderate: { color: 'text-amber-600 dark:text-amber-400' },
    Low: { color: 'text-slate-500 dark:text-slate-400' },
}

const DECISION_CONFIG: Record<
    DecisionOption,
    {
        variant: 'success' | 'warning' | 'danger' | 'info' | 'primary'
        icon: React.ReactNode
    }
> = {
    standard_acceptance: {
        variant: 'success',
        icon: <CheckCircle className="w-5 h-5" />,
    },
    modified_acceptance: {
        variant: 'warning',
        icon: <Scale className="w-5 h-5" />,
    },
    deferral: { variant: 'info', icon: <Clock className="w-5 h-5" /> },
    decline: { variant: 'danger', icon: <XCircle className="w-5 h-5" /> },
    referral: { variant: 'primary', icon: <Users className="w-5 h-5" /> },
}

const CATEGORY_COLORS: Record<string, string> = {
    risk_assessment:
        'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
    test_management:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    decision_making:
        'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
    communication:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    system: 'bg-slate-100 text-slate-700 dark:bg-slate-700/50 dark:text-slate-300',
}

type SubTab = 'risk' | 'tests' | 'decision' | 'communications' | 'history'

const SUB_TABS: { id: SubTab; label: string; icon: React.ReactNode }[] = [
    {
        id: 'risk',
        label: 'Risk Assessment',
        icon: <Shield className="w-4 h-4" />,
    },
    {
        id: 'tests',
        label: 'Tests',
        icon: <FlaskConical className="w-4 h-4" />,
    },
    { id: 'decision', label: 'Decision', icon: <Scale className="w-4 h-4" /> },
    {
        id: 'communications',
        label: 'Communications',
        icon: <Mail className="w-4 h-4" />,
    },
    { id: 'history', label: 'History', icon: <History className="w-4 h-4" /> },
]

// ─── Sub-Components ──────────────────────────────────────────────────────────

const ComplexityBadge: React.FC = () => {
    const { tier, confidence, factors } = DEMO_UW_DATA.complexity
    const tierColor =
        tier === 'Complex'
            ? 'from-rose-500 to-rose-600'
            : tier === 'Moderate'
              ? 'from-amber-500 to-amber-600'
              : 'from-emerald-500 to-emerald-600'

    return (
        <div
            className={clsx(
                'rounded-xl border p-4',
                'bg-white/80 dark:bg-slate-800/80',
                'border-slate-200/60 dark:border-slate-700/60'
            )}
        >
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                    <div
                        className={clsx(
                            'w-10 h-10 rounded-lg flex items-center justify-center',
                            'bg-gradient-to-br',
                            tierColor,
                            'text-white shadow-sm'
                        )}
                    >
                        <Target className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-medium">
                            Complexity
                        </p>
                        <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
                            {tier}
                        </p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Confidence
                    </p>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
                        {confidence}%
                    </p>
                </div>
            </div>
            {/* Confidence bar */}
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 mb-3">
                <div
                    className={clsx(
                        'h-full rounded-full bg-gradient-to-r transition-all',
                        tierColor
                    )}
                    style={{ width: `${confidence}%` }}
                />
            </div>
            <div className="flex flex-wrap gap-1.5">
                {factors.map((f, i) => (
                    <span
                        key={i}
                        className="px-2 py-0.5 text-xs rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                    >
                        {f}
                    </span>
                ))}
            </div>
        </div>
    )
}

// ─── Risk Tab ────────────────────────────────────────────────────────────────

const RiskTab: React.FC = () => {
    const [expandedGap, setExpandedGap] = useState<string | null>(null)

    const severityCounts = DEMO_UW_DATA.riskFactors.reduce(
        (acc, rf) => {
            acc[rf.severity] = (acc[rf.severity] || 0) + 1
            return acc
        },
        {} as Record<string, number>
    )

    return (
        <div className="space-y-5">
            <ComplexityBadge />

            {/* Risk Summary */}
            <div className="grid grid-cols-4 gap-3">
                {(['critical', 'high', 'medium', 'low'] as RiskSeverity[]).map(
                    (sev) => (
                        <div
                            key={sev}
                            className={clsx(
                                'rounded-lg border p-3 text-center',
                                'bg-white/60 dark:bg-slate-800/60',
                                'border-slate-200/60 dark:border-slate-700/60'
                            )}
                        >
                            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                                {severityCounts[sev] || 0}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                                {sev}
                            </p>
                        </div>
                    )
                )}
            </div>

            {/* Risk Factors */}
            <div>
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-rose-500" />
                    Identified Risk Factors
                </h4>
                <div className="space-y-2">
                    {DEMO_UW_DATA.riskFactors.map((rf) => {
                        const cfg = SEVERITY_CONFIG[rf.severity]
                        return (
                            <div
                                key={rf.id}
                                className={clsx(
                                    'rounded-xl border p-4',
                                    'bg-white/60 dark:bg-slate-800/60',
                                    'border-slate-200/60 dark:border-slate-700/60'
                                )}
                            >
                                <div className="flex items-start justify-between gap-3 mb-2">
                                    <div className="flex items-center gap-2">
                                        <Badge variant={cfg.variant} size="xs">
                                            {cfg.label}
                                        </Badge>
                                        <span className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                                            {rf.name}
                                        </span>
                                    </div>
                                    <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                                        {rf.confidence}% confidence
                                    </span>
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mb-1.5">
                                    {rf.description}
                                </p>
                                <div className="flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
                                    <span>{rf.category}</span>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <span>Source: {rf.source}</span>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Coverage Gaps */}
            {DEMO_UW_DATA.coverageGaps.length > 0 && (
                <div>
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        Coverage Gaps
                    </h4>
                    <div className="space-y-2">
                        {DEMO_UW_DATA.coverageGaps.map((gap, idx) => {
                            const isExpanded = expandedGap === gap.riskFactor
                            return (
                                <div
                                    key={idx}
                                    className={clsx(
                                        'rounded-xl border p-4 cursor-pointer transition-all',
                                        'bg-amber-50/30 dark:bg-amber-900/10',
                                        'border-amber-200/60 dark:border-amber-800/40',
                                        'hover:border-amber-300 dark:hover:border-amber-700'
                                    )}
                                    onClick={() =>
                                        setExpandedGap(
                                            isExpanded ? null : gap.riskFactor
                                        )
                                    }
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-medium text-sm text-amber-800 dark:text-amber-200">
                                            {gap.riskFactor}
                                        </span>
                                        {isExpanded ? (
                                            <ChevronDown className="w-4 h-4 text-amber-500" />
                                        ) : (
                                            <ChevronRight className="w-4 h-4 text-amber-500" />
                                        )}
                                    </div>
                                    {isExpanded && (
                                        <div className="mt-3 space-y-2">
                                            <div>
                                                <p className="text-xs font-medium text-amber-700 dark:text-amber-300 mb-1">
                                                    Missing Evidence:
                                                </p>
                                                <ul className="list-disc list-inside text-xs text-amber-600 dark:text-amber-400 space-y-0.5">
                                                    {gap.missingEvidence.map(
                                                        (e, i) => (
                                                            <li key={i}>{e}</li>
                                                        )
                                                    )}
                                                </ul>
                                            </div>
                                            <p className="text-xs text-amber-600 dark:text-amber-400 italic">
                                                Impact: {gap.impact}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Similar Cases */}
            <div>
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary-500" />
                    Similar Cases
                </h4>
                <div className="space-y-2">
                    {DEMO_UW_DATA.similarCases.map((sc) => (
                        <div
                            key={sc.caseId}
                            className={clsx(
                                'rounded-xl border p-3',
                                'bg-white/60 dark:bg-slate-800/60',
                                'border-slate-200/60 dark:border-slate-700/60'
                            )}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    {sc.caseId}
                                </span>
                                <div className="flex items-center gap-2">
                                    <div className="w-16 h-1.5 rounded-full bg-slate-100 dark:bg-slate-700">
                                        <div
                                            className="h-full rounded-full bg-primary-500"
                                            style={{
                                                width: `${sc.similarity}%`,
                                            }}
                                        />
                                    </div>
                                    <span className="text-xs font-medium text-primary-600 dark:text-primary-400">
                                        {sc.similarity}%
                                    </span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                                <span>{sc.outcome}</span>
                                <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                <span>Age {sc.ageAtApplication}</span>
                                <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                <span>
                                    SA{' '}
                                    {new Intl.NumberFormat('en-IN', {
                                        style: 'currency',
                                        currency: 'INR',
                                        maximumFractionDigits: 0,
                                    }).format(sc.sumAssured)}
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1 mt-2">
                                {sc.conditions.map((c, i) => (
                                    <span
                                        key={i}
                                        className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                                    >
                                        {c}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

// ─── Tests Tab ───────────────────────────────────────────────────────────────

const TestsTab: React.FC = () => {
    return (
        <div className="space-y-5">
            {/* Recommended Tests */}
            <div>
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-blue-500" />
                    Recommended Tests
                    <Badge variant="info" size="xs">
                        {DEMO_UW_DATA.testRecommendations.length}
                    </Badge>
                </h4>
                <div className="space-y-2">
                    {DEMO_UW_DATA.testRecommendations.map((test) => {
                        const reqCfg = REQUIREMENT_CONFIG[test.requirement]
                        const yieldCfg = YIELD_CONFIG[test.yieldPrediction]
                        const hasResult = DEMO_UW_DATA.testResults.find(
                            (r) => r.testCode === test.testCode
                        )

                        return (
                            <div
                                key={test.id}
                                className={clsx(
                                    'rounded-xl border p-4',
                                    'bg-white/60 dark:bg-slate-800/60',
                                    hasResult
                                        ? 'border-emerald-200/60 dark:border-emerald-800/40'
                                        : 'border-slate-200/60 dark:border-slate-700/60'
                                )}
                            >
                                <div className="flex items-start justify-between gap-3 mb-2">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                                                {test.testName}
                                            </span>
                                            <Badge
                                                variant={reqCfg.variant}
                                                size="xs"
                                            >
                                                {reqCfg.label}
                                            </Badge>
                                            {hasResult && (
                                                <Badge
                                                    variant="success"
                                                    size="xs"
                                                >
                                                    Result Received
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {test.testCode}
                                        </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <p
                                            className={clsx(
                                                'text-xs font-medium',
                                                yieldCfg.color
                                            )}
                                        >
                                            {test.yieldPrediction} Yield
                                        </p>
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                            ~{test.turnaroundDays}d turnaround
                                        </p>
                                    </div>
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">
                                    {test.reason}
                                </p>
                                <div className="flex flex-wrap gap-1">
                                    {test.yieldFactors.map((f, i) => (
                                        <span
                                            key={i}
                                            className="px-1.5 py-0.5 text-[10px] rounded bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-300"
                                        >
                                            {f}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Test Results */}
            {DEMO_UW_DATA.testResults.length > 0 && (
                <div>
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-500" />
                        Test Results
                        <Badge variant="success" size="xs">
                            {DEMO_UW_DATA.testResults.length} received
                        </Badge>
                    </h4>
                    <div className="overflow-x-auto -mx-1">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-700">
                                    <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                        Test
                                    </th>
                                    <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                        Result
                                    </th>
                                    <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                        Status
                                    </th>
                                    <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                        Date
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {DEMO_UW_DATA.testResults.map((tr) => (
                                    <tr
                                        key={tr.testCode}
                                        className="border-b border-slate-100 dark:border-slate-800 last:border-0"
                                    >
                                        <td className="py-2.5 px-3 font-medium text-slate-700 dark:text-slate-200">
                                            {tr.testName}
                                        </td>
                                        <td
                                            className={clsx(
                                                'py-2.5 px-3 text-xs',
                                                tr.isAbnormal
                                                    ? 'text-rose-600 dark:text-rose-400 font-medium'
                                                    : 'text-slate-600 dark:text-slate-300'
                                            )}
                                        >
                                            {tr.result}
                                        </td>
                                        <td className="py-2.5 px-3">
                                            <Badge
                                                variant={
                                                    tr.isAbnormal
                                                        ? 'danger'
                                                        : 'success'
                                                }
                                                size="xs"
                                            >
                                                {tr.isAbnormal
                                                    ? 'Abnormal'
                                                    : 'Normal'}
                                            </Badge>
                                        </td>
                                        <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400">
                                            {tr.date}
                                        </td>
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

// ─── Decision Tab ────────────────────────────────────────────────────────────

const DecisionTab: React.FC = () => {
    const [selectedOption, setSelectedOption] = useState<DecisionOption | null>(
        null
    )

    return (
        <div className="space-y-5">
            {/* Product-Specific Guidance */}
            <div>
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-violet-500" />
                    Product-Specific Guidance
                </h4>
                <div className="space-y-2">
                    {DEMO_UW_DATA.productGuidance.map((pg, idx) => (
                        <div
                            key={idx}
                            className={clsx(
                                'rounded-xl border p-4',
                                'bg-violet-50/30 dark:bg-violet-900/10',
                                'border-violet-200/40 dark:border-violet-800/30'
                            )}
                        >
                            <p className="font-semibold text-sm text-violet-800 dark:text-violet-200 mb-2">
                                {pg.riskFactor}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div>
                                    <span className="text-slate-500 dark:text-slate-400">
                                        Suggested Loading:
                                    </span>
                                    <p className="font-medium text-slate-700 dark:text-slate-200">
                                        {pg.suggestedLoadingRange}
                                    </p>
                                </div>
                                <div>
                                    <span className="text-slate-500 dark:text-slate-400">
                                        Waiting Period:
                                    </span>
                                    <p className="font-medium text-slate-700 dark:text-slate-200">
                                        {pg.waitingPeriod}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <span className="text-slate-500 dark:text-slate-400">
                                        Exclusion:
                                    </span>
                                    <p className="font-medium text-slate-700 dark:text-slate-200">
                                        {pg.exclusionConsideration}
                                    </p>
                                </div>
                            </div>
                            <p className="mt-2 text-xs text-violet-600 dark:text-violet-400 italic flex items-start gap-1.5">
                                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                {pg.advisoryNote}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Decision Options */}
            <div>
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                    <Scale className="w-4 h-4 text-primary-500" />
                    Decision Options
                </h4>
                <div className="space-y-2">
                    {DEMO_UW_DATA.decisionOptions.map((opt) => {
                        const cfg = DECISION_CONFIG[opt.type]
                        const isSelected = selectedOption === opt.type

                        return (
                            <div
                                key={opt.type}
                                className={clsx(
                                    'rounded-xl border p-4 cursor-pointer transition-all',
                                    'bg-white/60 dark:bg-slate-800/60',
                                    isSelected
                                        ? 'border-primary-400 dark:border-primary-500 ring-1 ring-primary-200 dark:ring-primary-800'
                                        : 'border-slate-200/60 dark:border-slate-700/60 hover:border-slate-300 dark:hover:border-slate-600',
                                    opt.isRecommended &&
                                        'ring-1 ring-amber-200/50 dark:ring-amber-800/30'
                                )}
                                onClick={() => setSelectedOption(opt.type)}
                            >
                                <div className="flex items-start gap-3">
                                    <div
                                        className={clsx(
                                            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                                            isSelected
                                                ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400'
                                                : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                                        )}
                                    >
                                        {cfg.icon}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                                                {opt.label}
                                            </span>
                                            {opt.isRecommended && (
                                                <Badge
                                                    variant="warning"
                                                    size="xs"
                                                    icon={
                                                        <Sparkles className="w-3 h-3" />
                                                    }
                                                >
                                                    Recommended
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                                            {opt.description}
                                        </p>
                                        {opt.conditions && (
                                            <ul className="space-y-0.5">
                                                {opt.conditions.map((c, i) => (
                                                    <li
                                                        key={i}
                                                        className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300"
                                                    >
                                                        <ChevronRight className="w-3 h-3 shrink-0 mt-0.5 text-slate-400" />
                                                        {c}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

// ─── Communications Tab ──────────────────────────────────────────────────────

const CommunicationsTab: React.FC = () => {
    const [selectedComm, setSelectedComm] = useState<string | null>(
        DEMO_UW_DATA.communications[0]?.id ?? null
    )

    const activeComm = DEMO_UW_DATA.communications.find(
        (c) => c.id === selectedComm
    )

    const statusConfig: Record<
        string,
        { variant: 'success' | 'warning' | 'info'; label: string }
    > = {
        sent: { variant: 'success', label: 'Sent' },
        approved: { variant: 'info', label: 'Approved' },
        draft: { variant: 'warning', label: 'Draft' },
    }

    return (
        <div className="space-y-4">
            {/* Communication List */}
            <div className="space-y-2">
                {DEMO_UW_DATA.communications.map((comm) => {
                    const sCfg = statusConfig[comm.status]
                    const isActive = selectedComm === comm.id
                    return (
                        <div
                            key={comm.id}
                            className={clsx(
                                'rounded-xl border p-3 cursor-pointer transition-all',
                                isActive
                                    ? 'border-primary-400 dark:border-primary-500 bg-primary-50/30 dark:bg-primary-900/10'
                                    : 'border-slate-200/60 dark:border-slate-700/60 bg-white/60 dark:bg-slate-800/60 hover:border-slate-300'
                            )}
                            onClick={() => setSelectedComm(comm.id)}
                        >
                            <div className="flex items-center justify-between mb-1">
                                <span className="font-medium text-sm text-slate-700 dark:text-slate-200">
                                    {comm.label}
                                </span>
                                <Badge variant={sCfg.variant} size="xs">
                                    {sCfg.label}
                                </Badge>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                                {comm.preview}
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                                {comm.createdAt}
                            </p>
                        </div>
                    )
                })}
            </div>

            {/* Active Communication Preview */}
            {activeComm && (
                <div
                    className={clsx(
                        'rounded-xl border p-4',
                        'bg-white dark:bg-slate-800',
                        'border-slate-200/60 dark:border-slate-700/60'
                    )}
                >
                    <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-100 mb-4">
                        {activeComm.label}
                    </h4>
                    <div className="space-y-4">
                        {activeComm.sections.map((section, idx) => (
                            <div
                                key={idx}
                                className={clsx(
                                    'rounded-lg border p-3',
                                    section.isLocked
                                        ? 'bg-slate-50/80 dark:bg-slate-700/30 border-slate-200/80 dark:border-slate-600/40'
                                        : 'bg-white dark:bg-slate-800 border-slate-200/40 dark:border-slate-700/40'
                                )}
                            >
                                <div className="flex items-center gap-2 mb-2">
                                    {section.isLocked ? (
                                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                                    ) : (
                                        <Pencil className="w-3.5 h-3.5 text-primary-400" />
                                    )}
                                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                        {section.title}
                                    </span>
                                    {section.isLocked && (
                                        <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                            (IRDAI — locked)
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                                    {section.content}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

// ─── History Tab ─────────────────────────────────────────────────────────────

const HistoryTab: React.FC = () => {
    return (
        <div className="space-y-1">
            {DEMO_UW_DATA.auditLog.map((entry, idx) => {
                const catColor =
                    CATEGORY_COLORS[entry.category] || CATEGORY_COLORS.system
                const isLast = idx === DEMO_UW_DATA.auditLog.length - 1

                return (
                    <div key={entry.id} className="flex gap-3">
                        {/* Timeline line */}
                        <div className="flex flex-col items-center">
                            <div
                                className={clsx(
                                    'w-2.5 h-2.5 rounded-full mt-1.5 shrink-0',
                                    catColor.split(' ').slice(0, 1).join(' '),
                                    'border-2 border-white dark:border-slate-900'
                                )}
                            />
                            {!isLast && (
                                <div className="w-px flex-1 bg-slate-200 dark:bg-slate-700" />
                            )}
                        </div>
                        {/* Content */}
                        <div className="pb-4 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    {entry.action}
                                </span>
                                <span
                                    className={clsx(
                                        'px-1.5 py-0.5 text-[10px] rounded font-medium',
                                        catColor
                                    )}
                                >
                                    {entry.category
                                        .replace(/_/g, ' ')
                                        .replace(/\b\w/g, (c) =>
                                            c.toUpperCase()
                                        )}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {entry.details}
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                                {entry.by} &middot; {entry.at}
                            </p>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export const UWDecisionSupport: React.FC = () => {
    const [activeSubTab, setActiveSubTab] = useState<SubTab>('risk')

    return (
        <div className="space-y-4">
            {/* Demo banner */}
            <div
                className={clsx(
                    'flex items-center gap-2 px-3 py-2 rounded-lg text-xs',
                    'bg-violet-50 dark:bg-violet-900/20',
                    'border border-violet-200/60 dark:border-violet-800/40',
                    'text-violet-700 dark:text-violet-300'
                )}
            >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                    <strong>AI UW Assist</strong> — Decision support powered by
                    rule engine + ML. All recommendations require human
                    approval.
                </span>
            </div>

            {/* Sub-tabs */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {SUB_TABS.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveSubTab(tab.id)}
                        className={clsx(
                            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all',
                            activeSubTab === tab.id
                                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50'
                        )}
                    >
                        {tab.icon}
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab content */}
            {activeSubTab === 'risk' && <RiskTab />}
            {activeSubTab === 'tests' && <TestsTab />}
            {activeSubTab === 'decision' && <DecisionTab />}
            {activeSubTab === 'communications' && <CommunicationsTab />}
            {activeSubTab === 'history' && <HistoryTab />}
        </div>
    )
}
