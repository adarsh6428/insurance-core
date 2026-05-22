/**
 * Proposal Step (Step 4)
 * Tabbed form: Proposer Details | Nominee | Documents
 */
import { FileText, X } from 'lucide-react'
import React, { useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { IMotorFormData } from '../../types/motor.types'

type ProposalTab = 'proposer' | 'nominee' | 'documents'

interface IProposalStepProps {
    formData: IMotorFormData
    onProposerChange: (data: Partial<IMotorFormData['proposerData']>) => void
    onNomineeChange: (data: Partial<IMotorFormData['nomineeData']>) => void
    onNext: () => void
    onPrev: () => void
}

const TABS: { key: ProposalTab; label: string }[] = [
    { key: 'proposer', label: 'Proposer Details' },
    { key: 'nominee', label: 'Nominee' },
    { key: 'documents', label: 'Documents' },
]

interface IDocumentConfig {
    id: string
    label: string
    accepted: string
    required: boolean
    showIf?: boolean
}

const ProposalStep: React.FC<IProposalStepProps> = ({
    formData,
    onProposerChange,
    onNomineeChange,
    onNext,
    onPrev,
}) => {
    const { t } = useTranslation()
    const [activeTab, setActiveTab] = useState<ProposalTab>('proposer')
    const [uploadedFiles, setUploadedFiles] = useState<Record<string, File>>({})

    const vehicleYear = formData.vehicleData.year
    const vehicleAge = vehicleYear ? new Date().getFullYear() - vehicleYear : 0

    const documents: IDocumentConfig[] = [
        {
            id: 'rc_book',
            label: 'RC Book',
            accepted: 'image/*, .pdf',
            required: true,
        },
        {
            id: 'driving_license',
            label: 'Driving License',
            accepted: 'image/*, .pdf',
            required: true,
        },
        {
            id: 'previous_policy',
            label: 'Previous Policy',
            accepted: 'image/*, .pdf',
            required: true,
            showIf: formData.vehicleData.isRenewal === true,
        },
        {
            id: 'inspection_report',
            label: 'Inspection Report',
            accepted: 'image/*, .pdf',
            required: false,
            showIf: vehicleAge > 5,
        },
    ].filter((d) => d.showIf === undefined || d.showIf)

    const handleFileSelect = (
        docId: string,
        e: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = e.target.files?.[0]
        if (file) {
            setUploadedFiles((prev) => ({ ...prev, [docId]: file }))
        }
    }

    const clearFile = (docId: string) => {
        setUploadedFiles((prev) => {
            const next = { ...prev }
            delete next[docId]
            return next
        })
    }

    return (
        <div className="space-y-6">
            {/* Tab bar */}
            <div className="flex gap-1 border-b border-gray-200 dark:border-slate-700">
                {TABS.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveTab(tab.key)}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors
                            ${
                                activeTab === tab.key
                                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                {activeTab === 'proposer' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                            {
                                field: 'proposerName',
                                label: 'Full Name',
                                type: 'text',
                                required: true,
                            },
                            {
                                field: 'dob',
                                label: 'Date of Birth',
                                type: 'date',
                                required: true,
                            },
                            {
                                field: 'pan',
                                label: 'PAN Number',
                                type: 'text',
                                required: true,
                            },
                            {
                                field: 'mobile',
                                label: 'Mobile Number',
                                type: 'tel',
                                required: true,
                            },
                            {
                                field: 'email',
                                label: 'Email Address',
                                type: 'email',
                                required: true,
                            },
                            {
                                field: 'pincode',
                                label: 'Pincode',
                                type: 'text',
                                required: true,
                            },
                        ].map(({ field, label, type, required }) => (
                            <div key={field}>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {label}
                                    {required && (
                                        <span className="text-red-500 ml-1">
                                            *
                                        </span>
                                    )}
                                </label>
                                <input
                                    type={type}
                                    value={
                                        (formData.proposerData[
                                            field as keyof typeof formData.proposerData
                                        ] as string) ?? ''
                                    }
                                    onChange={(e) =>
                                        onProposerChange({
                                            [field]: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2.5 rounded-lg
                                               border border-gray-300 dark:border-slate-600
                                               bg-white dark:bg-slate-800
                                               text-gray-900 dark:text-gray-100
                                               text-sm
                                               focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                />
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === 'nominee' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                            {
                                field: 'nomineeName',
                                label: 'Nominee Name',
                                type: 'text',
                            },
                            {
                                field: 'relationship',
                                label: 'Relationship',
                                type: 'text',
                            },
                            {
                                field: 'dob',
                                label: 'Date of Birth',
                                type: 'date',
                            },
                        ].map(({ field, label, type }) => (
                            <div key={field}>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {label}
                                </label>
                                <input
                                    type={type}
                                    value={
                                        (formData.nomineeData[
                                            field as keyof typeof formData.nomineeData
                                        ] as string) ?? ''
                                    }
                                    onChange={(e) =>
                                        onNomineeChange({
                                            [field]: e.target.value,
                                        })
                                    }
                                    className="w-full px-3 py-2.5 rounded-lg
                                               border border-gray-300 dark:border-slate-600
                                               bg-white dark:bg-slate-800
                                               text-gray-900 dark:text-gray-100
                                               text-sm
                                               focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                />
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === 'documents' && (
                    <div className="space-y-4">
                        {documents.map((doc) => (
                            <div
                                key={doc.id}
                                className="flex items-center justify-between p-4
                                           border border-gray-200 dark:border-slate-600
                                           rounded-xl bg-gray-50 dark:bg-slate-800/50"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <FileText className="w-5 h-5 text-primary-500 shrink-0" />
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <p className="font-medium text-sm text-gray-900 dark:text-gray-100">
                                                {doc.label}
                                            </p>
                                            {doc.required && (
                                                <span className="text-xs bg-red-50 dark:bg-red-900/20 text-red-500 px-2 py-0.5 rounded-full">
                                                    Required
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                                            {doc.accepted}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0 ml-3">
                                    {uploadedFiles[doc.id] ? (
                                        <>
                                            <span className="text-xs text-green-600 dark:text-green-400 max-w-[120px] truncate">
                                                ✓ {uploadedFiles[doc.id].name}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    clearFile(doc.id)
                                                }
                                                className="p-1 rounded-md text-gray-400 hover:text-red-500
                                                           hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </>
                                    ) : (
                                        <label
                                            className="cursor-pointer px-4 py-2 rounded-lg
                                                          border border-gray-300 dark:border-slate-600
                                                          text-sm font-medium text-gray-700 dark:text-gray-300
                                                          hover:bg-gray-100 dark:hover:bg-slate-700
                                                          transition-colors"
                                        >
                                            {t('common.upload', 'Upload')}
                                            <input
                                                type="file"
                                                accept="image/*,.pdf"
                                                className="hidden"
                                                onChange={(e) =>
                                                    handleFileSelect(doc.id, e)
                                                }
                                            />
                                        </label>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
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
                    onClick={onNext}
                    className="px-8 py-2.5 rounded-xl
                               bg-primary-600 hover:bg-primary-700
                               dark:bg-primary-500 dark:hover:bg-primary-600
                               text-white font-semibold text-sm transition-colors"
                >
                    {t('motor.proposal.proceedPayment', 'Proceed to Payment')}
                </button>
            </div>
        </div>
    )
}

export { ProposalStep }
