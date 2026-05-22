/**
 * Motor Quotation Detail
 * Read-only view of a motor quotation with workflow action bar
 */
import React from 'react'
import { useParams } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { PageLoader } from '@/components/ui/loading'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'

import { MotorVehicleTag } from './components/MotorVehicleTag'
import { MotorUWActionBar } from './components/MotorUWActionBar'
import { useMotorQuotationInfo } from './hooks/queries/useMotorQueries'

export const MotorQuotationDetail = overridable('MotorQuotationDetail', () => {
    const { id } = useParams<{ id: string }>()
    const { t } = useTranslation()
    const { data, isLoading } = useMotorQuotationInfo(id ?? '', !!id)

    if (isLoading) return <PageLoader />

    return (
        <ErrorBoundary label="Motor Quotation Detail">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                <div className="max-w-6xl mx-auto space-y-6">
                    {/* Header */}
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                            {t('motor.detail.title', 'Quotation Detail')}
                        </h1>
                        {data && (
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                Ref:{' '}
                                {
                                    (data as Record<string, unknown>)
                                        ?.referencenumber as string
                                }
                            </p>
                        )}
                    </div>

                    {/* Two-column layout */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Left: Vehicle + Coverage info */}
                        <div className="lg:col-span-2 space-y-4">
                            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                                    {t(
                                        'motor.detail.vehicleInfo',
                                        'Vehicle Information'
                                    )}
                                </h2>
                                {id && <MotorVehicleTag quotationId={id} />}
                            </div>
                        </div>

                        {/* Right: Premium summary */}
                        <div className="space-y-4">
                            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                                    {t(
                                        'motor.detail.premiumSummary',
                                        'Premium Summary'
                                    )}
                                </h2>
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {t(
                                        'motor.detail.loadingPremium',
                                        'Premium details loading...'
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Workflow Action Bar */}
                    {id && <MotorUWActionBar quotationId={id} />}
                </div>
            </div>
        </ErrorBoundary>
    )
})
