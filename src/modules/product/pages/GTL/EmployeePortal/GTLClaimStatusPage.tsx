/**
 * GTLClaimStatusPage
 *
 * Track individual death benefit claim status with timeline,
 * claim details, and additional document upload capability.
 */
import {
    ArrowLeft,
    AlertCircle,
    Skull,
    IndianRupee,
    Calendar,
    User,
    Shield,
} from 'lucide-react'
import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { Button, IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import { ClaimDocumentUpload } from './components/ClaimDocumentUpload'
import { ClaimStatusTimeline } from './components/ClaimStatusTimeline'
import { useClaimStatus } from './hooks/useClaimStatus'
import {
    getStatusBadgeClasses,
    GTL_CLAIM_STATUS_LABELS,
    GTL_CLAIM_TYPE_LABELS,
} from './utils/claimStatusUtils'

// ============================================================================
// Component
// ============================================================================

export const GTLClaimStatusPage: React.FC = () => {
    const { t } = useTranslation()
    const { claimId } = useParams<{ claimId: string }>()
    const navigate = useNavigate()

    const { claim, isLoading, error } = useClaimStatus(claimId)

    const [additionalDocs, setAdditionalDocs] = React.useState<
        Array<{ documentType: string; fileName: string; uploadedAt?: string }>
    >([])

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    // ---- Empty state ----
    if (!claim) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t('gtl.claims.claimNotFound', 'Claim Not Found')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.claims.claimNotFoundDesc',
                            'The requested claim could not be loaded.'
                        )}
                    </p>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate('/product/gtl/employee/claims')}
                        className="mt-4"
                    >
                        {t('gtl.claims.backToClaims', 'Back to Claims')}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL Claim Status">
            <div className="space-y-5 p-6">
                {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Header */}
                <div className="flex items-center gap-3">
                    <IconButton
                        icon={<ArrowLeft />}
                        variant="ghost"
                        onClick={() => navigate('/product/gtl/employee/claims')}
                        className="text-slate-500! hover:bg-slate-100! dark:hover:bg-slate-700!"
                    />
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {claim.claimId}
                            </h2>
                            <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClasses(claim.status)}`}
                            >
                                {GTL_CLAIM_STATUS_LABELS[claim.status] ||
                                    claim.status}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t('gtl.claims.lastUpdated', 'Last updated')}:{' '}
                            {formatDate(claim.lastUpdated)}
                        </p>
                    </div>
                </div>

                {/* Claim Info Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                        <InfoItem
                            icon={<Shield className="h-4 w-4 text-blue-500" />}
                            label={t('gtl.claims.claimType', 'Claim Type')}
                            value={
                                GTL_CLAIM_TYPE_LABELS[claim.claimType] ||
                                claim.claimType
                            }
                        />
                        <InfoItem
                            icon={<Skull className="h-4 w-4 text-slate-500" />}
                            label={t('gtl.claims.deceased', 'Deceased')}
                            value={claim.deceasedName}
                        />
                        <InfoItem
                            icon={
                                <IndianRupee className="h-4 w-4 text-amber-500" />
                            }
                            label={t('gtl.claims.claimAmount', 'Claim Amount')}
                            value={formatAmount(claim.claimAmount)}
                        />
                        {claim.settledAmount !== undefined && (
                            <InfoItem
                                icon={
                                    <IndianRupee className="h-4 w-4 text-green-500" />
                                }
                                label={t(
                                    'gtl.claims.settledAmount',
                                    'Settled Amount'
                                )}
                                value={formatAmount(claim.settledAmount)}
                            />
                        )}
                        <InfoItem
                            icon={
                                <Calendar className="h-4 w-4 text-slate-500" />
                            }
                            label={t('gtl.claims.dateOfDeath', 'Date of Death')}
                            value={formatDate(claim.dateOfDeath)}
                        />
                        <InfoItem
                            icon={<User className="h-4 w-4 text-violet-500" />}
                            label={t('gtl.claims.submittedDate', 'Submitted')}
                            value={formatDate(claim.submittedDate)}
                        />
                    </div>
                </div>

                {/* Timeline */}
                <ClaimStatusTimeline
                    timeline={claim.timeline}
                    currentStatus={claim.status}
                />

                {/* Additional Document Upload */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'gtl.claims.uploadAdditionalDocs',
                            'Upload Additional Documents'
                        )}
                    </h3>
                    <ClaimDocumentUpload
                        documents={additionalDocs}
                        onAdd={(doc) =>
                            setAdditionalDocs((prev) => [...prev, doc])
                        }
                        onRemove={(idx) =>
                            setAdditionalDocs((prev) =>
                                prev.filter((_, i) => i !== idx)
                            )
                        }
                    />
                </div>
            </div>
        </ErrorBoundary>
    )
}

// ============================================================================
// Sub-component
// ============================================================================

const InfoItem: React.FC<{
    icon: React.ReactNode
    label: string
    value: string
}> = ({ icon, label, value }) => (
    <div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            {icon}
            {label}
        </div>
        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {value}
        </p>
    </div>
)
