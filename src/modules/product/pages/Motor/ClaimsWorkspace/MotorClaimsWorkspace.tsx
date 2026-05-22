/**
 * MotorClaimsWorkspace
 * Agent-facing claims listing with KPI cards, filters, and table.
 */

import { AlertCircle, ArrowLeft, Plus, Search } from 'lucide-react'
import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { PATHS } from '@/routes/paths'

import { MOTOR_CLAIM_STATUS_OPTIONS } from '../types/motor.types'
import type { MotorClaimStatus } from '../types/motor.types'
import { ClaimKPICards, ClaimRow } from './components'
import { useMotorClaims } from './hooks/useMotorClaims'

const TYPE_OPTIONS = [
    { value: '', label: 'All Types' },
    { value: 'OD', label: 'OD — Own Damage' },
    { value: 'TP', label: 'TP — Third Party' },
    { value: 'PA', label: 'PA — Personal Accident' },
    { value: 'THEFT', label: 'Theft' },
]

// ─── Component ────────────────────────────────────────────────────────────────

export const MotorClaimsWorkspace = overridable('MotorClaimsWorkspace', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const {
        claims,
        kpi,
        statusFilter,
        setStatusFilter,
        typeFilter,
        setTypeFilter,
        searchQuery,
        setSearchQuery,
        handleViewClaim,
        handleIntimateNew,
    } = useMotorClaims()

    const filteredClaims = useMemo(() => {
        const q = searchQuery.toLowerCase()
        return claims.filter((claim) => {
            const matchesStatus =
                !statusFilter || claim.claimStatus === statusFilter
            const matchesType = !typeFilter || claim.claimType === typeFilter
            const matchesSearch =
                !q ||
                claim.claimNumber.toLowerCase().includes(q) ||
                claim.policyNumber.toLowerCase().includes(q) ||
                claim.registrationNumber.toLowerCase().includes(q)
            return matchesStatus && matchesType && matchesSearch
        })
    }, [claims, statusFilter, typeFilter, searchQuery])

    return (
        <ErrorBoundary label="Motor Claims Workspace">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Back navigation */}
                <button
                    type="button"
                    onClick={() => navigate(PATHS.PRODUCT.MOTOR_WORKSPACE)}
                    className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400
                               hover:text-gray-900 dark:hover:text-gray-100 mb-4 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('motor.claims.backToWorkspace', 'Back to Workspace')}
                </button>

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                            {t('motor.claims.title', 'Motor Claims')}
                        </h1>
                        <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'motor.claims.subtitle',
                                'Manage and track motor insurance claims'
                            )}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => handleIntimateNew()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                                   bg-primary-600 hover:bg-primary-700
                                   dark:bg-primary-500 dark:hover:bg-primary-600
                                   text-white font-medium text-sm transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        {t('motor.claims.intimateNew', 'Intimate New Claim')}
                    </button>
                </div>

                {/* KPI Cards */}
                <ClaimKPICards kpi={kpi} />

                {/* Filter Bar */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4 mb-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t(
                                    'motor.claims.searchPlaceholder',
                                    'Search by claim no, policy no, reg no...'
                                )}
                                className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-slate-600
                                           bg-gray-50 dark:bg-slate-700 text-gray-900 dark:text-gray-100
                                           placeholder-gray-400 dark:placeholder-slate-500
                                           focus:outline-none focus:ring-2 focus:ring-primary-500"
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                setStatusFilter(
                                    e.target.value as MotorClaimStatus | ''
                                )
                            }
                            className="px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-slate-600
                                       bg-gray-50 dark:bg-slate-700 text-gray-900 dark:text-gray-100
                                       focus:outline-none focus:ring-2 focus:ring-primary-500 sm:w-48"
                        >
                            {MOTOR_CLAIM_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        <select
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value)}
                            className="px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-slate-600
                                       bg-gray-50 dark:bg-slate-700 text-gray-900 dark:text-gray-100
                                       focus:outline-none focus:ring-2 focus:ring-primary-500 sm:w-44"
                        >
                            {TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Claims Table */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                    {filteredClaims.length === 0 ? (
                        <div className="py-16 text-center">
                            <AlertCircle className="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t('motor.claims.empty', 'No claims found')}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50 dark:bg-slate-700/50 border-b border-gray-200 dark:border-slate-700">
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t(
                                                'motor.claims.col.claimNo',
                                                'Claim No'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t(
                                                'motor.claims.col.policyNo',
                                                'Policy No'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t(
                                                'motor.claims.col.vehicle',
                                                'Vehicle'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t('motor.claims.col.type', 'Type')}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t(
                                                'motor.claims.col.lossType',
                                                'Loss Type'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t('motor.claims.col.date', 'Date')}
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t(
                                                'motor.claims.col.amount',
                                                'Amount'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t(
                                                'motor.claims.col.approved',
                                                'Approved'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t(
                                                'motor.claims.col.status',
                                                'Status'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {t(
                                                'motor.claims.col.actions',
                                                'Actions'
                                            )}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                    {filteredClaims.map((claim) => (
                                        <ClaimRow
                                            key={claim.claimId}
                                            claim={claim}
                                            onView={handleViewClaim}
                                        />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </ErrorBoundary>
    )
})
