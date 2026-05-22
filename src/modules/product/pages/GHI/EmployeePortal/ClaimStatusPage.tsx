/**
 * ClaimStatusPage
 *
 * Track individual claim status with timeline, deficiency alerts,
 * and additional document upload capability.
 */
import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    ArrowLeft,
    AlertCircle,
    Building2,
    Stethoscope,
    IndianRupee,
    Calendar,
    AlertTriangle,
    FileText,
    Shield,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { formatAmount, formatDate } from '@/utils/formatters'
import {
    CLAIM_STATUS_LABELS,
    CLAIM_DOCUMENT_TYPE_LABELS,
} from '../types/ghiEmployeePortal.types'

import { useClaimStatus } from './hooks/useClaimStatus'
import { ClaimStatusTimeline } from './components/ClaimStatusTimeline'
import { ClaimDocumentUpload } from './components/ClaimDocumentUpload'
import { getStatusBadgeClasses } from './utils/claimStatusUtils'

// ============================================================================
// Component
// ============================================================================

export const ClaimStatusPage: React.FC = () => {
    const { t } = useTranslation()
    const { groupId, claimId } = useParams<{
        groupId: string
        claimId: string
    }>()
    const navigate = useNavigate()

    const { claim, isLoading, error } = useClaimStatus(claimId)

    const [additionalDocs, setAdditionalDocs] = React.useState<
        Array<{
            documentType:
                | 'PREAUTH_FORM'
                | 'DISCHARGE_SUMMARY'
                | 'BILLS'
                | 'PRESCRIPTION'
                | 'ID_PROOF'
                | 'OTHER'
            fileName: string
            uploadedAt?: string
        }>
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
                        {t(
                            'ghi.employeePortal.claimNotFound',
                            'Claim Not Found'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.claimNotFoundDesc',
                            'The requested claim could not be loaded.'
                        )}
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/product/ghi/employee/claims')}
                        className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                        {t('ghi.employeePortal.backToClaims', 'Back to Claims')}
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* Header */}
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => navigate('/product/ghi/employee/claims')}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                    <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="flex-1">
                    <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {claim.claimId}
                        </h2>
                        <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClasses(claim.status)}`}
                        >
                            {CLAIM_STATUS_LABELS[claim.status] || claim.status}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('ghi.employeePortal.lastUpdated', 'Last updated')}:{' '}
                        {formatDate(claim.lastUpdated)}
                    </p>
                </div>
            </div>

            {/* Claim Info Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <InfoItem
                        icon={<Shield className="h-4 w-4 text-blue-500" />}
                        label={t('ghi.claims.claimType', 'Claim Type')}
                        value={
                            claim.claimType === 'CASHLESS'
                                ? t('ghi.claims.type.cashless', 'Cashless')
                                : t(
                                      'ghi.claims.type.reimbursement',
                                      'Reimbursement'
                                  )
                        }
                    />
                    <InfoItem
                        icon={<Building2 className="h-4 w-4 text-violet-500" />}
                        label={t('ghi.claims.hospital', 'Hospital')}
                        value={claim.hospitalName}
                    />
                    <InfoItem
                        icon={
                            <Stethoscope className="h-4 w-4 text-emerald-500" />
                        }
                        label={t('ghi.claims.diagnosis', 'Diagnosis')}
                        value={claim.diagnosis}
                    />
                    <InfoItem
                        icon={
                            <IndianRupee className="h-4 w-4 text-amber-500" />
                        }
                        label={t('ghi.claims.claimedAmount', 'Claimed Amount')}
                        value={formatAmount(claim.claimedAmount)}
                    />
                    {claim.approvedAmount !== undefined && (
                        <InfoItem
                            icon={
                                <IndianRupee className="h-4 w-4 text-green-500" />
                            }
                            label={t(
                                'ghi.claims.approvedAmount',
                                'Approved Amount'
                            )}
                            value={formatAmount(claim.approvedAmount)}
                        />
                    )}
                    <InfoItem
                        icon={<Calendar className="h-4 w-4 text-slate-500" />}
                        label={t('ghi.claims.submittedDate', 'Submitted Date')}
                        value={formatDate(claim.submittedDate)}
                    />
                </div>
            </div>

            {/* Timeline */}
            <ClaimStatusTimeline
                timeline={claim.timeline}
                currentStatus={claim.status}
            />

            {/* Deficiency Alerts */}
            {claim.deficiencies && claim.deficiencies.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-900/10">
                    <div className="mb-3 flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                            {t(
                                'ghi.employeePortal.documentsRequired',
                                'Documents Required'
                            )}
                        </h3>
                    </div>
                    <div className="space-y-2">
                        {claim.deficiencies.map((def) => (
                            <div
                                key={def.documentType}
                                className={
                                    'flex items-start gap-2.5 rounded-lg bg-white/60 p-3 ' +
                                    'dark:bg-slate-800/50 ' +
                                    (def.fulfilled ? 'opacity-60' : '')
                                }
                            >
                                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400" />
                                <div>
                                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                        {CLAIM_DOCUMENT_TYPE_LABELS[
                                            def.documentType
                                        ] || def.documentType}
                                    </p>
                                    <p className="text-xs text-slate-600 dark:text-slate-400">
                                        {def.description}
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                                        {t(
                                            'ghi.employeePortal.requestedOn',
                                            'Requested on'
                                        )}
                                        : {formatDate(def.requestedDate)}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Additional Document Upload */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t(
                        'ghi.employeePortal.uploadAdditionalDocs',
                        'Upload Additional Documents'
                    )}
                </h3>
                <ClaimDocumentUpload
                    documents={additionalDocs}
                    onAdd={(doc) => setAdditionalDocs((prev) => [...prev, doc])}
                    onRemove={(idx) =>
                        setAdditionalDocs((prev) =>
                            prev.filter((_, i) => i !== idx)
                        )
                    }
                />
            </div>
        </div>
    )
}

// ============================================================================
// Sub-components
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
