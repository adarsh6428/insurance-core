/**
 * ReviewStep - Step 3 of Add Program Modal
 * Displays summary of all entered information for review
 * Migrated to React Hook Form (Phase 4B)
 */
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Check, FileText, Layers, Settings2 } from 'lucide-react'
import { useFormContext } from 'react-hook-form'
import type { ProgramFormData } from '../../types'

interface InfoRowProps {
    label: string
    value: string | undefined
}

function InfoRow({ label, value }: InfoRowProps) {
    return (
        <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700 last:border-b-0">
            <span className="text-sm text-slate-500 dark:text-slate-400">
                {label}
            </span>
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {value || '-'}
            </span>
        </div>
    )
}

interface SectionCardProps {
    title: string
    icon: React.ReactNode
    children: React.ReactNode
}

function SectionCard({ title, icon, children }: SectionCardProps) {
    return (
        <div
            className={clsx(
                'rounded-xl border border-slate-200 dark:border-slate-700',
                'bg-white dark:bg-slate-800',
                'overflow-hidden'
            )}
        >
            <div
                className={clsx(
                    'flex items-center gap-2 px-4 py-3',
                    'bg-slate-50 dark:bg-slate-800/50',
                    'border-b border-slate-200 dark:border-slate-700'
                )}
            >
                <div
                    className={clsx(
                        'w-7 h-7 rounded-lg flex items-center justify-center',
                        'bg-primary-100 dark:bg-primary-900/30',
                        'text-primary-600 dark:text-primary-400'
                    )}
                >
                    {icon}
                </div>
                <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                    {title}
                </h4>
                <div className="ml-auto">
                    <div
                        className={clsx(
                            'w-5 h-5 rounded-full flex items-center justify-center',
                            'bg-emerald-100 dark:bg-emerald-900/30',
                            'text-emerald-600 dark:text-emerald-400'
                        )}
                    >
                        <Check className="w-3 h-3" />
                    </div>
                </div>
            </div>
            <div className="px-4 py-2">{children}</div>
        </div>
    )
}

// Helper to format display values
function formatDate(dateString: string): string {
    if (!dateString) return '-'
    try {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        })
    } catch {
        return dateString
    }
}

