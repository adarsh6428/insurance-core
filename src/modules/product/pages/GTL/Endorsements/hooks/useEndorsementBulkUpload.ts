/**
 * useEndorsementBulkUpload - Hook for endorsement bulk upload workflow
 * Handles template download, file parsing, validation, and demo mode auto-populate.
 */
import { useState, useCallback } from 'react'

import { useTranslation } from '@/i18n'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import {
    generateEndorsementTemplate,
    parseEndorsementExcel,
} from '../../services/gtlEndorsementUploadService'
import type {
    GTLEndorsementType,
    IGTLMemberRecord,
    IGTLEndorsementUploadResult,
    IGTLEndorsementUploadMember,
} from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

export interface IUseEndorsementBulkUploadReturn {
    isUploading: boolean
    result: IGTLEndorsementUploadResult | null
    errors: string[]
    handleDownloadTemplate: () => void
    handleUpload: (file: File) => void
    handleConfirm: () => IGTLEndorsementUploadMember[]
    handleClear: () => void
}

// ============================================================================
// Hook
// ============================================================================

export function useEndorsementBulkUpload(
    type: GTLEndorsementType | null,
    existingMembers?: IGTLMemberRecord[]
): IUseEndorsementBulkUploadReturn {
    const { t } = useTranslation()

    const [isUploading, setIsUploading] = useState(false)
    const [result, setResult] = useState<IGTLEndorsementUploadResult | null>(
        null
    )
    const [errors, setErrors] = useState<string[]>([])

    // ---- Template download ----
    const handleDownloadTemplate = useCallback(() => {
        if (!type) {
            toast.error(
                t(
                    'gtl.endorsement.upload.selectTypeFirst',
                    'Please select an endorsement type first'
                )
            )
            return
        }

        generateEndorsementTemplate(type, existingMembers)
            .then((blob) => {
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = `endorsement_${type.toLowerCase()}_template.xlsx`
                document.body.appendChild(link)
                link.click()
                document.body.removeChild(link)
                URL.revokeObjectURL(url)
                toast.success(
                    t(
                        'gtl.endorsement.upload.templateDownloaded',
                        'Template downloaded'
                    )
                )
            })
            .catch((err) => {
                logger.error(
                    'useEndorsementBulkUpload',
                    'Template download failed',
                    err
                )
                toast.error(
                    t(
                        'gtl.endorsement.upload.templateFailed',
                        'Failed to generate template'
                    )
                )
            })
    }, [type, existingMembers, t])

    // ---- File upload & parse ----
    const handleUpload = useCallback(
        (file: File) => {
            if (!type) {
                toast.error(
                    t(
                        'gtl.endorsement.upload.selectTypeFirst',
                        'Please select an endorsement type first'
                    )
                )
                return
            }

            setIsUploading(true)
            setErrors([])

            parseEndorsementExcel(file, type)
                .then((parseResult) => {
                    setResult(parseResult)
                    if (parseResult.invalidRows.length > 0) {
                        const errMessages = parseResult.invalidRows.map((row) =>
                            row.errors.join('; ')
                        )
                        setErrors(errMessages)
                        toast.error(
                            t(
                                'gtl.endorsement.upload.hasErrors',
                                '{{count}} rows have validation errors',
                                {
                                    count: parseResult.invalidRows.length,
                                }
                            )
                        )
                    } else {
                        toast.success(
                            t(
                                'gtl.endorsement.upload.parseSuccess',
                                'Parsed {{count}} valid members',
                                {
                                    count: parseResult.validMembers.length,
                                }
                            )
                        )
                    }
                })
                .catch((err) => {
                    logger.error(
                        'useEndorsementBulkUpload',
                        'File parse failed',
                        err
                    )
                    setErrors([
                        t(
                            'gtl.endorsement.upload.parseFailed',
                            'Failed to parse the uploaded file'
                        ),
                    ])
                    toast.error(
                        t(
                            'gtl.endorsement.upload.parseFailed',
                            'Failed to parse the uploaded file'
                        )
                    )
                })
                .finally(() => {
                    setIsUploading(false)
                })
        },
        [type, t]
    )

    // ---- Confirm valid members ----
    const handleConfirm = useCallback((): IGTLEndorsementUploadMember[] => {
        if (!result) return []
        return result.validMembers
    }, [result])

    // ---- Clear state ----
    const handleClear = useCallback(() => {
        setResult(null)
        setErrors([])
        setIsUploading(false)
    }, [])

    return {
        isUploading,
        result,
        errors,
        handleDownloadTemplate,
        handleUpload,
        handleConfirm,
        handleClear,
    }
}
