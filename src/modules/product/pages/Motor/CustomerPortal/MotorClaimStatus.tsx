import { ArrowLeft, Plus } from 'lucide-react'
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { PATHS } from '@/routes/paths'

import { CustomerClaimCard } from './components/CustomerClaimCard'
import type { IDemoClaimItem } from './components/CustomerClaimCard'

// ============ DEMO DATA ============

const DEMO_CLAIMS: IDemoClaimItem[] = [
    {
        claimId: 'CL1',
        claimNumber: 'CLM-2026-00156',
        claimType: 'OD',
        claimStatus: 'UNDER_REVIEW',
        registrationNumber: 'MH12AB1234',
        makeModel: 'Hyundai Creta',
        incidentDate: '2026-02-03',
        description: 'Flood Damage',
    },
    {
        claimId: 'CL2',
        claimNumber: 'CLM-2026-00201',
        claimType: 'PA',
        claimStatus: 'APPROVED',
        registrationNumber: 'MH12AB1234',
        makeModel: 'Hyundai Creta',
        incidentDate: '2026-02-03',
        description: 'Accident',
    },
    {
        claimId: 'CL3',
        claimNumber: 'CLM-2026-00278',
        claimType: 'TP',
        claimStatus: 'FILED',
        registrationNumber: 'MH12AB1234',
        makeModel: 'Hyundai Creta',
        incidentDate: '2026-03-01',
        description: 'Accident',
    },
    {
        claimId: 'CL4',
        claimNumber: 'CLM-2026-00089',
        claimType: 'OD',
        claimStatus: 'PAID',
        registrationNumber: 'MH12AB1234',
        makeModel: 'Hyundai Creta',
        incidentDate: '2026-01-28',
        description: 'Accident — rear-end collision on Expressway',
    },
    {
        claimId: 'CL5',
        claimNumber: 'CLM-2025-00512',
        claimType: 'OD',
        claimStatus: 'PAID',
        registrationNumber: 'KA01ST9012',
        makeModel: 'Bajaj Pulsar 150',
        incidentDate: '2025-11-08',
        description: 'Accident — skid on wet road, minor damage',
    },
    {
        claimId: 'CL6',
        claimNumber: 'CLM-2026-00299',
        claimType: 'OD',
        claimStatus: 'SURVEYOR_ASSIGNED',
        registrationNumber: 'MH01AB5678',
        makeModel: 'Maruti Brezza',
        incidentDate: '2026-03-06',
        description: 'Accident — side-swipe damage in parking lot',
    },
    {
        claimId: 'CL7',
        claimNumber: 'CLM-2026-00318',
        claimType: 'OD',
        claimStatus: 'SURVEY_PENDING',
        registrationNumber: 'MH02BC3456',
        makeModel: 'Toyota Fortuner',
        incidentDate: '2026-03-09',
        description: 'Natural calamity — hailstorm body damage',
    },
]

// ============ COMPONENT ============

export const MotorClaimStatus = overridable('MotorClaimStatus', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [expandedId, setExpandedId] = useState<string | null>(null)

    const handleToggle = (claimId: string) => {
        setExpandedId((prev) => (prev === claimId ? null : claimId))
    }

    return (
        <ErrorBoundary label="Motor Claim Status">
            <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
                {/* Header */}
                <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 lg:px-8 py-4">
                    <div className="max-w-3xl mx-auto">
                        <button
                            type="button"
                            onClick={() =>
                                navigate(PATHS.PRODUCT.MOTOR_CUSTOMER_DASHBOARD)
                            }
                            className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-2 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t('motor.customer.myDashboard', 'My Dashboard')}
                        </button>
                        <div className="flex items-center justify-between flex-wrap gap-3">
                            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                {t('motor.customer.claims.title', 'My Claims')}
                            </h1>
                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        `${PATHS.PRODUCT.MOTOR_CUSTOMER_CLAIMS}/intimate`
                                    )
                                }
                                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                {t(
                                    'motor.customer.claims.fileNew',
                                    'File New Claim'
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Claim cards */}
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-3">
                    {DEMO_CLAIMS.length === 0 ? (
                        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8 text-center">
                            <p className="text-slate-400 dark:text-slate-500 text-sm">
                                {t(
                                    'motor.customer.claims.empty',
                                    'No claims found. You can file a new claim using the button above.'
                                )}
                            </p>
                        </div>
                    ) : (
                        DEMO_CLAIMS.map((claim) => (
                            <CustomerClaimCard
                                key={claim.claimId}
                                claim={claim}
                                isExpanded={expandedId === claim.claimId}
                                onToggle={() => handleToggle(claim.claimId)}
                            />
                        ))
                    )}
                </div>
            </div>
        </ErrorBoundary>
    )
})
