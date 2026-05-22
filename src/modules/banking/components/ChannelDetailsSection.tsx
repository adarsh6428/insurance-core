/**
 * Channel Details Section - Displays Intermediary and RM information
 * Shared component used in CashDepositDetail, BankGuaranteeDetail, CreditLineDetail
 */
import React, { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { User, Hash } from 'lucide-react'
import { normalizeRmDetails } from '@/utils/financeUtils'
import { InfoRow } from '@/components/ui'

interface IntermediaryDetails {
    intermediaryid?: string
    intermediaryname?: string
}

type RmDetails =
    | Array<{ rmid: string; rmname: string }>
    | { rmid?: string; rmname?: string }

interface ChannelDetailsSectionProps {
    intermediarydetails?: IntermediaryDetails
    rmdetails?: RmDetails
}

type HoveredColumn = 'id' | 'name' | null

export const ChannelDetailsSection: React.FC<ChannelDetailsSectionProps> = ({
    intermediarydetails,
    rmdetails,
}) => {
    const { t } = useTranslation()
    const [hoveredColumn, setHoveredColumn] = useState<HoveredColumn>(null)

    const rmList = normalizeRmDetails(rmdetails)
    const hasIntermediary = !!intermediarydetails?.intermediaryid
    const hasRm = rmList.length > 0

    if (!hasIntermediary && !hasRm) return null

    return (
        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-emerald-400/40 to-transparent pointer-events-none" />
            <div className="p-5 sm:p-6">
                <div className="flex items-center gap-3.5 mb-5">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-emerald-50 to-emerald-100/50 dark:from-slate-700 dark:to-slate-800 border border-emerald-100/50 dark:border-slate-600/50 shadow-xs text-emerald-600 dark:text-emerald-400">
                        <User className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                            {t('finance.channelDetails', 'Channel Details')}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            {t(
                                'finance.channelDetailsSubtitle',
                                'Intermediary and relationship manager information'
                            )}
                        </p>
                    </div>
                </div>
                <div className="space-y-5">
                    {/* Intermediary Subsection */}
                    {hasIntermediary && (
                        <div>
                            <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3 flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                {t('finance.intermediary', 'Intermediary')}
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <InfoRow
                                    icon={<Hash className="w-4 h-4" />}
                                    label={t(
                                        'finance.intermediaryId',
                                        'Intermediary ID'
                                    )}
                                    value={intermediarydetails!.intermediaryid}
                                    border={false}
                                />
                                <InfoRow
                                    icon={<User className="w-4 h-4" />}
                                    label={t(
                                        'finance.intermediaryName',
                                        'Intermediary Name'
                                    )}
                                    value={
                                        intermediarydetails!.intermediaryname ||
                                        '—'
                                    }
                                    border={false}
                                />
                            </div>
                        </div>
                    )}
                    {/* RM Subsection */}
                    {hasRm && (
                        <div>
                            <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3 flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                                {t(
                                    'finance.relationshipManagers',
                                    'Relationship Managers'
                                )}
                            </h4>
                            {/* Header Row */}
                            <div className="flex items-center gap-4 px-4 py-2 mb-2">
                                <div
                                    className="group flex items-center gap-2 min-w-[160px]"
                                    onMouseEnter={() => setHoveredColumn('id')}
                                    onMouseLeave={() => setHoveredColumn(null)}
                                >
                                    <Hash
                                        className={`w-4 h-4 transition-colors ${hoveredColumn === 'id' ? 'text-primary-500' : 'text-slate-400 dark:text-slate-500 group-hover:text-primary-500'}`}
                                    />
                                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        {t('finance.rmId', 'RM ID')}
                                    </span>
                                </div>
                                <div
                                    className="group flex items-center gap-2"
                                    onMouseEnter={() =>
                                        setHoveredColumn('name')
                                    }
                                    onMouseLeave={() => setHoveredColumn(null)}
                                >
                                    <User
                                        className={`w-4 h-4 transition-colors ${hoveredColumn === 'name' ? 'text-primary-500' : 'text-slate-400 dark:text-slate-500 group-hover:text-primary-500'}`}
                                    />
                                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        {t('finance.rmName', 'Name')}
                                    </span>
                                </div>
                            </div>
                            {/* Data Rows */}
                            <div className="space-y-2">
                                {rmList.map((rm, index) => (
                                    <div
                                        key={rm.rmid || index}
                                        className="flex items-center gap-4 px-4 py-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 hover:bg-secondary-50 hover:border-secondary-200 dark:hover:bg-slate-700 dark:hover:border-slate-600 transition-colors"
                                    >
                                        <div
                                            className="min-w-[160px]"
                                            onMouseEnter={() =>
                                                setHoveredColumn('id')
                                            }
                                            onMouseLeave={() =>
                                                setHoveredColumn(null)
                                            }
                                        >
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                {rm.rmid}
                                            </span>
                                        </div>
                                        <div
                                            onMouseEnter={() =>
                                                setHoveredColumn('name')
                                            }
                                            onMouseLeave={() =>
                                                setHoveredColumn(null)
                                            }
                                        >
                                            <span className="text-sm text-slate-600 dark:text-slate-300">
                                                {rm.rmname || '—'}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default ChannelDetailsSection
