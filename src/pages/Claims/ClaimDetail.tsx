/**
 * ClaimDetail - Comprehensive claim detail view with tabs and modals
 * Design: Premium corporate fintech with glassmorphism and refined animations
 */
import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSecureParamWithContext } from '@/hooks/useSecureUrl'
import { useGoBack } from '@/hooks'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    ArrowLeft,
    Shield,
    FileText,
    Clock,
    Calendar,
    User,
    MapPin,
    DollarSign,
    AlertTriangle,
    CheckCircle,
    XCircle,
    RefreshCw,
    Plus,
    Edit3,
    MessageSquare,
    Phone,
    Mail,
    ClipboardList,
    FileSearch,
    History,
    FolderOpen,
    UserCheck,
    Gavel,
    Building2,
    TrendingUp,
    TrendingDown,
    ExternalLink,
    Ban,
    RotateCcw,
    Banknote,
    AlertCircle,
    Info,
    Activity,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Tabs, TabPanel } from '@/components/ui/Tabs'
import { Modal } from '@/components/ui/Modal'
import { DocumentsPanel } from '@/components/Documents'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/constants/currency'
import { useClaimDetail } from '@/hooks/queries'
import {
    type ClaimStatus,
    type SurveyStatus,
    type ApprovalStatus,
    type SettlementStatus,
    type ClaimNoteType,
    getClaimStatusLabel,
    getClaimStatusColor,
    getSurveyStatusLabel,
    getApprovalStatusLabel,
    getSettlementStatusLabel,
    getNoteTypeLabel,
    closeClaim,
    reopenClaim,
    saveClaimReserve,
    saveClaimSurvey,
    waiveClaimSurvey,
    saveClaimSettlement,
    saveClaimNote,
    saveClaimLitigation,
    saveClaimCommunication,
    saveClaimAction,
} from '@/services/claimService'

// ===== Types =====
type DetailTab =
    | 'workspace'
    | 'surveys'
    | 'approvals'
    | 'settlements'
    | 'notes'
    | 'history'
    | 'info'
    | 'documents'

interface WorkspaceSummaryCard {
    label: string
    value: string | number
    icon: React.ReactNode
    trend?: 'up' | 'down' | 'neutral'
    color: 'primary' | 'secondary' | 'emerald' | 'amber' | 'rose'
}

// ===== Status Badge Component =====
const ClaimStatusBadge: React.FC<{ status: ClaimStatus }> = ({ status }) => {
    const colors = getClaimStatusColor(status)
    const label = getClaimStatusLabel(status)

    const isPulse = ['INPR', 'SURV', 'UNDR'].includes(status)

    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold',
                'transition-all duration-200',
                colors.bg,
                colors.text,
                colors.darkBg,
                colors.darkText
            )}
        >
            {isPulse && (
                <span className="relative flex h-2 w-2">
                    <span
                        className={clsx(
                            'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
                            status === 'INPR'
                                ? 'bg-amber-400'
                                : status === 'SURV'
                                  ? 'bg-indigo-400'
                                  : 'bg-purple-400'
                        )}
                    />
                    <span
                        className={clsx(
                            'relative inline-flex rounded-full h-2 w-2',
                            status === 'INPR'
                                ? 'bg-amber-500'
                                : status === 'SURV'
                                  ? 'bg-indigo-500'
                                  : 'bg-purple-500'
                        )}
                    />
                </span>
            )}
            {label}
        </span>
    )
}

// ===== Survey Status Badge =====
const SurveyStatusBadge: React.FC<{ status: SurveyStatus }> = ({ status }) => {
    const config: Record<SurveyStatus, { bg: string; text: string }> = {
        PEND: {
            bg: 'bg-amber-100 dark:bg-amber-900/30',
            text: 'text-amber-700 dark:text-amber-400',
        },
        INPR: {
            bg: 'bg-blue-100 dark:bg-blue-900/30',
            text: 'text-blue-700 dark:text-blue-400',
        },
        COMP: {
            bg: 'bg-emerald-100 dark:bg-emerald-900/30',
            text: 'text-emerald-700 dark:text-emerald-400',
        },
        WAIV: {
            bg: 'bg-slate-100 dark:bg-slate-800',
            text: 'text-slate-600 dark:text-slate-400',
        },
    }

    return (
        <span
            className={clsx(
                'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium',
                config[status].bg,
                config[status].text
            )}
        >
            {getSurveyStatusLabel(status)}
        </span>
    )
}

// ===== Approval Status Badge =====
const ApprovalStatusBadge: React.FC<{ status: ApprovalStatus }> = ({
    status,
}) => {
    const config: Record<
        ApprovalStatus,
        { bg: string; text: string; icon: React.ReactNode }
    > = {
        PEND: {
            bg: 'bg-amber-100 dark:bg-amber-900/30',
            text: 'text-amber-700 dark:text-amber-400',
            icon: <Clock className="w-3 h-3" />,
        },
        APPR: {
            bg: 'bg-emerald-100 dark:bg-emerald-900/30',
            text: 'text-emerald-700 dark:text-emerald-400',
            icon: <CheckCircle className="w-3 h-3" />,
        },
        REJT: {
            bg: 'bg-rose-100 dark:bg-rose-900/30',
            text: 'text-rose-700 dark:text-rose-400',
            icon: <XCircle className="w-3 h-3" />,
        },
        ESCL: {
            bg: 'bg-purple-100 dark:bg-purple-900/30',
            text: 'text-purple-700 dark:text-purple-400',
            icon: <TrendingUp className="w-3 h-3" />,
        },
    }

    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                config[status].bg,
                config[status].text
            )}
        >
            {config[status].icon}
            {getApprovalStatusLabel(status)}
        </span>
    )
}

// ===== Settlement Status Badge =====
const SettlementStatusBadge: React.FC<{ status: SettlementStatus }> = ({
    status,
}) => {
    const config: Record<SettlementStatus, { bg: string; text: string }> = {
        DRFT: {
            bg: 'bg-slate-100 dark:bg-slate-800',
            text: 'text-slate-600 dark:text-slate-400',
        },
        PEND: {
            bg: 'bg-amber-100 dark:bg-amber-900/30',
            text: 'text-amber-700 dark:text-amber-400',
        },
        APPR: {
            bg: 'bg-emerald-100 dark:bg-emerald-900/30',
            text: 'text-emerald-700 dark:text-emerald-400',
        },
        REJT: {
            bg: 'bg-rose-100 dark:bg-rose-900/30',
            text: 'text-rose-700 dark:text-rose-400',
        },
        PAID: {
            bg: 'bg-green-100 dark:bg-green-900/30',
            text: 'text-green-700 dark:text-green-400',
        },
    }

    return (
        <span
            className={clsx(
                'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium',
                config[status].bg,
                config[status].text
            )}
        >
            {getSettlementStatusLabel(status)}
        </span>
    )
}

// ===== Info Item Component =====
const InfoItem: React.FC<{
    icon?: React.ReactNode
    label: string
    value: React.ReactNode
    className?: string
}> = ({ icon, label, value, className }) => (
    <div className={clsx('space-y-1', className)}>
        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            {icon}
            <span className="text-xs font-medium">{label}</span>
        </div>
        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {value || '-'}
        </div>
    </div>
)

