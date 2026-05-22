/**
 * GHIQuotationDetail - Read-only quotation detail view with workflow action capabilities
 *
 * Displays GHI quotation details across tabbed sections:
 * Overview, Coverage, Demography, History, Member Data
 *
 * Includes a sticky workflow action bar for status transitions.
 * Data loading from API hooks will be integrated later.
 */
import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useDecryptedParam } from '@/hooks/useSecureUrl'
import { useGoBack } from '@/hooks'
import { useUIStore } from '@/store'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import {
    ArrowLeft,
    FileText,
    Users,
    Calculator,
    Clock,
    CheckCircle2,
    Loader2,
} from 'lucide-react'
import { DynamicSectionRenderer } from '@/components/shared/DynamicSectionRenderer'
import { formatCurrency } from '@/constants/currency'
import { overridable } from '@/lib/overridable'
import { logger } from '@/utils/logger'
import { ProductConfigProvider } from '@/context/ProductConfigContext'

// =============================================================================
// Types
// =============================================================================

type DetailTab =
    | 'overview'
    | 'coverage'
    | 'demography'
    | 'history'
    | 'memberData'

type WorkflowAction = 'REFUW' | 'APPR' | 'REJT' | 'REFSALE'

interface WorkflowActionConfig {
    code: WorkflowAction
    label: string
    variant: 'primary' | 'success' | 'danger' | 'warning'
    requiresRemarks: boolean
}

interface TabConfig {
    id: DetailTab
    label: string
    icon: React.ReactNode
}

// =============================================================================
// Constants
// =============================================================================

const REMARKS_REQUIRED_ACTIONS: ReadonlySet<WorkflowAction> = new Set([
    'REFUW',
    'APPR',
    'REJT',
    'REFSALE',
])

const ACTION_VARIANT_CLASSES: Record<WorkflowActionConfig['variant'], string> =
    {
        primary:
            'bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white',
        success:
            'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white',
        danger: 'bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 text-white',
        warning:
            'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white',
    }

// =============================================================================
// Sub-components
// =============================================================================

