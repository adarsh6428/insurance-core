/**
 * Motor Workspace
 * Entry point for the Motor module — shows Policy Listing directly.
 */
import { Car, FileClock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { Button } from '@/components/ui/Button'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'
import { PATHS } from '@/routes/paths'

import { MotorPolicyListing } from './components/MotorPolicyListing'

// ─── Component ────────────────────────────────────────────────────────────────

export const MotorWorkspace = overridable('MotorWorkspace', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    return (
        <ErrorBoundary label="Motor Workspace">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                            <Car className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {t('motor.workspace.title', 'Motor Insurance')}
                            </h1>
                            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'motor.workspace.subtitle',
                                    'Manage motor insurance quotations and policies'
                                )}
                            </p>
                        </div>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<FileClock className="w-4 h-4" />}
                        onClick={() =>
                            navigate(PATHS.PRODUCT.MOTOR_CLAIMS_WORKSPACE)
                        }
                    >
                        {t('motor.workspace.viewClaims', 'View Claims')}
                    </Button>
                </div>

                <MotorPolicyListing />
            </div>
        </ErrorBoundary>
    )
})
