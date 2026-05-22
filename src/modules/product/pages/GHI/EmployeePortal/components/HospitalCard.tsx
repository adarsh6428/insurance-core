/**
 * HospitalCard Component
 *
 * Displays a hospital search result with name, address, specialties,
 * cashless badge, distance, and phone number.
 */
import React from 'react'
import { MapPin, Phone, Navigation, CheckCircle2, XCircle } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import type { IHospitalSearchResult } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface IHospitalCardProps {
    hospital: IHospitalSearchResult
}

// ============================================================================
// Component
// ============================================================================

export const HospitalCard: React.FC<IHospitalCardProps> = ({ hospital }) => {
    const { t } = useTranslation()

    return (
        <div
            className={
                'rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow ' +
                'hover:shadow-md dark:border-slate-700 dark:bg-slate-800'
            }
        >
            {/* Header: Name + Cashless badge */}
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {hospital.name}
                    </h4>
                    <div className="mt-1 flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {hospital.address}, {hospital.city},{' '}
                            {hospital.state} - {hospital.pincode}
                        </p>
                    </div>
                </div>

                {/* Cashless badge */}
                {hospital.isCashless ? (
                    <span
                        className={
                            'flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 ' +
                            'text-xs font-semibold text-emerald-700 ' +
                            'dark:bg-emerald-900/30 dark:text-emerald-400'
                        }
                    >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t('ghi.employeePortal.cashless', 'Cashless')}
                    </span>
                ) : (
                    <span
                        className={
                            'flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 ' +
                            'text-xs font-semibold text-amber-700 ' +
                            'dark:bg-amber-900/30 dark:text-amber-400'
                        }
                    >
                        <XCircle className="h-3.5 w-3.5" />
                        {t('ghi.employeePortal.nonCashless', 'Non-Cashless')}
                    </span>
                )}
            </div>

            {/* Specialties */}
            <div className="mt-3 flex flex-wrap gap-1.5">
                {hospital.specialties.map((specialty) => (
                    <span
                        key={`${hospital.hospitalId}-${specialty}`}
                        className={
                            'rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 ' +
                            'dark:bg-blue-900/20 dark:text-blue-400'
                        }
                    >
                        {specialty}
                    </span>
                ))}
            </div>

            {/* Footer: Distance + Phone */}
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-700">
                <div className="flex items-center gap-4">
                    {/* Distance */}
                    {hospital.distance !== undefined && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <Navigation className="h-3.5 w-3.5" />
                            <span>{hospital.distance} km</span>
                        </div>
                    )}

                    {/* Phone */}
                    {hospital.phone && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <Phone className="h-3.5 w-3.5" />
                            <span>{hospital.phone}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
