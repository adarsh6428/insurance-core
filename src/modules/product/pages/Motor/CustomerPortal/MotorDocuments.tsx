import { ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react'
import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { PATHS } from '@/routes/paths'

import { CustomerDocumentItem } from './components/CustomerDocumentItem'

// ============ TYPES ============

type DocCategory =
    | 'ALL'
    | 'POLICY_SCHEDULE'
    | 'COI'
    | 'ENDORSEMENTS'
    | 'CLAIMS'
    | 'KYC'

interface IDocument {
    docId: string
    docName: string
    docDate: string
    fileSize: string
    docType: string
    category: DocCategory
}

interface IPolicyDocGroup {
    policyId: string
    policyNumber: string
    registrationNumber: string
    docs: IDocument[]
}

// ============ DEMO DATA ============

const DEMO_GROUPS: IPolicyDocGroup[] = [
    {
        policyId: 'POL001',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        docs: [
            {
                docId: 'D001',
                docName: 'Policy Schedule - MH12AB1234.pdf',
                docDate: '2026-01-16',
                fileSize: '245 KB',
                docType: 'Policy Schedule',
                category: 'POLICY_SCHEDULE',
            },
            {
                docId: 'D002',
                docName: 'Certificate of Insurance.pdf',
                docDate: '2026-01-16',
                fileSize: '88 KB',
                docType: 'COI',
                category: 'COI',
            },
            {
                docId: 'D003',
                docName: 'Zero Dep Endorsement - Feb 2026.pdf',
                docDate: '2026-02-15',
                fileSize: '130 KB',
                docType: 'Endorsement',
                category: 'ENDORSEMENTS',
            },
            {
                docId: 'D004a',
                docName: 'Hypothecation Add Endorsement - Jan 2026.pdf',
                docDate: '2026-01-30',
                fileSize: '112 KB',
                docType: 'Endorsement',
                category: 'ENDORSEMENTS',
            },
            {
                docId: 'D004',
                docName: 'Claim Document - CLM-2026-00156.pdf',
                docDate: '2026-02-28',
                fileSize: '512 KB',
                docType: 'Claim Document',
                category: 'CLAIMS',
            },
            {
                docId: 'D004b',
                docName: 'Survey Report - CLM-2026-00156.pdf',
                docDate: '2026-02-08',
                fileSize: '2.1 MB',
                docType: 'Survey Report',
                category: 'CLAIMS',
            },
            {
                docId: 'D005',
                docName: 'KYC - PAN Card.pdf',
                docDate: '2026-01-10',
                fileSize: '190 KB',
                docType: 'KYC',
                category: 'KYC',
            },
            {
                docId: 'D005a',
                docName: 'KYC - Aadhaar (Masked).pdf',
                docDate: '2026-01-10',
                fileSize: '210 KB',
                docType: 'KYC',
                category: 'KYC',
            },
        ],
    },
    {
        policyId: 'POL003',
        policyNumber: 'POL000000001028',
        registrationNumber: 'KA01MK5678',
        docs: [
            {
                docId: 'D006',
                docName: 'Policy Schedule - KA01MK5678.pdf',
                docDate: '2026-02-10',
                fileSize: '210 KB',
                docType: 'Policy Schedule',
                category: 'POLICY_SCHEDULE',
            },
            {
                docId: 'D007',
                docName: 'Certificate of Insurance.pdf',
                docDate: '2026-02-10',
                fileSize: '85 KB',
                docType: 'COI',
                category: 'COI',
            },
            {
                docId: 'D007a',
                docName: 'CNG Kit Endorsement - Oct 2025.pdf',
                docDate: '2025-10-07',
                fileSize: '98 KB',
                docType: 'Endorsement',
                category: 'ENDORSEMENTS',
            },
        ],
    },
    {
        policyId: 'POL004',
        policyNumber: 'POL000000001031',
        registrationNumber: 'GJ05CD7890',
        docs: [
            {
                docId: 'D008',
                docName: 'Policy Schedule - GJ05CD7890.pdf',
                docDate: '2026-03-01',
                fileSize: '230 KB',
                docType: 'Policy Schedule',
                category: 'POLICY_SCHEDULE',
            },
            {
                docId: 'D008a',
                docName: 'Certificate of Insurance.pdf',
                docDate: '2026-03-01',
                fileSize: '87 KB',
                docType: 'COI',
                category: 'COI',
            },
            {
                docId: 'D008b',
                docName: 'KYC - Driving Licence.pdf',
                docDate: '2026-02-28',
                fileSize: '320 KB',
                docType: 'KYC',
                category: 'KYC',
            },
        ],
    },
    {
        policyId: 'POL002',
        policyNumber: 'POL000000001033',
        registrationNumber: 'DL8CAB2345',
        docs: [
            {
                docId: 'D009',
                docName: 'Policy Schedule - DL8CAB2345.pdf',
                docDate: '2025-01-01',
                fileSize: '238 KB',
                docType: 'Policy Schedule',
                category: 'POLICY_SCHEDULE',
            },
            {
                docId: 'D009a',
                docName: 'Certificate of Insurance.pdf',
                docDate: '2025-01-01',
                fileSize: '86 KB',
                docType: 'COI',
                category: 'COI',
            },
        ],
    },
    {
        policyId: 'POL005',
        policyNumber: 'POL000000001090',
        registrationNumber: 'MH02BC3456',
        docs: [
            {
                docId: 'D010',
                docName: 'Policy Schedule - MH02BC3456.pdf',
                docDate: '2025-02-01',
                fileSize: '252 KB',
                docType: 'Policy Schedule',
                category: 'POLICY_SCHEDULE',
            },
            {
                docId: 'D010a',
                docName: 'Renewal Notice - Policy Lapsed.pdf',
                docDate: '2026-02-01',
                fileSize: '145 KB',
                docType: 'Renewal Notice',
                category: 'POLICY_SCHEDULE',
            },
        ],
    },
]

const CATEGORY_FILTERS: { key: DocCategory; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'POLICY_SCHEDULE', label: 'Policy Schedule' },
    { key: 'COI', label: 'COI' },
    { key: 'ENDORSEMENTS', label: 'Endorsements' },
    { key: 'CLAIMS', label: 'Claims' },
    { key: 'KYC', label: 'KYC' },
]