/** Status badge for quotation status display */
const StatusBadge: React.FC<{ status: string; label: string }> = ({
    status,
    label,
}) => {
    const colorMap: Record<string, string> = {
        DRAFT: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
        PENDING:
            'bg-amber-100 text-amber-700 dark:bg-slate-700 dark:text-amber-400',
        APPROVED:
            'bg-emerald-100 text-emerald-700 dark:bg-slate-700 dark:text-emerald-400',
        REJECTED: 'bg-red-100 text-red-700 dark:bg-slate-700 dark:text-red-400',
        REFERRED:
            'bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-primary-400',
    }

    const colorClass = colorMap[status] ?? colorMap.DRAFT

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colorClass}`}
        >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {label}
        </span>
    )
}

/** Summary card for key metrics */
const SummaryCard: React.FC<{
    icon: React.ReactNode
    label: string
    value: string | number
    subValue?: string
}> = ({ icon, label, value, subValue }) => (
    <div className="flex items-center gap-4 p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="w-11 h-11 rounded-lg bg-primary-50 dark:bg-slate-700 flex items-center justify-center text-primary-600 dark:text-primary-400 flex-shrink-0">
            {icon}
        </div>
        <div className="flex flex-col min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {label}
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {value}
            </span>
            {subValue && (
                <span className="text-xs text-slate-400 dark:text-slate-500 truncate">
                    {subValue}
                </span>
            )}
        </div>
    </div>
)

/** Tab button for the detail view */
const TabButton: React.FC<{
    tab: TabConfig
    isActive: boolean
    onClick: () => void
}> = ({ tab, isActive, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className={`
      flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap
      ${
          isActive
              ? 'border-primary-500 text-primary-600 dark:text-primary-400 dark:border-primary-400'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
      }
    `}
    >
        {tab.icon}
        {tab.label}
    </button>
)

// =============================================================================
// Main Component
// =============================================================================

const GHIQuotationDetailContent: React.FC = () => {
    const { t } = useTranslation()
    const goBack = useGoBack('/product/ghi/workspace')
    const { id: quotationId, isLoading: isDecrypting } = useDecryptedParam('id')
    const setLoading = useUIStore((state) => state.setLoading)

    // Local state
    const [activeTab, setActiveTab] = useState<DetailTab>('overview')
    const [selectedAction, setSelectedAction] = useState<WorkflowAction | null>(
        null
    )
    const [remarks, setRemarks] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Placeholder data -- will be replaced by API hooks
    const placeholderValues: Record<string, string> = useMemo(
        () => ({
            PROPOSER_NAME: 'Acme Corporation Ltd.',
            TOTAL_LIVES: '250',
            TOTAL_PREMIUM: '1250000',
            STATUS: 'PENDING',
        }),
        []
    )

    const quotationIdDisplay = quotationId ? String(quotationId) : '---'

    // Tab configuration
    const tabs: TabConfig[] = useMemo(
        () => [
            {
                id: 'overview',
                label: t('ghi.quotationDetail.tabs.overview', 'Overview'),
                icon: <FileText className="w-4 h-4" />,
            },
            {
                id: 'coverage',
                label: t('ghi.quotationDetail.tabs.coverage', 'Coverage'),
                icon: <Calculator className="w-4 h-4" />,
            },
            {
                id: 'demography',
                label: t('ghi.quotationDetail.tabs.demography', 'Demography'),
                icon: <Users className="w-4 h-4" />,
            },
            {
                id: 'history',
                label: t('ghi.quotationDetail.tabs.history', 'History'),
                icon: <Clock className="w-4 h-4" />,
            },
            {
                id: 'memberData',
                label: t('ghi.quotationDetail.tabs.memberData', 'Member Data'),
                icon: <Users className="w-4 h-4" />,
            },
        ],
        [t]
    )

    // Workflow actions based on status -- placeholder, will be driven by API/role
    const availableActions: WorkflowActionConfig[] = useMemo(
        () => [
            {
                code: 'REFUW',
                label: t('ghi.quotationDetail.actions.referUW', 'Refer to UW'),
                variant: 'warning',
                requiresRemarks: true,
            },
            {
                code: 'APPR',
                label: t('ghi.quotationDetail.actions.approve', 'Approve'),
                variant: 'success',
                requiresRemarks: true,
            },
            {
                code: 'REJT',
                label: t('ghi.quotationDetail.actions.reject', 'Reject'),
                variant: 'danger',
                requiresRemarks: true,
            },
            {
                code: 'REFSALE',
                label: t(
                    'ghi.quotationDetail.actions.referSales',
                    'Refer to Sales'
                ),
                variant: 'primary',
                requiresRemarks: true,
            },
        ],
        [t]
    )

    const showRemarksField =
        selectedAction !== null && REMARKS_REQUIRED_ACTIONS.has(selectedAction)

    // Handlers
    const handleActionSelect = (actionCode: WorkflowAction) => {
        setSelectedAction((prev) => (prev === actionCode ? null : actionCode))
        setRemarks('')
    }

    const handleSubmitAction = () => {
        if (!selectedAction) return

        setIsSubmitting(true)
        setLoading(true)

        // Placeholder -- will integrate with workflow API
        logger.info('GHIQuotationDetail', 'Submit action', {
            quotationId,
            action: selectedAction,
            remarks,
        })

        // Simulate async completion
        setIsSubmitting(false)
        setLoading(false)
        setSelectedAction(null)
        setRemarks('')
    }

    // No-op change handler for readOnly mode
    const handleReadOnlyChange = () => {
        // DynamicSectionRenderer requires an onChange prop; no-op in readOnly mode
    }

    // Loading state
    if (isDecrypting) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {t('common.loading', 'Loading...')}
                </p>
            </div>
        )
    }

    return (
        <div className="flex flex-col min-h-full pb-24">
            {/* ================================================================= */}
            {/* Header Bar */}
            {/* ================================================================= */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-4">
                    <button
                        type="button"
                        onClick={goBack}
                        className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        aria-label={t('common.back', 'Back')}
                    >
                        <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                    </button>

                    <div className="flex flex-col">
                        <div className="flex items-center gap-3">
                            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                {t('ghi.quotationDetail.title', 'Quotation')}{' '}
                                {quotationIdDisplay}
                            </h1>
                            <StatusBadge
                                status={placeholderValues.STATUS}
                                label={t(
                                    'ghi.quotationDetail.status.pending',
                                    'Pending'
                                )}
                            />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            {t(
                                'ghi.quotationDetail.lastModified',
                                'Last modified'
                            )}
                            : 31 Jan 2026
                        </p>
                    </div>
                </div>
            </div>

            {/* ================================================================= */}
            {/* Summary Cards */}
            {/* ================================================================= */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <SummaryCard
                    icon={<FileText className="w-5 h-5" />}
                    label={t(
                        'ghi.quotationDetail.summary.proposer',
                        'Proposer'
                    )}
                    value={placeholderValues.PROPOSER_NAME}
                />
                <SummaryCard
                    icon={<Users className="w-5 h-5" />}
                    label={t(
                        'ghi.quotationDetail.summary.totalLives',
                        'Total Lives'
                    )}
                    value={placeholderValues.TOTAL_LIVES}
                />
                <SummaryCard
                    icon={<Calculator className="w-5 h-5" />}
                    label={t('ghi.quotationDetail.summary.premium', 'Premium')}
                    value={formatCurrency(placeholderValues.TOTAL_PREMIUM)}
                />
                <SummaryCard
                    icon={<CheckCircle2 className="w-5 h-5" />}
                    label={t('ghi.quotationDetail.summary.status', 'Status')}
                    value={t('ghi.quotationDetail.status.pending', 'Pending')}
                    subValue={t(
                        'ghi.quotationDetail.summary.awaitingApproval',
                        'Awaiting approval'
                    )}
                />
            </div>

            {/* ================================================================= */}
            {/* Tabbed Detail View */}
            {/* ================================================================= */}
            <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                {/* Tab Bar */}
                <div className="border-b border-slate-200 dark:border-slate-700 px-4 overflow-x-auto">
                    <div className="flex gap-1">
                        {tabs.map((tab) => (
                            <TabButton
                                key={tab.id}
                                tab={tab}
                                isActive={activeTab === tab.id}
                                onClick={() => setActiveTab(tab.id)}
                            />
                        ))}
                    </div>
                </div>

                {/* Tab Content */}
                <div className="p-6">
                    {/* Overview Tab */}
                    {activeTab === 'overview' && (
                        <div className="space-y-6">
                            <DynamicSectionRenderer
                                sections={[
                                    'RMDETAIL',
                                    'IMDDETAIL',
                                    'CLIENTDETAIL',
                                ]}
                                values={placeholderValues}
                                onChange={handleReadOnlyChange}
                                readOnly
                                columns={3}
                                title={t(
                                    'ghi.quotationDetail.sections.overview',
                                    'Quotation Overview'
                                )}
                            />
                        </div>
                    )}

                    {/* Coverage Tab */}
                    {activeTab === 'coverage' && (
                        <div className="space-y-6">
                            <DynamicSectionRenderer
                                sections="COVERAGE_DATA"
                                values={placeholderValues}
                                onChange={handleReadOnlyChange}
                                readOnly
                                columns={3}
                                title={t(
                                    'ghi.quotationDetail.sections.coverage',
                                    'Coverage Details'
                                )}
                            />
                        </div>
                    )}

                    {/* Demography Tab */}
                    {activeTab === 'demography' && (
                        <div className="space-y-6">
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                    {t(
                                        'ghi.quotationDetail.demography.title',
                                        'Demography Summary'
                                    )}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                                    {t(
                                        'ghi.quotationDetail.demography.placeholder',
                                        'Demography data will be displayed here once loaded from the API.'
                                    )}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* History Tab */}
                    {activeTab === 'history' && (
                        <div className="space-y-6">
                            <DynamicSectionRenderer
                                sections="PREVIOUSPOLICYSECTION"
                                values={placeholderValues}
                                onChange={handleReadOnlyChange}
                                readOnly
                                columns={3}
                                title={t(
                                    'ghi.quotationDetail.sections.history',
                                    'Previous Policy Details'
                                )}
                            />
                        </div>
                    )}

                    {/* Member Data Tab */}
                    {activeTab === 'memberData' && (
                        <div className="space-y-6">
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                    {t(
                                        'ghi.quotationDetail.memberData.title',
                                        'Member Data Summary'
                                    )}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                                    {t(
                                        'ghi.quotationDetail.memberData.placeholder',
                                        'Member data breakdown will be displayed here once loaded from the API.'
                                    )}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ================================================================= */}
            {/* Workflow Action Bar (Sticky Bottom) */}
            {/* ================================================================= */}
            <div className="fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 shadow-lg">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                    {/* Remarks textarea (shown when action requiring remarks is selected) */}
                    {showRemarksField && (
                        <div className="mb-3">
                            <label
                                htmlFor="workflow-remarks"
                                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                            >
                                {t(
                                    'ghi.quotationDetail.remarks.label',
                                    'Remarks'
                                )}
                                <span className="text-red-500 ml-0.5">*</span>
                            </label>
                            <textarea
                                id="workflow-remarks"
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                placeholder={t(
                                    'ghi.quotationDetail.remarks.placeholder',
                                    'Enter remarks for this action...'
                                )}
                                rows={2}
                                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent resize-none"
                            />
                        </div>
                    )}

                    {/* Action buttons row */}
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                            {t(
                                'ghi.quotationDetail.actions.selectAction',
                                'Select an action to proceed'
                            )}
                        </p>

                        <div className="flex items-center gap-2 flex-wrap">
                            {availableActions.map((action) => {
                                const isSelected =
                                    selectedAction === action.code
                                return (
                                    <button
                                        key={action.code}
                                        type="button"
                                        onClick={() =>
                                            handleActionSelect(action.code)
                                        }
                                        className={`
                      px-4 py-2 text-sm font-medium rounded-lg transition-all
                      ${
                          isSelected
                              ? `${ACTION_VARIANT_CLASSES[action.variant]} ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-800`
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                      }
                    `}
                                    >
                                        {action.label}
                                    </button>
                                )
                            })}

                            {/* Submit button */}
                            {selectedAction && (
                                <button
                                    type="button"
                                    onClick={handleSubmitAction}
                                    disabled={
                                        isSubmitting ||
                                        (showRemarksField &&
                                            remarks.trim() === '')
                                    }
                                    className="ml-2 px-5 py-2 text-sm font-semibold rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {isSubmitting && (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    )}
                                    {t(
                                        'ghi.quotationDetail.actions.submit',
                                        'Submit'
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export const GHIQuotationDetail = overridable('GHIQuotationDetail', () => (
    <ErrorBoundary label="GHI Quotation Detail">
        <ProductConfigProvider>
            <GHIQuotationDetailContent />
        </ProductConfigProvider>
    </ErrorBoundary>
))
