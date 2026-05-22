import { Activity, Car } from 'lucide-react'
import React, { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { PATHS } from '@/routes/paths'

import { useMotorStore } from '../store/motorStore'
import { CustomerKPICards } from './components/CustomerKPICards'
import { CustomerPolicyCard } from './components/CustomerPolicyCard'
import { useMotorCustomerPortal } from './hooks/useMotorCustomerPortal'

export const MotorCustomerDashboard = overridable(
    'MotorCustomerDashboard',
    () => {
        const { t } = useTranslation()
        const navigate = useNavigate()

        const {
            customerName,
            policies,
            kpi,
            recentActivity,
            handleViewPolicy,
            handleFileClaim,
            handleViewDocuments,
        } = useMotorCustomerPortal()

        const handleGetQuote = useCallback(() => {
            useMotorStore.getState().reset()
            useMotorStore.getState().setActiveRole('CUSTOMER')
            navigate(`${PATHS.PRODUCT.MOTOR_CUSTOMER_QUOTE}?step=vehicle`)
        }, [navigate])

        const firstName = customerName.split(' ')[0]

        return (
            <ErrorBoundary label="Motor Customer Dashboard">
                <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
                    {/* Hero header bar */}
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-700 dark:from-blue-800 dark:to-indigo-900 px-4 sm:px-6 lg:px-8 py-8">
                        <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-4">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <Car className="w-5 h-5 text-blue-200" />
                                    <span className="text-blue-200 text-sm font-medium">
                                        {t(
                                            'motor.customer.dashboardLabel',
                                            'Motor Insurance Dashboard'
                                        )}
                                    </span>
                                </div>
                                <h1 className="text-2xl sm:text-3xl font-bold text-white">
                                    {t('motor.customer.hello', 'Hello')},{' '}
                                    {firstName} 👋
                                </h1>
                                <p className="text-blue-200 text-sm mt-1">
                                    {t(
                                        'motor.customer.dashboardSubtitle',
                                        'Your Motor Insurance Dashboard'
                                    )}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleGetQuote}
                                className="px-5 py-2.5 rounded-xl bg-white text-blue-700 font-semibold text-sm hover:bg-blue-50 transition-colors shadow-sm"
                            >
                                {t('motor.customer.getNewQuote', '+ New Quote')}
                            </button>
                        </div>
                    </div>

                    {/* Main content */}
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
                        {/* KPI cards */}
                        <CustomerKPICards
                            activePolicies={kpi.activePolicies}
                            openClaims={kpi.openClaims}
                            nextRenewal={kpi.nextRenewal}
                            totalPremiumPaid={kpi.totalPremiumPaid}
                        />

                        {/* My Policies */}
                        <section>
                            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
                                {t('motor.customer.myPolicies', 'My Policies')}
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {policies.map((policy) => (
                                    <CustomerPolicyCard
                                        key={policy.policyId}
                                        policy={policy}
                                        onView={() =>
                                            handleViewPolicy(policy.policyId)
                                        }
                                        onFileClaim={() =>
                                            handleFileClaim(policy.policyId)
                                        }
                                        onDocuments={() =>
                                            handleViewDocuments(policy.policyId)
                                        }
                                    />
                                ))}
                            </div>
                        </section>

                        {/* Recent Activity */}
                        <section>
                            <div className="flex items-center gap-2 mb-4">
                                <Activity className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                                    {t(
                                        'motor.customer.recentActivity',
                                        'Recent Activity'
                                    )}
                                </h2>
                            </div>
                            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
                                {recentActivity.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex items-start gap-3 px-4 py-3"
                                    >
                                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0 mt-1.5" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-slate-700 dark:text-slate-300">
                                                {item.description}
                                            </p>
                                        </div>
                                        <p className="text-xs text-slate-400 dark:text-slate-500 flex-shrink-0">
                                            {item.date}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                </div>
            </ErrorBoundary>
        )
    }
)
