/**
 * General Tab - Treaty Setup Information
 * Displays data available from the TreatySetup API
 */
import type { TreatySetup } from '@/types/reinsurance/masters.types'
import { Calendar, Clock, DollarSign, FileText, Info, User } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface GeneralTabProps {
    treaty: TreatySetup
}

// Helper to determine if treaty type is proportional
const isProportionalTreatyType = (treatytypecode: string): boolean => {
    const proportionalTypes = [
        'QUOTASHARE',
        'SURPLUS',
        'OBLIGATORY',
        'NETRETENTION',
        'FACULTATIVE',
        'POOL',
    ]
    return proportionalTypes.includes(treatytypecode?.toUpperCase() || '')
}

interface SectionCardProps {
    icon: React.ReactNode
    title: string
    subtitle?: string
    accentColor: 'primary' | 'secondary'
    children: React.ReactNode
}

function SectionCard({
    icon,
    title,
    subtitle,
    accentColor,
    children,
}: SectionCardProps) {
    const accentColors = {
        primary: {
            line: 'via-blue-400/40',
            iconBg: 'from-blue-50 to-blue-100/50 dark:from-slate-700 dark:to-slate-800 border-blue-100/50 dark:border-slate-600/50',
            iconText: 'text-blue-600 dark:text-blue-400',
        },
        secondary: {
            line: 'via-purple-400/40',
            iconBg: 'from-purple-50 to-purple-100/50 dark:from-slate-700 dark:to-slate-800 border-purple-100/50 dark:border-slate-600/50',
            iconText: 'text-purple-600 dark:text-purple-400',
        },
    }

    const colors = accentColors[accentColor]

    return (
        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            {/* Top gradient accent line */}
            <div
                className={`absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent ${colors.line} to-transparent pointer-events-none`}
            />

            <div className="p-5 sm:p-6">
                {/* Section Header */}
                <div className="flex items-center gap-3.5 mb-5">
                    <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br ${colors.iconBg} border shadow-xs ${colors.iconText}`}
                    >
                        {icon}
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                            {title}
                        </h3>
                        {subtitle && (
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>

                {/* Content */}
                {children}
            </div>
        </div>
    )
}

interface FieldProps {
    label: string
    value: React.ReactNode
}

function Field({ label, value }: FieldProps) {
    return (
        <div className="group">
            <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {label}
                </span>
            </div>
            <div className="text-base font-medium text-slate-800 dark:text-slate-100">
                {value || '—'}
            </div>
        </div>
    )
}

function formatDate(dateString: string | null): string {
    if (!dateString) return '—'
    try {
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    } catch {
        return dateString
    }
}

export function GeneralTab({ treaty }: GeneralTabProps) {
    const { t } = useTranslation()

    const isProportional = isProportionalTreatyType(treaty.treatytypecode)
    const categoryLabel = isProportional
        ? t('reinsurance.pages.treaties.proportional', 'Proportional')
        : t('reinsurance.pages.treaties.nonProportional', 'Non-Proportional')

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Basic Information */}
            <SectionCard
                icon={<FileText className="w-5 h-5" />}
                title={t(
                    'reinsurance.pages.treaties.basicInformation',
                    'Basic Information'
                )}
                subtitle={t(
                    'reinsurance.pages.treaties.basicInfoSubtitle',
                    'Treaty identification and classification'
                )}
                accentColor="primary"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.treatyCode',
                            'Code'
                        )}
                        value={
                            <span className="font-mono bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                                {treaty.treatycode}
                            </span>
                        }
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.treatyName',
                            'Name'
                        )}
                        value={treaty.treatyname}
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.treatyType',
                            'Treaty Type'
                        )}
                        value={treaty.treatytypecode}
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.category',
                            'Category'
                        )}
                        value={
                            <span
                                className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                                    isProportional
                                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                        : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                                }`}
                            >
                                {categoryLabel}
                            </span>
                        }
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.businessType',
                            'Business Type'
                        )}
                        value={treaty.businesstype}
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.reinsuranceType',
                            'Reinsurance Type'
                        )}
                        value={treaty.reinsurancetype}
                    />
                    <Field
                        label={t('common.status', 'Status')}
                        value={
                            <span
                                className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${
                                    treaty.isactive
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                                }`}
                            >
                                {treaty.isactive
                                    ? t('common.active', 'Active')
                                    : t('common.inactive', 'Inactive')}
                            </span>
                        }
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.approvalStatus',
                            'Approval Status'
                        )}
                        value={
                            <span className="capitalize">
                                {treaty.approvalstatus}
                            </span>
                        }
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.currency',
                            'Currency'
                        )}
                        value={treaty.currencycode}
                    />
                </div>

                {/* Remarks */}
                {treaty.remarks && (
                    <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-700">
                        <Field
                            label={t('common.remarks', 'Remarks')}
                            value={treaty.remarks}
                        />
                    </div>
                )}
            </SectionCard>

            {/* Effective Period */}
            <SectionCard
                icon={<Clock className="w-5 h-5" />}
                title={t(
                    'reinsurance.pages.treaties.effectivePeriod',
                    'Effective Period'
                )}
                subtitle={t(
                    'reinsurance.pages.treaties.effectivePeriodSubtitle',
                    'Treaty validity and renewal information'
                )}
                accentColor="primary"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.fromDate',
                            'From Date'
                        )}
                        value={
                            <span className="flex items-center gap-1.5">
                                <Calendar className="w-4 h-4 text-slate-400" />
                                {formatDate(treaty.fromeffectivedate)}
                            </span>
                        }
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.toDate',
                            'To Date'
                        )}
                        value={
                            <span className="flex items-center gap-1.5">
                                <Calendar className="w-4 h-4 text-slate-400" />
                                {formatDate(treaty.toeffectivedate)}
                            </span>
                        }
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.underwritingYear',
                            'Underwriting Year'
                        )}
                        value={treaty.underwritingyear}
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.renewalDate',
                            'Renewal Date'
                        )}
                        value={
                            treaty.renewaldate ? (
                                <span className="flex items-center gap-1.5">
                                    <Calendar className="w-4 h-4 text-slate-400" />
                                    {formatDate(treaty.renewaldate)}
                                </span>
                            ) : (
                                '—'
                            )
                        }
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.reinsuranceMethod',
                            'Reinsurance Method'
                        )}
                        value={
                            <span className="capitalize">
                                {treaty.reinsurancemethod}
                            </span>
                        }
                    />
                    <Field
                        label={t(
                            'reinsurance.pages.treaties.rateBasis',
                            'Rate Basis'
                        )}
                        value={treaty.ratebasis}
                    />
                </div>
            </SectionCard>

            {/* Limits & Reserves */}
            {(treaty.treatylimit ||
                treaty.premiumreservepercentage ||
                treaty.lossreservepercentage) && (
                <SectionCard
                    icon={<DollarSign className="w-5 h-5" />}
                    title={t(
                        'reinsurance.pages.treaties.limitsReserves',
                        'Limits & Reserves'
                    )}
                    subtitle={t(
                        'reinsurance.pages.treaties.limitsReservesSubtitle',
                        'Treaty limits and reserve percentages'
                    )}
                    accentColor="primary"
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {treaty.treatylimit && (
                            <Field
                                label={t(
                                    'reinsurance.pages.treaties.treatyLimit',
                                    'Treaty Limit'
                                )}
                                value={treaty.treatylimit.toLocaleString()}
                            />
                        )}
                        {treaty.annualaggregatetreatylimit && (
                            <Field
                                label={t(
                                    'reinsurance.pages.treaties.annualAggregateLimit',
                                    'Annual Aggregate Limit'
                                )}
                                value={treaty.annualaggregatetreatylimit.toLocaleString()}
                            />
                        )}
                        {treaty.cashcalllimit && (
                            <Field
                                label={t(
                                    'reinsurance.pages.treaties.cashCallLimit',
                                    'Cash Call Limit'
                                )}
                                value={treaty.cashcalllimit.toLocaleString()}
                            />
                        )}
                        {treaty.premiumreservepercentage && (
                            <Field
                                label={t(
                                    'reinsurance.pages.treaties.premiumReserve',
                                    'Premium Reserve %'
                                )}
                                value={`${treaty.premiumreservepercentage}%`}
                            />
                        )}
                        {treaty.lossreservepercentage && (
                            <Field
                                label={t(
                                    'reinsurance.pages.treaties.lossReserve',
                                    'Loss Reserve %'
                                )}
                                value={`${treaty.lossreservepercentage}%`}
                            />
                        )}
                    </div>
                </SectionCard>
            )}

            {/* Audit Information */}
            <SectionCard
                icon={<Info className="w-5 h-5" />}
                title={t('common.auditInfo', 'Audit Information')}
                subtitle={t(
                    'common.auditInfoSubtitle',
                    'Record creation and modification details'
                )}
                accentColor="secondary"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <Field
                        label={t('common.createdBy', 'Created By')}
                        value={
                            <span className="flex items-center gap-1.5">
                                <User className="w-4 h-4 text-slate-400" />
                                {treaty.addedby}
                            </span>
                        }
                    />
                    <Field
                        label={t('common.createdDate', 'Created Date')}
                        value={
                            <span className="flex items-center gap-1.5">
                                <Calendar className="w-4 h-4 text-slate-400" />
                                {formatDate(treaty.addeddate)}
                            </span>
                        }
                    />
                    <Field
                        label={t('common.updatedBy', 'Updated By')}
                        value={
                            treaty.updatedby ? (
                                <span className="flex items-center gap-1.5">
                                    <User className="w-4 h-4 text-slate-400" />
                                    {treaty.updatedby}
                                </span>
                            ) : (
                                '—'
                            )
                        }
                    />
                    <Field
                        label={t('common.updatedDate', 'Updated Date')}
                        value={
                            treaty.updateddate ? (
                                <span className="flex items-center gap-1.5">
                                    <Calendar className="w-4 h-4 text-slate-400" />
                                    {formatDate(treaty.updateddate)}
                                </span>
                            ) : (
                                '—'
                            )
                        }
                    />
                </div>

                <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field
                        label={t('common.companyCode', 'Company Code')}
                        value={
                            <span className="font-mono bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-sm">
                                {treaty.companycode}
                            </span>
                        }
                    />
                    <Field
                        label={t('common.regCode', 'Reg Code')}
                        value={
                            <span className="font-mono bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-sm">
                                {treaty.regcode}
                            </span>
                        }
                    />
                </div>
            </SectionCard>
        </div>
    )
}