// ============ COMPONENT ============

export const MotorDocuments = overridable('MotorDocuments', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [activeCategory, setActiveCategory] = useState<DocCategory>('ALL')
    const [expandedPolicies, setExpandedPolicies] = useState<
        Record<string, boolean>
    >({
        POL001: true,
        POL003: true,
        POL004: true,
        POL002: false,
        POL005: false,
    })

    const togglePolicy = (policyId: string) => {
        setExpandedPolicies((prev) => ({
            ...prev,
            [policyId]: !prev[policyId],
        }))
    }

    const filteredGroups = useMemo(
        () =>
            DEMO_GROUPS.map((group) => ({
                ...group,
                docs:
                    activeCategory === 'ALL'
                        ? group.docs
                        : group.docs.filter(
                              (d) => d.category === activeCategory
                          ),
            })).filter((group) => group.docs.length > 0),
        [activeCategory]
    )

    return (
        <ErrorBoundary label="Motor Documents">
            <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
                {/* Header */}
                <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 lg:px-8 py-4">
                    <div className="max-w-3xl mx-auto">
                        <button
                            type="button"
                            onClick={() =>
                                navigate(PATHS.PRODUCT.MOTOR_CUSTOMER_DASHBOARD)
                            }
                            className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-2 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t('motor.customer.myDashboard', 'My Dashboard')}
                        </button>
                        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                            {t(
                                'motor.customer.documents.title',
                                'My Documents'
                            )}
                        </h1>
                    </div>
                </div>

                {/* Category filter chips */}
                <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 lg:px-8 py-3">
                    <div className="max-w-3xl mx-auto flex gap-2 flex-wrap">
                        {CATEGORY_FILTERS.map((filter) => (
                            <button
                                key={filter.key}
                                type="button"
                                onClick={() => setActiveCategory(filter.key)}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                                    activeCategory === filter.key
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                                }`}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Document groups */}
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
                    {filteredGroups.length === 0 ? (
                        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8 text-center">
                            <p className="text-slate-400 dark:text-slate-500 text-sm">
                                {t(
                                    'motor.customer.documents.empty',
                                    'No documents found for the selected category.'
                                )}
                            </p>
                        </div>
                    ) : (
                        filteredGroups.map((group) => {
                            const isExpanded =
                                expandedPolicies[group.policyId] !== false
                            return (
                                <div
                                    key={group.policyId}
                                    className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
                                >
                                    {/* Accordion header */}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            togglePolicy(group.policyId)
                                        }
                                        className="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 font-mono">
                                                {group.policyNumber}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {group.registrationNumber} ·{' '}
                                                {group.docs.length}{' '}
                                                {t(
                                                    'motor.customer.documents.docCount',
                                                    'document(s)'
                                                )}
                                            </p>
                                        </div>
                                        {isExpanded ? (
                                            <ChevronUp className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                        ) : (
                                            <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                        )}
                                    </button>

                                    {/* Document list */}
                                    {isExpanded && (
                                        <div className="border-t border-slate-100 dark:border-slate-700 divide-y divide-slate-50 dark:divide-slate-750 px-2 py-1">
                                            {group.docs.map((doc) => (
                                                <CustomerDocumentItem
                                                    key={doc.docId}
                                                    docName={doc.docName}
                                                    docDate={doc.docDate}
                                                    fileSize={doc.fileSize}
                                                    docType={doc.docType}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )
                        })
                    )}
                </div>
            </div>
        </ErrorBoundary>
    )
})
