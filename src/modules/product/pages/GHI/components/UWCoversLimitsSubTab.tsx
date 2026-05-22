import React from 'react'
import { Shield, CheckCircle2, XCircle } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading'
import { SectionCard } from '@/components/ui/SectionCard'
import {
    KeyValueGrid,
    LimitDisplay,
} from '../NewBusiness/steps/components/CoverageDetailDisplay'
import type { ICoverageItem } from '../NewBusiness/utils/coverageDetail'
import type {
    ProductCoverageMap,
    ProductKeywordValue,
    ProductKeyword,
} from '@/services/productConfig/types'
import type { EditDrawerType } from '../types/ghiUW.types'
import { useUWCoversLimitsData } from '../hooks/useUWCoversLimitsData'

// =============================================================================
// Types
// =============================================================================

interface IUWCoversLimitsSubTabProps {
    groupId: string | undefined
    quotationId: string | undefined
    coverageMap: ProductCoverageMap[] | undefined
    keywordValues: Record<string, ProductKeywordValue[]> | undefined
    keywords: ProductKeyword[] | undefined
    onOpenEditDrawer: (type: EditDrawerType) => void
}

// =============================================================================
// Sub-components
// =============================================================================

const EnabledCoverageCard: React.FC<{
    item: ICoverageItem
    resolveDisplayValue: (key: string, value: unknown) => string | null
    resolveLabel: (key: string) => string | null
}> = ({ item, resolveDisplayValue, resolveLabel }) => {
    const hasConfig = Object.keys(item.values).length > 0

    return (
        <div className="rounded-xl border border-green-200/60 dark:border-green-800/30 bg-green-50/30 dark:bg-green-900/5 p-4 border-l-[3px] border-l-green-400 dark:border-l-green-500 space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {item.name}
                    </span>
                </div>
                <Badge variant="success" size="xs">
                    Enabled
                </Badge>
            </div>

            {/* Configuration */}
            {hasConfig && (
                <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                        Configuration
                    </p>
                    <KeyValueGrid
                        data={item.values}
                        resolveDisplayValue={resolveDisplayValue}
                        resolveLabel={resolveLabel}
                    />
                </div>
            )}

            {/* Limits */}
            {item.limits.length > 0 && (
                <LimitDisplay limits={item.limits} coverageCode={item.code} />
            )}
        </div>
    )
}

const DisabledCoverageCard: React.FC<{ item: ICoverageItem }> = ({ item }) => (
    <div className="rounded-xl border border-slate-200/60 dark:border-slate-700/40 bg-slate-50/30 dark:bg-slate-800/30 px-4 py-2.5">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <span className="text-sm text-slate-500 dark:text-slate-400">
                    {item.name}
                </span>
            </div>
            <Badge variant="default" size="xs">
                Disabled
            </Badge>
        </div>
    </div>
)

// =============================================================================
// Component
// =============================================================================

export const UWCoversLimitsSubTab: React.FC<IUWCoversLimitsSubTabProps> = ({
    groupId,
    quotationId,
    coverageMap,
    keywordValues,
    keywords,
    onOpenEditDrawer,
}) => {
    const { t } = useTranslation()
    const {
        coverageList,
        isLoading,
        enabledCount,
        disabledCount,
        resolveDisplayValue,
        resolveLabel,
    } = useUWCoversLimitsData({
        groupId,
        quotationId,
        coverageMap,
        keywordValues,
        keywords,
    })

    if (isLoading) {
        return <SectionLoader size="md" padding="lg" />
    }

    return (
        <SectionCard
            icon={Shield}
            title={t('ghi.uw.coveragesLimits', 'Coverages & Limits')}
            subtitle={`${enabledCount} enabled, ${disabledCount} disabled`}
            headerAction={
                <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => onOpenEditDrawer('coverage')}
                >
                    {t('ghi.uw.editCovers', 'Edit Covers')}
                </Button>
            }
        >
            {coverageList.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-sm text-slate-400 dark:text-slate-500">
                    {t('ghi.uw.noCoverageData', 'No coverage data available.')}
                </div>
            ) : (
                <div className="space-y-3">
                    {coverageList.map((item) =>
                        item.enabled ? (
                            <EnabledCoverageCard
                                key={item.code}
                                item={item}
                                resolveDisplayValue={resolveDisplayValue}
                                resolveLabel={resolveLabel}
                            />
                        ) : (
                            <DisabledCoverageCard key={item.code} item={item} />
                        )
                    )}
                </div>
            )}
        </SectionCard>
    )
}
