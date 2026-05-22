/**
 * MemberUploadDrawer — Drawer wrapper for smart member data upload & view.
 *
 * Supports two modes:
 * - 'upload' (default): Wraps InformationSidebar + ProductConfigProvider + MemberUploadWizard.
 * - 'view': Shows MemberDataViewer with read-only table, summary, and remove/re-upload actions.
 *
 * Can be placed in any step of the GHI wizard to open member upload
 * without navigating away from the current page.
 */
import React, { useCallback, useState, useEffect } from 'react'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { useTranslation } from '@/context/LanguageContext'
import { MemberUploadWizard } from './MemberUploadWizard'
import { MemberDataViewer } from './MemberDataViewer'
import type { TransformedMemberRecord } from '../../types/ghiMemberUpload.types'
import type { IDemographyRow } from '../../types/ghi.types'

interface MemberUploadDrawerProps {
    isOpen: boolean
    onClose: () => void
    groupId: string
    mode?: 'upload' | 'view'
    onSaveComplete?: (
        members: TransformedMemberRecord[],
        demography?: IDemographyRow[]
    ) => void
    onRemoveComplete?: () => void
    readOnly?: boolean
}

export const MemberUploadDrawer: React.FC<MemberUploadDrawerProps> = ({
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

    // Sync internalMode when mode prop or drawer open state changes
    useEffect(() => {
        if (isOpen) {
            setInternalMode(mode)
        }
    }, [isOpen, mode])

    const handleSaveComplete = useCallback(
        (members: TransformedMemberRecord[], demography?: IDemographyRow[]) => {
            onSaveComplete?.(members, demography)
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
            ? t('ghi.memberUpload.viewTitle', 'Member Data')
            : t('ghi.memberUpload.title', 'Smart Member Data Upload')

    const subtitle =
        internalMode === 'view'
            ? t(
                  'ghi.memberUpload.viewSubtitle',
                  'View uploaded member data and summary'
              )
            : t(
                  'ghi.memberUpload.subtitle',
                  'Upload member data from any Excel format with auto-detection'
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
                {isOpen && groupId && (
                    <>
                        {internalMode === 'view' ? (
                            <MemberDataViewer
                                groupId={groupId}
                                onRemove={handleRemove}
                                onReUpload={handleReUpload}
                                isRemoving={isRemoving}
                                readOnly={readOnly}
                            />
                        ) : (
                            <MemberUploadWizard
                                groupId={groupId}
                                onClose={onClose}
                                onSaveComplete={handleSaveComplete}
                            />
                        )}
                    </>
                )}
            </div>
        </InformationSidebar>
    )
}
