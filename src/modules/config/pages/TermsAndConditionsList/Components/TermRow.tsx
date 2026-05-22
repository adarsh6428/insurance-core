import { Eye, Edit3, Trash2, Tag, Calendar, CheckCircle2 } from 'lucide-react'
import { clsx } from 'clsx'
import { Badge, IconButton } from '@/components/ui'
import { formatDate } from '@/utils/formatters'
import { getLobDisplay } from '@/services/lobService'
import type { LobSubLobMasterItem } from '@/services/lobService'
import type {
    ITermConditionMasterResponse,
    TermType,
} from '../../../types/termsAndConditions.types'
import type { TermListView } from '../types'
import { TERM_TYPE_CONFIG, GRID_COLS } from '../constants'

export function TermRow({
    item,
    onView,
    onEdit,
    onDelete,
    isEven,
    view = 'all',
    lobSubLobData = [],
}: {
    item: ITermConditionMasterResponse
    onView: () => void
    onEdit: () => void
    onDelete: () => void
    isEven?: boolean
    view?: TermListView
    lobSubLobData?: LobSubLobMasterItem[]
}) {
    const rawType = item.termtype?.toUpperCase() as TermType
    const termType: TermType =
        rawType && rawType in TERM_TYPE_CONFIG ? rawType : 'CLAUSE'
    const termCfg = TERM_TYPE_CONFIG[termType]

    const isProductView = view === 'product'
    const isLobOrProductView = view === 'lob' || view === 'product'
    const hasEffectiveDates = item.fromeffectivedate || item.toeffectivedate

    const gridCols = isLobOrProductView
        ? GRID_COLS.lobProduct
        : GRID_COLS.default

    return (
        <div
            className={clsx(
                'grid items-center gap-x-4',
                gridCols,
                'px-5 py-2.5 transition-all duration-150 group',
                'border-l-2',
                termCfg.accentBorderLeft,
                isEven
                    ? 'bg-slate-50/40 dark:bg-slate-800/40'
                    : 'bg-white dark:bg-slate-800/20',
                'hover:bg-primary-50/60 dark:hover:bg-primary-900/10',
                'border-b border-slate-100/80 dark:border-slate-700/30 last:border-b-0'
            )}
        >
            {/* Code */}
            <span className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400 tracking-wide truncate">
                {item.termcode}
            </span>
            {/* Description */}
            <p className="text-[13px] leading-snug text-slate-700 dark:text-slate-200 truncate font-normal">
                {item.description1 || '—'}
            </p>
            {/* Type or ProductId */}
            {isProductView ? (
                <span className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400 truncate">
                    {item.productid || '—'}
                </span>
            ) : (
                <Badge variant={termCfg.badgeVariant} size="xs">
                    {termCfg.fallback}
                </Badge>
            )}
            {/* LOB (only in lob/product view) */}
            {isLobOrProductView && (
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                    {item.lob ? getLobDisplay(lobSubLobData, item.lob) : '—'}
                </span>
            )}
            {/* Mandatory */}
            <span className="flex justify-center">
                {item.mandatoryflag === 'Y' ? (
                    <CheckCircle2 className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                ) : (
                    <span className="w-4 h-4 rounded-full border border-slate-200 dark:border-slate-600" />
                )}
            </span>
            {/* Category */}
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                {item.category1 ? (
                    <>
                        <Tag className="w-3 h-3 shrink-0 text-slate-400 dark:text-slate-500" />
                        <span className="truncate">{item.category1}</span>
                    </>
                ) : (
                    <span className="text-slate-300 dark:text-slate-600">
                        —
                    </span>
                )}
            </span>
            {/* Date (only in all view) */}
            {!isLobOrProductView && (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {hasEffectiveDates ? (
                        <>
                            <Calendar className="w-3 h-3 shrink-0 text-slate-400 dark:text-slate-500" />
                            {formatDate(item.fromeffectivedate)}
                            {item.fromeffectivedate &&
                                item.toeffectivedate &&
                                ' – '}
                            {formatDate(item.toeffectivedate)}
                        </>
                    ) : (
                        <span className="text-slate-300 dark:text-slate-600">
                            —
                        </span>
                    )}
                </span>
            )}
            {/* Actions */}
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all duration-150 justify-end">
                <IconButton
                    icon={<Eye className="w-3.5 h-3.5" />}
                    variant="ghost"
                    size="sm"
                    onClick={onView}
                    aria-label="View"
                />
                <IconButton
                    icon={<Edit3 className="w-3.5 h-3.5" />}
                    variant="ghost"
                    size="sm"
                    onClick={onEdit}
                    aria-label="Edit"
                />
                <IconButton
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    variant="ghost"
                    size="sm"
                    onClick={onDelete}
                    aria-label="Delete"
                />
            </div>
        </div>
    )
}
