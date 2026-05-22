/**
 * Proposal Review Step — Motor Proposal Wizard
 * Section-based review of all filled proposal data before submission.
 */
import React, { useMemo, useState } from 'react'
import {
    User,
    MapPin,
    ClipboardList,
    Car,
    Building2,
    CreditCard,
    FileText,
    CheckCircle,
    XCircle,
    ShieldCheck,
    Clock,
    Loader2,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { saveCustomerData } from '@/services/applicationService'
import { storage } from '@/hooks/useStorage'
import { logger } from '@/utils/logger'
import {
    CollapsibleReviewSection,
    type ReviewSectionVariant,
} from '../../../NewBusiness/Shared/components/CollapsibleReviewSection'

// ─── Section config ────────────────────────────────────────────────────────────

const KYC_INTERNAL_KEYWORDS = new Set([
    'KYCSTATUS',
    'KYCVERIFICATIONMETHOD',
    'MANUALKYCSTATUS',
    'KYCIDNUMBER',
    'CKYC_STATUS_KEYWORD',
    'MANUAL_KYC_STATUS_KEYWORD',
])

type SectionConfig = {
    label: string
    variant: ReviewSectionVariant
    icon: React.ReactNode
    iconColor: string
    editGroup: 'proposer' | 'vehicle'
}

const REVIEW_SECTION_CONFIG: Record<string, SectionConfig> = {
    PROPOSERDETAILSSECTION: {
        label: 'Proposer Details',
        variant: 'primary',
        icon: <User className="w-5 h-5" />,
        iconColor: 'text-primary-600 dark:text-primary-400',
        editGroup: 'proposer',
    },
    PROPOSERADDRESSSECTION: {
        label: 'Proposer Address',
        variant: 'emerald',
        icon: <MapPin className="w-5 h-5" />,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        editGroup: 'proposer',
    },
    NOMINEEDETAILSSECTION: {
        label: 'Nominee Details',
        variant: 'blue',
        icon: <ClipboardList className="w-5 h-5" />,
        iconColor: 'text-blue-600 dark:text-blue-400',
        editGroup: 'proposer',
    },
    VEHICLEDETAILSSECTION: {
        label: 'Vehicle Details',
        variant: 'blue',
        icon: <Car className="w-5 h-5" />,
        iconColor: 'text-blue-600 dark:text-blue-400',
        editGroup: 'vehicle',
    },
    HYPOTHECATIONSECTION: {
        label: 'Hypothecation',
        variant: 'amber',
        icon: <Building2 className="w-5 h-5" />,
        iconColor: 'text-amber-600 dark:text-amber-400',
        editGroup: 'vehicle',
    },
    EIADETAILSSECTION: {
        label: 'EIA Account',
        variant: 'violet',
        icon: <CreditCard className="w-5 h-5" />,
        iconColor: 'text-violet-600 dark:text-violet-400',
        editGroup: 'vehicle',
    },
}

// ─── Sub-components ────────────────────────────────────────────────────────────

const FieldGrid: React.FC<{ items: { label: string; value: string }[] }> = ({
    items,
}) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
        {items.map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-0.5">
                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wide">
                    {label}
                </span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100 break-words">
                    {value}
                </span>
            </div>
        ))}
    </div>
)

// ─── Props ────────────────────────────────────────────────────────────────────

interface IProposalReviewStepProps {
    proposalId: string
    quotationId: string
    proposalFormData: Record<string, unknown>
    documentsUploaded: Record<string, boolean>
    onEditProposal: () => void
    onEditVehicle: () => void
    onEditDocuments: () => void
    onNext: () => void
    onPrev: () => void
}

// ─── Component ────────────────────────────────────────────────────────────────

