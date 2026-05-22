/**
 * Motor Quotation Listing
 * Filterable table with segment chips, status badges, and row actions
 */
import { Car, EyeIcon } from 'lucide-react'
import React, { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { formatCurrencyByCode } from '@/constants/currency'
import { PATHS } from '@/routes/paths'

import { useAllMotorQuotations } from '../hooks/queries/useMotorQueries'
import { useMotorStore } from '../store/motorStore'
import { MOTOR_SEGMENT_CONFIG } from '../constants/motor'
import type { IMotorQuotationRef, MotorSegment } from '../types/motor.types'

const SEGMENT_COLORS: Record<string, string> = {
    PC: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    TW: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    GCV: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
    PCV: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    MISC: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
}

const STATUS_COLORS: Record<string, string> = {
    DRFT: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
    QUOT: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    REFUW: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    APPR: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    REJT: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    ISSD: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
}

const MotorQuotationListing: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const workspaceFilters = useMotorStore((s) => s.workspaceFilters)
    const { data: quotations, isLoading } =
        useAllMotorQuotations(workspaceFilters)

    const handleOpen = useCallback(
        (q: IMotorQuotationRef) => {
            navigate(
                PATHS.PRODUCT.MOTOR_QUOTATION_DETAIL.replace(
                    ':id',
                    q.quotationId
                )
            )
        },
        [navigate]
    )

    if (isLoading) return <SectionLoader />

    const rows = quotations ?? []

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-700/50 border-b border-gray-200 dark:border-slate-700">
                            <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                                {t('motor.listing.refNo', 'Ref No.')}
                            </th>
                            <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                                {t('motor.listing.vehicle', 'Vehicle')}
                            </th>
                            <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                                {t('motor.listing.segment', 'Segment')}
                            </th>
                            <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                                {t('motor.listing.coverage', 'Coverage')}
                            </th>
                            <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                                {t('motor.listing.premium', 'Premium')}
                            </th>
                            <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                                {t('motor.listing.status', 'Status')}
                            </th>
                            <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                                {t('motor.listing.actions', 'Actions')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                        {rows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={7}
                                    className="px-4 py-16 text-center"
                                >
                                    <div className="flex flex-col items-center gap-3">
                                        <Car className="w-12 h-12 text-gray-300 dark:text-slate-600" />
                                        <p className="text-gray-500 dark:text-gray-400 font-medium">
                                            {t(
                                                'motor.listing.empty',
                                                'No quotations yet'
                                            )}
                                        </p>
                                        <p className="text-sm text-gray-400 dark:text-gray-500">
                                            {t(
                                                'motor.listing.emptyCta',
                                                'Start your first motor quote'
                                            )}
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            rows.map((q) => (
                                <tr
                                    key={q.quotationId}
                                    className="hover:bg-gray-50 dark:hover:bg-slate-700/30 cursor-pointer transition-colors"
                                    onClick={() => handleOpen(q)}
                                >
                                    <td className="px-4 py-3 font-mono text-xs text-gray-900 dark:text-gray-100">
                                        {q.referenceNumber}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-gray-900 dark:text-gray-100 font-mono text-xs">
                                            {q.vehicleRegistration}
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                            {q.vehicleMakeModel}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                                                        ${SEGMENT_COLORS[q.segment] ?? SEGMENT_COLORS.MISC}`}
                                        >
                                            {MOTOR_SEGMENT_CONFIG[
                                                q.segment as MotorSegment
                                            ]?.label ?? q.segment}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
                                        {q.coverageType}
                                    </td>
                                    <td className="px-4 py-3 text-right font-medium text-gray-900 dark:text-gray-100">
                                        {q.totalPremium
                                            ? formatCurrencyByCode(
                                                  q.totalPremium,
                                                  'INR',
                                                  true,
                                                  0
                                              )
                                            : '—'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                                                        ${STATUS_COLORS[q.status] ?? STATUS_COLORS.DRFT}`}
                                        >
                                            {q.status}
                                        </span>
                                    </td>
                                    <td
                                        className="px-4 py-3 text-right"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                type="button"
                                                onClick={() => handleOpen(q)}
                                                className="p-1.5 rounded-md text-gray-400 hover:text-gray-600
                                                           dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700
                                                           transition-colors"
                                                title={t('common.open', 'Open')}
                                            >
                                                <EyeIcon className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export { MotorQuotationListing }