export function ReviewStep() {
    const { t } = useTranslation()
    const { getValues } = useFormContext<ProgramFormData>()
    const formData = getValues()
    const { basicInfo, cessionConfig, nonProportionalTreaties } = formData

    // Calculate total treaties across all treaty types
    const totalTreaties = cessionConfig.selectedTreatyTypes.reduce(
        (acc, tt) => acc + tt.selectedTreaties.length,
        0
    )

    return (
        <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                {t(
                    'reinsurance.programs.form.reviewDescription',
                    'Please review the information below before submitting.'
                )}
            </p>

            {/* Basic Info Section */}
            <SectionCard
                title={t(
                    'reinsurance.programs.form.basicInfo',
                    'Basic Information'
                )}
                icon={<FileText className="w-4 h-4" />}
            >
                {basicInfo.programCode && (
                    <InfoRow
                        label={t(
                            'reinsurance.programs.form.programCode',
                            'Program Code'
                        )}
                        value={basicInfo.programCode}
                    />
                )}
                <InfoRow
                    label={t(
                        'reinsurance.programs.form.programName',
                        'Program Name'
                    )}
                    value={basicInfo.programName}
                />
                <InfoRow
                    label={t(
                        'reinsurance.programs.form.lob',
                        'Line of Business'
                    )}
                    value={basicInfo.lobName || basicInfo.lob}
                />
                <InfoRow
                    label={t(
                        'reinsurance.programs.form.effectivePeriod',
                        'Effective Period'
                    )}
                    value={
                        basicInfo.fromEffectiveDate
                            ? `${formatDate(basicInfo.fromEffectiveDate)}${basicInfo.toEffectiveDate ? ` to ${formatDate(basicInfo.toEffectiveDate)}` : ''}`
                            : '-'
                    }
                />
                {basicInfo.fromUwDate && (
                    <InfoRow
                        label={t(
                            'reinsurance.programs.form.underwritingPeriod',
                            'Underwriting Period'
                        )}
                        value={`${formatDate(basicInfo.fromUwDate)}${basicInfo.toUwDate ? ` to ${formatDate(basicInfo.toUwDate)}` : ''}`}
                    />
                )}
                {basicInfo.remarks && (
                    <InfoRow
                        label={t(
                            'reinsurance.programs.form.remarks',
                            'Remarks'
                        )}
                        value={basicInfo.remarks}
                    />
                )}
            </SectionCard>

            {/* Cession Configuration Section */}
            <SectionCard
                title={t(
                    'reinsurance.programs.form.cessionConfig',
                    'Cession Configuration'
                )}
                icon={<Settings2 className="w-4 h-4" />}
            >
                <InfoRow
                    label={t(
                        'reinsurance.programs.form.totalTreatyTypes',
                        'Total Layers Types'
                    )}
                    value={String(cessionConfig.selectedTreatyTypes.length)}
                />
                <InfoRow
                    label={t(
                        'reinsurance.programs.form.totalTreaties',
                        'Total Layers'
                    )}
                    value={String(totalTreaties)}
                />
                {cessionConfig.selectedTreatyTypes.length > 0 && (
                    <div className="mt-3 space-y-3">
                        {cessionConfig.selectedTreatyTypes.map((treatyType) => (
                            <div
                                key={treatyType.treatytypeid}
                                className="border border-slate-200 dark:border-slate-600 rounded-lg overflow-hidden"
                            >
                                {/* Treaty Type Header */}
                                <div className="px-3 py-2 bg-slate-100 dark:bg-slate-700/70 border-b border-slate-200 dark:border-slate-600">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                            {treatyType.treatytypename}
                                        </span>
                                        <span className="text-xs px-2 py-0.5 rounded bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400">
                                            {treatyType.treatytypecode}
                                        </span>
                                    </div>
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        {treatyType.selectedTreaties.length}{' '}
                                        {treatyType.selectedTreaties.length ===
                                        1
                                            ? 'Layer'
                                            : 'Layers'}
                                    </span>
                                </div>

                                {/* Treaties List */}
                                {treatyType.selectedTreaties.length > 0 && (
                                    <div className="divide-y divide-slate-100 dark:divide-slate-700">
                                        {treatyType.selectedTreaties.map(
                                            (treaty) => (
                                                <div
                                                    key={treaty.id}
                                                    className="px-3 py-2 bg-white dark:bg-slate-800"
                                                >
                                                    <div className="flex items-center gap-3 mb-1">
                                                        <span className="flex items-center justify-center w-5 h-5 bg-blue-100 dark:bg-blue-900/30 rounded-full text-blue-600 dark:text-blue-400 text-xs font-semibold">
                                                            {treaty.sequence}
                                                        </span>
                                                        <div className="flex-1 min-w-0">
                                                            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                                                {
                                                                    treaty.treatyCode
                                                                }
                                                            </span>
                                                            <span className="text-sm text-slate-500 dark:text-slate-400 ml-2">
                                                                {
                                                                    treaty.treatyName
                                                                }
                                                            </span>
                                                        </div>
                                                    </div>
                                                    {/* Cession Details */}
                                                    <div className="ml-8 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                                                        {treaty.cessionpercentage !==
                                                            null &&
                                                            treaty.cessionpercentage !==
                                                                0 && (
                                                                <span>
                                                                    Cession:{' '}
                                                                    <strong className="text-slate-900 dark:text-slate-100">
                                                                        {
                                                                            treaty.cessionpercentage
                                                                        }
                                                                        %
                                                                    </strong>
                                                                </span>
                                                            )}
                                                        {treaty.maxcessionlimit !==
                                                            null &&
                                                            treaty.maxcessionlimit !==
                                                                0 && (
                                                                <span>
                                                                    Max Limit:{' '}
                                                                    <strong className="text-slate-900 dark:text-slate-100">
                                                                        {treaty.maxcessionlimit.toLocaleString()}
                                                                    </strong>
                                                                </span>
                                                            )}
                                                        {treaty.retentionamount !==
                                                            null &&
                                                            treaty.retentionamount !==
                                                                0 && (
                                                                <span>
                                                                    Retention:{' '}
                                                                    <strong className="text-slate-900 dark:text-slate-100">
                                                                        {treaty.retentionamount.toLocaleString()}
                                                                    </strong>
                                                                </span>
                                                            )}
                                                        {treaty.surpluslinesize !==
                                                            null &&
                                                            treaty.surpluslinesize !==
                                                                0 && (
                                                                <span>
                                                                    Line Size:{' '}
                                                                    <strong className="text-slate-900 dark:text-slate-100">
                                                                        {treaty.surpluslinesize.toLocaleString()}
                                                                    </strong>
                                                                </span>
                                                            )}
                                                        {treaty.nooflines !==
                                                            null &&
                                                            treaty.nooflines !==
                                                                0 && (
                                                                <span>
                                                                    No. of
                                                                    Lines:{' '}
                                                                    <strong className="text-slate-900 dark:text-slate-100">
                                                                        {
                                                                            treaty.nooflines
                                                                        }
                                                                    </strong>
                                                                </span>
                                                            )}
                                                        {treaty.surplustotalcapacity !==
                                                            null &&
                                                            treaty.surplustotalcapacity !==
                                                                0 && (
                                                                <span>
                                                                    Total
                                                                    Capacity:{' '}
                                                                    <strong className="text-slate-900 dark:text-slate-100">
                                                                        {treaty.surplustotalcapacity.toLocaleString()}
                                                                    </strong>
                                                                </span>
                                                            )}
                                                    </div>
                                                    {/* Commission Overrides */}
                                                    {treaty.commissionOverrides &&
                                                        treaty
                                                            .commissionOverrides
                                                            .length > 0 && (
                                                            <div className="ml-8 mt-2 space-y-1">
                                                                <div className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-1">
                                                                    Commission
                                                                    Overrides:
                                                                </div>
                                                                {treaty.commissionOverrides.map(
                                                                    (
                                                                        co: any,
                                                                        idx: number
                                                                    ) => (
                                                                        <div
                                                                            key={
                                                                                idx
                                                                            }
                                                                            className="ml-2"
                                                                        >
                                                                            <div className="text-xs text-slate-600 dark:text-slate-400">
                                                                                •{' '}
                                                                                <strong className="text-slate-900 dark:text-slate-100">
                                                                                    {co.reinsurerName ||
                                                                                        co.reinsurerCode}
                                                                                </strong>

                                                                                :{' '}
                                                                                {co.commissionType ===
                                                                                'FIXED'
                                                                                    ? `Fixed ${co.fixedCommissionRate}%`
                                                                                    : 'Sliding Scale'}
                                                                                {co.isProfitCommission && (
                                                                                    <span className="text-green-600 dark:text-green-400">
                                                                                        {' '}
                                                                                        +
                                                                                        Profit
                                                                                    </span>
                                                                                )}
                                                                                {co.commissionSetups &&
                                                                                    co
                                                                                        .commissionSetups
                                                                                        .length >
                                                                                        0 && (
                                                                                        <span className="text-amber-600 dark:text-amber-400">
                                                                                            {' '}
                                                                                            (
                                                                                            {
                                                                                                co
                                                                                                    .commissionSetups
                                                                                                    .length
                                                                                            }{' '}
                                                                                            setup
                                                                                            {co
                                                                                                .commissionSetups
                                                                                                .length !==
                                                                                            1
                                                                                                ? 's'
                                                                                                : ''}

                                                                                            )
                                                                                        </span>
                                                                                    )}
                                                                            </div>
                                                                        </div>
                                                                    )
                                                                )}
                                                            </div>
                                                        )}
                                                </div>
                                            )
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </SectionCard>

            {/* Non-Proportional Treaties Section (Optional) */}
            {nonProportionalTreaties.length > 0 && (
                <SectionCard
                    title={t(
                        'reinsurance.programs.form.xolLayers',
                        'XOL Layer Arrangements'
                    )}
                    icon={<Layers className="w-4 h-4" />}
                >
                    <InfoRow
                        label={t(
                            'reinsurance.programs.form.totalLayers',
                            'Total Layers'
                        )}
                        value={String(nonProportionalTreaties.length)}
                    />
                    <div className="mt-3 space-y-2">
                        {nonProportionalTreaties.map((treaty) => (
                            <div
                                key={treaty.id}
                                className="py-2 px-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                        {treaty.treatyCode}{' '}
                                        {treaty.layerNumber
                                            ? `- Layer ${treaty.layerNumber}`
                                            : ''}
                                    </span>
                                    <span className="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
                                        {treaty.premiumType === 'flatpremium'
                                            ? 'Flat Premium'
                                            : 'Rate on Line'}
                                    </span>
                                </div>
                                {treaty.aggregateLimit !== null && (
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        Limit: {treaty.aggregateLimit}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}
        </div>
    )
}

export default ReviewStep
