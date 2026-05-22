import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useLanguage } from '@/context/LanguageContext'
import type { Period } from '@/types/reinsurance'
import { clsx } from 'clsx'
import {
    Calendar,
    Check,
    CheckCircle,
    Globe,
    Lock,
    Pencil,
    Star,
} from 'lucide-react'

interface PeriodViewModalProps {
    isOpen: boolean
    period: Period | null
    onClose: () => void
    onEdit: () => void
}

const formatDate = (date?: string) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

const getPeriodTypeLabel = (typeCode?: string) => {
    switch (typeCode) {
        case 'accountingyear':
            return 'Accounting Year'
        case 'uwyear':
            return 'Underwriting Year'
        case 'accountingperiod':
            return 'Accounting Period'
        default:
            return typeCode || '-'
    }
}

const getPeriodTypeBadgeClass = (typeCode?: string) => {
    switch (typeCode) {
        case 'accountingyear':
            return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
        case 'uwyear':
            return 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300'
        case 'accountingperiod':
            return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
        default:
            return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
    }
}

export const PeriodViewModal = ({
    isOpen,
    period,
    onClose,
    onEdit,
}: PeriodViewModalProps) => {
    const { t } = useLanguage()

    if (!period) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            closable
            title={t('reinsurance.pages.periods.viewPeriod', 'Period Details')}
            icon={<Calendar className="w-5 h-5" />}
            size="md"
            footer={
                <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.close', 'Close')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={onEdit}
                        icon={<Pencil />}
                    >
                        {t('common.edit', 'Edit')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-3">
                {/* Header Card */}
                <div className="flex items-start gap-3 p-3 bg-linear-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20 rounded-xl border border-primary-100 dark:border-primary-700/40">
                    <div className="p-2.5 bg-primary-100 dark:bg-primary-900/40 rounded-xl shrink-0">
                        <Calendar className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="font-mono text-sm font-medium text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/50 px-2 py-0.5 rounded">
                                {period.periodCode}
                            </span>
                            <span
                                className={clsx(
                                    'px-2 py-0.5 text-xs font-medium rounded-full',
                                    getPeriodTypeBadgeClass(
                                        period.periodTypeCode
                                    )
                                )}
                            >
                                {getPeriodTypeLabel(period.periodTypeCode)}
                            </span>
                            {period.isCurrent && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full">
                                    <Star className="w-3 h-3 fill-current" />
                                    Current
                                </span>
                            )}
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                            {period.periodName}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {formatDate(period.startDate)} –{' '}
                            {formatDate(period.endDate)}
                        </p>
                    </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-2">
                    <InfoItem
                        label="Start Date"
                        value={formatDate(period.startDate)}
                    />
                    <InfoItem
                        label="End Date"
                        value={formatDate(period.endDate)}
                    />
                    <InfoItem
                        label="Period Type"
                        value={getPeriodTypeLabel(period.periodTypeCode)}
                    />
                    {period.periodLevel && (
                        <InfoItem label="Level" value={period.periodLevel} />
                    )}
                    {period.countryCode && (
                        <InfoItem label="Country" value={period.countryCode} />
                    )}
                    {period.parentPeriodName && (
                        <InfoItem
                            label="Parent Period"
                            value={period.parentPeriodName}
                            fullWidth
                        />
                    )}
                </div>

                {/* Status Row */}
                <div className="flex items-center gap-3 pt-1">
                    {period.isClosed ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                            <Lock className="w-3.5 h-3.5" />
                            Closed
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle className="w-3.5 h-3.5" />
                            Open
                        </span>
                    )}
                    <span
                        className={clsx(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                            period.isActive
                                ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        )}
                    >
                        {period.isActive && <Check className="w-3.5 h-3.5" />}
                        {period.isActive
                            ? t('reinsurance.filters.active', 'Active')
                            : t('reinsurance.filters.inactive', 'Inactive')}
                    </span>
                    {period.isCurrent && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            Current Period
                        </span>
                    )}
                </div>
            </div>
        </Modal>
    )
}

interface InfoItemProps {
    label: string
    value: string
    fullWidth?: boolean
}

const InfoItem = ({ label, value, fullWidth }: InfoItemProps) => (
    <div
        className={clsx(
            'px-2 py-1.5 bg-slate-50 dark:bg-slate-700/50 rounded-md border border-transparent dark:border-slate-600/30',
            fullWidth && 'col-span-2'
        )}
    >
        <dt className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5">
            {label}
        </dt>
        <dd className="text-xs font-medium text-slate-800 dark:text-slate-200">
            {value}
        </dd>
    </div>
)
