import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import type { TermListView } from '../types'
import { GRID_COLS } from '../constants'

export function TermColumnHeader({ view = 'all' }: { view?: TermListView }) {
    const { t } = useTranslation()
    const isProductView = view === 'product'
    const isLobOrProductView = view === 'lob' || view === 'product'
    const gridCols = isLobOrProductView
        ? GRID_COLS.lobProduct
        : GRID_COLS.default
    const hdr =
        'text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500'

    return (
        <div
            className={clsx(
                'grid items-center gap-x-4 px-5 py-2 border-b border-slate-100 dark:border-slate-700/40',
                gridCols
            )}
        >
            <span className={hdr}>
                {t('config.termsConditions.columns.code', 'Code')}
            </span>
            <span className={hdr}>
                {t('config.termsConditions.columns.description', 'Description')}
            </span>
            <span className={hdr}>
                {isProductView
                    ? t('config.termsConditions.columns.product', 'Product')
                    : t('config.termsConditions.columns.type', 'Type')}
            </span>
            {isLobOrProductView ? (
                <span className={hdr}>
                    {t('config.termsConditions.columns.lob', 'LOB')}
                </span>
            ) : null}
            <span className={clsx(hdr, 'text-center')}>
                {t('config.termsConditions.columns.required', 'Req')}
            </span>
            <span className={hdr}>
                {t('config.termsConditions.columns.category', 'Category')}
            </span>
            {!isLobOrProductView ? (
                <span className={hdr}>
                    {t('config.termsConditions.columns.effective', 'Effective')}
                </span>
            ) : null}
            <span />
        </div>
    )
}
