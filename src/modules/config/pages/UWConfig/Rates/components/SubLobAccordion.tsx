import { ChevronRight, Eye } from 'lucide-react'
import clsx from 'clsx'
import { Badge } from '@/components/ui/Badge'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import type { ISubLobAccordionProps } from '../../../../types/UW/uwRates.types'
import { ProductList } from './ProductList'
import { Button } from '@nvest-solutions/common-react-components'

export function SubLobAccordion({
    subLob,
    subKey,
    lobValue,
    isExpanded,
    isEven,
    activeSelection,
    onToggle,
    onViewItem,
}: ISubLobAccordionProps) {
    const { t } = useTranslation()
    const hasProducts = (subLob?.products?.length ?? 0) > 0

    // Sub-LOB is active when it matches and no product is selected
    const isActive =
        activeSelection?.lob === lobValue &&
        activeSelection?.sublob === subLob?.subLobValue &&
        activeSelection?.productid == null

    return (
        <div>
            <div
                className={clsx(
                    'flex items-center gap-2.5 pl-12 pr-3 py-2.5 transition-colors',
                    isActive
                        ? 'bg-emerald-50/60 dark:bg-emerald-900/15'
                        : isEven
                          ? 'bg-gray-50/40 dark:bg-slate-800/40'
                          : 'bg-white dark:bg-slate-800',
                    !isActive && 'hover:bg-gray-50 dark:hover:bg-slate-750'
                )}
            >
                <div
                    className={clsx(
                        'w-1 h-5 rounded-full shrink-0 transition-colors',
                        isActive
                            ? 'bg-emerald-500 dark:bg-emerald-400'
                            : 'bg-emerald-400/60 dark:bg-emerald-500/50'
                    )}
                />
                <div className="min-w-0 flex-1 flex items-center gap-2">
                    <span
                        className={clsx(
                            'text-[13px] font-medium truncate transition-colors',
                            isActive
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-gray-700 dark:text-gray-300'
                        )}
                    >
                        {subLob?.subLobDisplay}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400 dark:text-gray-500">
                        ({subLob?.subLobValue})
                    </span>
                    <Badge
                        variant={isActive ? 'success' : 'secondary'}
                        size="xs"
                    >
                        {t('config.uw.subLob', 'Sub-LOB')}
                    </Badge>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                    {hasProducts ? (
                        <span className="text-[11px] tabular-nums text-gray-400 dark:text-gray-500 mr-1">
                            {subLob?.products?.length ?? 0}
                        </span>
                    ) : (
                        <span className="text-[11px] text-gray-300 dark:text-gray-600 italic mr-1">
                            {t('config.uw.empty', 'empty')}
                        </span>
                    )}
                    <div className="flex items-center gap-0.5 pl-1.5 border-l border-gray-150 dark:border-slate-700">
                        <TooltipIconButton
                            icon={<Eye className="w-3.5 h-3.5" />}
                            tooltip={t('config.uw.viewSubLob', 'View Sub-LOB')}
                            tooltipPosition="top"
                            onClick={() =>
                                onViewItem(
                                    lobValue,
                                    subLob?.subLobValue,
                                    null,
                                    null,
                                    null,
                                    null
                                )
                            }
                            className={clsx(
                                'p-1.5 rounded-lg transition-colors',
                                isActive
                                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-800/30'
                                    : 'text-gray-400 dark:text-gray-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20'
                            )}
                        />
                        {hasProducts ? (
                            <Button
                                variant="ghost"
                                onClick={() => onToggle(subKey)}
                                className={clsx(
                                    'p-1.5 rounded-lg transition-colors',
                                    isExpanded
                                        ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20'
                                        : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700'
                                )}
                            >
                                <ChevronRight
                                    className={clsx(
                                        'w-3.5 h-3.5 transition-transform duration-200',
                                        isExpanded && 'rotate-90'
                                    )}
                                />
                            </Button>
                        ) : null}
                    </div>
                </div>
            </div>

            {hasProducts ? (
                <div
                    className={clsx(
                        'grid transition-[grid-template-rows] duration-200',
                        isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    )}
                >
                    <div className="overflow-hidden">
                        <ProductList
                            products={subLob?.products ?? []}
                            lobValue={lobValue}
                            subLobValue={subLob?.subLobValue}
                            activeSelection={activeSelection}
                            onViewItem={onViewItem}
                        />
                    </div>
                </div>
            ) : null}
        </div>
    )
}
