/**
 * SaveServiceRequest - Service Request Action Handler
 * Professional fintech design with workflow visualization and action tracking
 * Uses FormProgressContext for dynamic progress tracking
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import {
    ArrowLeft,
    FileQuestion,
    User,
    Users,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Clock,
    Loader2,
    Save,
    ChevronDown,
    ChevronUp,
    MessageSquare,
    Target,
    ThumbsUp,
    ThumbsDown,
    RotateCcw,
    FileText,
    Shield,
    ArrowRight,
    Briefcase,
    UserCheck,
    Workflow,
    Sparkles,
} from 'lucide-react'
import React, { useState, useEffect, useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'

import { Card } from '@/components/ui/Card'
import { useFeedback } from '@/components/ui/feedback'
import {
    RHFDateInput,
    RHFSelect,
    RHFTextInput,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import {
    FormProgressProvider,
    useFormProgress,
} from '@/context/FormProgressContext'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useSecureParamWithContext } from '@/hooks/useSecureUrl'
import { queryKeys } from '@/lib/queryClient'
import { useAuthStore } from '@/store/authStore'
import { saveServiceRequestAction } from '@modules/banking/services/serviceRequestService'
import {
    serviceRequestSchema,
    type ServiceRequestFormData,
} from './schemas/serviceRequest.schema'

// ===== Type Definitions =====
type ActionCode = 'INIT' | 'REVW' | 'APPR' | 'RJCT' | 'PEND' | 'CLSD' | 'REOP'
type ServiceType =
    | 'PCHG'
    | 'ADDR'
    | 'BNFC'
    | 'DUPL'
    | 'CANC'
    | 'RENW'
    | 'CLAI'
    | 'OTHR'

// Note: ACTION_CODES, SERVICE_TYPES, and NEXT_ACTION_OPTIONS now loaded dynamically from master keywords

// ===== Helper Components =======
const SectionHeader: React.FC<{
    icon: React.ReactNode
    title: string
    subtitle?: string
    badge?: string
    gradient?: string
}> = ({
    icon,
    title,
    subtitle,
    badge,
    gradient = 'from-primary-500-20 to-primary-600-10',
}) => (
    <div className="flex items-start gap-3 mb-5">
        <div
            className={`w-10 h-10 rounded-xl bg-linear-to-br ${gradient} dark:from-slate-700 dark:to-slate-800 flex items-center justify-center text-primary-600 dark:text-primary-400 shadow-xs`}
        >
            {icon}
        </div>
        <div className="flex-1">
            <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                    {title}
                </h3>
                {badge && (
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-secondary-100 dark:bg-secondary-900-30 text-secondary-700 dark:text-secondary-400">
                        {badge}
                    </span>
                )}
            </div>
            {subtitle && (
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    {subtitle}
                </p>
            )}
        </div>
    </div>
)

// ===== Inner Content Component =====
function SaveServiceRequestContent() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const goBack = useGoBack('/banking/service-requests', {
        detailsPathPattern: '/banking/service-requests/:id',
    })
    const { showSuccess, showError } = useFeedback()
    const queryClient = useQueryClient()

    // Decrypt URL parameter using secure decryption - includes ID and context params
    const {
        id: decodedId,
        context,
        isLoading: isDecrypting,
    } = useSecureParamWithContext('id')
    const srIdFromUrl = decodedId ? String(decodedId) : ''

    // Get URL params from encrypted context
    const mode = context?.mode as string | undefined
    const isViewMode = mode === 'view'

    // Load master keywords
    const { getOptions } = useMasterKeywordOptions([
        'SRACTION',
        'TRANSACTIONCODE',
    ])

    // TODO: Revert - hardcoded for testing, replace with master keyword lookup
    const ACTION_CONFIGS = useMemo(
        () => [
            {
                value: 'APPR' as ActionCode,
                label: 'Approve',
                icon: ThumbsUp,
                description: 'Approve request',
                color: 'text-emerald-600 dark:text-emerald-400',
                bgColor: 'bg-emerald-500',
                customStyles: { color: '#10b981', backgroundColor: '#10b981' },
            },
            {
                value: 'RJCT' as ActionCode,
                label: 'Reject',
                icon: ThumbsDown,
                description: 'Reject request',
                color: 'text-rose-600 dark:text-rose-400',
                bgColor: 'bg-rose-500',
                customStyles: { color: '#f43f5e', backgroundColor: '#f43f5e' },
            },
        ],
        []
    )

    const SERVICE_TYPE_OPTIONS = useMemo(() => {
        const rawOptions = getOptions('TRANSACTIONCODE')
        const iconMap: Record<string, React.ElementType> = {
            PCHG: FileText,
            ADDR: User,
            BNFC: Users,
            DUPL: FileText,
            CANC: XCircle,
            RENW: RotateCcw,
            CLAI: Shield,
            OTHR: FileQuestion,
        }

        return rawOptions.map((opt) => ({
            value: opt.value as ServiceType,
            label: opt.label,
            icon: iconMap[opt.value] || FileText,
        }))
    }, [getOptions])

    // Auth state - get current user for userid & rolecode
    const { user } = useAuthStore()

    // Form state (RHF + Zod)
    const form = useForm<ServiceRequestFormData>({
        resolver: zodResolver(serviceRequestSchema),
        defaultValues: {
            servicerequestid: srIdFromUrl,
            actioncode: '',
            wfrequestid: '',
            actionremarks: '',
            nextactioncode: '',
            nextactionby: '',
            nexttargetdate: '',
            customerid: '',
            policyid: '',
            claimid: '',
            servicetype: '',
        },
    })

    const formValues = form.watch()
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [showReferenceDetails, setShowReferenceDetails] = useState(false)
    const [userError, setUserError] = useState<string | null>(null)

    // Get progress context and sync form data
    const { setFormData: syncFormData } = useFormProgress()

    // Sync form data with progress context whenever it changes
    useEffect(() => {
        const subscription = form.watch((values) => {
            syncFormData(values as Record<string, unknown>)
        })
        return () => subscription.unsubscribe()
    }, [form, syncFormData])

    // Get selected action config
    const selectedAction = useMemo(() => {
        return ACTION_CONFIGS.find((a) => a.value === formValues.actioncode)
    }, [formValues.actioncode, ACTION_CONFIGS])

    // Get selected service type
    const selectedServiceType = useMemo(() => {
        return SERVICE_TYPE_OPTIONS.find(
            (s) => s.value === formValues.servicetype
        )
    }, [formValues.servicetype, SERVICE_TYPE_OPTIONS])

    // Submit handler - builds savewfrequestactionrequestdto-compatible payload
    const handleFormSubmit = async (data: ServiceRequestFormData) => {
        if (!user?.id) {
            setUserError(
                t(
                    'serviceRequest.errors.userRequired',
                    'User session not found. Please login again.'
                )
            )
            return
        }
        setUserError(null)
        setIsSubmitting(true)
        try {
            await saveServiceRequestAction({
                serviceRequestId: data.servicerequestid,
                userId: user.id,
                roleCode: user.role || '',
                actionCode: data.actioncode,
                wfRequestId: data.wfrequestid
                    ? Number(data.wfrequestid)
                    : undefined,
                remarks: data.actionremarks || undefined,
            })

            // Reset cache so list fetches fresh data on next mount
            await queryClient.resetQueries({
                queryKey: queryKeys.serviceRequests.all,
            })
            showSuccess(
                t('serviceRequest.saveSuccess', 'Action saved successfully')
            )
            navigate('/banking/service-requests')
        } catch (error) {
            console.error('Failed to save service request action:', error)
            showError(
                t(
                    'serviceRequest.saveError',
                    'Failed to save action. Please try again.'
                )
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    // Show loading while decrypting URL
    if (isDecrypting) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
            </div>
        )
    }

    return (
        <FormProvider {...form}>
            <div className="min-h-screen bg-linear-to-br from-slate-50 via-white to-slate-100 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Premium Header Card */}
                    <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)] mb-8">
                        {/* Top gradient line */}
                        <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500 pointer-events-none" />

                        <div className="relative p-6">
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={goBack}
                                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600 hover:border-slate-300 dark:hover:border-slate-500 shadow-xs hover:shadow-md transition-all duration-200"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>
                                <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500-20">
                                    <Workflow className="w-7 h-7 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight font-display">
                                        {t(
                                            'serviceRequest.takeAction',
                                            'Take Action'
                                        )}
                                    </h1>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'serviceRequest.takeActionDesc',
                                            'Process service request with workflow actions'
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                        {/* Left Column - Main Form */}
                        <div className="xl:col-span-2 space-y-6 min-w-0">
                            {/* Service Request Info */}
                            <Card className="animate-fade-in">
                                <SectionHeader
                                    icon={<FileQuestion className="w-5 h-5" />}
                                    title={t(
                                        'serviceRequest.serviceRequestInfo',
                                        'Service Request Info'
                                    )}
                                    subtitle={t(
                                        'serviceRequest.serviceRequestInfoDesc',
                                        'Select the service request to action'
                                    )}
                                />

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <RHFTextInput
                                        name="servicerequestid"
                                        label={t(
                                            'serviceRequest.serviceRequestId',
                                            'Service Request ID'
                                        )}
                                        placeholder={t(
                                            'serviceRequest.srIdPlaceholder',
                                            'e.g., SR-2024-001'
                                        )}
                                        inputClassName="font-mono"
                                        required
                                    />

                                    <RHFSelect
                                        name="servicetype"
                                        label={t(
                                            'serviceRequest.serviceType',
                                            'Service Type'
                                        )}
                                        options={SERVICE_TYPE_OPTIONS.map(
                                            (type) => ({
                                                value: type.value,
                                                label: type.label,
                                            })
                                        )}
                                        placeholder={t(
                                            'common.select',
                                            'Select...'
                                        )}
                                        size="md"
                                    />
                                </div>

                                {/* Service Type Display */}
                                {selectedServiceType && (
                                    <div className="mt-4 p-3 rounded-lg bg-linear-to-r from-primary-50 to-secondary-50 dark:from-slate-700 dark:to-slate-800 border border-primary-200 dark:border-primary-800 flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-primary-500-10 flex items-center justify-center text-primary-600 dark:text-primary-400">
                                            <selectedServiceType.icon className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium text-primary-700 dark:text-primary-300">
                                                {selectedServiceType.label}
                                            </div>
                                            <div className="text-xs text-primary-600-70 dark:dark-text-primary-400-70">
                                                {t(
                                                    'serviceRequest.selectedType',
                                                    'Selected service type'
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </Card>

                            {/* Action Selection */}
                            <Card className="animate-fade-in animate-delay-1">
                                <SectionHeader
                                    icon={<Sparkles className="w-5 h-5" />}
                                    title={t(
                                        'serviceRequest.selectAction',
                                        'Select Action'
                                    )}
                                    subtitle={t(
                                        'serviceRequest.selectActionDesc',
                                        'Choose the workflow action to take'
                                    )}
                                    gradient="from-primary-500-20 to-secondary-600-10"
                                />

                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2 sm:gap-3">
                                    {ACTION_CONFIGS.map((action) => {
                                        const Icon = action.icon
                                        const isSelected =
                                            formValues.actioncode ===
                                            action.value
                                        return (
                                            <button
                                                key={action.value}
                                                type="button"
                                                onClick={() =>
                                                    form.setValue(
                                                        'actioncode',
                                                        action.value,
                                                        { shouldValidate: true }
                                                    )
                                                }
                                                className={`relative p-2 sm:p-3 md:p-4 rounded-xl border-2 transition-all duration-200 text-center group ${
                                                    isSelected
                                                        ? 'border-primary-500 bg-primary-50 dark:bg-slate-700 shadow-lg shadow-primary-500-10'
                                                        : 'border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                                }`}
                                            >
                                                <div
                                                    className="w-8 h-8 sm:w-10 sm:h-10 mx-auto rounded-xl flex items-center justify-center mb-1 sm:mb-2 transition-all"
                                                    style={{
                                                        backgroundColor:
                                                            isSelected
                                                                ? action
                                                                      .customStyles
                                                                      .backgroundColor ||
                                                                  '#3b82f6'
                                                                : undefined,
                                                        color: isSelected
                                                            ? '#ffffff'
                                                            : action
                                                                  .customStyles
                                                                  .color ||
                                                              undefined,
                                                    }}
                                                >
                                                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                                                </div>
                                                <div
                                                    className={`text-xs sm:text-sm font-semibold truncate ${
                                                        isSelected
                                                            ? 'text-primary-700 dark:text-primary-300'
                                                            : 'text-slate-700 dark:text-slate-300'
                                                    }`}
                                                >
                                                    {action.label}
                                                </div>
                                                <div className="hidden sm:block text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                                    {action.description}
                                                </div>
                                                {isSelected && (
                                                    <CheckCircle2 className="absolute top-1 right-1 sm:top-2 sm:right-2 w-3 h-3 sm:w-4 sm:h-4 text-primary-500" />
                                                )}
                                            </button>
                                        )
                                    })}
                                </div>
                                {form.formState.errors.actioncode && (
                                    <p className="mt-3 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                        <AlertCircle className="w-4 h-4" />
                                        {
                                            form.formState.errors.actioncode
                                                .message
                                        }
                                    </p>
                                )}
                            </Card>

                            {/* Action Details */}
                            <Card className="animate-fade-in animate-delay-2">
                                <SectionHeader
                                    icon={<MessageSquare className="w-5 h-5" />}
                                    title={t(
                                        'serviceRequest.actionDetails',
                                        'Action Details'
                                    )}
                                    subtitle={t(
                                        'serviceRequest.actionDetailsDesc',
                                        'Who and when taking the action'
                                    )}
                                    badge={selectedAction?.label}
                                    gradient="from-cyan-500/20 to-blue-600/10"
                                />

                                {/* Current user info from auth */}
                                <div className="mb-4 p-3 rounded-lg bg-linear-to-r from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-primary-500-10 flex items-center justify-center text-primary-600 dark:text-primary-400">
                                        <UserCheck className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1">
                                        <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {user?.name || user?.id || '—'}
                                        </div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                'serviceRequest.actingAs',
                                                'Acting as'
                                            )}
                                            : {user?.role || '—'}
                                        </div>
                                    </div>
                                    {userError && (
                                        <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                            <AlertCircle className="w-3 h-3" />
                                            {userError}
                                        </p>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <RHFTextInput
                                        name="wfrequestid"
                                        label={t(
                                            'serviceRequest.wfRequestId',
                                            'Workflow Request ID'
                                        )}
                                        helperText={t(
                                            'serviceRequest.wfRequestIdHint',
                                            'Leave empty for auto-detection'
                                        )}
                                        placeholder={t(
                                            'serviceRequest.wfRequestIdPlaceholder',
                                            'e.g., 1001'
                                        )}
                                        inputClassName="font-mono"
                                    />

                                    <div></div>

                                    <div className="sm:col-span-2">
                                        <RHFTextarea
                                            name="actionremarks"
                                            label={t(
                                                'serviceRequest.actionRemarks',
                                                'Action Remarks'
                                            )}
                                            required={
                                                formValues.actioncode === 'RJCT'
                                            }
                                            helperText={
                                                formValues.actioncode === 'RJCT'
                                                    ? t(
                                                          'serviceRequest.remarksRequiredForReject',
                                                          'Required for rejection'
                                                      )
                                                    : undefined
                                            }
                                            placeholder={t(
                                                'serviceRequest.remarksPlaceholder',
                                                'Add comments or notes about this action...'
                                            )}
                                            rows={3}
                                            inputClassName="resize-none"
                                        />
                                    </div>
                                </div>
                            </Card>

                            {/* Next Action Assignment */}
                            <Card className="animate-fade-in animate-delay-3">
                                <SectionHeader
                                    icon={<Target className="w-5 h-5" />}
                                    title={t(
                                        'serviceRequest.nextAction',
                                        'Next Action Assignment'
                                    )}
                                    subtitle={t(
                                        'serviceRequest.nextActionDesc',
                                        'Assign the next step in the workflow (optional)'
                                    )}
                                    gradient="from-emerald-500/20 to-teal-600/10"
                                />

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <RHFSelect
                                        name="nextactioncode"
                                        label={t(
                                            'serviceRequest.nextActionCode',
                                            'Next Action'
                                        )}
                                        options={ACTION_CONFIGS.filter(
                                            (a) => a.value !== 'INIT'
                                        ).map((opt) => ({
                                            value: opt.value,
                                            label: opt.label,
                                        }))}
                                        placeholder={t(
                                            'common.select',
                                            'Select...'
                                        )}
                                        size="md"
                                    />

                                    <RHFTextInput
                                        name="nextactionby"
                                        label={t(
                                            'serviceRequest.assignTo',
                                            'Assign To'
                                        )}
                                        placeholder={t(
                                            'serviceRequest.assignToPlaceholder',
                                            'User ID'
                                        )}
                                    />

                                    <RHFDateInput
                                        name="nexttargetdate"
                                        label={t(
                                            'serviceRequest.targetDate',
                                            'Target Date'
                                        )}
                                        storeAsString
                                    />
                                </div>

                                {/* Workflow Visualization */}
                                {formValues.nextactioncode && (
                                    <div className="mt-4 p-4 rounded-lg bg-linear-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border border-emerald-200 dark:border-emerald-800">
                                        <div className="flex items-center gap-4">
                                            {/* Current Action */}
                                            {selectedAction && (
                                                <>
                                                    <div className="flex items-center gap-2">
                                                        <div
                                                            className={`w-8 h-8 rounded-lg ${selectedAction.bgColor} flex items-center justify-center text-white`}
                                                        >
                                                            <selectedAction.icon className="w-4 h-4" />
                                                        </div>
                                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                            {
                                                                selectedAction.label
                                                            }
                                                        </span>
                                                    </div>
                                                    <ArrowRight className="w-5 h-5 text-slate-400" />
                                                </>
                                            )}
                                            {/* Next Action */}
                                            {formValues.nextactioncode && (
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                                                        style={{
                                                            backgroundColor:
                                                                ACTION_CONFIGS.find(
                                                                    (a) =>
                                                                        a.value ===
                                                                        formValues.nextactioncode
                                                                )?.customStyles
                                                                    .backgroundColor ||
                                                                '#64748b',
                                                        }}
                                                    >
                                                        {React.createElement(
                                                            ACTION_CONFIGS.find(
                                                                (a) =>
                                                                    a.value ===
                                                                    formValues.nextactioncode
                                                            )?.icon || Clock,
                                                            {
                                                                className:
                                                                    'w-4 h-4',
                                                            }
                                                        )}
                                                    </div>
                                                    <div>
                                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                            {
                                                                ACTION_CONFIGS.find(
                                                                    (a) =>
                                                                        a.value ===
                                                                        formValues.nextactioncode
                                                                )?.label
                                                            }
                                                        </span>
                                                        {formValues.nextactionby && (
                                                            <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                                                                →{' '}
                                                                {
                                                                    formValues.nextactionby
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </Card>

                            {/* Reference Details - Collapsible */}
                            <Card className="animate-fade-in animate-delay-4">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowReferenceDetails(
                                            !showReferenceDetails
                                        )
                                    }
                                    className="w-full flex items-center justify-between text-left"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-amber-500/20 to-orange-600/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
                                            <Briefcase className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                                                {t(
                                                    'serviceRequest.referenceDetails',
                                                    'Reference Details'
                                                )}
                                            </h3>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'serviceRequest.referenceDetailsDesc',
                                                    'Link to customer, policy, or claim (optional)'
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                    {showReferenceDetails ? (
                                        <ChevronUp className="w-5 h-5 text-slate-400" />
                                    ) : (
                                        <ChevronDown className="w-5 h-5 text-slate-400" />
                                    )}
                                </button>

                                {showReferenceDetails && (
                                    <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-700">
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <RHFTextInput
                                                name="customerid"
                                                label={t(
                                                    'serviceRequest.customerId',
                                                    'Customer ID'
                                                )}
                                                placeholder={t(
                                                    'serviceRequest.customerIdPlaceholder',
                                                    'e.g., CUST-001'
                                                )}
                                            />

                                            <RHFTextInput
                                                name="policyid"
                                                label={t(
                                                    'serviceRequest.policyId',
                                                    'Policy ID'
                                                )}
                                                placeholder={t(
                                                    'serviceRequest.policyIdPlaceholder',
                                                    'e.g., POL-2024-001'
                                                )}
                                            />

                                            <RHFTextInput
                                                name="claimid"
                                                label={t(
                                                    'serviceRequest.claimId',
                                                    'Claim ID'
                                                )}
                                                placeholder={t(
                                                    'serviceRequest.claimIdPlaceholder',
                                                    'e.g., CLM-2024-001'
                                                )}
                                            />
                                        </div>
                                    </div>
                                )}
                            </Card>
                        </div>

                        {/* Right Column - Summary Sidebar */}
                        <div className="xl:col-span-1">
                            <div className="xl:sticky xl:top-24 space-y-4">
                                {/* Summary Card */}
                                <Card className="animate-fade-in overflow-hidden">
                                    {/* Header with gradient */}
                                    <div className="relative -m-5 mb-5 p-5 bg-linear-to-br from-primary-500-10 via-secondary-500-5 to-transparent">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-primary-500 to-secondary-600 flex items-center justify-center text-white shadow-lg shadow-primary-500-30">
                                                <Workflow className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                    {t(
                                                        'serviceRequest.actionSummary',
                                                        'Action Summary'
                                                    )}
                                                </h3>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'serviceRequest.summaryDesc',
                                                        'Review before saving'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        {/* SR ID */}
                                        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'serviceRequest.srId',
                                                    'SR ID'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200 font-mono">
                                                {formValues.servicerequestid ||
                                                    '—'}
                                            </span>
                                        </div>

                                        {/* Service Type */}
                                        {selectedServiceType && (
                                            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'serviceRequest.type',
                                                        'Type'
                                                    )}
                                                </span>
                                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                    {selectedServiceType.label}
                                                </span>
                                            </div>
                                        )}

                                        {/* Action */}
                                        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'serviceRequest.action',
                                                    'Action'
                                                )}
                                            </span>
                                            {selectedAction ? (
                                                <span
                                                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${selectedAction.bgColor} text-white`}
                                                >
                                                    <selectedAction.icon className="w-3 h-3" />
                                                    {selectedAction.label}
                                                </span>
                                            ) : (
                                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                                    —
                                                </span>
                                            )}
                                        </div>

                                        {/* User */}
                                        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'serviceRequest.takenBy',
                                                    'Taken By'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {user?.name || user?.id || '—'}
                                            </span>
                                        </div>

                                        {/* Role */}
                                        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'serviceRequest.role',
                                                    'Role'
                                                )}
                                            </span>
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {user?.role || '—'}
                                            </span>
                                        </div>

                                        {/* Next Action */}
                                        {formValues.nextactioncode && (
                                            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'serviceRequest.nextStep',
                                                        'Next Step'
                                                    )}
                                                </span>
                                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                    {
                                                        ACTION_CONFIGS.find(
                                                            (a) =>
                                                                a.value ===
                                                                formValues.nextactioncode
                                                        )?.label
                                                    }
                                                    {formValues.nextactionby &&
                                                        ` → ${formValues.nextactionby}`}
                                                </span>
                                            </div>
                                        )}

                                        {/* Remarks Preview */}
                                        {formValues.actionremarks && (
                                            <div className="pt-3">
                                                <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">
                                                    {t(
                                                        'serviceRequest.remarks',
                                                        'Remarks'
                                                    )}
                                                </span>
                                                <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 rounded-lg p-2 line-clamp-3">
                                                    {formValues.actionremarks}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </Card>

                                {/* Action Buttons - hidden in view mode */}
                                <div className="space-y-3">
                                    {!isViewMode && (
                                        <button
                                            onClick={form.handleSubmit(
                                                handleFormSubmit
                                            )}
                                            disabled={isSubmitting}
                                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl bg-linear-to-r from-primary-500 to-secondary-600 hover:from-primary-600 hover:to-secondary-700 text-white transition-all shadow-lg shadow-primary-500-20 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {isSubmitting ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <Save className="w-4 h-4" />
                                            )}
                                            {t(
                                                'serviceRequest.saveAction',
                                                'Save Action'
                                            )}
                                        </button>
                                    )}

                                    <button
                                        onClick={goBack}
                                        disabled={isSubmitting}
                                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                    >
                                        {isViewMode
                                            ? t('common.back', 'Back')
                                            : t('common.cancel', 'Cancel')}
                                    </button>
                                </div>

                                {/* Help Text */}
                                <div className="p-4 rounded-xl bg-linear-to-br from-slate-50 to-slate-100 dark:from-slate-800/50 dark:to-slate-800 border border-slate-200 dark:border-slate-700">
                                    <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                        <Workflow className="w-4 h-4 text-primary-500" />
                                        {t(
                                            'serviceRequest.workflowHelp',
                                            'Workflow Actions'
                                        )}
                                    </h4>
                                    <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                                        <li>
                                            •{' '}
                                            <strong>
                                                {t(
                                                    'serviceRequest.initiate',
                                                    'Initiate'
                                                )}
                                            </strong>
                                            :{' '}
                                            {t(
                                                'serviceRequest.initiateDesc',
                                                'Start a new request'
                                            )}
                                        </li>
                                        <li>
                                            •{' '}
                                            <strong>
                                                {t(
                                                    'serviceRequest.review',
                                                    'Review'
                                                )}
                                            </strong>
                                            :{' '}
                                            {t(
                                                'serviceRequest.reviewDesc',
                                                'Under assessment'
                                            )}
                                        </li>
                                        <li>
                                            •{' '}
                                            <strong>
                                                {t(
                                                    'serviceRequest.approve',
                                                    'Approve'
                                                )}
                                            </strong>
                                            :{' '}
                                            {t(
                                                'serviceRequest.approveDesc',
                                                'Accept the request'
                                            )}
                                        </li>
                                        <li>
                                            •{' '}
                                            <strong>
                                                {t(
                                                    'serviceRequest.reject',
                                                    'Reject'
                                                )}
                                            </strong>
                                            :{' '}
                                            {t(
                                                'serviceRequest.rejectDesc',
                                                'Decline with reason'
                                            )}
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </FormProvider>
    )
}

// ===== Main Component =====
export default function SaveServiceRequest() {
    return (
        <FormProgressProvider>
            <SaveServiceRequestContent />
        </FormProgressProvider>
    )
}
