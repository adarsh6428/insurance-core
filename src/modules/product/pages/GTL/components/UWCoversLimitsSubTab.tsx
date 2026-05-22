import { Shield, CheckCircle2, XCircle } from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import { GTL_RIDER_LABELS } from '../constants/gtl'
import type {
    IGTLUWQuoteData,
    IGTLUWCoverageFlag,
    GTLEditDrawerType,
} from '../types/gtlUW.types'

// =============================================================================
// Types
// =============================================================================

interface IUWCoversLimitsSubTabProps {
    quoteData: IGTLUWQuoteData
    onOpenEditDrawer: (type: GTLEditDrawerType) => void
}

// =============================================================================
// Sub-components
// =============================================================================

const EnabledCoverCard: React.FC<{
    flag: IGTLUWCoverageFlag
    quoteData: IGTLUWQuoteData
}> = ({ flag, quoteData }) => {
    const riderLabel = GTL_RIDER_LABELS[flag.code] ?? flag.label ?? flag.code
    const isBase = flag.code === 'BASEGTL'

    return (
        <div className="rounded-xl border border-green-200/60 dark:border-green-800/30 bg-green-50/30 dark:bg-green-900/5 p-4 border-l-[3px] border-l-green-400 dark:border-l-green-500 space-y-2">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {riderLabel}
                    </span>
                    {isBase && (
                        <Badge variant="primary" size="xs">
                            Base
                        </Badge>
                    )}
                </div>
                <Badge variant="success" size="xs">
                    Enabled
                </Badge>
            </div>

            {/* Show key metrics for base cover */}
            {isBase && (
                <div className="grid grid-cols-3 gap-3 mt-2">
                    <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 uppercase">
                            Total SA
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {formatCurrency(quoteData.totalSA)}
                        </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 uppercase">
                            FCL
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {formatCurrency(quoteData.freeCoverLimit)}
                        </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 uppercase">
                            Lives
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {quoteData.totalLives}
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}

const DisabledCoverCard: React.FC<{ flag: IGTLUWCoverageFlag }> = ({
    flag,
}) => {
    const riderLabel = GTL_RIDER_LABELS[flag.code] ?? flag.label ?? flag.code

    return (
        <div className="rounded-xl border border-slate-200/60 dark:border-slate-700/40 bg-slate-50/30 dark:bg-slate-800/30 px-4 py-2.5">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                        {riderLabel}
                    </span>
                </div>
                <Badge variant="default" size="xs">
                    Disabled
                </Badge>
            </div>
        </div>
    )
}

// =============================================================================
// Component
// =============================================================================

export const UWCoversLimitsSubTab: React.FC<IUWCoversLimitsSubTabProps> = ({
    quoteData,
    onOpenEditDrawer,
}) => {
    const { t } = useTranslation()

    const enabledFlags = quoteData.coverageFlags.filter((f) => f.isEnabled)
    const disabledFlags = quoteData.coverageFlags.filter((f) => !f.isEnabled)

    return (
        <SectionCard
            icon={Shield}
            title={t('gtl.uw.coveragesLimits', 'Coverages & Limits')}
            subtitle={`${enabledFlags.length} enabled, ${disabledFlags.length} disabled`}
            headerAction={
                <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => onOpenEditDrawer('coverage')}
                >
                    {t('gtl.uw.editCovers', 'Edit Covers')}
                </Button>
            }
        >
            {quoteData.coverageFlags.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-sm text-slate-400 dark:text-slate-500">
                    {t('gtl.uw.noCoverageData', 'No coverage data available.')}
                </div>
            ) : (
                <div className="space-y-3">
                    {enabledFlags.map((flag) => (
                        <EnabledCoverCard
                            key={flag.code}
                            flag={flag}
                            quoteData={quoteData}
                        />
                    ))}
                    {disabledFlags.map((flag) => (
                        <DisabledCoverCard key={flag.code} flag={flag} />
                    ))}
                </div>
            )}
        </SectionCard>
    )
}
