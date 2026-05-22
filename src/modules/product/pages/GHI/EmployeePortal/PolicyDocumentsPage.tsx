/**
 * PolicyDocumentsPage
 *
 * Document download page listing available policy documents
 * with download buttons and file metadata.
 */
import React, { useCallback } from 'react'
import { useParams } from 'react-router-dom'
import {
    FileText,
    Download,
    File,
    FileCheck,
    FileSpreadsheet,
    Users,
    AlertCircle,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'

import { useEmployeeProfile } from './hooks/useEmployeeProfile'

// ============================================================================
// Types
// ============================================================================

// ============================================================================
// Mock documents
// ============================================================================

interface IDocumentTemplate {
    key: string
    nameKey: string
    nameFallback: string
    descKey: string
    descFallback: string
    fileType: string
    fileSize: string
    icon: React.ReactNode
    iconBg: string
    iconDarkBg: string
}

const DOCUMENT_TEMPLATES: IDocumentTemplate[] = [
    {
        key: 'policySchedule',
        nameKey: 'ghi.employeePortal.doc.policySchedule',
        nameFallback: 'Policy Schedule',
        descKey: 'ghi.employeePortal.doc.policyScheduleDesc',
        descFallback:
            'Complete policy schedule with terms, conditions, and coverage details',
        fileType: 'PDF',
        fileSize: '1.2 MB',
        icon: (
            <FileCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        ),
        iconBg: 'bg-blue-50',
        iconDarkBg: 'dark:bg-blue-900/30',
    },
    {
        key: 'coi',
        nameKey: 'ghi.employeePortal.doc.coi',
        nameFallback: 'Certificate of Insurance',
        descKey: 'ghi.employeePortal.doc.coiDesc',
        descFallback: 'Individual certificate of insurance for the employee',
        fileType: 'PDF',
        fileSize: '856 KB',
        icon: (
            <File className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        ),
        iconBg: 'bg-emerald-50',
        iconDarkBg: 'dark:bg-emerald-900/30',
    },
    {
        key: 'benefitSummary',
        nameKey: 'ghi.employeePortal.doc.benefitSummary',
        nameFallback: 'Benefit Summary',
        descKey: 'ghi.employeePortal.doc.benefitSummaryDesc',
        descFallback:
            'Summary of all benefits, sub-limits, and coverage highlights',
        fileType: 'PDF',
        fileSize: '624 KB',
        icon: (
            <FileText className="h-5 w-5 text-violet-600 dark:text-violet-400" />
        ),
        iconBg: 'bg-violet-50',
        iconDarkBg: 'dark:bg-violet-900/30',
    },
    {
        key: 'memberList',
        nameKey: 'ghi.employeePortal.doc.memberList',
        nameFallback: 'Member List',
        descKey: 'ghi.employeePortal.doc.memberListDesc',
        descFallback: 'List of all covered members including dependents',
        fileType: 'XLSX',
        fileSize: '342 KB',
        icon: (
            <FileSpreadsheet className="h-5 w-5 text-amber-600 dark:text-amber-400" />
        ),
        iconBg: 'bg-amber-50',
        iconDarkBg: 'dark:bg-amber-900/30',
    },
    {
        key: 'networkList',
        nameKey: 'ghi.employeePortal.doc.networkList',
        nameFallback: 'Network Hospital List',
        descKey: 'ghi.employeePortal.doc.networkListDesc',
        descFallback: 'Complete list of empaneled cashless hospitals',
        fileType: 'PDF',
        fileSize: '2.1 MB',
        icon: <Users className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />,
        iconBg: 'bg-cyan-50',
        iconDarkBg: 'dark:bg-cyan-900/30',
    },
]

// ============================================================================
// Component
// ============================================================================

export const PolicyDocumentsPage: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()

    const { profile, isLoading } = useEmployeeProfile(groupId)

    const handleDownload = useCallback(
        (doc: IDocumentTemplate) => {
            logger.info('PolicyDocumentsPage', `Download requested: ${doc.key}`)
            toast.info(
                t(
                    'ghi.employeePortal.downloadComingSoon',
                    'PDF download will be available soon.'
                )
            )
        },
        [t]
    )

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    // ---- Empty state ----
    if (!profile) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.employeePortal.noDocuments',
                            'No Documents Available'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.noDocumentsDesc',
                            'Policy documents could not be loaded.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {/* ---- Header ---- */}
            <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-900/30">
                    <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {t(
                            'ghi.employeePortal.policyDocuments',
                            'Policy Documents'
                        )}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.documentsSubtitle',
                            'Download your policy documents and certificates'
                        )}
                    </p>
                </div>
            </div>

            {/* ---- Policy reference ---- */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('ghi.employeePortal.policyRef', 'Policy')}:{' '}
                    {profile.policyNumber} | {profile.planName}
                </p>
            </div>

            {/* ---- Document List ---- */}
            <div className="space-y-3">
                {DOCUMENT_TEMPLATES.map((doc) => (
                    <div
                        key={doc.key}
                        className={
                            'flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 ' +
                            'shadow-sm transition-shadow hover:shadow-md ' +
                            'dark:border-slate-700 dark:bg-slate-800'
                        }
                    >
                        {/* Icon */}
                        <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${doc.iconBg} ${doc.iconDarkBg}`}
                        >
                            {doc.icon}
                        </div>

                        {/* Info */}
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {t(doc.nameKey, doc.nameFallback)}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {t(doc.descKey, doc.descFallback)}
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                                    {doc.fileType}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                    {doc.fileSize}
                                </span>
                            </div>
                        </div>

                        {/* Download button */}
                        <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            className={
                                'flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 ' +
                                'text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 ' +
                                'dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
                            }
                        >
                            <Download className="h-3.5 w-3.5" />
                            {t('ghi.employeePortal.download', 'Download')}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    )
}
