/**
 * ClaimDocumentUpload Component
 *
 * Document upload with type selector, drag-and-drop area,
 * uploaded documents list with remove option, and file size validation.
 */
import React, { useState, useRef, useCallback } from 'react'
import { Upload, X, FileText, AlertCircle } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import type { IClaimDocument } from '../../types/ghiEmployeePortal.types'
import { CLAIM_DOCUMENT_TYPE_LABELS } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface IClaimDocumentUploadProps {
    documents: IClaimDocument[]
    onAdd: (doc: IClaimDocument) => void
    onRemove: (index: number) => void
}

type DocumentType = IClaimDocument['documentType']

// ============================================================================
// Constants
// ============================================================================

const MAX_FILE_SIZE_MB = 5
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024
const ACCEPTED_TYPES = '.pdf,.jpg,.jpeg,.png,.doc,.docx'

const DOCUMENT_TYPE_OPTIONS: DocumentType[] = [
    'PREAUTH_FORM',
    'DISCHARGE_SUMMARY',
    'BILLS',
    'PRESCRIPTION',
    'ID_PROOF',
    'OTHER',
]

// ============================================================================
// Component
// ============================================================================

export const ClaimDocumentUpload: React.FC<IClaimDocumentUploadProps> = ({
    documents,
    onAdd,
    onRemove,
}) => {
    const { t } = useTranslation()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [selectedType, setSelectedType] = useState<DocumentType>('BILLS')
    const [isDragOver, setIsDragOver] = useState(false)

    const handleFile = useCallback(
        (file: File) => {
            if (file.size > MAX_FILE_SIZE_BYTES) {
                toast.error(
                    t(
                        'ghi.employeePortal.fileSizeExceeded',
                        `File "${file.name}" exceeds ${MAX_FILE_SIZE_MB}MB limit.`
                    )
                )
                return
            }

            const doc: IClaimDocument = {
                documentType: selectedType,
                fileName: file.name,
                uploadedAt: new Date().toISOString(),
            }
            onAdd(doc)
            toast.success(
                t(
                    'ghi.employeePortal.fileAdded',
                    `${file.name} added successfully`
                )
            )
        },
        [selectedType, onAdd]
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

    const handleDragLeave = useCallback(() => {
        setIsDragOver(false)
    }, [])

    return (
        <div className="space-y-4">
            {/* Document type selector */}
            <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t('ghi.employeePortal.documentType', 'Document Type')}
                </label>
                <select
                    value={selectedType}
                    onChange={(e) =>
                        setSelectedType(e.target.value as DocumentType)
                    }
                    className={
                        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm ' +
                        'text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 ' +
                        'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
                    }
                >
                    {DOCUMENT_TYPE_OPTIONS.map((type) => (
                        <option key={type} value={type}>
                            {CLAIM_DOCUMENT_TYPE_LABELS[type]}
                        </option>
                    ))}
                </select>
            </div>

            {/* Drop zone */}
            <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={
                    'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 ' +
                    'transition-colors ' +
                    (isDragOver
                        ? 'border-blue-400 bg-blue-50 dark:border-blue-500 dark:bg-blue-900/20'
                        : 'border-slate-300 bg-slate-50 hover:border-slate-400 dark:border-slate-600 dark:bg-slate-800/50 dark:hover:border-slate-500')
                }
            >
                <Upload
                    className={
                        'mb-2 h-8 w-8 ' +
                        (isDragOver
                            ? 'text-blue-500 dark:text-blue-400'
                            : 'text-slate-400 dark:text-slate-500')
                    }
                />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {t(
                        'ghi.employeePortal.dropFiles',
                        'Drop files here or click to browse'
                    )}
                </p>
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                    {t(
                        'ghi.employeePortal.fileFormats',
                        `PDF, JPG, PNG, DOC up to ${MAX_FILE_SIZE_MB}MB`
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

            {/* Uploaded documents list */}
            {documents.length > 0 && (
                <div>
                    <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.employeePortal.uploadedDocs',
                            'Uploaded Documents'
                        )}{' '}
                        ({documents.length})
                    </p>
                    <div className="space-y-2">
                        {documents.map((doc, idx) => (
                            <div
                                key={`${doc.fileName}-${idx}`}
                                className={
                                    'flex items-center justify-between rounded-lg border border-slate-200 ' +
                                    'bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800'
                                }
                            >
                                <div className="flex items-center gap-2.5 overflow-hidden">
                                    <FileText className="h-4 w-4 shrink-0 text-blue-500 dark:text-blue-400" />
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {doc.fileName}
                                        </p>
                                        <p className="text-xs text-slate-400 dark:text-slate-500">
                                            {
                                                CLAIM_DOCUMENT_TYPE_LABELS[
                                                    doc.documentType
                                                ]
                                            }
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onRemove(idx)}
                                    className="ml-2 shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-900/20 dark:hover:text-rose-400"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Empty state hint */}
            {documents.length === 0 && (
                <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 dark:bg-amber-900/10">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400" />
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                        {t(
                            'ghi.employeePortal.uploadHint',
                            'Upload supporting documents to speed up claim processing.'
                        )}
                    </p>
                </div>
            )}
        </div>
    )
}
