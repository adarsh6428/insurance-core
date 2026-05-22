/**
 * DocConfigAddModal
 * Simple modal for creating a new document configuration (name only).
 */

import { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FileText, Loader2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import type { IDocConfigAddModalProps } from '../types'
import {
    docConfigAddSchema,
    DEFAULT_ADD_VALUES,
    type DocConfigAddFormData,
} from '../schemas/docConfigAdd.schema'

export function DocConfigAddModal({
    isOpen,
    onClose,
    onSave,
    isSaving,
}: IDocConfigAddModalProps) {
    const { t } = useTranslation()

    const form = useForm<DocConfigAddFormData>({
        resolver: zodResolver(docConfigAddSchema),
        defaultValues: DEFAULT_ADD_VALUES,
    })

    useEffect(() => {
        if (isOpen) {
            form.reset(DEFAULT_ADD_VALUES)
        }
    }, [isOpen, form])

    const onValid = async (data: DocConfigAddFormData) => {
        await onSave(data)
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.docConfig.addDoc', 'Add Document')}
            icon={<FileText className="w-5 h-5 text-primary-500" />}
            size="sm"
            closable={!isSaving}
            footer={
                <div className="flex items-center justify-end gap-3">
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
                        loading={isSaving}
                        icon={
                            isSaving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : undefined
                        }
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="pt-1">
                    <RHFTextInput
                        name="configdocname"
                        label={t('config.docConfig.docName', 'Document Name')}
                        required
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}
