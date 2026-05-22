/**
 * ServiceRequestsTab - Generic component to display linked service requests
 * Used across CreditLine, BankGuarantee, CashDeposit, Receipt detail pages
 */
import React, { useState, useMemo, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { clsx } from 'clsx'
import {
    ChevronDown,
    ChevronRight,
    ClipboardList,
    Calendar,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    PlayCircle,
    User,
    ExternalLink,
    Search,
    X,
} from 'lucide-react'
import { Input } from '@/components/ui/form-inputs'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import type { LinkedServiceRequest } from '@/types/financialInstruments.types'

interface ServiceRequestsTabProps {
    serviceRequests?: LinkedServiceRequest[]
    loading?: boolean
}

// Status badge component
const StatusBadge: React.FC<{
    status: string
    wfstatus?: string
    size?: 'sm' | 'md'
}> = ({ status, wfstatus, size = 'sm' }) => {
    const { t } = useTranslation()

    const getStatusConfig = (s: string) => {
        switch (s) {
            case 'NEEW':
                return {
                    icon: (
                        <AlertCircle
                            className={
                                size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
                            }
                        />
                    ),
                    bg: 'bg-blue-50 dark:bg-blue-500/10',
                    text: 'text-blue-700 dark:text-blue-400',
                    border: 'border-blue-200 dark:border-blue-800',
                    label: t('serviceRequests.statuses.NEEW', 'New'),
                }
            case 'INPR':
                return {
                    icon: (
                        <PlayCircle
                            className={
                                size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
                            }
                        />
                    ),
                    bg: 'bg-amber-50 dark:bg-amber-500/10',
                    text: 'text-amber-700 dark:text-amber-400',
                    border: 'border-amber-200 dark:border-amber-800',
                    label: t('serviceRequests.statuses.INPR', 'In Progress'),
                }
            case 'CMPL':
                return {
                    icon: (
                        <CheckCircle2
                            className={
                                size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
                            }
                        />
                    ),
                    bg: 'bg-emerald-50 dark:bg-emerald-500/10',
                    text: 'text-emerald-700 dark:text-emerald-400',
                    border: 'border-emerald-200 dark:border-emerald-800',
                    label: t('serviceRequests.statuses.CMPL', 'Completed'),
                }
            case 'CNCL':
                return {
                    icon: (
                        <XCircle
                            className={
                                size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
                            }
                        />
                    ),
                    bg: 'bg-slate-50 dark:bg-slate-500/10',
                    text: 'text-slate-700 dark:text-slate-400',
                    border: 'border-slate-200 dark:border-slate-700',
                    label: t('serviceRequests.statuses.CNCL', 'Cancelled'),
                }
            case 'ERIP':
                return {
                    icon: (
                        <AlertCircle
                            className={
                                size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
                            }
                        />
                    ),
                    bg: 'bg-red-50 dark:bg-red-500/10',
                    text: 'text-red-700 dark:text-red-400',
                    border: 'border-red-200 dark:border-red-800',
                    label: t('serviceRequests.statuses.ERIP', 'Error'),
                }
            default:
                return {
                    icon: (
                        <Clock
                            className={
                                size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
                            }
                        />
                    ),
                    bg: 'bg-slate-50 dark:bg-slate-500/10',
                    text: 'text-slate-600 dark:text-slate-400',
                    border: 'border-slate-200 dark:border-slate-700',
                    label: s,
                }
        }
    }

    const config = getStatusConfig(wfstatus || status)

    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1.5 rounded-full font-semibold border',
                size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
                config.bg,
                config.text,
                config.border
            )}
        >
            {config.icon}
            {config.label}
        </span>
    )
}

