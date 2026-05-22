/**
 * Documents Step — Motor Proposal Wizard
 * GHI-style drag-drop upload with chip-based doc type selector.
 * All documents are optional — Continue is always enabled.
 */
import { clsx } from 'clsx'
import { AlertCircle, CheckCircle2, FileText, Upload, X } from 'lucide-react'
import React, { useCallback, useRef, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

// ─── Types ────────────────────────────────────────────────────────────────────

interface IMotorDocument {
    docType: string
    label: string
    fileName: string
    uploadedAt: string
}

interface IDocumentsStepProps {
    isRenewal?: boolean
    vehicleAge?: number
    uploadedDocs: Record<string, boolean>
    onDocumentUploaded: (docId: string, uploaded: boolean) => void
    onNext: () => void
    onPrev: () => void
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_FILE_SIZE_MB = 5
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024
const ACCEPTED_TYPES = '.pdf,.jpg,.jpeg,.png,.doc,.docx'

const MOTOR_DOC_TYPES = [
    { id: 'rc_book', label: 'RC Book' },
    { id: 'driving_license', label: 'Driving License' },
    { id: 'previous_policy', label: 'Previous Policy' },
    { id: 'inspection_report', label: 'Inspection Report' },
    { id: 'other', label: 'Other' },
]

// ─── Component ────────────────────────────────────────────────────────────────

const DocumentsStep: React.FC<IDocumentsStepProps> = ({
    onDocumentUploaded,
    onNext,
    onPrev,
}) => {
    const { t } = useTranslation()
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [documents, setDocuments] = useState<IMotorDocument[]>([])
    const [selectedDocType, setSelectedDocType] = useState(
        MOTOR_DOC_TYPES[0].id
    )
    const [isDragOver, setIsDragOver] = useState(false)

    const selectedType = MOTOR_DOC_TYPES.find((d) => d.id === selectedDocType)!
    const selectedTypeLabel = selectedType.label

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleFile = useCallback(
        (file: File) => {
            if (file.size > MAX_FILE_SIZE_BYTES) {
                toast.error(
                    `"${file.name}" exceeds ${MAX_FILE_SIZE_MB}MB limit.`
                )
                return
            }
            const doc: IMotorDocument = {
                docType: selectedDocType,
                label: selectedTypeLabel,
                fileName: file.name,
                uploadedAt: new Date().toISOString(),
            }
            setDocuments((prev) => [...prev, doc])
            onDocumentUploaded(selectedDocType, true)
            toast.success(`${file.name} added successfully`)
        },
        [selectedDocType, selectedTypeLabel, onDocumentUploaded]
    )

    const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
            if (fileInputRef.current) fileInputRef.current.value = ''
        },
        [handleFile]
    )

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault()
            setIsDragOver(false)
            const file = e.dataTransfer.files?.[0]
            if (file) handleFile(file)
        },
        [handleFile]
    )

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragOver(true)
    }, [])

    const handleDragLeave = useCallback(() => setIsDragOver(false), [])

    const handleRemove = useCallback(
        (idx: number) => {
            setDocuments((prev) => {
                const removed = prev[idx]
                const next = prev.filter((_, i) => i !== idx)
                const stillHas = next.some((d) => d.docType === removed.docType)
                if (!stillHas) onDocumentUploaded(removed.docType, false)
                return next
            })
        },
        [onDocumentUploaded]
    )

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className="space-y-5">
            {/* ── Header ── */}
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg text-primary-600 dark:text-primary-400 shrink-0">
                        <FileText className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                            {t('motor.proposal.documents', 'Documents')}
                        </h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {t(
                                'motor.proposal.documentsSubtitle',
                                'Upload supporting documents (all optional)'
                            )}
                        </p>
                    </div>
                </div>
                {/* Doc count badge */}
                {documents.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        {documents.length}{' '}
                        {documents.length === 1
                            ? t('motor.proposal.file', 'file')
                            : t('motor.proposal.files', 'files')}
                    </span>
                )}
            </div>

            {/* ── Doc type chip picker ── */}
            <div>
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t('motor.proposal.selectDocType', 'Select document type')}
                </p>
                <div className="flex flex-wrap gap-2">
                    {MOTOR_DOC_TYPES.map((type) => {
                        const isActive = selectedDocType === type.id
                        const uploadedCount = documents.filter(
                            (d) => d.docType === type.id
                        ).length
                        return (
                            <button
                                key={type.id}
                                type="button"
                                onClick={() => setSelectedDocType(type.id)}
                                className={clsx(
                                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium',
                                    'border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400',
                                    isActive
                                        ? 'bg-primary-600 dark:bg-primary-500 text-white border-primary-600 dark:border-primary-500 shadow-sm'
                                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:border-primary-400 dark:hover:border-primary-500 hover:text-primary-600 dark:hover:text-primary-400'
                                )}
                            >
                                {type.label}
                                {uploadedCount > 0 && (
                                    <span
                                        className={clsx(
                                            'inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-semibold',
                                            isActive
                                                ? 'bg-white/25 text-white'
                                                : 'bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300'
                                        )}
                                    >
                                        {uploadedCount}
                                    </span>
                                )}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* ── Drop zone ── */}
            <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={clsx(
                    'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 transition-all duration-150',
                    isDragOver
                        ? 'border-primary-400 bg-primary-50 dark:border-primary-500 dark:bg-primary-900/20 scale-[1.01]'
                        : 'border-slate-300 bg-slate-50 hover:border-primary-300 hover:bg-primary-50/40 dark:border-slate-600 dark:bg-slate-800/50 dark:hover:border-primary-600 dark:hover:bg-primary-900/10'
                )}
            >
                <div
                    className={clsx(
                        'mb-3 p-3 rounded-full transition-colors',
                        isDragOver
                            ? 'bg-primary-100 dark:bg-primary-900/40'
                            : 'bg-slate-200 dark:bg-slate-700'
                    )}
                >
                    <Upload
                        className={clsx(
                            'h-6 w-6 transition-colors',
                            isDragOver
                                ? 'text-primary-600 dark:text-primary-400'
                                : 'text-slate-400 dark:text-slate-500'
                        )}
                    />
                </div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {isDragOver
                        ? t('motor.proposal.dropNow', 'Release to upload')
                        : t(
                              'motor.proposal.dropFiles',
                              'Drop your file here, or click to browse'
                          )}
                </p>
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                    {t(
                        'motor.proposal.willBeTagged',
                        `Will be saved as: ${selectedTypeLabel}`
                    )}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-300 dark:text-slate-600">
                    {t(
                        'motor.proposal.fileFormats',
                        `PDF, JPG, PNG, DOC · max ${MAX_FILE_SIZE_MB}MB`
                    )}
                </p>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_TYPES}
                    onChange={handleFileChange}
                    className="hidden"
                />
            </div>

            {/* ── Uploaded documents list ── */}
            {documents.length > 0 ? (
                <div>
                    <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                        {t('motor.proposal.uploadedDocs', 'Uploaded Documents')}{' '}
                        <span className="text-slate-400 dark:text-slate-500 font-normal">
                            ({documents.length})
                        </span>
                    </p>
                    <div className="space-y-2">
                        {documents.map((doc, idx) => (
                            <div
                                key={`${doc.fileName}-${idx}`}
                                className="group flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800 transition-colors hover:border-slate-300 dark:hover:border-slate-600"
                            >
                                <div className="flex items-center gap-2.5 overflow-hidden">
                                    <div className="p-1.5 rounded-md bg-primary-50 dark:bg-primary-900/30 shrink-0">
                                        <FileText className="h-3.5 w-3.5 text-primary-500 dark:text-primary-400" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                                            {doc.fileName}
                                        </p>
                                        <p className="text-xs text-slate-400 dark:text-slate-500">
                                            {doc.label}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleRemove(idx)}
                                    title={t('common.remove', 'Remove')}
                                    className="ml-2 shrink-0 rounded-md p-1.5 text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-900/20 dark:hover:text-rose-400 transition-all"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                /* ── Empty state hint ── */
                <div className="flex items-center gap-2.5 rounded-lg bg-amber-50 px-3 py-3 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400" />
                    <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                        {t(
                            'motor.proposal.uploadHint',
                            'Upload supporting documents to speed up policy issuance. You can continue without uploading.'
                        )}
                    </p>
                </div>
            )}

            {/* ── Navigation ── */}
            <div className="flex items-center justify-between pt-2">
                <button
                    type="button"
                    onClick={onPrev}
                    className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 font-medium text-sm transition-colors"
                >
                    {t('common.back', 'Back')}
                </button>
                <button
                    type="button"
                    onClick={onNext}
                    className="px-8 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white font-semibold text-sm transition-colors"
                >
                    {t('common.continue', 'Continue')}
                    {documents.length === 0 && (
                        <span className="ml-1.5 text-primary-200 dark:text-primary-300 font-normal text-xs">
                            {t('motor.proposal.skipDocs', '(skip)')}
                        </span>
                    )}
                </button>
            </div>
        </div>
    )
}

export { DocumentsStep }
