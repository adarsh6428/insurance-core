import React, { useCallback, useEffect, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import { getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import { saveApiMsgTemplate } from '../../../services/Template/templateService'
import type { ISystemErrorConfigModalProps } from '../../../types/Template/template.types'

export const SystemErrorConfigModal: React.FC<ISystemErrorConfigModalProps> = ({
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
            setRevisedMessage(item.responcemessage ?? '')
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
                messagecategory: 'SYSTEMMSG',
                referencecode: item.messagecodetype,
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
            console.error('Failed to save system error message:', error)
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
                'config.template.content.errors.configureSystemError',
                'Configure System Error Message'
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
                {/* Row 1: Message Code Type + Message Keytype */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'config.template.content.errors.messageCodeType',
                            'Message Code Type'
                        )}
                        value={item?.messagecodetype ?? ''}
                        disabled
                    />
                    <Input
                        label={t(
                            'config.template.content.errors.messageKeyType',
                            'Message Keytype'
                        )}
                        value={item?.messagekeytype ?? ''}
                        disabled
                    />
                </div>

                {/* Row 2: Message Type + Message */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'config.template.content.errors.messageType',
                            'Message Type'
                        )}
                        value={item?.messagetype ?? ''}
                        disabled
                    />
                    <Input
                        label={t(
                            'config.template.content.errors.message',
                            'Message'
                        )}
                        value={item?.message ?? ''}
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
