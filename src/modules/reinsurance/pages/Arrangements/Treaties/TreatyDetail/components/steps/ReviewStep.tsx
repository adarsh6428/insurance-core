/**
 * ReviewStep - Step 3 of AddTreatyModal
 * Uses useFormContext to read form values (Phase 4A migration)
 */
import { clsx } from 'clsx'
import {
    FileText,
    Settings,
    Calendar,
    DollarSign,
    Users,
    Percent,
    CheckCircle,
    AlertCircle,
} from 'lucide-react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import type { TreatyTypeFormData } from '../../../types'
import type { TreatyTypeMaster } from '@/types/reinsurance/masters.types'

interface ReviewStepProps {
    treatyTypeMasters?: TreatyTypeMaster[]
}

// Info Row Component
function InfoRow({
    label,
    value,
    highlight = false,
}: {
    label: string
    value: React.ReactNode
    highlight?: boolean
}) {
    return (
        <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700 last:border-0">
            <span className="text-sm text-slate-500 dark:text-slate-400">
                {label}
            </span>
            <span
                className={clsx(
                    'text-sm font-medium text-right',
                    highlight
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-slate-700 dark:text-slate-200'
                )}
            >
                {value || '-'}
            </span>
        </div>
    )
}

// Section Card Component
function SectionCard({
    icon: Icon,
    title,
    children,
    status,
}: {
    icon: React.ElementType
    title: string
    children: React.ReactNode
    status?: 'complete' | 'warning' | 'error'
}) {
    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                    <Icon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {title}
                    </span>
                </div>
                {status && (
                    <div
                        className={clsx(
                            'flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full',
                            status === 'complete' &&
                                'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
                            status === 'warning' &&
                                'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
                            status === 'error' &&
                                'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400'
                        )}
                    >
                        {status === 'complete' && (
                            <CheckCircle className="w-3 h-3" />
                        )}
                        {status === 'warning' && (
                            <AlertCircle className="w-3 h-3" />
                        )}
                        {status === 'error' && (
                            <AlertCircle className="w-3 h-3" />
                        )}
                        <span className="capitalize">{status}</span>
                    </div>
                )}
            </div>
            <div className="p-4">{children}</div>
        </div>
    )
}

