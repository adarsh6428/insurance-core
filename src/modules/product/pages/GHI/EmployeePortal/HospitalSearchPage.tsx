/**
 * HospitalSearchPage
 *
 * Hospital finder with search bar, specialty filters, and results list.
 * Displays hospital cards with cashless badges and specialties.
 */
import React from 'react'
import { Search, Building2, Filter, XCircle, MapPin } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'

import { useHospitalSearch } from './hooks/useHospitalSearch'
import { HospitalCard } from './components/HospitalCard'

// ============================================================================
// Component
// ============================================================================

export const HospitalSearchPage: React.FC = () => {
    const { t } = useTranslation()

    const {
        results,
        searchQuery,
        setSearchQuery,
        selectedSpecialty,
        setSelectedSpecialty,
        specialtyOptions,
        totalResults,
        clearFilters,
    } = useHospitalSearch()

    const hasFilters = searchQuery || selectedSpecialty

    return (
        <div className="space-y-5 p-6">
            {/* ---- Header ---- */}
            <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-900/30">
                    <Building2 className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {t('ghi.employeePortal.findHospital', 'Find Hospital')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.hospitalSearchSubtitle',
                            'Search network hospitals for cashless treatment'
                        )}
                    </p>
                </div>
            </div>

            {/* ---- Search & Filters ---- */}
            <div className="flex flex-col gap-3 sm:flex-row">
                {/* Search bar */}
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder={t(
                            'ghi.employeePortal.searchPlaceholder',
                            'Search by city, pincode, or hospital name...'
                        )}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={
                            'w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm ' +
                            'text-slate-900 placeholder-slate-400 shadow-sm transition-colors ' +
                            'focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 ' +
                            'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 ' +
                            'dark:placeholder-slate-500 dark:focus:ring-blue-900/30'
                        }
                    />
                </div>

                {/* Specialty filter */}
                <div className="relative">
                    <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                        value={selectedSpecialty}
                        onChange={(e) => setSelectedSpecialty(e.target.value)}
                        className={
                            'appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-8 ' +
                            'text-sm text-slate-900 shadow-sm transition-colors ' +
                            'focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 ' +
                            'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 ' +
                            'dark:focus:ring-blue-900/30'
                        }
                    >
                        <option value="">
                            {t(
                                'ghi.employeePortal.allSpecialties',
                                'All Specialties'
                            )}
                        </option>
                        {specialtyOptions.map((specialty) => (
                            <option key={specialty} value={specialty}>
                                {specialty}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Clear filters */}
                {hasFilters && (
                    <button
                        type="button"
                        onClick={clearFilters}
                        className={
                            'flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 ' +
                            'text-sm text-slate-600 transition-colors hover:bg-slate-50 ' +
                            'dark:border-slate-600 dark:text-slate-400 dark:hover:bg-slate-700'
                        }
                    >
                        <XCircle className="h-4 w-4" />
                        {t('ghi.employeePortal.clear', 'Clear')}
                    </button>
                )}
            </div>

            {/* ---- Results Count ---- */}
            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {totalResults}{' '}
                    {t('ghi.employeePortal.hospitalsFound', 'hospitals found')}
                    {hasFilters && (
                        <span className="ml-1 text-slate-400">
                            ({t('ghi.employeePortal.filtered', 'filtered')})
                        </span>
                    )}
                </p>
            </div>

            {/* ---- Results List ---- */}
            {results.length > 0 ? (
                <div className="space-y-3">
                    {results.map((hospital) => (
                        <HospitalCard
                            key={hospital.hospitalId}
                            hospital={hospital}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-16">
                    <MapPin className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.employeePortal.noHospitals',
                            'No Hospitals Found'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.noHospitalsDesc',
                            'Try adjusting your search query or filters.'
                        )}
                    </p>
                </div>
            )}
        </div>
    )
}
