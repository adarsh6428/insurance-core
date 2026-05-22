/**
 * Facultative Detail Page
 * Displays detailed view of a facultative placement with reinsurer-wise split
 */
import { facultativeService } from '@/services/reinsurance'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { ArrowLeft, ChevronRight, Edit, FileSpreadsheet } from 'lucide-react'
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { Link, useNavigate, useParams } from 'react-router-dom'

// Format currency
const formatCurrency = (value?: number): string => {
    if (value === undefined || value === null) return '-'
    return new Intl.NumberFormat('en-IN').format(value)
}

// Format SI in Lakhs
const formatSI = (value: number): string => {
    if (value >= 10000000) {
        return `${(value / 10000000).toFixed(0)} Cr`
    }
    if (value >= 100000) {
        return `Fac SI : ${(value / 100000).toFixed(0)} L`
    }
    return value.toLocaleString('en-IN')
}

// Format transaction type to readable text
const formatTransactionType = (type?: string): string => {
    if (!type) return 'New business'
    return type
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
}

// Calculate ageing from creation date
const calculateAgeing = (createdAt?: string): string => {
    if (!createdAt) return '0 days old'
    const created = new Date(createdAt)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - created.getTime())
    const daysOld = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return `${daysOld} days old`
}

export function FacultativeDetail() {
    const { t } = useTranslation()
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()

    const { data = null, isLoading } = useQuery({
        queryKey: queryKeys.reinsurance.facultative.detail(id ?? ''),
        queryFn: async () => {
            const result = await facultativeService.get(id!)
            return result || null
        },
        enabled: !!id,
        ...CACHE_TIMES.DETAIL,
    })

    // Calculate summary totals
    const summaryTotals = useMemo(() => {
        if (!data || !data.participants.length) {
            return {
                totalFacSA: 0,
                totalSIPlaced: 0,
                totalFacPremium: 0,
                noOfReinsurers: 0,
            }
        }
        const totalSIPlaced = data.participants.reduce(
            (sum, p) => sum + (p.si || 0),
            0
        )
        const totalFacPremium = data.participants.reduce(
            (sum, p) => sum + (p.finalPremium || 0),
            0
        )
        return {
            totalFacSA: data.facultativeAmount || 50000,
            totalSIPlaced,
            totalFacPremium,
            noOfReinsurers: data.participants.length,
        }
    }, [data])

    if (isLoading) {
        return (
            <div className="p-6">
                <div className="flex items-center justify-center py-20">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                        <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                        {t('common.loading', 'Loading...')}
                    </div>
                </div>
            </div>
        )
    }

    if (!data) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <FileSpreadsheet className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">
                        {t(
                            'reinsurance.pages.facultative.notFound',
                            'Facultative placement not found'
                        )}
                    </p>
                    <button
                        onClick={() => navigate('/reinsurance/facultative')}
                        className="mt-4 px-4 py-2 text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        {t('common.goBack', 'Go back to list')}
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="p-6">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm mb-6">
                <Link
                    to="/reinsurance/facultative"
                    className="text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                    {t('reinsurance.pages.facultative.title', 'Facultative')}
                </Link>
                <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                <span className="text-primary-600 dark:text-primary-400 font-medium">
                    {t(
                        'reinsurance.pages.facultative.reinsurerDistribution',
                        'Reinsurer distribution'
                    )}{' '}
                    - {data.treatyName || 'Fire & Property QS Treaty'}
                </span>
            </div>

            {/* Header Info Bar */}
            <div className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-4 mb-6">
                <div className="grid grid-cols-5 gap-6">
                    <div>
                        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                            {t(
                                'reinsurance.tables.headers.reference',
                                'Reference'
                            )}
                        </div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {data.placementCode}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                            {t(
                                'reinsurance.tables.headers.policyDetails',
                                'Policy Details'
                            )}
                        </div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {data.policyNumber}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                            {t(
                                'reinsurance.tables.headers.transaction',
                                'Transaction'
                            )}
                        </div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {formatTransactionType(data.transactionType)}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                            {t('reinsurance.tables.headers.si', 'SI')}
                        </div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {formatSI(data.facultativeAmount)}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">
                            {t('reinsurance.tables.headers.ageing', 'Ageing')}
                        </div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {calculateAgeing(data.createdAt)}
                        </div>
                    </div>
                </div>
            </div>

            {/* Proportionate Details */}
            <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                    {t(
                        'reinsurance.pages.facultative.proportionateDetails',
                        'Proportionate Details'
                    )}
                </h3>
                <div className="grid grid-cols-4 gap-6">
                    <div>
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                            {t('reinsurance.labels.treaty', 'Treaty')}
                        </div>
                        <div className="text-sm text-gray-900 dark:text-white">
                            {data.treatyName || 'Fire & Property QS'}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                            {t('reinsurance.labels.siCeded', 'SI Ceded')}
                        </div>
                        <div className="text-sm text-gray-900 dark:text-white">
                            {formatSI(data.siCeded || data.facultativeAmount)}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                            {t('reinsurance.labels.percentage', '%age')}
                        </div>
                        <div className="text-sm text-gray-900 dark:text-white">
                            {data.cessionPercentage || 4}%
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                            {t('reinsurance.labels.premium', 'Premium')}
                        </div>
                        <div className="text-sm text-gray-900 dark:text-white">
                            {formatCurrency(
                                data.treatyPremium || data.facultativePremium
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Reinsurer-wise Split */}
            <div className="mb-8">
                <div className="border-2 border-dashed border-primary-300 dark:border-primary-700 rounded-xl overflow-hidden">
                    <div className="bg-primary-50 dark:bg-primary-900/20 px-4 py-3 border-b border-primary-200 dark:border-primary-800">
                        <h3 className="text-lg font-semibold text-primary-700 dark:text-primary-300">
                            {t(
                                'reinsurance.pages.facultative.reinsurerWiseSplit',
                                'Reinsurer-wise Split'
                            )}
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-gray-200 dark:border-slate-700">
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'reinsurance.labels.reinsurer',
                                            'Reinsurer'
                                        )}{' '}
                                        ↓
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t('reinsurance.labels.si', 'SI')}
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'reinsurance.labels.ogrPrem',
                                            'OGR PREM'
                                        )}
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'reinsurance.labels.premiumType',
                                            'Premium Type'
                                        )}
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'reinsurance.labels.finalPrem',
                                            'Final Prem'
                                        )}
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {t(
                                            'reinsurance.labels.netEarning',
                                            'Net Earning'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                {data.participants.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-8 text-center text-gray-500 dark:text-gray-400"
                                        >
                                            {t(
                                                'reinsurance.pages.facultative.noParticipants',
                                                'No reinsurers assigned'
                                            )}
                                        </td>
                                    </tr>
                                ) : (
                                    data.participants.map((participant) => (
                                        <tr
                                            key={participant.id}
                                            className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                                        >
                                            <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                {participant.reinsurerName}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                {formatCurrency(participant.si)}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                {formatCurrency(
                                                    participant.ogrPremium
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                {participant.premiumType || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                {formatCurrency(
                                                    participant.finalPremium
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                                                {participant.netEarning !==
                                                    undefined &&
                                                participant.netEarning !== 0
                                                    ? participant.netEarning > 0
                                                        ? formatCurrency(
                                                              participant.netEarning
                                                          )
                                                        : `- ${formatCurrency(Math.abs(participant.netEarning))}`
                                                    : '-'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Premium Calculation Summary */}
            <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    {t(
                        'reinsurance.pages.facultative.premiumCalculationSummary',
                        'Premium Calculation Summary'
                    )}
                </h3>
                <div className="grid grid-cols-4 gap-4">
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                            {t('reinsurance.labels.totalFacSA', 'Total Fac SA')}
                        </div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">
                            ₹{formatCurrency(summaryTotals.totalFacSA)}
                        </div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                            {t(
                                'reinsurance.labels.totalSIPlaced',
                                'Total SI Placed'
                            )}
                        </div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">
                            ₹{formatCurrency(summaryTotals.totalSIPlaced)}
                        </div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                            {t(
                                'reinsurance.labels.totalFacPremium',
                                'Total Fac Premium'
                            )}
                        </div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">
                            ₹{formatCurrency(summaryTotals.totalFacPremium)}
                        </div>
                    </div>
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                        <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                            {t(
                                'reinsurance.labels.noOfReinsurers',
                                'No. of Reinsurers'
                            )}
                        </div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">
                            {String(summaryTotals.noOfReinsurers).padStart(
                                2,
                                '0'
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-3 pt-4 border-t border-gray-200 dark:border-slate-700">
                <button
                    onClick={() => navigate('/reinsurance/facultative')}
                    className="flex items-center gap-2 px-4 py-2.5 text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('common.back', 'Back')}
                </button>
                <button
                    onClick={() =>
                        navigate(`/reinsurance/facultative/${id}/edit`)
                    }
                    className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
                >
                    <Edit className="w-4 h-4" />
                    {t('common.edit', 'Edit')}
                </button>
            </div>
        </div>
    )
}

export default FacultativeDetail
