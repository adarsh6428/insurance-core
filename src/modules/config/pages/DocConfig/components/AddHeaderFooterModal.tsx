/**
 * AddHeaderFooterModal
 * Simple modal for adding a new header or footer with a single name field.
 */

import { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { PanelTop, PanelBottom, Loader2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import type { SectionType } from '../types'
import {
    addHeaderFooterSchema,
    DEFAULT_HEADER_FOOTER_VALUES,
    type AddHeaderFooterFormData,
} from '../schemas/addHeaderFooter.schema'

interface AddHeaderFooterModalProps {
    isOpen: boolean
    onClose: () => void
    sectionType: SectionType
    onSave: (data: AddHeaderFooterFormData) => Promise<void>
    isSaving: boolean
}

export function AddHeaderFooterModal({
    isOpen,
    onClose,
    sectionType,
    onSave,
    isSaving,
}: AddHeaderFooterModalProps) {
    const { t } = useTranslation()
    const isHeader = sectionType === 'HEADER'

    const form = useForm<AddHeaderFooterFormData>({
        resolver: zodResolver(addHeaderFooterSchema),
        defaultValues: DEFAULT_HEADER_FOOTER_VALUES,
    })

    useEffect(() => {
        if (isOpen) {
            form.reset(DEFAULT_HEADER_FOOTER_VALUES)
        }
    }, [isOpen, form])

    const onValid = async (data: AddHeaderFooterFormData) => {
        await onSave(data)
    }

    const title = isHeader
        ? t('config.docConfig.addHeader', 'Add Header')
        : t('config.docConfig.addFooter', 'Add Footer')

    const fieldLabel = isHeader
        ? t('config.docConfig.headerName', 'Header Name')
        : t('config.docConfig.footerName', 'Footer Name')

    const icon = isHeader ? (
        <PanelTop className="w-5 h-5 text-primary-500" />
    ) : (
        <PanelBottom className="w-5 h-5 text-primary-500" />
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            icon={icon}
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
                        name="sectionname"
                        label={fieldLabel}
                        required
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}
