import { useEffect, useMemo } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RHFTextInput, RHFToggle } from '@/components/ui/form-inputs/rhf'
import { useFeedback } from '@/components/ui/feedback/useFeedback'
import { useUpsertLobMasterKeyword } from '../hooks/useUpsertLobMasterKeyword'
import {
    modeMasterSchema,
    MODE_DEFAULT_VALUES,
    type ModeMasterFormData,
} from '../schemas/modeMaster.schema'
import type { AddModeMasterModalProps } from '../types'

export function AddModeMasterModal({
    isOpen,
    onClose,
    editItem,
    keywordName,
}: AddModeMasterModalProps) {
    const { t } = useTranslation()
    const { showSuccess } = useFeedback()
    const isEditMode = !!editItem

    const form = useForm<ModeMasterFormData>({
        resolver: zodResolver(modeMasterSchema),
        defaultValues: MODE_DEFAULT_VALUES,
    })

    const { mutate: upsert, isPending } = useUpsertLobMasterKeyword()

    const resetValues = useMemo<ModeMasterFormData>(
        () =>
            editItem
                ? {
                      keyworddisplay: editItem.keyworddisplay || editItem.name,
                      keywordvalue: editItem.keywordvalue || editItem.name,
                      keyworddescription: editItem.description || '',
                      defaultselected: editItem.defaultselected ?? false,
                  }
                : MODE_DEFAULT_VALUES,
        [editItem]
    )

    useEffect(() => {
        if (isOpen) {
            form.reset(resetValues)
        }
    }, [isOpen, resetValues, form])

    const onValid = (data: ModeMasterFormData) => {
        upsert(
            {
                formData: {
                    entries: [
                        {
                            keyword: keywordName,
                            keyworddisplay: data.keyworddisplay,
                            keywordvalue: data.keywordvalue,
                            keyworddescription: data.keyworddescription,
                            defaultselected: data.defaultselected,
                        },
                    ],
                },
                editItemId: editItem?.id ?? null,
            },
            {
                onSuccess: () => {
                    showSuccess(
                        isEditMode
                            ? t(
                                  'config.masters.toast.updated',
                                  'Data updated successfully'
                              )
                            : t(
                                  'config.masters.toast.added',
                                  'Data added successfully'
                              )
                    )
                    onClose()
                },
            }
        )
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'config.masters.modeMaster.editTitle',
                          'Edit Mode Master'
                      )
                    : t('config.masters.modeMaster.addTitle', 'Add Mode Master')
            }
            size="md"
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isPending}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={form.handleSubmit(onValid)}
                        loading={isPending}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    <RHFTextInput
                        name="keyworddisplay"
                        label={t(
                            'config.masters.fields.keyworddisplay',
                            'Keyword Display'
                        )}
                        required
                    />
                    <RHFTextInput
                        name="keywordvalue"
                        label={t(
                            'config.masters.fields.keywordvalue',
                            'Keyword Value'
                        )}
                        required
                    />
                    <RHFTextInput
                        name="keyworddescription"
                        label={t(
                            'config.masters.fields.keyworddescription',
                            'Keyword Value Description'
                        )}
                    />
                    <RHFToggle
                        name="defaultselected"
                        label={t(
                            'config.masters.fields.defaultselected',
                            'Default Selected'
                        )}
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}
