/**
 * EndorsementBulkUpload - Drag-and-drop Excel upload for endorsement members
 * Supports template download, file parsing, validation display, and member confirmation.
 *
 * MEMBER_ADDITION routes to SmartEndorsementAdditionPanel (4-step smart upload).
 * All other types use the simple one-shot upload flow.
 */
import { clsx } from 'clsx'
import {
    Upload,
    Download,
    FileSpreadsheet,
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Trash2,
    Loader2,
} from 'lucide-react'
import React, { useRef, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type {
    GTLEndorsementType,
    IGTLMemberRecord,
    IGTLEndorsementUploadMember,
} from '../../types/gtl.types'
import { useEndorsementBulkUpload } from '../hooks/useEndorsementBulkUpload'
import { GTL_ENDORSEMENT_TYPE_LABELS } from '../hooks/useGTLEndorsement'

import { SmartEndorsementAdditionPanel } from './SmartEndorsementAdditionPanel'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementBulkUploadProps {
    endorsementType: GTLEndorsementType | null
    onMembersUploaded: (members: IGTLEndorsementUploadMember[]) => void
    existingMembers?: IGTLMemberRecord[]
}

// ============================================================================
// Component
// ============================================================================

export const EndorsementBulkUpload: React.FC<IEndorsementBulkUploadProps> = ({
    endorsementType,
    onMembersUploaded,
    existingMembers,
}) => {
    const { t } = useTranslation()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isDragOver, setIsDragOver] = useState(false)

    // Route MEMBER_ADDITION to the smart 4-step upload panel
    if (endorsementType === 'MEMBER_ADDITION') {
        return (
            <SmartEndorsementAdditionPanel
                onMembersUploaded={onMembersUploaded}
            />
        )
    }

    const {
        isUploading,
        result,
        errors,
        handleDownloadTemplate,
        handleUpload,
        handleConfirm,
        handleClear,
    } = useEndorsementBulkUpload(endorsementType, existingMembers)

    // ---- File handling ----
    const onFileSelected = (file: File) => {
        const ext = file.name.split('.').pop()?.toLowerCase()
        if (ext !== 'xlsx' && ext !== 'xls') {
            return
        }
        handleUpload(file)
    }

    const onDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragOver(false)
        const file = e.dataTransfer.files[0]
        if (file) onFileSelected(file)
    }

    const onDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragOver(true)
    }

    const onDragLeave = () => setIsDragOver(false)

    const onBrowse = () => fileInputRef.current?.click()

    const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) onFileSelected(file)
        if (fileInputRef.current) fileInputRef.current.value = ''
    }

    const onConfirm = () => {
        const members = handleConfirm()
        if (members.length > 0) {
            onMembersUploaded(members)
        }
    }

    const validCount = result?.validMembers.length ?? 0
    const invalidCount = result?.invalidRows.length ?? 0
    const hasResult = result !== null

    return (
        <div className="space-y-4">
            {/* Endorsement type badge */}
            {endorsementType && (
                <div className="flex items-center gap-2">
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400">
                        {GTL_ENDORSEMENT_TYPE_LABELS[endorsementType]}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        {t('gtl.endorsement.upload.bulkUpload', 'Bulk Upload')}
                    </span>
                </div>
            )}

            {/* Actions bar */}
            <div className="flex items-center gap-3">
                <Button
                    variant="outline"
                    size="sm"
                    icon={<Download />}
                    onClick={handleDownloadTemplate}
                    disabled={!endorsementType}
                >
                    {t(
                        'gtl.endorsement.upload.downloadTemplate',
                        'Download Template'
                    )}
                </Button>
                {hasResult && (
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Trash2 />}
                        onClick={handleClear}
                    >
                        {t('common.clear', 'Clear')}
                    </Button>
                )}
            </div>

            {/* Upload dropzone (hidden when results are showing) */}
            {!hasResult && (
                <div
                    onDrop={onDrop}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onClick={onBrowse}
                    className={clsx(
                        'relative flex flex-col items-center justify-center gap-3 py-12 px-6 rounded-xl border-2 border-dashed cursor-pointer transition-colors',
                        isDragOver
                            ? 'border-primary-400 bg-primary-50 dark:border-primary-600 dark:bg-primary-900/20'
                            : 'border-gray-300 dark:border-slate-600 bg-gray-50 dark:bg-slate-800/50 hover:border-primary-300 dark:hover:border-primary-700'
                    )}
                >
                    {isUploading ? (
                        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                    ) : (
                        <Upload className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                    )}
                    <div className="text-center">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {isUploading
                                ? t(
                                      'gtl.endorsement.upload.parsing',
                                      'Parsing file...'
                                  )
                                : t(
                                      'gtl.endorsement.upload.dropzone',
                                      'Drag & drop your Excel file here'
                                  )}
                        </p>
                        {!isUploading && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {t(
                                    'gtl.endorsement.upload.browseHint',
                                    'or click to browse (.xlsx, .xls)'
                                )}
                            </p>
                        )}
                    </div>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={onInputChange}
                        className="hidden"
                    />
                </div>
            )}

            {/* Results summary */}
            {hasResult && (
                <div className="space-y-4">
                    {/* Stats row */}
                    <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                            <FileSpreadsheet className="w-4 h-4" />
                            <span>
                                {t('gtl.endorsement.upload.totalRows', 'Total')}
                                : {result.totalRows}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                                {t('gtl.endorsement.upload.valid', 'Valid')}:{' '}
                                {validCount}
                            </span>
                        </div>
                        {invalidCount > 0 && (
                            <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                                <XCircle className="w-4 h-4" />
                                <span>
                                    {t(
                                        'gtl.endorsement.upload.invalid',
                                        'Invalid'
                                    )}
                                    : {invalidCount}
                                </span>
                            </div>
                        )}
                        {result.duplicateEmployeeIds.length > 0 && (
                            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                                <AlertTriangle className="w-4 h-4" />
                                <span>
                                    {t(
                                        'gtl.endorsement.upload.duplicates',
                                        'Duplicates'
                                    )}
                                    : {result.duplicateEmployeeIds.length}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Invalid rows table */}
                    {errors.length > 0 && (
                        <div className="rounded-lg border border-rose-200 dark:border-rose-800 overflow-hidden">
                            <div className="bg-rose-50 dark:bg-rose-900/20 px-4 py-2 border-b border-rose-200 dark:border-rose-800">
                                <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                                    {t(
                                        'gtl.endorsement.upload.validationErrors',
                                        'Validation Errors'
                                    )}
                                </p>
                            </div>
                            <div className="max-h-40 overflow-y-auto divide-y divide-rose-100 dark:divide-rose-900/30">
                                {errors.map((err, idx) => (
                                    <div
                                        key={`err-${idx}`}
                                        className="px-4 py-1.5 text-xs text-rose-600 dark:text-rose-400"
                                    >
                                        {err}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Valid members preview table */}
                    {validCount > 0 && (
                        <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                            <div className="bg-gray-50 dark:bg-slate-800 px-4 py-2 border-b border-gray-200 dark:border-slate-700">
                                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                    {t(
                                        'gtl.endorsement.upload.validMembers',
                                        'Valid Members Preview'
                                    )}
                                </p>
                            </div>
                            <div className="overflow-x-auto max-h-60 overflow-y-auto">
                                <table className="min-w-full text-xs">
                                    <thead className="bg-gray-100 dark:bg-slate-700 sticky top-0">
                                        <tr>
                                            <th className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-300">
                                                #
                                            </th>
                                            <th className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-300">
                                                {t(
                                                    'gtl.endorsement.field.employeeId',
                                                    'Employee ID'
                                                )}
                                            </th>
                                            <th className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-300">
                                                {t(
                                                    'gtl.endorsement.field.name',
                                                    'Name'
                                                )}
                                            </th>
                                            {endorsementType ===
                                                'MEMBER_ADDITION' && (
                                                <>
                                                    <th className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-300">
                                                        {t(
                                                            'gtl.endorsement.field.age',
                                                            'Age'
                                                        )}
                                                    </th>
                                                    <th className="px-3 py-2 text-right font-medium text-gray-600 dark:text-gray-300">
                                                        {t(
                                                            'gtl.endorsement.field.sumAssured',
                                                            'Sum Assured'
                                                        )}
                                                    </th>
                                                </>
                                            )}
                                            {endorsementType ===
                                                'MEMBER_DELETION' && (
                                                <>
                                                    <th className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-300">
                                                        {t(
                                                            'gtl.endorsement.field.dateOfExit',
                                                            'Date of Exit'
                                                        )}
                                                    </th>
                                                    <th className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-300">
                                                        {t(
                                                            'gtl.endorsement.field.reason',
                                                            'Reason'
                                                        )}
                                                    </th>
                                                </>
                                            )}
                                            {endorsementType ===
                                                'SALARY_REVISION' && (
                                                <>
                                                    <th className="px-3 py-2 text-right font-medium text-gray-600 dark:text-gray-300">
                                                        {t(
                                                            'gtl.endorsement.field.currentSA',
                                                            'Current SA'
                                                        )}
                                                    </th>
                                                    <th className="px-3 py-2 text-right font-medium text-gray-600 dark:text-gray-300">
                                                        {t(
                                                            'gtl.endorsement.field.newSA',
                                                            'New SA'
                                                        )}
                                                    </th>
                                                </>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                        {result.validMembers.map(
                                            (member, idx) => (
                                                <MemberPreviewRow
                                                    key={member.employeeId}
                                                    index={idx + 1}
                                                    member={member}
                                                    endorsementType={
                                                        endorsementType
                                                    }
                                                />
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Confirm button */}
                    {validCount > 0 && (
                        <div className="flex justify-end">
                            <Button
                                variant="success"
                                size="sm"
                                icon={<CheckCircle2 />}
                                onClick={onConfirm}
                            >
                                {t(
                                    'gtl.endorsement.upload.confirmUpload',
                                    'Confirm Upload'
                                )}{' '}
                                ({validCount})
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

// ============================================================================
// Sub-component: Member Preview Row
// ============================================================================

const MemberPreviewRow: React.FC<{
    index: number
    member: IGTLEndorsementUploadMember
    endorsementType: GTLEndorsementType | null
}> = ({ index, member, endorsementType }) => {
    return (
        <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
            <td className="px-3 py-1.5 text-gray-500 dark:text-gray-400">
                {index}
            </td>
            <td className="px-3 py-1.5 text-gray-700 dark:text-gray-300 font-mono">
                {member.employeeId}
            </td>
            <td className="px-3 py-1.5 text-gray-900 dark:text-gray-100">
                {member.name}
            </td>
            {endorsementType === 'MEMBER_ADDITION' && (
                <>
                    <td className="px-3 py-1.5 text-gray-600 dark:text-gray-400">
                        {member.age ?? '-'}
                    </td>
                    <td className="px-3 py-1.5 text-right text-gray-700 dark:text-gray-300">
                        {member.sumAssured !== undefined
                            ? formatAmount(member.sumAssured)
                            : '-'}
                    </td>
                </>
            )}
            {endorsementType === 'MEMBER_DELETION' && (
                <>
                    <td className="px-3 py-1.5 text-gray-600 dark:text-gray-400">
                        {member.dateOfExit || '-'}
                    </td>
                    <td className="px-3 py-1.5 text-gray-600 dark:text-gray-400">
                        {member.reason || '-'}
                    </td>
                </>
            )}
            {endorsementType === 'SALARY_REVISION' && (
                <>
                    <td className="px-3 py-1.5 text-right text-gray-600 dark:text-gray-400">
                        {member.sumAssured !== undefined
                            ? formatAmount(member.sumAssured)
                            : '-'}
                    </td>
                    <td className="px-3 py-1.5 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                        {member.newSumAssured !== undefined
                            ? formatAmount(member.newSumAssured)
                            : '-'}
                    </td>
                </>
            )}
        </tr>
    )
}