export function ReviewStep({ treatyTypeMasters = [] }: ReviewStepProps) {
    const { t } = useTranslation()
    const {
        getValues,
        formState: { errors: rhfErrors },
    } = useFormContext<TreatyTypeFormData>()
    const formData = getValues()
    // Flatten RHF errors to simple string array for display
    const errorMessages = Object.values(rhfErrors)
        .map((e) =>
            e && typeof e === 'object' && 'message' in e ? e.message : ''
        )
        .filter(Boolean) as string[]
    const hasErrors = errorMessages.length > 0

    // Find treaty type master
    const treatyType = treatyTypeMasters.find(
        (tt) => tt.treatytypecode === formData.treatytypecode
    )
    const treatyTypeDisplay = treatyType
        ? `${treatyType.treatytypename} (${treatyType.treatytypecode})`
        : formData.treatytypecode

    // Calculate participation total
    const totalParticipation = formData.reinsurers.reduce(
        (sum, r) => sum + (r.participationpercent || 0),
        0
    )

    // Determine statuses
    const basicInfoComplete = formData.treatyname && formData.treatytypecode
    const classificationComplete =
        formData.businesstype && formData.reinsurancetype
    const periodComplete = formData.fromeffectivedate && formData.currencycode
    const reinsurerStatus =
        formData.reinsurers.length === 0
            ? 'warning'
            : totalParticipation === 100
              ? 'complete'
              : 'error'

    // Format date for display
    const formatDate = (dateStr: string) => {
        if (!dateStr) return '-'
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    // Format currency amount
    const formatAmount = (amount: number | '' | undefined) => {
        if (!amount) return '-'
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: formData.currencycode || 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        }).format(amount)
    }

    return (
        <div className="space-y-4">
            {/* Summary Banner */}
            <div
                className={clsx(
                    'p-4 rounded-lg border',
                    hasErrors
                        ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800'
                        : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
                )}
            >
                <div className="flex items-start gap-3">
                    {hasErrors ? (
                        <>
                            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            <div className="text-sm">
                                <p className="font-medium text-rose-700 dark:text-rose-300">
                                    {t(
                                        'reinsurance.treaty.reviewErrors',
                                        'Please fix the following errors'
                                    )}
                                </p>
                                <ul className="mt-1 list-disc list-inside text-rose-600 dark:text-rose-400">
                                    {errorMessages.map((error, idx) => (
                                        <li key={idx}>{error}</li>
                                    ))}
                                </ul>
                            </div>
                        </>
                    ) : (
                        <>
                            <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <div className="text-sm">
                                <p className="font-medium text-emerald-700 dark:text-emerald-300">
                                    {t(
                                        'reinsurance.treaty.reviewReady',
                                        'Ready to save'
                                    )}
                                </p>
                                <p className="text-emerald-600 dark:text-emerald-400">
                                    {t(
                                        'reinsurance.treaty.reviewReadyDescription',
                                        'Please review the information below and click Save to create the treaty.'
                                    )}
                                </p>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Basic Information */}
                <SectionCard
                    icon={FileText}
                    title={t(
                        'reinsurance.treaty.sections.basicInfo',
                        'Basic Information'
                    )}
                    status={basicInfoComplete ? 'complete' : 'error'}
                >
                    {formData.treatycode && (
                        <InfoRow
                            label={t(
                                'reinsurance.treaty.treatyCode',
                                'Treaty Code'
                            )}
                            value={formData.treatycode}
                            highlight
                        />
                    )}
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.treatyName',
                            'Treaty Name'
                        )}
                        value={formData.treatyname}
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.treatyType',
                            'Treaty Type'
                        )}
                        value={treatyTypeDisplay}
                        highlight
                    />
                    <InfoRow
                        label={t('reinsurance.treaty.treatyUin', 'Treaty UIN')}
                        value={formData.treatyuin}
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.isReciprocal',
                            'Reciprocal'
                        )}
                        value={formData.isreciprocal ? 'Yes' : 'No'}
                    />
                </SectionCard>

                {/* Classification */}
                <SectionCard
                    icon={Settings}
                    title={t(
                        'reinsurance.treaty.sections.classification',
                        'Classification'
                    )}
                    status={classificationComplete ? 'complete' : 'error'}
                >
                    <InfoRow
                        label={t('reinsurance.treaty.category', 'Category')}
                        value={
                            formData.treatycategory === 'proportional'
                                ? 'Proportional'
                                : 'Non Proportional'
                        }
                        highlight
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.businessType',
                            'Business Type'
                        )}
                        value={
                            formData.businesstype
                                ? formData.businesstype
                                      .charAt(0)
                                      .toUpperCase() +
                                  formData.businesstype.slice(1)
                                : ''
                        }
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.reinsuranceType',
                            'RI Type'
                        )}
                        value={
                            formData.reinsurancetype
                                ? formData.reinsurancetype
                                      .charAt(0)
                                      .toUpperCase() +
                                  formData.reinsurancetype.slice(1)
                                : ''
                        }
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.isRetrocession',
                            'Retrocession'
                        )}
                        value={formData.isretrocession ? 'Yes' : 'No'}
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.noticePeriod',
                            'Notice Period'
                        )}
                        value={
                            formData.noticeperiodforcancellation
                                ? `${formData.noticeperiodforcancellation} days`
                                : '-'
                        }
                    />
                </SectionCard>

                {/* Period & Currency */}
                <SectionCard
                    icon={Calendar}
                    title={t(
                        'reinsurance.treaty.sections.period',
                        'Period & Currency'
                    )}
                    status={periodComplete ? 'complete' : 'error'}
                >
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.effectivePeriod',
                            'Effective Period'
                        )}
                        value={
                            formData.fromeffectivedate
                                ? `${formatDate(formData.fromeffectivedate)}${formData.toeffectivedate ? ` to ${formatDate(formData.toeffectivedate)}` : ''}`
                                : '-'
                        }
                        highlight
                    />
                    {formData.fromunderwritingdate && (
                        <InfoRow
                            label={t(
                                'reinsurance.treaty.underwritingPeriod',
                                'Underwriting Period'
                            )}
                            value={`${formatDate(formData.fromunderwritingdate)}${formData.tounderwritingdate ? ` to ${formatDate(formData.tounderwritingdate)}` : ''}`}
                        />
                    )}
                    <InfoRow
                        label={t('reinsurance.treaty.currency', 'Currency')}
                        value={formData.currencycode}
                        highlight
                    />
                </SectionCard>

                {/* Settlement & Rate */}
                <SectionCard
                    icon={Settings}
                    title={t(
                        'reinsurance.treaty.sections.settlement',
                        'Settlement & Rate'
                    )}
                    status="complete"
                >
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.settlementFrequency',
                            'Settlement Frequency'
                        )}
                        value={formData.settlementfrequency}
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.accountingBasis',
                            'Accounting Basis'
                        )}
                        value={
                            formData.accountingbasis === 'cleancut'
                                ? 'Clean Cut'
                                : formData.accountingbasis === 'runoff'
                                  ? 'Run Off'
                                  : formData.accountingbasis === 'cutoff'
                                    ? 'Cut Off'
                                    : formData.accountingbasis
                                      ? (formData.accountingbasis as string)
                                            .charAt(0)
                                            .toUpperCase() +
                                        (
                                            formData.accountingbasis as string
                                        ).slice(1)
                                      : '-'
                        }
                    />
                    <InfoRow
                        label={t('reinsurance.treaty.rateBasis', 'Rate Basis')}
                        value={formData.ratebasis}
                        highlight
                    />
                    {formData.ratebasis === 'ONR' && (
                        <>
                            <InfoRow
                                label={t('reinsurance.treaty.rate', 'Rate')}
                                value={
                                    formData.rate ? `${formData.rate}%` : '-'
                                }
                            />
                            <InfoRow
                                label={t(
                                    'reinsurance.treaty.basisForCalculation',
                                    'Basis for Calculation'
                                )}
                                value={formData.basisforcalculation}
                            />
                        </>
                    )}
                </SectionCard>

                {/* Financial Limits */}
                <SectionCard
                    icon={DollarSign}
                    title={t(
                        'reinsurance.treaty.sections.financial',
                        'Financial Limits'
                    )}
                    status="complete"
                >
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.annualAggregateLimit',
                            'Annual Aggregate'
                        )}
                        value={formatAmount(
                            formData.aggregateannualtreatylimit
                        )}
                        highlight
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.premiumReserve',
                            'Premium Reserve'
                        )}
                        value={
                            formData.premiumreserve
                                ? `${formData.premiumreserve}%`
                                : '-'
                        }
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.premiumReserveHolding',
                            'Premium Reserve Holding'
                        )}
                        value={
                            formData.premiumreserveholdingperiod
                                ? `${formData.premiumreserveholdingperiod} days`
                                : '-'
                        }
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.lossReserve',
                            'Loss Reserve'
                        )}
                        value={
                            formData.lossreserve
                                ? `${formData.lossreserve}%`
                                : '-'
                        }
                    />
                    <InfoRow
                        label={t(
                            'reinsurance.treaty.lossReserveHolding',
                            'Loss Reserve Holding'
                        )}
                        value={
                            formData.lossreserveholdingperiod
                                ? `${formData.lossreserveholdingperiod} days`
                                : '-'
                        }
                    />
                </SectionCard>
            </div>

            {/* Reinsurer Participation */}
            <SectionCard
                icon={Users}
                title={t(
                    'reinsurance.treaty.sections.reinsurers',
                    'Reinsurer Participation'
                )}
                status={reinsurerStatus}
            >
                {formData.reinsurers.length > 0 ? (
                    <div className="space-y-3">
                        {/* Participation Summary */}
                        <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                            <span className="text-sm text-slate-600 dark:text-slate-400">
                                {t(
                                    'reinsurance.treaty.totalParticipation',
                                    'Total Participation'
                                )}
                            </span>
                            <span
                                className={clsx(
                                    'text-lg font-bold',
                                    totalParticipation === 100
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-rose-600 dark:text-rose-400'
                                )}
                            >
                                {totalParticipation.toFixed(2)}%
                            </span>
                        </div>

                        {/* Reinsurer Cards */}
                        {formData.reinsurers.map((reinsurer, index) => {
                            const hasCommissions =
                                reinsurer.commissions &&
                                reinsurer.commissions.length > 0
                            const hasProfitSharing =
                                reinsurer.profitSharingBands &&
                                reinsurer.profitSharingBands.length > 0

                            return (
                                <div
                                    key={index}
                                    className="p-4 bg-slate-50 dark:bg-slate-700/30 rounded-lg space-y-3"
                                >
                                    {/* Reinsurer Header */}
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                                                {reinsurer.reinsurername ||
                                                    reinsurer.reinsurercode}
                                            </span>
                                            <span
                                                className={clsx(
                                                    'px-2 py-0.5 text-xs rounded-full',
                                                    reinsurer.reinsurerrole ===
                                                        'LEAD'
                                                        ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                                                        : 'bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
                                                )}
                                            >
                                                {reinsurer.reinsurerrole ===
                                                'LEAD'
                                                    ? 'Leader'
                                                    : 'Follower'}
                                            </span>
                                            {reinsurer.isprofitcommission && (
                                                <span className="px-2 py-0.5 text-xs bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-full">
                                                    Profit Commission
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
                                            {reinsurer.participationpercent}%
                                        </span>
                                    </div>

                                    {/* Reinsurer Details Grid */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-sm">
                                        <div>
                                            <span className="text-slate-500 dark:text-slate-400">
                                                Commission:
                                            </span>
                                            <span className="ml-2 text-slate-700 dark:text-slate-200 font-medium">
                                                {reinsurer.commissiontype ===
                                                'FIXED'
                                                    ? `${reinsurer.fixedcommissionrate}% Fixed`
                                                    : 'Sliding Scale'}
                                            </span>
                                        </div>
                                        {reinsurer.brokername && (
                                            <div>
                                                <span className="text-slate-500 dark:text-slate-400">
                                                    Broker:
                                                </span>
                                                <span className="ml-2 text-slate-700 dark:text-slate-200">
                                                    {reinsurer.brokername}
                                                    {reinsurer.brokerpercentage >
                                                        0 &&
                                                        ` (${reinsurer.brokerpercentage}%)`}
                                                </span>
                                            </div>
                                        )}
                                        <div>
                                            <span className="text-slate-500 dark:text-slate-400">
                                                Settlement:
                                            </span>
                                            <span className="ml-2 text-slate-700 dark:text-slate-200">
                                                {reinsurer.settlementwith ===
                                                'BROKER'
                                                    ? 'Broker'
                                                    : 'Reinsurer'}
                                            </span>
                                        </div>
                                        {reinsurer.collateralflag && (
                                            <div>
                                                <span className="text-slate-500 dark:text-slate-400">
                                                    Collateral:
                                                </span>
                                                <span className="ml-2">
                                                    <span className="px-2 py-0.5 text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full">
                                                        {reinsurer.collateraltype ===
                                                        'letterofcredit'
                                                            ? 'Letter of Credit'
                                                            : `Withheld ${reinsurer.withheldpercentage}%`}
                                                    </span>
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Commission Configuration */}
                                    {(hasCommissions || hasProfitSharing) && (
                                        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-600 space-y-4">
                                            {/* Sliding Scale Commission */}
                                            {hasCommissions && (
                                                <div className="w-full">
                                                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                                                        Sliding Scale Commission
                                                        Bands
                                                    </div>
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-xs border-collapse">
                                                            <thead>
                                                                <tr className="bg-slate-100 dark:bg-slate-700">
                                                                    <th className="py-2 px-3 text-left font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                        From
                                                                        Loss
                                                                        Ratio
                                                                        (%)
                                                                    </th>
                                                                    <th className="py-2 px-3 text-left font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                        To Loss
                                                                        Ratio
                                                                        (%)
                                                                    </th>
                                                                    <th className="py-2 px-3 text-left font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                        Commission
                                                                        Rate (%)
                                                                    </th>
                                                                    <th className="py-2 px-3 text-left font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                        Sliding
                                                                        Scale
                                                                        Basis
                                                                    </th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {reinsurer.commissions.map(
                                                                    (
                                                                        comm,
                                                                        idx
                                                                    ) => (
                                                                        <tr
                                                                            key={
                                                                                idx
                                                                            }
                                                                            className="hover:bg-slate-50 dark:hover:bg-slate-700/50"
                                                                        >
                                                                            <td className="py-2 px-3 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                                {
                                                                                    comm.minpercentage
                                                                                }

                                                                                %
                                                                            </td>
                                                                            <td className="py-2 px-3 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                                {
                                                                                    comm.maxpercentage
                                                                                }

                                                                                %
                                                                            </td>
                                                                            <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600">
                                                                                {
                                                                                    comm.commissionrate
                                                                                }

                                                                                %
                                                                            </td>
                                                                            <td className="py-2 px-3 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-600">
                                                                                {comm.slidingscalebasis?.toUpperCase() ===
                                                                                    'LOSS' ||
                                                                                comm.slidingscalebasis?.toLowerCase() ===
                                                                                    'lossratio'
                                                                                    ? 'Loss Ratio'
                                                                                    : comm.slidingscalebasis?.toLowerCase() ===
                                                                                        'profit'
                                                                                      ? 'Profit'
                                                                                      : comm.slidingscalebasis?.toLowerCase() ===
                                                                                          'premium'
                                                                                        ? 'Premium'
                                                                                        : comm.slidingscalebasis ||
                                                                                          '-'}
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Profit Sharing */}
                                            {hasProfitSharing && (
                                                <div className="w-full">
                                                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                                                        Profit Commission Bands
                                                    </div>
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-xs border-collapse">
                                                            <thead>
                                                                <tr className="bg-slate-100 dark:bg-slate-700">
                                                                    <th className="py-2 px-3 text-left font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                        From
                                                                        Loss
                                                                        Ratio
                                                                        (%)
                                                                    </th>
                                                                    <th className="py-2 px-3 text-left font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                        To Loss
                                                                        Ratio
                                                                        (%)
                                                                    </th>
                                                                    <th className="py-2 px-3 text-left font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                        Profit
                                                                        Sharing
                                                                        (%)
                                                                    </th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {reinsurer.profitSharingBands.map(
                                                                    (
                                                                        band,
                                                                        idx
                                                                    ) => (
                                                                        <tr
                                                                            key={
                                                                                idx
                                                                            }
                                                                            className="hover:bg-slate-50 dark:hover:bg-slate-700/50"
                                                                        >
                                                                            <td className="py-2 px-3 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                                {
                                                                                    band.fromlossratio
                                                                                }

                                                                                %
                                                                            </td>
                                                                            <td className="py-2 px-3 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600">
                                                                                {
                                                                                    band.tolossratio
                                                                                }

                                                                                %
                                                                            </td>
                                                                            <td className="py-2 px-3 font-medium text-emerald-700 dark:text-emerald-400 border border-slate-300 dark:border-slate-600">
                                                                                {
                                                                                    band.profitsharingpercentage
                                                                                }

                                                                                %
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                ) : (
                    <div className="text-center py-6 text-slate-500 dark:text-slate-400">
                        <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>
                            {t(
                                'reinsurance.treaty.noReinsurers',
                                'No reinsurers added'
                            )}
                        </p>
                    </div>
                )}
            </SectionCard>

            {/* Commission Overrides */}
            {formData.commissionOverrides.length > 0 && (
                <SectionCard
                    icon={Percent}
                    title={t(
                        'reinsurance.treaty.sections.commissionOverrides',
                        'Commission Overrides'
                    )}
                    status="complete"
                >
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-600">
                                    <th className="py-2 px-3 text-left font-medium text-slate-600 dark:text-slate-400">
                                        {t(
                                            'reinsurance.treaty.reinsurer',
                                            'Reinsurer'
                                        )}
                                    </th>
                                    <th className="py-2 px-3 text-left font-medium text-slate-600 dark:text-slate-400">
                                        {t(
                                            'reinsurance.treaty.coverageGroup',
                                            'Coverage Group'
                                        )}
                                    </th>
                                    <th className="py-2 px-3 text-right font-medium text-slate-600 dark:text-slate-400">
                                        {t(
                                            'reinsurance.treaty.commission',
                                            'Commission'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {formData.commissionOverrides.map(
                                    (commission, index) => (
                                        <tr
                                            key={index}
                                            className="border-b border-slate-100 dark:border-slate-700 last:border-0"
                                        >
                                            <td className="py-2 px-3 text-slate-800 dark:text-slate-200">
                                                {commission.reinsurername ||
                                                    commission.reinsurercode}
                                            </td>
                                            <td className="py-2 px-3">
                                                <span className="px-2 py-0.5 text-xs bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 rounded-full">
                                                    {commission.coveragegroupname ||
                                                        commission.coveragegroupcode}
                                                </span>
                                            </td>
                                            <td className="py-2 px-3 text-right font-medium text-slate-700 dark:text-slate-200">
                                                {commission.commissiontype ===
                                                'FIXED'
                                                    ? `${commission.commissionrate}%`
                                                    : `${commission.minpercentage}-${commission.maxpercentage}%`}
                                            </td>
                                        </tr>
                                    )
                                )}
                            </tbody>
                        </table>
                    </div>
                </SectionCard>
            )}
        </div>
    )
}