// ===== Section Card Component =====
const SectionCard: React.FC<{
    icon: React.ReactNode
    title: string
    subtitle?: string
    children: React.ReactNode
    action?: React.ReactNode
    iconColor?: string
}> = ({
    icon,
    title,
    subtitle,
    children,
    action,
    iconColor = 'text-primary-600 dark:text-primary-400',
}) => (
    <div
        className={clsx(
            'rounded-2xl border border-slate-200/60 dark:border-slate-700/60',
            'bg-white/80 dark:bg-slate-800/80 backdrop-blur-xs',
            'overflow-hidden'
        )}
    >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700/50">
            <div className="flex items-center gap-3">
                <div
                    className={clsx(
                        'w-10 h-10 rounded-xl flex items-center justify-center',
                        'bg-linear-to-br from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800',
                        iconColor
                    )}
                >
                    {icon}
                </div>
                <div>
                    <h3 className="font-display font-semibold text-slate-800 dark:text-slate-100">
                        {title}
                    </h3>
                    {subtitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
            {action}
        </div>
        <div className="p-5">{children}</div>
    </div>
)

// ===== Summary Card Component =====
const SummaryCard: React.FC<WorkspaceSummaryCard> = ({
    label,
    value,
    icon,
    trend,
    color,
}) => {
    const colorClasses = {
        primary:
            'from-primary-500-10 to-primary-600-5 border-primary-200-50 dark:border-slate-600',
        secondary:
            'from-secondary-500-10 to-secondary-600-5 border-secondary-200-50 dark:border-slate-600',
        emerald:
            'from-emerald-500/10 to-emerald-600/5 border-emerald-200/50 dark:border-emerald-800/50',
        amber: 'from-amber-500/10 to-amber-600/5 border-amber-200/50 dark:border-amber-800/50',
        rose: 'from-rose-500/10 to-rose-600/5 border-rose-200/50 dark:border-rose-800/50',
    }

    const iconColorClasses = {
        primary: 'text-primary-600 dark:text-primary-400',
        secondary: 'text-secondary-600 dark:text-secondary-400',
        emerald: 'text-emerald-600 dark:text-emerald-400',
        amber: 'text-amber-600 dark:text-amber-400',
        rose: 'text-rose-600 dark:text-rose-400',
    }

    return (
        <div
            className={clsx(
                'relative p-4 rounded-xl border',
                'bg-linear-to-br',
                colorClasses[color]
            )}
        >
            <div className="flex items-start justify-between">
                <div
                    className={clsx(
                        'w-10 h-10 rounded-lg flex items-center justify-center',
                        iconColorClasses[color]
                    )}
                >
                    {icon}
                </div>
                {trend && (
                    <div
                        className={clsx(
                            'flex items-center gap-0.5 text-xs font-medium',
                            trend === 'up'
                                ? 'text-emerald-600'
                                : trend === 'down'
                                  ? 'text-rose-600'
                                  : 'text-slate-500'
                        )}
                    >
                        {trend === 'up' ? (
                            <TrendingUp className="w-3 h-3" />
                        ) : trend === 'down' ? (
                            <TrendingDown className="w-3 h-3" />
                        ) : null}
                    </div>
                )}
            </div>
            <div className="mt-3">
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {label}
                </p>
                <p className="font-display text-xl font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                    {value}
                </p>
            </div>
        </div>
    )
}

// ===== Update Card Component (for sidebar) =====
const UpdateCard: React.FC<{
    icon: React.ReactNode
    title: string
    status: string
    statusColor: 'amber' | 'emerald' | 'rose' | 'blue' | 'slate'
    description?: string
    date?: string
}> = ({ icon, title, status, statusColor, description, date }) => {
    const statusColorClasses = {
        amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        emerald:
            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
        rose: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
        blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    }

    return (
        <div
            className={clsx(
                'p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60',
                'bg-white/60 dark:bg-slate-800/60 backdrop-blur-xs',
                'transition-all duration-200 hover:shadow-md'
            )}
        >
            <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300">
                    {icon}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {title}
                        </span>
                        <span
                            className={clsx(
                                'px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap',
                                statusColorClasses[statusColor]
                            )}
                        >
                            {status}
                        </span>
                    </div>
                    {description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                            {description}
                        </p>
                    )}
                    {date && (
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                            {date}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}

// ===== Empty State Component =====
const EmptyState: React.FC<{
    icon: React.ReactNode
    title: string
    description: string
    action?: React.ReactNode
}> = ({ icon, title, description, action }) => (
    <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-4">
            {icon}
        </div>
        <h4 className="text-base font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {title}
        </h4>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-4">
            {description}
        </p>
        {action}
    </div>
)

// ===== Main Component =====
export const ClaimDetail: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const goBack = useGoBack('/product/claims')

    // Decrypt URL parameter using secure decryption - includes ID and context params
    const {
        id: claimId,
        context,
        isLoading: isDecrypting,
    } = useSecureParamWithContext('claimId')

    // Get URL params from encrypted context
    const mode = context?.mode as string | undefined
    const isViewMode = mode === 'view'

    const { user } = useAuthStore()

    // Fetch claim data (only when claimId is decrypted)
    const { claim, isLoading, isFetching, error, refetch, invalidate } =
        useClaimDetail(claimId ? String(claimId) : undefined)

    // State
    const [activeTab, setActiveTab] = useState<DetailTab>('workspace')
    const [isClosingClaim, setIsClosingClaim] = useState(false)
    const [isReopeningClaim, setIsReopeningClaim] = useState(false)
    const [isAddingLitigation, setIsAddingLitigation] = useState(false)
    const [isManagingComms, setIsManagingComms] = useState(false)
    const [isCreatingNote, setIsCreatingNote] = useState(false)
    const [isAddingSurvey, setIsAddingSurvey] = useState(false)
    const [isWaivingSurvey, setIsWaivingSurvey] = useState(false)
    const [isChangingReserve, setIsChangingReserve] = useState(false)
    const [isCreatingSettlement, setIsCreatingSettlement] = useState(false)
    const [isExecutingAction, setIsExecutingAction] = useState(false)

    // Form states for modals
    const [closeForm, setCloseForm] = useState({
        substatus: '',
        reason: '',
        subcategory: '',
        amount: '',
        remarks: '',
    })
    const [reopenForm, setReopenForm] = useState({
        reason: '',
        reserveType: '',
        amount: '',
        remarks: '',
        exGratia: false,
    })
    const [litigationForm, setLitigationForm] = useState({
        type: '',
        dateOfFiling: '',
        caseNumber: '',
        remarks: '',
    })
    const [commsForm, setCommsForm] = useState({
        email: '',
        phone: '',
        altEmail: '',
        nriEmail: '',
        surveyorEmail: '',
        surveyorPhone: '',
    })
    const [noteForm, setNoteForm] = useState({
        type: 'GENL' as ClaimNoteType,
        category: '',
        subject: '',
        description: '',
        email: '',
        mobile: '',
    })
    const [surveyForm, setSurveyForm] = useState({
        type: 'SPOT',
        surveyorId: '',
        date: '',
    })
    const [waiveForm, setWaiveForm] = useState({ reason: '' })
    const [reserveForm, setReserveForm] = useState({
        type: 'REVISED',
        amount: '',
        remarks: '',
    })
    const [settlementForm, setSettlementForm] = useState({
        amount: '',
        deductions: '',
        payeeName: '',
        paymentMode: 'NEFT',
        remarks: '',
    })

    // Notes filter
    const [noteFilter, setNoteFilter] = useState<
        'all' | 'pending' | 'approved'
    >('all')

    // Tabs configuration
    const tabs = useMemo(
        () => [
            {
                id: 'workspace',
                label: t('claims.detail.tabs.workspace', 'Workspace'),
                icon: <ClipboardList className="w-4 h-4" />,
            },
            {
                id: 'surveys',
                label: t('claims.detail.tabs.surveys', 'Surveys'),
                icon: <FileSearch className="w-4 h-4" />,
            },
            {
                id: 'approvals',
                label: t('claims.detail.tabs.approvals', 'Approvals'),
                icon: <UserCheck className="w-4 h-4" />,
            },
            {
                id: 'settlements',
                label: t('claims.detail.tabs.settlements', 'Settlements'),
                icon: <Banknote className="w-4 h-4" />,
            },
            {
                id: 'notes',
                label: t('claims.detail.tabs.notes', 'Claim Notes'),
                icon: <MessageSquare className="w-4 h-4" />,
            },
            {
                id: 'history',
                label: t('claims.detail.tabs.history', 'Historical'),
                icon: <History className="w-4 h-4" />,
            },
            {
                id: 'info',
                label: t('claims.detail.tabs.info', 'Claim Info'),
                icon: <Info className="w-4 h-4" />,
            },
            {
                id: 'documents',
                label: t('claims.detail.tabs.documents', 'Documents'),
                icon: <FolderOpen className="w-4 h-4" />,
            },
        ],
        [t]
    )

    // Workspace summary cards
    const workspaceSummary: WorkspaceSummaryCard[] = useMemo(() => {
        if (!claim) return []
        return [
            {
                label: t('claims.detail.sumInsured', 'Sum Insured'),
                value: formatCurrency(claim.policydetails?.suminsured || 0),
                icon: <Shield className="w-5 h-5" />,
                color: 'primary',
            },
            {
                label: t('claims.detail.claimAmount', 'Claim Amount'),
                value: formatCurrency(claim.claimamount || 0),
                icon: <DollarSign className="w-5 h-5" />,
                color: 'secondary',
            },
            {
                label: t('claims.detail.reserveAmount', 'Reserve Amount'),
                value: formatCurrency(claim.reserveamount || 0),
                icon: <TrendingUp className="w-5 h-5" />,
                trend: 'up',
                color: 'amber',
            },
            {
                label: t('claims.detail.settledAmount', 'Settled Amount'),
                value: formatCurrency(claim.settledamount || 0),
                icon: <CheckCircle className="w-5 h-5" />,
                color: 'emerald',
            },
        ]
    }, [claim, t])

    // Get workflow details
    const workflowDetails = useMemo(() => {
        if (!claim?.workflowdetails) return null
        return Array.isArray(claim.workflowdetails)
            ? claim.workflowdetails[0]
            : claim.workflowdetails
    }, [claim])

    // Handlers
    const handleCloseClaim = async () => {
        if (!claim || !user) return
        setIsExecutingAction(true)
        try {
            await closeClaim({
                claimid: claim.claimid,
                substatus: closeForm.substatus,
                closurereason: closeForm.reason,
                subcategory: closeForm.subcategory,
                amount: closeForm.amount
                    ? parseFloat(closeForm.amount)
                    : undefined,
                remarks: closeForm.remarks,
                userid: user.id,
            })
            await invalidate()
            setIsClosingClaim(false)
            setCloseForm({
                substatus: '',
                reason: '',
                subcategory: '',
                amount: '',
                remarks: '',
            })
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    const handleReopenClaim = async () => {
        if (!claim || !user) return
        setIsExecutingAction(true)
        try {
            await reopenClaim({
                claimid: claim.claimid,
                reason: reopenForm.reason,
                reservetype: reopenForm.reserveType,
                amount: reopenForm.amount
                    ? parseFloat(reopenForm.amount)
                    : undefined,
                remarks: reopenForm.remarks,
                userid: user.id,
            })
            await invalidate()
            setIsReopeningClaim(false)
            setReopenForm({
                reason: '',
                reserveType: '',
                amount: '',
                remarks: '',
                exGratia: false,
            })
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    const handleAddLitigation = async () => {
        if (!claim || !user) return
        setIsExecutingAction(true)
        try {
            await saveClaimLitigation({
                claimid: claim.claimid,
                litigationtype: litigationForm.type,
                dateoffiling: litigationForm.dateOfFiling,
                casenumber: litigationForm.caseNumber,
                remarks: litigationForm.remarks,
                userid: user.id,
            })
            await invalidate()
            setIsAddingLitigation(false)
            setLitigationForm({
                type: '',
                dateOfFiling: '',
                caseNumber: '',
                remarks: '',
            })
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    const handleSaveComms = async () => {
        if (!claim || !user) return
        setIsExecutingAction(true)
        try {
            await saveClaimCommunication({
                claimid: claim.claimid,
                communicationtype: 'EMAIL',
                recipient: commsForm.email,
                message: `Phone: ${commsForm.phone}, Alt Email: ${commsForm.altEmail}`,
                userid: user.id,
            })
            await invalidate()
            setIsManagingComms(false)
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    const handleCreateNote = async () => {
        if (!claim || !user) return
        setIsExecutingAction(true)
        try {
            await saveClaimNote({
                claimid: claim.claimid,
                notetype: noteForm.type,
                category: noteForm.category,
                subject: noteForm.subject,
                description: noteForm.description,
                email: noteForm.email,
                mobilenumber: noteForm.mobile,
                userid: user.id,
            })
            await invalidate()
            setIsCreatingNote(false)
            setNoteForm({
                type: 'GENL',
                category: '',
                subject: '',
                description: '',
                email: '',
                mobile: '',
            })
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    const handleAddSurvey = async () => {
        if (!claim || !user) return
        setIsExecutingAction(true)
        try {
            await saveClaimSurvey({
                claimid: claim.claimid,
                surveytype: surveyForm.type,
                surveyorid: surveyForm.surveyorId,
                surveydate: surveyForm.date,
                userid: user.id,
            })
            await invalidate()
            setIsAddingSurvey(false)
            setSurveyForm({ type: 'SPOT', surveyorId: '', date: '' })
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    const handleWaiveSurvey = async () => {
        if (!claim || !user) return
        setIsExecutingAction(true)
        try {
            await waiveClaimSurvey({
                claimid: claim.claimid,
                reason: waiveForm.reason,
                userid: user.id,
            })
            await invalidate()
            setIsWaivingSurvey(false)
            setWaiveForm({ reason: '' })
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    const handleChangeReserve = async () => {
        if (!claim || !user) return
        setIsExecutingAction(true)
        try {
            await saveClaimReserve({
                claimid: claim.claimid,
                reservetype: reserveForm.type,
                amount: parseFloat(reserveForm.amount),
                remarks: reserveForm.remarks,
                userid: user.id,
            })
            await invalidate()
            setIsChangingReserve(false)
            setReserveForm({ type: 'REVISED', amount: '', remarks: '' })
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    const handleCreateSettlement = async () => {
        if (!claim || !user) return
        setIsExecutingAction(true)
        try {
            await saveClaimSettlement({
                claimid: claim.claimid,
                settlementamount: parseFloat(settlementForm.amount),
                deductions: settlementForm.deductions
                    ? parseFloat(settlementForm.deductions)
                    : undefined,
                payeename: settlementForm.payeeName,
                paymentmode: settlementForm.paymentMode,
                remarks: settlementForm.remarks,
                userid: user.id,
            })
            await invalidate()
            setIsCreatingSettlement(false)
            setSettlementForm({
                amount: '',
                deductions: '',
                payeeName: '',
                paymentMode: 'NEFT',
                remarks: '',
            })
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    const handleWorkflowAction = async (actionCode: string) => {
        if (!claim || !user || !workflowDetails) return
        setIsExecutingAction(true)
        try {
            await saveClaimAction({
                claimid: claim.claimid,
                wfrequestid: workflowDetails.wfrequestid,
                actioncode: actionCode,
                userid: user.id,
                rolecode: user.role || '',
            })
            await invalidate()
        } catch {
            // Error handled by service
        } finally {
            setIsExecutingAction(false)
        }
    }

    // Loading state (decrypting URL or fetching data)
    if (isDecrypting || isLoading) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700 animate-pulse" />
                    <div className="space-y-2">
                        <div className="h-6 w-48 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                        <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                    </div>
                </div>
                <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <div className="h-64 bg-slate-200 dark:bg-slate-700 rounded-2xl animate-pulse" />
                        <div className="h-96 bg-slate-200 dark:bg-slate-700 rounded-2xl animate-pulse" />
                    </div>
                    <div className="space-y-4">
                        <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
                        <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
                    </div>
                </div>
            </div>
        )
    }

    // Error state
    if (error || !claim) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
                <div className="flex items-center gap-4">
                    <button
                        onClick={goBack}
                        className={clsx(
                            'w-10 h-10 rounded-xl flex items-center justify-center',
                            'bg-white dark:bg-slate-800',
                            'border border-slate-200 dark:border-slate-700',
                            'text-slate-600 dark:text-slate-400',
                            'hover:bg-slate-50 dark:hover:bg-slate-700',
                            'transition-all duration-200'
                        )}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="font-display text-2xl font-bold text-slate-800 dark:text-slate-100">
                        {t('claims.detail.notFound', 'Claim Not Found')}
                    </h1>
                </div>

                <div
                    className={clsx(
                        'relative overflow-hidden rounded-2xl p-12 text-center',
                        'bg-linear-to-br from-rose-50 via-white to-slate-50',
                        'dark:from-primary-800 dark:via-primary-900 dark:to-slate-900',
                        'border border-rose-200/60 dark:border-rose-800/40'
                    )}
                >
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-linear-to-br from-rose-500 to-rose-600 flex items-center justify-center shadow-lg shadow-rose-500/30">
                        <AlertTriangle className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-rose-900 dark:text-rose-100 mb-2">
                        {t('claims.detail.errorTitle', 'Unable to Load Claim')}
                    </h3>
                    <p className="text-rose-600 dark:text-rose-400 text-sm mb-6 max-w-md mx-auto">
                        {t(
                            'claims.detail.errorMessage',
                            'The claim could not be found or you do not have permission to view it.'
                        )}
                    </p>
                    <Button
                        onClick={() => navigate('/product/claims/workspace')}
                        icon={<ArrowLeft className="w-4 h-4" />}
                    >
                        {t(
                            'claims.detail.backToWorkspace',
                            'Back to Workspace'
                        )}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
            {/* Header */}
            <div
                className={clsx(
                    'relative overflow-hidden rounded-2xl',
                    'bg-linear-to-r from-primary-600 via-primary-700 to-primary-800',
                    'dark:from-primary-800 dark:via-primary-900 dark:to-slate-900',
                    'border border-primary-500-20 dark:border-slate-700/60'
                )}
            >
                {/* Decorative elements */}
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-white/5" />
                    <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-white/5" />
                </div>

                <div className="relative px-6 py-5">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Left: Back + Claim Info */}
                        <div className="flex items-start gap-4">
                            <button
                                onClick={goBack}
                                className={clsx(
                                    'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                                    'bg-white/10 hover:bg-white/20',
                                    'text-white',
                                    'transition-all duration-200'
                                )}
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>

                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <h1 className="font-display text-xl lg:text-2xl font-bold text-white">
                                        {claim.claimnumber || claim.claimid}
                                    </h1>
                                    <ClaimStatusBadge status={claim.status} />
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-primary-100 dark:text-slate-400">
                                    <div className="flex items-center gap-1.5">
                                        <FileText className="w-4 h-4 opacity-70" />
                                        <span className="text-sm">
                                            {claim.policydetails
                                                ?.policynumber || '-'}
                                        </span>
                                    </div>
                                    <span className="w-1 h-1 rounded-full bg-white/40" />
                                    <div className="flex items-center gap-1.5">
                                        <User className="w-4 h-4 opacity-70" />
                                        <span className="text-sm">
                                            {claim.claimantdetails
                                                ?.claimantname ||
                                                claim.policydetails
                                                    ?.policyholder ||
                                                '-'}
                                        </span>
                                    </div>
                                    <span className="w-1 h-1 rounded-full bg-white/40" />
                                    <div className="flex items-center gap-1.5">
                                        <Calendar className="w-4 h-4 opacity-70" />
                                        <span className="text-sm">
                                            {claim.lossdate || '-'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex flex-wrap items-center gap-2 pl-14 lg:pl-0">
                            {/* Refresh */}
                            <Button
                                variant="ghost"
                                size="sm"
                                icon={
                                    <RefreshCw
                                        className={clsx(
                                            'w-4 h-4',
                                            isFetching && 'animate-spin'
                                        )}
                                    />
                                }
                                onClick={() => refetch()}
                                disabled={isFetching}
                                className="text-white/80! hover:text-white! hover:bg-white/10!"
                            >
                                {t('common.refresh', 'Refresh')}
                            </Button>

                            {/* Communications */}
                            <Button
                                variant="ghost"
                                size="sm"
                                icon={<Mail className="w-4 h-4" />}
                                onClick={() => setIsManagingComms(true)}
                                className="text-white/80! hover:text-white! hover:bg-white/10!"
                            >
                                {t(
                                    'claims.detail.communications',
                                    'Communications'
                                )}
                            </Button>

                            {/* Action buttons - hidden in view mode */}
                            {!isViewMode && (
                                <>
                                    {/* Litigation Note */}
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        icon={<Gavel className="w-4 h-4" />}
                                        onClick={() =>
                                            setIsAddingLitigation(true)
                                        }
                                        className="text-white/80! hover:text-white! hover:bg-white/10!"
                                    >
                                        {t(
                                            'claims.detail.litigation',
                                            'Litigation'
                                        )}
                                    </Button>

                                    {/* Close/Reopen */}
                                    {claim.status === 'CLSD' ? (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            icon={
                                                <RotateCcw className="w-4 h-4" />
                                            }
                                            onClick={() =>
                                                setIsReopeningClaim(true)
                                            }
                                        >
                                            {t(
                                                'claims.detail.reopen',
                                                'Re-open Claim'
                                            )}
                                        </Button>
                                    ) : (
                                        claim.status !== 'CNCL' && (
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                icon={
                                                    <Ban className="w-4 h-4" />
                                                }
                                                onClick={() =>
                                                    setIsClosingClaim(true)
                                                }
                                            >
                                                {t(
                                                    'claims.detail.close',
                                                    'Close Claim'
                                                )}
                                            </Button>
                                        )
                                    )}

                                    {/* Workflow Actions */}
                                    {workflowDetails?.allowedactions?.map(
                                        (action) => (
                                            <Button
                                                key={action.actioncode}
                                                variant={
                                                    action.actioncode.includes(
                                                        'APPR'
                                                    )
                                                        ? 'primary'
                                                        : action.actioncode.includes(
                                                                'REJT'
                                                            )
                                                          ? 'danger'
                                                          : 'secondary'
                                                }
                                                size="sm"
                                                onClick={() =>
                                                    handleWorkflowAction(
                                                        action.actioncode
                                                    )
                                                }
                                                disabled={isExecutingAction}
                                                loading={isExecutingAction}
                                            >
                                                {action.actionname}
                                            </Button>
                                        )
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Main Content - Left/Center */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Tabs Card */}
                    <Card padding="none" variant="default">
                        <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60 overflow-x-auto">
                            <Tabs
                                tabs={tabs}
                                activeTab={activeTab}
                                onChange={(tab) =>
                                    setActiveTab(tab as DetailTab)
                                }
                            />
                        </div>

                        <div className="p-6">
                            {/* Workspace Tab */}
                            <TabPanel tabId="workspace" activeTab={activeTab}>
                                <div className="space-y-6">
                                    {/* Summary Cards */}
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                        {workspaceSummary.map((card, idx) => (
                                            <SummaryCard key={idx} {...card} />
                                        ))}
                                    </div>

                                    {/* Actions */}
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            icon={<Edit3 className="w-4 h-4" />}
                                            onClick={() =>
                                                setIsChangingReserve(true)
                                            }
                                        >
                                            {t(
                                                'claims.detail.changeReserve',
                                                'Change Reserve'
                                            )}
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            icon={<Plus className="w-4 h-4" />}
                                            onClick={() =>
                                                setIsCreatingSettlement(true)
                                            }
                                        >
                                            {t(
                                                'claims.detail.createSettlement',
                                                'Create Settlement'
                                            )}
                                        </Button>
                                    </div>

                                    {/* Reserves List */}
                                    <SectionCard
                                        icon={
                                            <TrendingUp className="w-5 h-5" />
                                        }
                                        title={t(
                                            'claims.detail.reserves',
                                            'Reserves'
                                        )}
                                        subtitle={t(
                                            'claims.detail.reserveHistory',
                                            'Reserve history and changes'
                                        )}
                                        iconColor="text-amber-600 dark:text-amber-400"
                                    >
                                        {claim.reserves &&
                                        claim.reserves.length > 0 ? (
                                            <div className="space-y-3">
                                                {claim.reserves.map(
                                                    (reserve, idx) => (
                                                        <div
                                                            key={
                                                                reserve.reserveid ||
                                                                idx
                                                            }
                                                            className={clsx(
                                                                'flex items-center justify-between p-3 rounded-xl',
                                                                'bg-slate-50 dark:bg-slate-800/50',
                                                                'border border-slate-100 dark:border-slate-700/50'
                                                            )}
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                                                                    <DollarSign className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                                        {formatCurrency(
                                                                            reserve.amount ||
                                                                                0
                                                                        )}
                                                                    </p>
                                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                                        {
                                                                            reserve.reservetype
                                                                        }{' '}
                                                                        •{' '}
                                                                        {reserve.createdon ||
                                                                            '-'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            {reserve.approvalstatus && (
                                                                <ApprovalStatusBadge
                                                                    status={
                                                                        reserve.approvalstatus
                                                                    }
                                                                />
                                                            )}
                                                        </div>
                                                    )
                                                )}
                                            </div>
                                        ) : (
                                            <EmptyState
                                                icon={
                                                    <TrendingUp className="w-8 h-8" />
                                                }
                                                title={t(
                                                    'claims.detail.noReserves',
                                                    'No Reserves'
                                                )}
                                                description={t(
                                                    'claims.detail.noReservesDesc',
                                                    'No reserves have been created for this claim yet.'
                                                )}
                                            />
                                        )}
                                    </SectionCard>

                                    {/* Pending Approvals */}
                                    {claim.reserves?.some(
                                        (r) => r.approvalstatus === 'PEND'
                                    ) && (
                                        <SectionCard
                                            icon={<Clock className="w-5 h-5" />}
                                            title={t(
                                                'claims.detail.pendingApprovals',
                                                'Pending Approvals'
                                            )}
                                            iconColor="text-purple-600 dark:text-purple-400"
                                        >
                                            <div className="space-y-2">
                                                {claim.reserves
                                                    .filter(
                                                        (r) =>
                                                            r.approvalstatus ===
                                                            'PEND'
                                                    )
                                                    .map((reserve, idx) => (
                                                        <div
                                                            key={idx}
                                                            className="flex items-center justify-between p-3 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800/30"
                                                        >
                                                            <div>
                                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                                    Reserve
                                                                    Approval -{' '}
                                                                    {formatCurrency(
                                                                        reserve.amount ||
                                                                            0
                                                                    )}
                                                                </p>
                                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                                    {
                                                                        reserve.reservetype
                                                                    }{' '}
                                                                    reserve
                                                                    pending
                                                                    approval
                                                                </p>
                                                            </div>
                                                            <ApprovalStatusBadge status="PEND" />
                                                        </div>
                                                    ))}
                                            </div>
                                        </SectionCard>
                                    )}
                                </div>
                            </TabPanel>

                            {/* Surveys Tab */}
                            <TabPanel tabId="surveys" activeTab={activeTab}>
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                            {t(
                                                'claims.detail.surveysTitle',
                                                'Surveys'
                                            )}
                                        </h3>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                icon={
                                                    <Ban className="w-4 h-4" />
                                                }
                                                onClick={() =>
                                                    setIsWaivingSurvey(true)
                                                }
                                            >
                                                {t(
                                                    'claims.detail.waiveSurvey',
                                                    'Waive Survey'
                                                )}
                                            </Button>
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                icon={
                                                    <Plus className="w-4 h-4" />
                                                }
                                                onClick={() =>
                                                    setIsAddingSurvey(true)
                                                }
                                            >
                                                {t(
                                                    'claims.detail.addSurvey',
                                                    'Add Survey'
                                                )}
                                            </Button>
                                        </div>
                                    </div>

                                    {claim.surveys &&
                                    claim.surveys.length > 0 ? (
                                        <div className="space-y-4">
                                            {claim.surveys.map(
                                                (survey, idx) => (
                                                    <div
                                                        key={
                                                            survey.surveyid ||
                                                            idx
                                                        }
                                                        className={clsx(
                                                            'p-4 rounded-xl border',
                                                            'bg-white dark:bg-slate-800/50',
                                                            'border-slate-200 dark:border-slate-700'
                                                        )}
                                                    >
                                                        <div className="flex items-start justify-between mb-3">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                                                                    <FileSearch className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                                                                </div>
                                                                <div>
                                                                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                                                                        {
                                                                            survey.surveytype
                                                                        }{' '}
                                                                        Survey
                                                                    </p>
                                                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                                                        {survey.surveyorname ||
                                                                            'Surveyor'}{' '}
                                                                        •{' '}
                                                                        {survey.surveydate ||
                                                                            '-'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <SurveyStatusBadge
                                                                status={
                                                                    survey.status ||
                                                                    'PEND'
                                                                }
                                                            />
                                                        </div>

                                                        {survey.findings && (
                                                            <div className="mt-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50">
                                                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                                                                    {t(
                                                                        'claims.detail.findings',
                                                                        'Findings'
                                                                    )}
                                                                </p>
                                                                <p className="text-sm text-slate-700 dark:text-slate-300">
                                                                    {
                                                                        survey.findings
                                                                    }
                                                                </p>
                                                            </div>
                                                        )}

                                                        {survey.assessedamount && (
                                                            <div className="mt-3 flex items-center gap-2 text-sm">
                                                                <span className="text-slate-500 dark:text-slate-400">
                                                                    {t(
                                                                        'claims.detail.assessedAmount',
                                                                        'Assessed Amount'
                                                                    )}
                                                                    :
                                                                </span>
                                                                <span className="font-semibold text-slate-800 dark:text-slate-100">
                                                                    {formatCurrency(
                                                                        survey.assessedamount
                                                                    )}
                                                                </span>
                                                            </div>
                                                        )}

                                                        {survey.reportpath && (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                icon={
                                                                    <ExternalLink className="w-4 h-4" />
                                                                }
                                                                className="mt-3"
                                                            >
                                                                {t(
                                                                    'claims.detail.viewReport',
                                                                    'View Report'
                                                                )}
                                                            </Button>
                                                        )}
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    ) : (
                                        <EmptyState
                                            icon={
                                                <FileSearch className="w-8 h-8" />
                                            }
                                            title={t(
                                                'claims.detail.noSurveys',
                                                'No Surveys'
                                            )}
                                            description={t(
                                                'claims.detail.noSurveysDesc',
                                                'No surveys have been conducted for this claim yet.'
                                            )}
                                            action={
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    icon={
                                                        <Plus className="w-4 h-4" />
                                                    }
                                                    onClick={() =>
                                                        setIsAddingSurvey(true)
                                                    }
                                                >
                                                    {t(
                                                        'claims.detail.addFirstSurvey',
                                                        'Add First Survey'
                                                    )}
                                                </Button>
                                            }
                                        />
                                    )}
                                </div>
                            </TabPanel>

                            {/* Approvals Tab */}
                            <TabPanel tabId="approvals" activeTab={activeTab}>
                                <div className="space-y-6">
                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                        {t(
                                            'claims.detail.approvalsTitle',
                                            'Approvals'
                                        )}
                                    </h3>

                                    {/* System Assigned Coverages */}
                                    <SectionCard
                                        icon={<Shield className="w-5 h-5" />}
                                        title={t(
                                            'claims.detail.systemCoverages',
                                            'System Assigned Coverages'
                                        )}
                                        iconColor="text-emerald-600 dark:text-emerald-400"
                                    >
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30">
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'claims.detail.coverage',
                                                        'Coverage'
                                                    )}
                                                </p>
                                                <p className="font-semibold text-slate-800 dark:text-slate-100">
                                                    {claim.lob || '-'}
                                                </p>
                                            </div>
                                            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30">
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'claims.detail.product',
                                                        'Product'
                                                    )}
                                                </p>
                                                <p className="font-semibold text-slate-800 dark:text-slate-100">
                                                    {claim.policydetails
                                                        ?.productname || '-'}
                                                </p>
                                            </div>
                                        </div>
                                    </SectionCard>

                                    {/* Approval History */}
                                    <SectionCard
                                        icon={<UserCheck className="w-5 h-5" />}
                                        title={t(
                                            'claims.detail.approvalHistory',
                                            'Approval History'
                                        )}
                                        iconColor="text-purple-600 dark:text-purple-400"
                                    >
                                        {claim.reserves?.some(
                                            (r) => r.approvalstatus
                                        ) ? (
                                            <div className="space-y-3">
                                                {claim.reserves
                                                    .filter(
                                                        (r) => r.approvalstatus
                                                    )
                                                    .map((reserve, idx) => (
                                                        <div
                                                            key={idx}
                                                            className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50"
                                                        >
                                                            <div>
                                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                                    Reserve -{' '}
                                                                    {formatCurrency(
                                                                        reserve.amount ||
                                                                            0
                                                                    )}
                                                                </p>
                                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                                    {
                                                                        reserve.createdon
                                                                    }
                                                                </p>
                                                            </div>
                                                            <ApprovalStatusBadge
                                                                status={
                                                                    reserve.approvalstatus!
                                                                }
                                                            />
                                                        </div>
                                                    ))}
                                            </div>
                                        ) : (
                                            <EmptyState
                                                icon={
                                                    <UserCheck className="w-8 h-8" />
                                                }
                                                title={t(
                                                    'claims.detail.noApprovals',
                                                    'No Approvals'
                                                )}
                                                description={t(
                                                    'claims.detail.noApprovalsDesc',
                                                    'No approval requests found for this claim.'
                                                )}
                                            />
                                        )}
                                    </SectionCard>
                                </div>
                            </TabPanel>

                            {/* Settlements Tab */}
                            <TabPanel tabId="settlements" activeTab={activeTab}>
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                            {t(
                                                'claims.detail.settlementsTitle',
                                                'Settlements'
                                            )}
                                        </h3>
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            icon={<Plus className="w-4 h-4" />}
                                            onClick={() =>
                                                setIsCreatingSettlement(true)
                                            }
                                        >
                                            {t(
                                                'claims.detail.createSettlement',
                                                'Create Settlement'
                                            )}
                                        </Button>
                                    </div>

                                    {claim.settlements &&
                                    claim.settlements.length > 0 ? (
                                        <div className="space-y-4">
                                            {claim.settlements.map(
                                                (settlement, idx) => (
                                                    <div
                                                        key={
                                                            settlement.settlementid ||
                                                            idx
                                                        }
                                                        className={clsx(
                                                            'p-4 rounded-xl border',
                                                            'bg-white dark:bg-slate-800/50',
                                                            'border-slate-200 dark:border-slate-700'
                                                        )}
                                                    >
                                                        <div className="flex items-start justify-between mb-3">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                                                                    <Banknote className="w-5 h-5 text-green-600 dark:text-green-400" />
                                                                </div>
                                                                <div>
                                                                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                                                                        {formatCurrency(
                                                                            settlement.netpayable ||
                                                                                settlement.settlementamount ||
                                                                                0
                                                                        )}
                                                                    </p>
                                                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                                                        {
                                                                            settlement.payeename
                                                                        }{' '}
                                                                        •{' '}
                                                                        {
                                                                            settlement.paymentmode
                                                                        }
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <SettlementStatusBadge
                                                                status={
                                                                    settlement.status ||
                                                                    'DRFT'
                                                                }
                                                            />
                                                        </div>

                                                        <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/50">
                                                            <InfoItem
                                                                label={t(
                                                                    'claims.detail.grossAmount',
                                                                    'Gross Amount'
                                                                )}
                                                                value={formatCurrency(
                                                                    settlement.settlementamount ||
                                                                        0
                                                                )}
                                                            />
                                                            <InfoItem
                                                                label={t(
                                                                    'claims.detail.deductions',
                                                                    'Deductions'
                                                                )}
                                                                value={formatCurrency(
                                                                    settlement.deductions ||
                                                                        0
                                                                )}
                                                            />
                                                            <InfoItem
                                                                label={t(
                                                                    'claims.detail.netPayable',
                                                                    'Net Payable'
                                                                )}
                                                                value={formatCurrency(
                                                                    settlement.netpayable ||
                                                                        0
                                                                )}
                                                            />
                                                        </div>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    ) : (
                                        <EmptyState
                                            icon={
                                                <Banknote className="w-8 h-8" />
                                            }
                                            title={t(
                                                'claims.detail.noSettlements',
                                                'No Settlements'
                                            )}
                                            description={t(
                                                'claims.detail.noSettlementsDesc',
                                                'No settlements have been created for this claim yet.'
                                            )}
                                            action={
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    icon={
                                                        <Plus className="w-4 h-4" />
                                                    }
                                                    onClick={() =>
                                                        setIsCreatingSettlement(
                                                            true
                                                        )
                                                    }
                                                >
                                                    {t(
                                                        'claims.detail.createFirstSettlement',
                                                        'Create First Settlement'
                                                    )}
                                                </Button>
                                            }
                                        />
                                    )}
                                </div>
                            </TabPanel>

                            {/* Notes Tab */}
                            <TabPanel tabId="notes" activeTab={activeTab}>
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                            {t(
                                                'claims.detail.notesTitle',
                                                'Claim Notes'
                                            )}
                                        </h3>
                                        <div className="flex items-center gap-3">
                                            <Select
                                                value={noteFilter}
                                                onChange={(value) =>
                                                    setNoteFilter(
                                                        value as
                                                            | 'all'
                                                            | 'pending'
                                                            | 'approved'
                                                    )
                                                }
                                                className="w-32"
                                                options={[
                                                    {
                                                        value: 'all',
                                                        label: t(
                                                            'common.all',
                                                            'All'
                                                        ),
                                                    },
                                                    {
                                                        value: 'pending',
                                                        label: t(
                                                            'common.pending',
                                                            'Pending'
                                                        ),
                                                    },
                                                    {
                                                        value: 'approved',
                                                        label: t(
                                                            'common.approved',
                                                            'Approved'
                                                        ),
                                                    },
                                                ]}
                                            />
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                icon={
                                                    <Plus className="w-4 h-4" />
                                                }
                                                onClick={() =>
                                                    setIsCreatingNote(true)
                                                }
                                            >
                                                {t(
                                                    'claims.detail.createNote',
                                                    'Create Note'
                                                )}
                                            </Button>
                                        </div>
                                    </div>

                                    {claim.notes && claim.notes.length > 0 ? (
                                        <div className="space-y-4">
                                            {claim.notes.map((note, idx) => (
                                                <div
                                                    key={note.noteid || idx}
                                                    className={clsx(
                                                        'p-4 rounded-xl border',
                                                        'bg-white dark:bg-slate-800/50',
                                                        'border-slate-200 dark:border-slate-700'
                                                    )}
                                                >
                                                    <div className="flex items-start justify-between mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <Badge
                                                                variant="default"
                                                                size="sm"
                                                            >
                                                                {getNoteTypeLabel(
                                                                    note.notetype ||
                                                                        'GENL'
                                                                )}
                                                            </Badge>
                                                            {note.category && (
                                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                                    {
                                                                        note.category
                                                                    }
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="text-xs text-slate-400 dark:text-slate-500">
                                                            {note.createdon}
                                                        </span>
                                                    </div>

                                                    <h4 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">
                                                        {note.subject}
                                                    </h4>
                                                    <p className="text-sm text-slate-600 dark:text-slate-300">
                                                        {note.description}
                                                    </p>

                                                    <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50">
                                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                                            {t(
                                                                'claims.detail.createdBy',
                                                                'Created by'
                                                            )}
                                                            :{' '}
                                                            {note.createdby ||
                                                                '-'}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyState
                                            icon={
                                                <MessageSquare className="w-8 h-8" />
                                            }
                                            title={t(
                                                'claims.detail.noNotes',
                                                'No Notes'
                                            )}
                                            description={t(
                                                'claims.detail.noNotesDesc',
                                                'No notes have been added to this claim yet.'
                                            )}
                                            action={
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    icon={
                                                        <Plus className="w-4 h-4" />
                                                    }
                                                    onClick={() =>
                                                        setIsCreatingNote(true)
                                                    }
                                                >
                                                    {t(
                                                        'claims.detail.createFirstNote',
                                                        'Create First Note'
                                                    )}
                                                </Button>
                                            }
                                        />
                                    )}
                                </div>
                            </TabPanel>

                            {/* Historical Tab */}
                            <TabPanel tabId="history" activeTab={activeTab}>
                                <div className="space-y-6">
                                    <SectionCard
                                        icon={<FileText className="w-5 h-5" />}
                                        title={t(
                                            'claims.detail.policyDetails',
                                            'Policy Details'
                                        )}
                                        iconColor="text-primary-600 dark:text-primary-400"
                                    >
                                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
                                            <InfoItem
                                                icon={
                                                    <FileText className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.policyNumber',
                                                    'Policy Number'
                                                )}
                                                value={
                                                    claim.policydetails
                                                        ?.policynumber
                                                }
                                            />
                                            <InfoItem
                                                icon={
                                                    <User className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.policyHolder',
                                                    'Policy Holder'
                                                )}
                                                value={
                                                    claim.policydetails
                                                        ?.policyholder
                                                }
                                            />
                                            <InfoItem
                                                icon={
                                                    <Building2 className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.product',
                                                    'Product'
                                                )}
                                                value={
                                                    claim.policydetails
                                                        ?.productname
                                                }
                                            />
                                            <InfoItem
                                                icon={
                                                    <Shield className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.sumInsured',
                                                    'Sum Insured'
                                                )}
                                                value={formatCurrency(
                                                    claim.policydetails
                                                        ?.suminsured || 0
                                                )}
                                            />
                                            <InfoItem
                                                icon={
                                                    <Calendar className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.effectiveDate',
                                                    'Effective Date'
                                                )}
                                                value={
                                                    claim.policydetails
                                                        ?.effectivedate
                                                }
                                            />
                                            <InfoItem
                                                icon={
                                                    <Calendar className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.expiryDate',
                                                    'Expiry Date'
                                                )}
                                                value={
                                                    claim.policydetails
                                                        ?.expirydate
                                                }
                                            />
                                        </div>
                                    </SectionCard>
                                </div>
                            </TabPanel>

                            {/* Info Tab */}
                            <TabPanel tabId="info" activeTab={activeTab}>
                                <div className="space-y-6">
                                    {/* Claim Details */}
                                    <SectionCard
                                        icon={<Shield className="w-5 h-5" />}
                                        title={t(
                                            'claims.detail.claimDetails',
                                            'Claim Details'
                                        )}
                                        iconColor="text-primary-600 dark:text-primary-400"
                                    >
                                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
                                            <InfoItem
                                                icon={
                                                    <FileText className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.claimNumber',
                                                    'Claim Number'
                                                )}
                                                value={claim.claimnumber}
                                            />
                                            <InfoItem
                                                icon={
                                                    <Calendar className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.intimationDate',
                                                    'Intimation Date'
                                                )}
                                                value={claim.intimationdate}
                                            />
                                            <InfoItem
                                                icon={
                                                    <Calendar className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.lossDate',
                                                    'Loss Date'
                                                )}
                                                value={claim.lossdate}
                                            />
                                            <InfoItem
                                                icon={
                                                    <AlertTriangle className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.lossType',
                                                    'Loss Type'
                                                )}
                                                value={claim.losstype}
                                            />
                                            <InfoItem
                                                icon={
                                                    <MapPin className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.lossLocation',
                                                    'Loss Location'
                                                )}
                                                value={claim.losslocation}
                                            />
                                            <InfoItem
                                                icon={
                                                    <DollarSign className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'claims.detail.claimAmount',
                                                    'Claim Amount'
                                                )}
                                                value={formatCurrency(
                                                    claim.claimamount || 0
                                                )}
                                            />
                                        </div>
                                    </SectionCard>

                                    {/* Loss Description */}
                                    {claim.lossdescription && (
                                        <SectionCard
                                            icon={
                                                <MessageSquare className="w-5 h-5" />
                                            }
                                            title={t(
                                                'claims.detail.lossDescription',
                                                'Loss Description'
                                            )}
                                            iconColor="text-amber-600 dark:text-amber-400"
                                        >
                                            <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                                                {claim.lossdescription}
                                            </p>
                                        </SectionCard>
                                    )}

                                    {/* Claimant Details */}
                                    {claim.claimantdetails && (
                                        <SectionCard
                                            icon={<User className="w-5 h-5" />}
                                            title={t(
                                                'claims.detail.claimantDetails',
                                                'Claimant Details'
                                            )}
                                            iconColor="text-emerald-600 dark:text-emerald-400"
                                        >
                                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
                                                <InfoItem
                                                    icon={
                                                        <User className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'claims.detail.claimantName',
                                                        'Claimant Name'
                                                    )}
                                                    value={
                                                        claim.claimantdetails
                                                            .claimantname
                                                    }
                                                />
                                                <InfoItem
                                                    icon={
                                                        <Phone className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'claims.detail.contactNumber',
                                                        'Contact Number'
                                                    )}
                                                    value={
                                                        claim.claimantdetails
                                                            .contactnumber
                                                    }
                                                />
                                                <InfoItem
                                                    icon={
                                                        <Mail className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'claims.detail.email',
                                                        'Email'
                                                    )}
                                                    value={
                                                        claim.claimantdetails
                                                            .email
                                                    }
                                                />
                                                <InfoItem
                                                    icon={
                                                        <MapPin className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'claims.detail.address',
                                                        'Address'
                                                    )}
                                                    value={
                                                        claim.claimantdetails
                                                            .address
                                                    }
                                                    className="col-span-2"
                                                />
                                            </div>
                                        </SectionCard>
                                    )}
                                </div>
                            </TabPanel>

                            {/* Documents Tab */}
                            <TabPanel tabId="documents" activeTab={activeTab}>
                                <DocumentsPanel
                                    referenceIdKey="claimid"
                                    referenceIdValue={claim.claimid}
                                    productConfig={{
                                        lob: claim.lob || '',
                                        sublob: claim.sublob || '',
                                        productid:
                                            claim.policydetails?.policyid || '',
                                    }}
                                />
                            </TabPanel>
                        </div>
                    </Card>
                </div>

                {/* Right Sidebar */}
                <div className="space-y-4">
                    {/* Application Updates Panel */}
                    <div
                        className={clsx(
                            'rounded-2xl border border-slate-200/60 dark:border-slate-700/60',
                            'bg-linear-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900',
                            'overflow-hidden'
                        )}
                    >
                        <div className="px-5 py-4 border-b border-slate-200/60 dark:border-slate-700/60">
                            <h3 className="font-display font-semibold text-slate-800 dark:text-slate-100">
                                {t(
                                    'claims.detail.updates',
                                    'Application Updates'
                                )}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {t(
                                    'claims.detail.updatesSubtitle',
                                    'Real-time status updates'
                                )}
                            </p>
                        </div>

                        <div className="p-4 space-y-3">
                            {/* Survey Status */}
                            <UpdateCard
                                icon={<FileSearch className="w-4 h-4" />}
                                title={t(
                                    'claims.detail.surveyStatus',
                                    'Survey Status'
                                )}
                                status={
                                    claim.surveys?.length
                                        ? getSurveyStatusLabel(
                                              claim.surveys[0].status || 'PEND'
                                          )
                                        : 'Not Started'
                                }
                                statusColor={
                                    claim.surveys?.length
                                        ? claim.surveys[0].status === 'COMP'
                                            ? 'emerald'
                                            : 'amber'
                                        : 'slate'
                                }
                                description={
                                    claim.surveys?.length
                                        ? `${claim.surveys.length} survey(s) on file`
                                        : 'No surveys conducted'
                                }
                            />

                            {/* Reserve Approvals */}
                            <UpdateCard
                                icon={<TrendingUp className="w-4 h-4" />}
                                title={t(
                                    'claims.detail.reserveApprovals',
                                    'Reserve Approvals'
                                )}
                                status={
                                    claim.reserves?.some(
                                        (r) => r.approvalstatus === 'PEND'
                                    )
                                        ? 'Pending'
                                        : 'Up to date'
                                }
                                statusColor={
                                    claim.reserves?.some(
                                        (r) => r.approvalstatus === 'PEND'
                                    )
                                        ? 'amber'
                                        : 'emerald'
                                }
                                description={`Current reserve: ${formatCurrency(claim.reserveamount || 0)}`}
                            />

                            {/* Settlement Status */}
                            <UpdateCard
                                icon={<Banknote className="w-4 h-4" />}
                                title={t(
                                    'claims.detail.settlementStatus',
                                    'Settlement Status'
                                )}
                                status={
                                    claim.settlements?.length
                                        ? getSettlementStatusLabel(
                                              claim.settlements[0].status ||
                                                  'DRFT'
                                          )
                                        : 'Not Started'
                                }
                                statusColor={
                                    claim.settlements?.length
                                        ? claim.settlements[0].status === 'PAID'
                                            ? 'emerald'
                                            : 'blue'
                                        : 'slate'
                                }
                                description={
                                    claim.settlements?.length
                                        ? `${claim.settlements.length} settlement(s)`
                                        : 'No settlements created'
                                }
                            />

                            {/* Workflow Status */}
                            {workflowDetails && (
                                <UpdateCard
                                    icon={<Activity className="w-4 h-4" />}
                                    title={t(
                                        'claims.detail.workflowStatus',
                                        'Workflow Status'
                                    )}
                                    status={
                                        workflowDetails.workflowstatus ||
                                        'Active'
                                    }
                                    statusColor="blue"
                                    description={
                                        workflowDetails.assignedto
                                            ? `Assigned to: ${workflowDetails.assignedto}`
                                            : 'Unassigned'
                                    }
                                />
                            )}
                        </div>
                    </div>

                    {/* Quick Actions - hidden in view mode */}
                    {!isViewMode && (
                        <div
                            className={clsx(
                                'rounded-2xl border border-slate-200/60 dark:border-slate-700/60',
                                'bg-white dark:bg-slate-800',
                                'p-4'
                            )}
                        >
                            <h4 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">
                                {t(
                                    'claims.detail.quickActions',
                                    'Quick Actions'
                                )}
                            </h4>
                            <div className="space-y-2">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<MessageSquare className="w-4 h-4" />}
                                    className="w-full justify-start"
                                    onClick={() => setIsCreatingNote(true)}
                                >
                                    {t('claims.detail.addNote', 'Add Note')}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<FileSearch className="w-4 h-4" />}
                                    className="w-full justify-start"
                                    onClick={() => setIsAddingSurvey(true)}
                                >
                                    {t(
                                        'claims.detail.requestSurvey',
                                        'Request Survey'
                                    )}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<Edit3 className="w-4 h-4" />}
                                    className="w-full justify-start"
                                    onClick={() => setIsChangingReserve(true)}
                                >
                                    {t(
                                        'claims.detail.updateReserve',
                                        'Update Reserve'
                                    )}
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Audit Info */}
                    {claim.auditdetails && (
                        <div
                            className={clsx(
                                'rounded-2xl border border-slate-200/60 dark:border-slate-700/60',
                                'bg-white dark:bg-slate-800',
                                'p-4'
                            )}
                        >
                            <h4 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">
                                {t(
                                    'claims.detail.auditInfo',
                                    'Audit Information'
                                )}
                            </h4>
                            <div className="space-y-3 text-sm">
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {t(
                                            'claims.detail.createdBy',
                                            'Created By'
                                        )}
                                    </p>
                                    <p className="text-slate-800 dark:text-slate-100">
                                        {claim.auditdetails.addedby || '-'}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                        {claim.auditdetails.addeddate || '-'}
                                    </p>
                                </div>
                                {claim.auditdetails.updatedby && (
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                'claims.detail.lastUpdated',
                                                'Last Updated By'
                                            )}
                                        </p>
                                        <p className="text-slate-800 dark:text-slate-100">
                                            {claim.auditdetails.updatedby}
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            {claim.auditdetails.updateddate ||
                                                '-'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ===== MODALS ===== */}

            {/* Close Claim Modal */}
            <Modal
                isOpen={isClosingClaim}
                onClose={() => setIsClosingClaim(false)}
                title={t('claims.detail.closeClaimTitle', 'Close Claim')}
                size="md"
            >
                <div className="space-y-4">
                    <Select
                        label={t('claims.detail.subStatus', 'Sub Status')}
                        value={closeForm.substatus}
                        onChange={(value) =>
                            setCloseForm((f) => ({
                                ...f,
                                substatus: String(value ?? ''),
                            }))
                        }
                        required
                        placeholder={t('common.select', 'Select...')}
                        options={[
                            {
                                value: 'SETTLED',
                                label: t('claims.substatus.settled', 'Settled'),
                            },
                            {
                                value: 'DENIED',
                                label: t('claims.substatus.denied', 'Denied'),
                            },
                            {
                                value: 'WITHDRAWN',
                                label: t(
                                    'claims.substatus.withdrawn',
                                    'Withdrawn'
                                ),
                            },
                        ]}
                    />

                    <Select
                        label={t(
                            'claims.detail.closureReason',
                            'Closure Reason'
                        )}
                        value={closeForm.reason}
                        onChange={(value) =>
                            setCloseForm((f) => ({
                                ...f,
                                reason: String(value ?? ''),
                            }))
                        }
                        required
                        placeholder={t('common.select', 'Select...')}
                        options={[
                            {
                                value: 'FULL_SETTLEMENT',
                                label: t(
                                    'claims.reason.fullSettlement',
                                    'Full Settlement'
                                ),
                            },
                            {
                                value: 'PARTIAL_SETTLEMENT',
                                label: t(
                                    'claims.reason.partialSettlement',
                                    'Partial Settlement'
                                ),
                            },
                            {
                                value: 'NO_COVERAGE',
                                label: t(
                                    'claims.reason.noCoverage',
                                    'No Coverage'
                                ),
                            },
                            {
                                value: 'FRAUD',
                                label: t('claims.reason.fraud', 'Fraud'),
                            },
                            {
                                value: 'CUSTOMER_REQUEST',
                                label: t(
                                    'claims.reason.customerRequest',
                                    'Customer Request'
                                ),
                            },
                        ]}
                    />

                    <Input
                        label={t('claims.detail.amount', 'Amount')}
                        type="number"
                        value={closeForm.amount}
                        onChange={(e) =>
                            setCloseForm((f) => ({
                                ...f,
                                amount: e.target.value,
                            }))
                        }
                        placeholder="0.00"
                    />

                    <Textarea
                        label={t('claims.detail.remarks', 'Remarks')}
                        value={closeForm.remarks}
                        onChange={(e) =>
                            setCloseForm((f) => ({
                                ...f,
                                remarks: e.target.value,
                            }))
                        }
                        rows={3}
                    />

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => setIsClosingClaim(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleCloseClaim}
                            loading={isExecutingAction}
                            disabled={!closeForm.substatus || !closeForm.reason}
                        >
                            {t('claims.detail.closeClaim', 'Close Claim')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Reopen Claim Modal */}
            <Modal
                isOpen={isReopeningClaim}
                onClose={() => setIsReopeningClaim(false)}
                title={t('claims.detail.reopenClaimTitle', 'Re-open Claim')}
                size="md"
            >
                <div className="space-y-4">
                    <Textarea
                        label={t('claims.detail.reason', 'Reason')}
                        value={reopenForm.reason}
                        onChange={(e) =>
                            setReopenForm((f) => ({
                                ...f,
                                reason: e.target.value,
                            }))
                        }
                        rows={3}
                        required
                    />

                    <Select
                        label={t('claims.detail.reserveType', 'Reserve Type')}
                        value={reopenForm.reserveType}
                        onChange={(value) =>
                            setReopenForm((f) => ({
                                ...f,
                                reserveType: String(value ?? ''),
                            }))
                        }
                        placeholder={t('common.select', 'Select...')}
                        options={[
                            {
                                value: 'INIT',
                                label: t(
                                    'claims.reserveType.initial',
                                    'Initial'
                                ),
                            },
                            {
                                value: 'REVISED',
                                label: t(
                                    'claims.reserveType.revised',
                                    'Revised'
                                ),
                            },
                            {
                                value: 'FINAL',
                                label: t('claims.reserveType.final', 'Final'),
                            },
                        ]}
                    />

                    <Input
                        label={t('claims.detail.amount', 'Amount')}
                        type="number"
                        value={reopenForm.amount}
                        onChange={(e) =>
                            setReopenForm((f) => ({
                                ...f,
                                amount: e.target.value,
                            }))
                        }
                        placeholder="0.00"
                    />

                    <Textarea
                        label={t('claims.detail.remarks', 'Remarks')}
                        value={reopenForm.remarks}
                        onChange={(e) =>
                            setReopenForm((f) => ({
                                ...f,
                                remarks: e.target.value,
                            }))
                        }
                        rows={2}
                    />

                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={reopenForm.exGratia}
                            onChange={(e) =>
                                setReopenForm((f) => ({
                                    ...f,
                                    exGratia: e.target.checked,
                                }))
                            }
                            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">
                            {t('claims.detail.exGratia', 'Ex Gratia Payment')}
                        </span>
                    </label>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => setIsReopeningClaim(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleReopenClaim}
                            loading={isExecutingAction}
                            disabled={!reopenForm.reason}
                        >
                            {t('claims.detail.reopenClaim', 'Re-open Claim')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Litigation Note Modal */}
            <Modal
                isOpen={isAddingLitigation}
                onClose={() => setIsAddingLitigation(false)}
                title={t(
                    'claims.detail.litigationTitle',
                    'Add Litigation Note'
                )}
                size="md"
            >
                <div className="space-y-4">
                    <Select
                        label={t(
                            'claims.detail.litigationType',
                            'Litigation Type'
                        )}
                        value={litigationForm.type}
                        onChange={(value) =>
                            setLitigationForm((f) => ({
                                ...f,
                                type: String(value ?? ''),
                            }))
                        }
                        required
                        placeholder={t('common.select', 'Select...')}
                        options={[
                            {
                                value: 'CIVIL',
                                label: t('claims.litigation.civil', 'Civil'),
                            },
                            {
                                value: 'CRIMINAL',
                                label: t(
                                    'claims.litigation.criminal',
                                    'Criminal'
                                ),
                            },
                            {
                                value: 'CONSUMER',
                                label: t(
                                    'claims.litigation.consumer',
                                    'Consumer Forum'
                                ),
                            },
                            {
                                value: 'ARBITRATION',
                                label: t(
                                    'claims.litigation.arbitration',
                                    'Arbitration'
                                ),
                            },
                        ]}
                    />

                    <Input
                        label={t(
                            'claims.detail.dateOfFiling',
                            'Date of Filing'
                        )}
                        type="date"
                        value={litigationForm.dateOfFiling}
                        onChange={(e) =>
                            setLitigationForm((f) => ({
                                ...f,
                                dateOfFiling: e.target.value,
                            }))
                        }
                        required
                    />

                    <Input
                        label={t('claims.detail.caseNumber', 'Case Number')}
                        value={litigationForm.caseNumber}
                        onChange={(e) =>
                            setLitigationForm((f) => ({
                                ...f,
                                caseNumber: e.target.value,
                            }))
                        }
                    />

                    <Textarea
                        label={t('claims.detail.remarks', 'Remarks')}
                        value={litigationForm.remarks}
                        onChange={(e) =>
                            setLitigationForm((f) => ({
                                ...f,
                                remarks: e.target.value,
                            }))
                        }
                        rows={3}
                    />

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => setIsAddingLitigation(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddLitigation}
                            loading={isExecutingAction}
                            disabled={
                                !litigationForm.type ||
                                !litigationForm.dateOfFiling
                            }
                        >
                            {t(
                                'claims.detail.saveLitigation',
                                'Save Litigation'
                            )}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Communications Modal */}
            <Modal
                isOpen={isManagingComms}
                onClose={() => setIsManagingComms(false)}
                title={t(
                    'claims.detail.communicationsTitle',
                    'Claim Communications'
                )}
                size="md"
            >
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <Input
                            label={t('claims.detail.email', 'Email')}
                            type="email"
                            value={commsForm.email}
                            onChange={(e) =>
                                setCommsForm((f) => ({
                                    ...f,
                                    email: e.target.value,
                                }))
                            }
                        />
                        <Input
                            label={t('claims.detail.phone', 'Phone')}
                            type="tel"
                            value={commsForm.phone}
                            onChange={(e) =>
                                setCommsForm((f) => ({
                                    ...f,
                                    phone: e.target.value,
                                }))
                            }
                        />
                    </div>

                    <Input
                        label={t('claims.detail.altEmail', 'Alternative Email')}
                        type="email"
                        value={commsForm.altEmail}
                        onChange={(e) =>
                            setCommsForm((f) => ({
                                ...f,
                                altEmail: e.target.value,
                            }))
                        }
                    />

                    <Input
                        label={t('claims.detail.nriEmail', 'NRI Email')}
                        type="email"
                        value={commsForm.nriEmail}
                        onChange={(e) =>
                            setCommsForm((f) => ({
                                ...f,
                                nriEmail: e.target.value,
                            }))
                        }
                    />

                    <div className="grid grid-cols-2 gap-4">
                        <Input
                            label={t(
                                'claims.detail.surveyorEmail',
                                'Surveyor Email'
                            )}
                            type="email"
                            value={commsForm.surveyorEmail}
                            onChange={(e) =>
                                setCommsForm((f) => ({
                                    ...f,
                                    surveyorEmail: e.target.value,
                                }))
                            }
                        />
                        <Input
                            label={t(
                                'claims.detail.surveyorPhone',
                                'Surveyor Phone'
                            )}
                            type="tel"
                            value={commsForm.surveyorPhone}
                            onChange={(e) =>
                                setCommsForm((f) => ({
                                    ...f,
                                    surveyorPhone: e.target.value,
                                }))
                            }
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => setIsManagingComms(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSaveComms}
                            loading={isExecutingAction}
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Create Note Modal */}
            <Modal
                isOpen={isCreatingNote}
                onClose={() => setIsCreatingNote(false)}
                title={t('claims.detail.createNoteTitle', 'Create Claim Note')}
                size="md"
            >
                <div className="space-y-4">
                    <Select
                        label={t('claims.detail.noteType', 'Note Type')}
                        value={noteForm.type}
                        onChange={(value) =>
                            setNoteForm((f) => ({
                                ...f,
                                type: value as ClaimNoteType,
                            }))
                        }
                        required
                        options={[
                            {
                                value: 'GENL',
                                label: t('claims.noteType.general', 'General'),
                            },
                            {
                                value: 'SURV',
                                label: t(
                                    'claims.noteType.survey',
                                    'Survey Related'
                                ),
                            },
                            {
                                value: 'APPR',
                                label: t(
                                    'claims.noteType.approval',
                                    'Approval Related'
                                ),
                            },
                            {
                                value: 'SETL',
                                label: t(
                                    'claims.noteType.settlement',
                                    'Settlement Related'
                                ),
                            },
                            {
                                value: 'LITG',
                                label: t(
                                    'claims.noteType.litigation',
                                    'Litigation'
                                ),
                            },
                            {
                                value: 'COMM',
                                label: t(
                                    'claims.noteType.communication',
                                    'Communication'
                                ),
                            },
                        ]}
                    />

                    <Input
                        label={t('claims.detail.subject', 'Subject')}
                        value={noteForm.subject}
                        onChange={(e) =>
                            setNoteForm((f) => ({
                                ...f,
                                subject: e.target.value,
                            }))
                        }
                        required
                    />

                    <Textarea
                        label={t('claims.detail.description', 'Description')}
                        value={noteForm.description}
                        onChange={(e) =>
                            setNoteForm((f) => ({
                                ...f,
                                description: e.target.value,
                            }))
                        }
                        rows={4}
                        required
                    />

                    <div className="grid grid-cols-2 gap-4">
                        <Input
                            label={t('claims.detail.email', 'Email (Optional)')}
                            type="email"
                            value={noteForm.email}
                            onChange={(e) =>
                                setNoteForm((f) => ({
                                    ...f,
                                    email: e.target.value,
                                }))
                            }
                        />
                        <Input
                            label={t(
                                'claims.detail.mobile',
                                'Mobile (Optional)'
                            )}
                            type="tel"
                            value={noteForm.mobile}
                            onChange={(e) =>
                                setNoteForm((f) => ({
                                    ...f,
                                    mobile: e.target.value,
                                }))
                            }
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => setIsCreatingNote(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleCreateNote}
                            loading={isExecutingAction}
                            disabled={
                                !noteForm.subject || !noteForm.description
                            }
                        >
                            {t('claims.detail.submitNote', 'Submit Note')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Add Survey Modal */}
            <Modal
                isOpen={isAddingSurvey}
                onClose={() => setIsAddingSurvey(false)}
                title={t('claims.detail.addSurveyTitle', 'Add Survey')}
                size="md"
            >
                <div className="space-y-4">
                    <Select
                        label={t('claims.detail.surveyType', 'Survey Type')}
                        value={surveyForm.type}
                        onChange={(value) =>
                            setSurveyForm((f) => ({
                                ...f,
                                type: String(value ?? ''),
                            }))
                        }
                        required
                        options={[
                            {
                                value: 'SPOT',
                                label: t(
                                    'claims.surveyType.spot',
                                    'Spot Survey'
                                ),
                            },
                            {
                                value: 'DETAILED',
                                label: t(
                                    'claims.surveyType.detailed',
                                    'Detailed Survey'
                                ),
                            },
                            {
                                value: 'REINSPECTION',
                                label: t(
                                    'claims.surveyType.reinspection',
                                    'Re-inspection'
                                ),
                            },
                        ]}
                    />

                    <Input
                        label={t('claims.detail.surveyorId', 'Surveyor ID')}
                        value={surveyForm.surveyorId}
                        onChange={(e) =>
                            setSurveyForm((f) => ({
                                ...f,
                                surveyorId: e.target.value,
                            }))
                        }
                        required
                    />

                    <Input
                        label={t('claims.detail.surveyDate', 'Survey Date')}
                        type="date"
                        value={surveyForm.date}
                        onChange={(e) =>
                            setSurveyForm((f) => ({
                                ...f,
                                date: e.target.value,
                            }))
                        }
                    />

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => setIsAddingSurvey(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddSurvey}
                            loading={isExecutingAction}
                            disabled={!surveyForm.surveyorId}
                        >
                            {t('claims.detail.saveSurvey', 'Save Survey')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Waive Survey Modal */}
            <Modal
                isOpen={isWaivingSurvey}
                onClose={() => setIsWaivingSurvey(false)}
                title={t('claims.detail.waiveSurveyTitle', 'Waive Survey')}
                size="sm"
            >
                <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <p className="text-sm text-amber-800 dark:text-amber-200">
                                {t(
                                    'claims.detail.waiveWarning',
                                    'Waiving a survey cannot be undone. Please provide a valid reason.'
                                )}
                            </p>
                        </div>
                    </div>

                    <Textarea
                        label={t('claims.detail.reason', 'Reason')}
                        value={waiveForm.reason}
                        onChange={(e) =>
                            setWaiveForm((f) => ({
                                ...f,
                                reason: e.target.value,
                            }))
                        }
                        rows={3}
                        required
                    />

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => setIsWaivingSurvey(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleWaiveSurvey}
                            loading={isExecutingAction}
                            disabled={!waiveForm.reason}
                        >
                            {t('claims.detail.confirmWaive', 'Waive Survey')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Change Reserve Modal */}
            <Modal
                isOpen={isChangingReserve}
                onClose={() => setIsChangingReserve(false)}
                title={t('claims.detail.changeReserveTitle', 'Change Reserve')}
                size="md"
            >
                <div className="space-y-4">
                    <Select
                        label={t('claims.detail.reserveType', 'Reserve Type')}
                        value={reserveForm.type}
                        onChange={(value) =>
                            setReserveForm((f) => ({
                                ...f,
                                type: String(value ?? ''),
                            }))
                        }
                        required
                        options={[
                            {
                                value: 'INIT',
                                label: t(
                                    'claims.reserveType.initial',
                                    'Initial'
                                ),
                            },
                            {
                                value: 'REVISED',
                                label: t(
                                    'claims.reserveType.revised',
                                    'Revised'
                                ),
                            },
                            {
                                value: 'FINAL',
                                label: t('claims.reserveType.final', 'Final'),
                            },
                        ]}
                    />

                    <Input
                        label={t('claims.detail.amount', 'Amount')}
                        type="number"
                        value={reserveForm.amount}
                        onChange={(e) =>
                            setReserveForm((f) => ({
                                ...f,
                                amount: e.target.value,
                            }))
                        }
                        placeholder="0.00"
                        required
                    />

                    <Textarea
                        label={t('claims.detail.remarks', 'Remarks')}
                        value={reserveForm.remarks}
                        onChange={(e) =>
                            setReserveForm((f) => ({
                                ...f,
                                remarks: e.target.value,
                            }))
                        }
                        rows={3}
                    />

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => setIsChangingReserve(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleChangeReserve}
                            loading={isExecutingAction}
                            disabled={!reserveForm.amount}
                        >
                            {t('claims.detail.saveReserve', 'Save Reserve')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Create Settlement Modal */}
            <Modal
                isOpen={isCreatingSettlement}
                onClose={() => setIsCreatingSettlement(false)}
                title={t(
                    'claims.detail.createSettlementTitle',
                    'Create Settlement'
                )}
                size="md"
            >
                <div className="space-y-4">
                    <Input
                        label={t(
                            'claims.detail.settlementAmount',
                            'Settlement Amount'
                        )}
                        type="number"
                        value={settlementForm.amount}
                        onChange={(e) =>
                            setSettlementForm((f) => ({
                                ...f,
                                amount: e.target.value,
                            }))
                        }
                        placeholder="0.00"
                        required
                    />

                    <Input
                        label={t('claims.detail.deductions', 'Deductions')}
                        type="number"
                        value={settlementForm.deductions}
                        onChange={(e) =>
                            setSettlementForm((f) => ({
                                ...f,
                                deductions: e.target.value,
                            }))
                        }
                        placeholder="0.00"
                    />

                    <Input
                        label={t('claims.detail.payeeName', 'Payee Name')}
                        value={settlementForm.payeeName}
                        onChange={(e) =>
                            setSettlementForm((f) => ({
                                ...f,
                                payeeName: e.target.value,
                            }))
                        }
                        required
                    />

                    <Select
                        label={t('claims.detail.paymentMode', 'Payment Mode')}
                        value={settlementForm.paymentMode}
                        onChange={(value) =>
                            setSettlementForm((f) => ({
                                ...f,
                                paymentMode: String(value ?? ''),
                            }))
                        }
                        required
                        options={[
                            {
                                value: 'NEFT',
                                label: t('claims.paymentMode.neft', 'NEFT'),
                            },
                            {
                                value: 'RTGS',
                                label: t('claims.paymentMode.rtgs', 'RTGS'),
                            },
                            {
                                value: 'CHEQUE',
                                label: t('claims.paymentMode.cheque', 'Cheque'),
                            },
                            {
                                value: 'DD',
                                label: t(
                                    'claims.paymentMode.dd',
                                    'Demand Draft'
                                ),
                            },
                        ]}
                    />

                    <Textarea
                        label={t('claims.detail.remarks', 'Remarks')}
                        value={settlementForm.remarks}
                        onChange={(e) =>
                            setSettlementForm((f) => ({
                                ...f,
                                remarks: e.target.value,
                            }))
                        }
                        rows={3}
                    />

                    {/* Net Payable Calculation */}
                    {settlementForm.amount && (
                        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-slate-600 dark:text-slate-300">
                                    {t(
                                        'claims.detail.netPayable',
                                        'Net Payable'
                                    )}
                                </span>
                                <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                                    {formatCurrency(
                                        parseFloat(
                                            settlementForm.amount || '0'
                                        ) -
                                            parseFloat(
                                                settlementForm.deductions || '0'
                                            )
                                    )}
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            variant="outline"
                            onClick={() => setIsCreatingSettlement(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleCreateSettlement}
                            loading={isExecutingAction}
                            disabled={
                                !settlementForm.amount ||
                                !settlementForm.payeeName
                            }
                        >
                            {t(
                                'claims.detail.confirmSettlement',
                                'Confirm Settlement'
                            )}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    )
}

export default ClaimDetail
