import React, { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import { saveApiMsgTemplate } from '../../../services/Template/templateService'
import type { IProductStandardErrorConfigModalProps } from '../../../types/Template/template.types'
import {
    productStandardErrorSchema,
    type ProductStandardErrorFormData,
} from './schemas/productStandardError.schema'

type FormData = ProductStandardErrorFormData

const DEFAULT_VALUES: FormData = {
    errorcode: '',
    currerrormessage: '',
    revisedMessage: '',
}

// ─── Component ───────────────────────────────────────────────────────────────

export const ProductStandardErrorConfigModal: React.FC<
    IProductStandardErrorConfigModalProps
> = ({ isOpen, templateId, item, onClose, onSaveSuccess }) => {
    const { t } = useTranslation()
    const user = getUser()

    const form = useForm<FormData>({
        resolver: zodResolver(productStandardErrorSchema),
        defaultValues: DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isOpen) {
            form.reset({
                errorcode: item?.errorcode ?? '',
                currerrormessage: item?.currerrormessage ?? '',
                revisedMessage: item?.updatederrormessage ?? '',
            })
        }
    }, [isOpen, item, form])

    const onValid = async (data: FormData) => {
        if (!item) return

        try {
            await saveApiMsgTemplate({
                productid: null,
                riderid: null,
                prodtype: null,
                selectedLOB: null,
                selectedSubLOB: null,
                selectedVersionId: null,
                tempapimsguid: item.tempmsguid,
                fktemplateuid: templateId,
                standardorcustom: 'STANDARD',
                messagecategory: 'PRODUCTRESP',
                referencecode: item.errorcode,
                apirespmessage: data.revisedMessage,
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
            console.error(
                'Failed to save product standard error message:',
                error
            )
            toast.error(
                t(
                    'config.template.content.errors.saveFailed',
                    'Something went wrong while saving'
                )
            )
        }
    }

    const isSaving = form.formState.isSubmitting

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.template.content.errors.configureProductError',
                'Configure Error Message'
            )}
            size="lg"
            footer={
                <div className="flex justify-end">
                    <Button
                        variant="primary"
                        onClick={form.handleSubmit(onValid)}
                        loading={isSaving}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <RHFTextInput
                            name="errorcode"
                            label={t(
                                'config.template.content.errors.errorCode',
                                'Error Code'
                            )}
                            disabled
                        />
                        <RHFTextInput
                            name="currerrormessage"
                            label={t(
                                'config.template.content.errors.message',
                                'Message'
                            )}
                            disabled
                        />
                    </div>
                    <RHFTextInput
                        name="revisedMessage"
                        label={t(
                            'config.template.content.errors.revisedMessage',
                            'Revised Error Message'
                        )}
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}
