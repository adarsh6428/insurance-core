import { ChevronRight, Eye, Layers } from 'lucide-react'
import clsx from 'clsx'

import { Badge } from '@/components/ui/Badge'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import type { ILobAccordionProps } from '../../../../types/UW/uwRates.types'

import { SubLobAccordion } from './SubLobAccordion'
import { Button } from '@nvest-solutions/common-react-components'

export function LobAccordion({
    lob,
    isExpanded,
    expandedSubLobs,
    activeSelection,
    onToggleLob,
    onToggleSubLob,
    onViewItem,
}: ILobAccordionProps) {
    const { t } = useTranslation()
    const totalProducts = (lob?.subLobs ?? []).reduce(
        (sum, sub) => sum + (sub?.products?.length ?? 0),
        0
    )
    const hasData = (lob?.subLobs?.length ?? 0) > 0 && totalProducts > 0

    // LOB is active when it matches and no sublob/product is selected
    const isActive =
        activeSelection?.lob === lob?.lobValue &&
        !activeSelection?.sublob &&
        activeSelection?.productid == null

    return (
        <div
            className={clsx(
                'rounded-xl border overflow-hidden shadow-xs transition-all',
                isActive
                    ? 'border-primary-300 dark:border-primary-600/50 ring-2 ring-primary-100 dark:ring-primary-800/30'
                    : 'border-gray-200 dark:border-slate-700',
                'bg-white dark:bg-slate-800'
            )}
        >
            <div
                className={clsx(
                    'flex items-center gap-3 px-4 py-3 border-l-4 transition-colors',
                    isActive
                        ? 'bg-primary-50/60 dark:bg-primary-900/15 border-l-primary-600 dark:border-l-primary-400'
                        : 'bg-linear-to-r from-primary-50/40 to-transparent dark:from-primary-900/10 dark:to-transparent border-l-primary-500 dark:border-l-primary-400'
                )}
            >
                <div
                    className={clsx(
                        'w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 shadow-xs',
                        isActive
                            ? 'bg-primary-100 dark:bg-primary-800/40 border-primary-200 dark:border-primary-700/40'
                            : 'bg-white dark:bg-slate-800 border-primary-100 dark:border-primary-800/40'
                    )}
                >
                    <Layers className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                </div>
                <div className="min-w-0 flex-1 flex items-center gap-2">
                    <span
                        className={clsx(
                            'font-semibold text-[15px] truncate',
                            isActive
                                ? 'text-primary-700 dark:text-primary-300'
                                : 'text-gray-900 dark:text-white'
                        )}
                    >
                        {lob?.lobDisplay}
                    </span>
                    <span className="text-[11px] font-mono text-gray-400 dark:text-gray-500">
                        ({lob?.lobValue})
                    </span>
                    <Badge variant="primary" size="xs">
                        {t('config.uw.lob', 'LOB')}
                    </Badge>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {hasData ? (
                        <span className="text-[11px] tabular-nums text-gray-400 dark:text-gray-500">
                            {lob?.subLobs?.length ?? 0}{' '}
                            {t('config.uw.subLobs', 'sub-LOBs')} &middot;{' '}
                            {totalProducts}{' '}
                            {t('config.uw.products', 'products')}
                        </span>
                    ) : (
                        <span className="text-[11px] text-gray-300 dark:text-gray-600 italic">
                            {t('config.uw.noData', 'No data')}
                        </span>
                    )}
                    <div className="flex items-center gap-0.5 ml-1 pl-2 border-l border-gray-200 dark:border-slate-700">
                        <TooltipIconButton
                            icon={<Eye className="w-3.5 h-3.5" />}
                            tooltip={t('config.uw.viewLob', 'View LOB')}
                            tooltipPosition="top"
                            onClick={() =>
                                onViewItem(
                                    lob?.lobValue,
                                    null,
                                    null,
                                    null,
                                    null,
                                    null
                                )
                            }
                            className={clsx(
                                'p-1.5 rounded-lg transition-colors',
                                isActive
                                    ? 'text-primary-600 dark:text-primary-400 bg-primary-100 dark:bg-primary-800/30'
                                    : 'text-gray-400 dark:text-gray-500 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20'
                            )}
                        />
                        {hasData ? (
                            <Button
                                variant="ghost"
                                onClick={() => onToggleLob(lob?.lobValue)}
                                className={clsx(
                                    'p-1.5 rounded-lg transition-colors',
                                    isExpanded
                                        ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20'
                                        : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700'
                                )}
                            >
                                <ChevronRight
                                    className={clsx(
                                        'w-4 h-4 transition-transform duration-200',
                                        isExpanded && 'rotate-90'
                                    )}
                                />
                            </Button>
                        ) : null}
                    </div>
                </div>
            </div>

            {hasData ? (
                <div
                    className={clsx(
                        'grid transition-[grid-template-rows] duration-200',
                        isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    )}
                >
                    <div className="overflow-hidden">
                        <div className="border-t border-gray-100 dark:border-slate-700/60">
                            {(lob?.subLobs ?? []).map((sub, idx) => {
                                const subKey = `${lob?.lobValue}:${sub?.subLobValue}`
                                return (
                                    <SubLobAccordion
                                        key={subKey}
                                        subLob={sub}
                                        subKey={subKey}
                                        lobValue={lob?.lobValue}
                                        isExpanded={expandedSubLobs.has(subKey)}
                                        activeSelection={activeSelection}
                                        onToggle={onToggleSubLob}
                                        onViewItem={onViewItem}
                                        isEven={idx % 2 === 0}
                                    />
                                )
                            })}
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    )
}