// Allowed action button
const ActionButton: React.FC<{
    action: { actioncode: string; actionname: string }
    onClick?: () => void
}> = ({ action, onClick }) => {
    return (
        <button
            type="button"
            onClick={onClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-500/10 text-primary-700 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-primary-500/20 transition-colors"
        >
            <PlayCircle className="w-3.5 h-3.5" />
            {action.actionname}
        </button>
    )
}

export const ServiceRequestsTab: React.FC<ServiceRequestsTabProps> = ({
    serviceRequests = [],
    loading = false,
}) => {
    const { t } = useTranslation()
    const { navigateSecure } = useSecureNavigate()
    const [expandedRequests, setExpandedRequests] = useState<Set<string>>(
        new Set()
    )
    const [searchTerm, setSearchTerm] = useState('')

    // Resolve transaction codes to readable names
    const transactionCodes = useMemo(
        () =>
            serviceRequests
                .map((sr) => sr.transactioncode || '')
                .filter(Boolean),
        [serviceRequests]
    )
    const { getTransactionLabel } = useTransactionNames(transactionCodes)

    // Filter service requests based on search
    const filteredRequests = useMemo(() => {
        if (!searchTerm.trim()) return serviceRequests
        const term = searchTerm.toLowerCase()
        return serviceRequests.filter((sr) => {
            if (sr.serviceid.toLowerCase().includes(term)) return true
            if (sr.transactioncode?.toLowerCase().includes(term)) return true
            if (sr.status?.toLowerCase().includes(term)) return true
            return false
        })
    }, [serviceRequests, searchTerm])

    const toggleExpand = (serviceid: string) => {
        setExpandedRequests((prev) => {
            const newSet = new Set(prev)
            if (newSet.has(serviceid)) {
                newSet.delete(serviceid)
            } else {
                newSet.add(serviceid)
            }
            return newSet
        })
    }

    const handleViewDetails = useCallback(
        (sr: LinkedServiceRequest) => {
            navigateSecure('/banking/service-request-list', sr.serviceid)
        },
        [navigateSecure]
    )

    const formatDate = (dateStr?: string | null) => {
        if (!dateStr) return '-'
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center py-16">
                <div className="flex flex-col items-center gap-4">
                    <div className="relative">
                        <div className="w-12 h-12 rounded-full border-2 border-slate-200 dark:border-slate-700" />
                        <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent border-t-primary-500 animate-spin" />
                    </div>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {t('common.loading', 'Loading...')}
                    </p>
                </div>
            </div>
        )
    }

    if (!serviceRequests || serviceRequests.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 px-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <ClipboardList className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400 text-center">
                    {t(
                        'serviceRequests.noLinkedRequests',
                        'No linked service requests'
                    )}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    {t(
                        'serviceRequests.noLinkedRequestsHint',
                        'Service requests linked to this account will appear here'
                    )}
                </p>
            </div>
        )
    }

    return (
        <>
            <div className="space-y-3">
                {/* Header with Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1 mb-4">
                    <div className="flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-primary-500" />
                        <span className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                            {t(
                                'serviceRequests.linkedRequests',
                                'Linked Service Requests'
                            )}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {searchTerm
                                ? `${filteredRequests.length}/${serviceRequests.length}`
                                : serviceRequests.length}
                        </span>
                    </div>

                    {serviceRequests.length > 1 && (
                        <Input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={t('common.search', 'Search...')}
                            size="sm"
                            leftIcon={<Search />}
                            rightIcon={
                                searchTerm ? (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm('')}
                                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                ) : undefined
                            }
                            wrapperClassName="w-40 sm:w-48"
                        />
                    )}
                </div>

                {/* Service Request Cards */}
                <div className="space-y-2">
                    {filteredRequests.length === 0 && searchTerm ? (
                        <div className="flex flex-col items-center justify-center py-12 px-4">
                            <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('common.noResultsFound', 'No results found')}
                            </p>
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
                            >
                                {t('common.clearSearch', 'Clear search')}
                            </button>
                        </div>
                    ) : (
                        filteredRequests.map((sr) => {
                            const isExpanded = expandedRequests.has(
                                sr.serviceid
                            )
                            const hasWorkflow =
                                sr.workflowinfo && sr.workflowinfo.length > 0
                            const workflowMaster = hasWorkflow
                                ? sr.workflowinfo![0].wfrequestmaster
                                : null
                            const allowedActions = hasWorkflow
                                ? sr.workflowinfo![0].allowedactions
                                : []

                            return (
                                <div
                                    key={sr.serviceid}
                                    className={clsx(
                                        'rounded-xl border transition-all duration-200',
                                        'bg-white dark:bg-slate-900',
                                        isExpanded
                                            ? 'border-primary-200 dark:border-primary-800 shadow-xs'
                                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                    )}
                                >
                                    {/* Card Header */}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            toggleExpand(sr.serviceid)
                                        }
                                        className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            {/* Expand Icon */}
                                            <div
                                                className={clsx(
                                                    'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                                                    isExpanded
                                                        ? 'bg-primary-100 dark:bg-slate-700 text-primary-600 dark:text-primary-400'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                                )}
                                            >
                                                {isExpanded ? (
                                                    <ChevronDown className="w-4 h-4" />
                                                ) : (
                                                    <ChevronRight className="w-4 h-4" />
                                                )}
                                            </div>

                                            {/* Service Request ID & Info */}
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 font-mono tracking-wider">
                                                        {sr.serviceid}
                                                    </span>
                                                    {sr.transactioncode && (
                                                        <span className="px-1.5 py-0.5 rounded bg-violet-50 dark:bg-violet-500/10 text-xs font-medium text-violet-700 dark:text-violet-400">
                                                            {getTransactionLabel(
                                                                sr.transactioncode
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Calendar className="w-3 h-3" />
                                                        {formatDate(
                                                            sr.effectivedate
                                                        )}
                                                    </span>
                                                    {sr.completiondate && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                                            {formatDate(
                                                                sr.completiondate
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Status Badge */}
                                        <div className="shrink-0">
                                            <StatusBadge
                                                status={sr.status}
                                                wfstatus={sr.wfstatus}
                                            />
                                        </div>
                                    </button>

                                    {/* Expanded Content */}
                                    {isExpanded && (
                                        <div className="px-4 pb-4">
                                            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-4">
                                                {/* Workflow Details */}
                                                {workflowMaster && (
                                                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
                                                        <div className="flex items-center gap-2 mb-3">
                                                            <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-500/10 flex items-center justify-center">
                                                                <ClipboardList className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                                            </div>
                                                            <div>
                                                                <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                                    {t(
                                                                        'serviceRequests.workflowDetails',
                                                                        'Workflow Details'
                                                                    )}
                                                                </h4>
                                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                                    {t(
                                                                        'serviceRequests.wfRequestId',
                                                                        'WF Request ID'
                                                                    )}
                                                                    :{' '}
                                                                    <span className="font-mono">
                                                                        {
                                                                            workflowMaster.wfrequestid
                                                                        }
                                                                    </span>
                                                                </p>
                                                            </div>
                                                        </div>

                                                        {/* Workflow Info Grid */}
                                                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                                            {/* Current State */}
                                                            <div className="space-y-1">
                                                                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                    {t(
                                                                        'serviceRequests.currentState',
                                                                        'Current State'
                                                                    )}
                                                                </span>
                                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                                    {workflowMaster.currentstatecode ||
                                                                        '-'}
                                                                </p>
                                                            </div>

                                                            {/* Process Type */}
                                                            <div className="space-y-1">
                                                                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                    {t(
                                                                        'serviceRequests.processType',
                                                                        'Process Type'
                                                                    )}
                                                                </span>
                                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                                    {workflowMaster.processtypecode ||
                                                                        '-'}
                                                                </p>
                                                            </div>

                                                            {/* Last Action */}
                                                            <div className="space-y-1">
                                                                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                    {t(
                                                                        'serviceRequests.lastAction',
                                                                        'Last Action'
                                                                    )}
                                                                </span>
                                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                                    {workflowMaster.lastactioncode ||
                                                                        '-'}
                                                                </p>
                                                            </div>

                                                            {/* Added Date */}
                                                            <div className="space-y-1">
                                                                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                    {t(
                                                                        'common.createdDate',
                                                                        'Created Date'
                                                                    )}
                                                                </span>
                                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                                    {workflowMaster.addeddate
                                                                        ? formatDate(
                                                                              workflowMaster.addeddate
                                                                          )
                                                                        : '-'}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        {/* Current Roles */}
                                                        {workflowMaster.currentroles &&
                                                            workflowMaster
                                                                .currentroles
                                                                .length > 0 && (
                                                                <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                                                                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                        {t(
                                                                            'serviceRequests.assignedRoles',
                                                                            'Assigned Roles'
                                                                        )}
                                                                    </span>
                                                                    <div className="flex flex-wrap gap-2 mt-2">
                                                                        {workflowMaster.currentroles.map(
                                                                            (
                                                                                role,
                                                                                idx
                                                                            ) => (
                                                                                <span
                                                                                    key={
                                                                                        idx
                                                                                    }
                                                                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                                                                                >
                                                                                    <User className="w-3 h-3" />
                                                                                    {
                                                                                        role.rolecode
                                                                                    }
                                                                                    {role.userid &&
                                                                                        role
                                                                                            .userid
                                                                                            .length >
                                                                                            0 && (
                                                                                            <span className="text-slate-400 dark:text-slate-500">
                                                                                                (
                                                                                                {
                                                                                                    role
                                                                                                        .userid
                                                                                                        .length
                                                                                                }

                                                                                                )
                                                                                            </span>
                                                                                        )}
                                                                                </span>
                                                                            )
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )}

                                                        {/* Allowed Actions */}
                                                        {allowedActions &&
                                                            allowedActions.length >
                                                                0 && (
                                                                <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                                                                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                        {t(
                                                                            'serviceRequests.allowedActions',
                                                                            'Available Actions'
                                                                        )}
                                                                    </span>
                                                                    <div className="flex flex-wrap gap-2 mt-2">
                                                                        {allowedActions.map(
                                                                            (
                                                                                action
                                                                            ) => (
                                                                                <ActionButton
                                                                                    key={
                                                                                        action.wfreqallowedactionid
                                                                                    }
                                                                                    action={
                                                                                        action
                                                                                    }
                                                                                    onClick={() =>
                                                                                        handleViewDetails(
                                                                                            sr
                                                                                        )
                                                                                    }
                                                                                />
                                                                            )
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )}
                                                    </div>
                                                )}

                                                {/* No Workflow Info */}
                                                {!hasWorkflow && (
                                                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                                                                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                                    {t(
                                                                        'serviceRequests.workflowCompleted',
                                                                        'Workflow Completed'
                                                                    )}
                                                                </p>
                                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                                    {t(
                                                                        'serviceRequests.noActiveWorkflow',
                                                                        'No active workflow steps for this request'
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* View Details Button */}
                                                <div className="flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleViewDetails(
                                                                sr
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary-50 dark:bg-primary-500/10 text-primary-700 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-primary-500/20 transition-colors"
                                                    >
                                                        {t(
                                                            'serviceRequests.viewDetails',
                                                            'View Details'
                                                        )}
                                                        <ExternalLink className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )
                        })
                    )}
                </div>
            </div>
        </>
    )
}

export default ServiceRequestsTab
