/**
 * Health Insurance Workspace
 * Entry point for the Health Insurance module — shows Policy Listing directly.
 */
import { HeartPulse, FileClock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { Button } from '@/components/ui/Button'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'

import { HealthPolicyListing } from './components/HealthPolicyListing'

// ─── Component ────────────────────────────────────────────────────────────────

export const HealthWorkspace = overridable('HealthInsuranceWorkspace', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    return (
        <ErrorBoundary label="Health Insurance Workspace">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                            <HeartPulse className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {t(
                                    'health.workspace.title',
                                    'Health Insurance'
                                )}
                            </h1>
                            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'health.workspace.subtitle',
                                    'Manage health insurance policies and endorsements'
                                )}
                            </p>
                        </div>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<FileClock className="w-4 h-4" />}
                        onClick={() =>
                            navigate('/product/health-ins/endorsements')
                        }
                    >
                        {t(
                            'health.workspace.viewEndorsements',
                            'View Endorsements'
                        )}
                    </Button>
                </div>

                <HealthPolicyListing />
            </div>
        </ErrorBoundary>
    )
})