const ProposalReviewStep: React.FC<IProposalReviewStepProps> = ({
    proposalId,
    quotationId,
    proposalFormData,
    documentsUploaded,
    onEditProposal,
    onEditVehicle,
    onEditDocuments,
    onNext,
    onPrev,
}) => {
    const [isSubmitting, setIsSubmitting] = useState(false)
    const { t } = useTranslation()
    const { config, getAllSections, getSectionFields } = useProductConfig()

    const kycStatus = proposalFormData['KYCSTATUS'] as string | undefined
    const isEkycVerified = kycStatus === 'EKYC_VERIFIED'

    const uploadedDocCount =
        Object.values(documentsUploaded).filter(Boolean).length

    // Build section data: for each known section get filled fields
    const sectionData = useMemo(() => {
        if (!config) return []

        const allSections = getAllSections()
        const results: {
            sectionName: string
            config: SectionConfig
            fields: { label: string; value: string }[]
        }[] = []

        for (const sectionName of allSections) {
            if (sectionName === 'CKYCSECTION') continue

            const sectionCfg = REVIEW_SECTION_CONFIG[sectionName]
            if (!sectionCfg) continue

            const keywords = getSectionFields(sectionName)
            const filledFields = keywords
                .filter((kw) => {
                    if (kw.keyword.startsWith('__')) return false
                    if (KYC_INTERNAL_KEYWORDS.has(kw.keyword)) return false
                    const val = proposalFormData[kw.keyword]
                    return val !== undefined && val !== null && val !== ''
                })
                .map((kw) => ({
                    label: kw.keywordcaption || kw.keyword,
                    value: String(proposalFormData[kw.keyword] ?? ''),
                }))

            if (filledFields.length === 0) continue

            results.push({
                sectionName,
                config: sectionCfg,
                fields: filledFields,
            })
        }

        return results
    }, [config, getAllSections, getSectionFields, proposalFormData])

    const handleProceedToPayment = async () => {
        setIsSubmitting(true)
        try {
            // Always persist proposalId so PaymentStep can pass it to SavePaymentInfo
            storage.updateObject('selectedConfig', { proposalid: proposalId })

            const response = await saveCustomerData(proposalFormData)
            const customerId = response.customerid
            if (customerId) {
                storage.updateObject('selectedConfig', {
                    customerid: customerId,
                })
                logger.info(
                    'MotorProposalReview',
                    `Customer created: ${customerId}`
                )
            }
        } catch (err) {
            logger.warn(
                'MotorProposalReview',
                `SaveCustomerData failed: ${err instanceof Error ? err.message : 'Unknown error'}`
            )
            // Best-effort — proceed even on failure
        } finally {
            setIsSubmitting(false)
            onNext()
        }
    }

    return (
        <div className="space-y-4 pb-4">
            {/* Header */}
            <div className="mb-2">
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {t('motor.proposal.review.title', 'Review Proposal')}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'motor.proposal.review.subtitle',
                        'Confirm all details before submitting'
                    )}
                </p>
            </div>

            {/* Reference Numbers */}
            <div className="bg-primary-50 dark:bg-primary-900/20 rounded-xl border border-primary-100 dark:border-primary-800 px-5 py-3">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <p className="text-xs text-primary-600 dark:text-primary-400 font-medium uppercase tracking-wider mb-0.5">
                            {t(
                                'motor.proposal.review.proposalId',
                                'Proposal ID'
                            )}
                        </p>
                        <p className="text-sm font-bold text-primary-700 dark:text-primary-300 font-mono">
                            {proposalId || '—'}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-primary-600 dark:text-primary-400 font-medium uppercase tracking-wider mb-0.5">
                            {t(
                                'motor.proposal.review.quotationId',
                                'Quotation ID'
                            )}
                        </p>
                        <p className="text-sm font-bold text-primary-700 dark:text-primary-300 font-mono">
                            {quotationId || '—'}
                        </p>
                    </div>
                </div>
            </div>

            {/* KYC Status chip */}
            {kycStatus && (
                <div className="flex items-center gap-2">
                    {isEkycVerified ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-700/50">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {t(
                                'motor.proposal.review.kycVerified',
                                'KYC Verified'
                            )}
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-700/50">
                            <Clock className="w-3.5 h-3.5" />
                            {t('motor.proposal.review.manualKyc', 'Manual KYC')}
                        </span>
                    )}
                </div>
            )}

            {/* Dynamic sections from product config */}
            {sectionData.map(({ sectionName, config: cfg, fields }) => (
                <CollapsibleReviewSection
                    key={sectionName}
                    title={t(
                        `motor.proposal.sections.${sectionName.toLowerCase()}`,
                        cfg.label
                    )}
                    icon={cfg.icon}
                    iconColor={cfg.iconColor}
                    variant={cfg.variant}
                    onEdit={
                        cfg.editGroup === 'vehicle'
                            ? onEditVehicle
                            : onEditProposal
                    }
                >
                    <FieldGrid items={fields} />
                </CollapsibleReviewSection>
            ))}

            {/* No data fallback */}
            {sectionData.length === 0 && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 px-5 py-4">
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                        {t(
                            'motor.proposal.review.noData',
                            'No proposal data filled yet.'
                        )}
                    </p>
                </div>
            )}

            {/* Documents section */}
            <CollapsibleReviewSection
                title={t('motor.proposal.review.documents', 'Documents')}
                icon={<FileText className="w-5 h-5" />}
                iconColor="text-slate-600 dark:text-slate-400"
                variant="slate"
                onEdit={onEditDocuments}
            >
                {Object.keys(documentsUploaded).length > 0 ? (
                    <div className="space-y-2">
                        {Object.entries(documentsUploaded).map(
                            ([docId, uploaded]) => (
                                <div
                                    key={docId}
                                    className="flex items-center gap-2"
                                >
                                    {uploaded ? (
                                        <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400 shrink-0" />
                                    ) : (
                                        <XCircle className="w-4 h-4 text-gray-300 dark:text-gray-600 shrink-0" />
                                    )}
                                    <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                                        {docId.toLowerCase().replace(/_/g, ' ')}
                                    </span>
                                </div>
                            )
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400 shrink-0" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                            {t(
                                'motor.proposal.review.docsUploaded',
                                '{{count}} document(s) uploaded',
                                { count: uploadedDocCount }
                            )}
                        </span>
                    </div>
                )}
            </CollapsibleReviewSection>

            {/* Navigation */}
            <div className="flex items-center justify-between pt-2">
                <button
                    type="button"
                    onClick={onPrev}
                    className="px-6 py-2.5 rounded-xl
                               border border-gray-300 dark:border-slate-600
                               text-gray-700 dark:text-gray-300
                               hover:bg-gray-50 dark:hover:bg-slate-700
                               font-medium text-sm transition-colors"
                >
                    {t('common.back', 'Back')}
                </button>
                <button
                    type="button"
                    onClick={handleProceedToPayment}
                    disabled={isSubmitting}
                    className="px-8 py-2.5 rounded-xl
                               bg-primary-600 hover:bg-primary-700
                               dark:bg-primary-500 dark:hover:bg-primary-600
                               disabled:opacity-60 disabled:cursor-not-allowed
                               text-white font-semibold text-sm transition-colors
                               inline-flex items-center gap-2"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {t(
                                'motor.proposal.review.creatingCustomer',
                                'Creating...'
                            )}
                        </>
                    ) : (
                        t(
                            'motor.proposal.review.proceedPayment',
                            'Proceed to Payment'
                        )
                    )}
                </button>
            </div>
        </div>
    )
}

export { ProposalReviewStep }
