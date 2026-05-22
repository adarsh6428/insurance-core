/**
 * ClaimsUploadDrawer — Drawer wrapper for claims data upload & view.
 *
 * Supports two modes:
 * - 'upload': Wraps InformationSidebar + ClaimsUploadWizard.
 * - 'view': Shows ClaimsDataViewer with read-only table, summary, and remove/re-upload actions.
 */
import React, { useCallback, useState, useEffect } from 'react'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { useTranslation } from '@/context/LanguageContext'
import { ClaimsUploadWizard } from './ClaimsUploadWizard'
import { ClaimsDataViewer } from './ClaimsDataViewer'
import type {
    TransformedClaimsRecord,
    IClaimsUploadSummary,
} from '../../types/ghiClaimsUpload.types'

interface ClaimsUploadDrawerProps {
    isOpen: boolean
    onClose: () => void
    groupId: string
    mode?: 'upload' | 'view'
    onSaveComplete?: (
        claims: TransformedClaimsRecord[],
        summary: IClaimsUploadSummary
    ) => void
    onRemoveComplete?: () => void
    readOnly?: boolean
}

export const ClaimsUploadDrawer: React.FC<ClaimsUploadDrawerProps> = ({
    isOpen,
    onClose,
    groupId,
    mode = 'upload',
    onSaveComplete,
    onRemoveComplete,
    readOnly,
}) => {
    const { t } = useTranslation()
    const [internalMode, setInternalMode] = useState<'upload' | 'view'>(mode)
    const [isRemoving, setIsRemoving] = useState(false)

    useEffect(() => {
        if (isOpen) setInternalMode(mode)
    }, [isOpen, mode])

    const handleSaveComplete = useCallback(
        (claims: TransformedClaimsRecord[], summary: IClaimsUploadSummary) => {
            onSaveComplete?.(claims, summary)
        },
        [onSaveComplete]
    )

    const handleReUpload = useCallback(() => {
        setInternalMode('upload')
    }, [])

    const handleRemove = useCallback(() => {
        setIsRemoving(true)
        try {
            onRemoveComplete?.()
        } finally {
            setIsRemoving(false)
        }
    }, [onRemoveComplete])

    const title =
        internalMode === 'view'
            ? t('ghi.claimsUpload.viewTitle', 'Claims Data')
            : t('ghi.claimsUpload.title', 'Smart Claims Data Upload')

    const subtitle =
        internalMode === 'view'
            ? t(
                  'ghi.claimsUpload.viewSubtitle',
                  'View uploaded claims data and summary'
              )
            : t(
                  'ghi.claimsUpload.subtitle',
                  'Upload claims data from any Excel format with auto-detection'
              )

    return (
        <InformationSidebar
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            subtitle={subtitle}
            size="2xl"
        >
            <div className="p-4">
                {isOpen &&
                    groupId &&
                    (internalMode === 'view' ? (
                        <ClaimsDataViewer
                            groupId={groupId}
                            onRemove={handleRemove}
                            onReUpload={handleReUpload}
                            isRemoving={isRemoving}
                            readOnly={readOnly}
                        />
                    ) : (
                        <ClaimsUploadWizard
                            groupId={groupId}
                            onClose={onClose}
                            onSaveComplete={handleSaveComplete}
                        />
                    ))}
            </div>
        </InformationSidebar>
    )
}
