import { FileCode, Save } from 'lucide-react'
import React, { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/Button'
import { RHFDropdown, RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

import {
    addTemplateSchema,
    type AddTemplateFormData,
} from '../../schemas/template.schema'
import type { IAddTemplateModalProps } from '../../types/Template/templateComponent.types'

const DEFAULT_VALUES: AddTemplateFormData = {
    templateName: '',
    copyFrom: '',
}

export const AddTemplateModal: React.FC<IAddTemplateModalProps> = ({
    isOpen,
    onClose,
    onSave,
    isSaving,
    activeTabLabel,
    templateOptions,
}) => {
    const { t } = useTranslation()

    const form = useForm<AddTemplateFormData>({
        resolver: zodResolver(addTemplateSchema),
        defaultValues: DEFAULT_VALUES,
    })

    // Reset form when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            form.reset(DEFAULT_VALUES)
        }
    }, [isOpen, form])

    const onValid = (data: AddTemplateFormData) => {
        onSave(data.templateName, data.copyFrom || undefined)
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.template.addNew', 'Add New Template')}
            subtitle={`${t('config.template.group', 'Group')}: ${activeTabLabel}`}
            icon={<FileCode className="w-5 h-5" />}
            size="sm"
            closeOnBackdropClick
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={form.handleSubmit(onValid)}
                        icon={<Save className="w-4 h-4" />}
                        loading={isSaving}
                    >
                        {isSaving
                            ? t('common.saving', 'Saving...')
                            : t('config.template.saveDetails', 'Save Details')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4 py-2">
                    <RHFTextInput
                        name="templateName"
                        label={t(
                            'config.template.templateName',
                            'Template Name'
                        )}
                        placeholder={t(
                            'config.template.enterName',
                            'Enter Template Name'
                        )}
                        required
                    />
                    <RHFDropdown
                        name="copyFrom"
                        label={t('config.template.copyFrom', 'Copy From')}
                        placeholder={t(
                            'config.template.selectTemplate',
                            'Select Template'
                        )}
                        options={templateOptions}
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}
