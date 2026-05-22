import React, { useCallback, useEffect, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import { getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import { saveApiMsgTemplate } from '../../../services/Template/templateService'
import type { IErrorConfigModalProps } from '../../../types/Template/template.types'

// ─── Component ───────────────────────────────────────────────────────────────

export const ErrorConfigModal: React.FC<IErrorConfigModalProps> = ({
    isOpen,
    templateId,
    companycode,
    item,
    onClose,
    onSaveSuccess,
}) => {
    const { t } = useTranslation()
    const user = getUser()
    const [revisedMessage, setRevisedMessage] = useState('')
    const [isSaving, setIsSaving] = useState(false)

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen && item) {
            setRevisedMessage(item.apiresponcemsg ?? '')
        }
    }, [isOpen, item])

    // ─── Save handler ─────────────────────────────────────────────────────────
    const handleSave = useCallback(async () => {
        if (!item) return

        try {
            setIsSaving(true)
            await saveApiMsgTemplate({
                productid: null,
                riderid: null,
                prodtype: null,
                selectedLOB: null,
                selectedSubLOB: null,
                selectedVersionId: null,
                tempapimsguid: item.tempapimsguid,
                fktemplateuid: templateId,
                standardorcustom: null,
                messagecategory: 'APIRESPONSE',
                referencecode: item.apimsguid,
                apirespmessage: revisedMessage,
                appcode: 'CONFIG',
                addedby: user?.email ?? 'System',
            })

            toast.success(
                t(
                    'config.template.content.errors.saveSuccess',
                    'Error message updated successfully'
                )
            )
            onSaveSuccess?.()
            onClose()
        } catch (error) {
            console.error('Failed to save error message:', error)
            toast.error(
                t(
                    'config.template.content.errors.saveFailed',
                    'Something went wrong while saving'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        item,
        templateId,
        revisedMessage,
        companycode,
        user?.email,
        onSaveSuccess,
        onClose,
        t,
    ])

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.template.content.errors.configureError',
                'Configure Error Message'
            )}
            size="lg"
            footer={
                <div className="flex justify-end">
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        loading={isSaving}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                {/* Row 1: API Code + API Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'config.template.content.errors.apiCode',
                            'API Code'
                        )}
                        value={item?.apicode ?? ''}
                        disabled
                    />
                    <Input
                        label={t(
                            'config.template.content.errors.apiName',
                            'API Name'
                        )}
                        value={item?.apiname ?? ''}
                        disabled
                    />
                </div>

                {/* Row 2: API Response Property + API Current Message */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'config.template.content.errors.apiResponseProperty',
                            'API Response Property'
                        )}
                        value={item?.apirespproperty ?? ''}
                        disabled
                    />
                    <Input
                        label={t(
                            'config.template.content.errors.apiCurrentMessage',
                            'API Current Message'
                        )}
                        value={item?.apicurrentmsg ?? ''}
                        disabled
                    />
                </div>

                {/* Row 3: Revised Error Message (editable) */}
                <Input
                    label={t(
                        'config.template.content.errors.revisedMessage',
                        'Revised Error Message'
                    )}
                    value={revisedMessage}
                    onChange={(e) => setRevisedMessage(e.target.value)}
                />
            </div>
        </Modal>
    )
}
