import clsx from 'clsx'
import { Minus, Plus } from 'lucide-react'
import React, { useCallback, useEffect, useState } from 'react'
import { FormProvider, useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import { Button, IconButton } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RHFTextInput, RHFDropdown } from '@/components/ui/form-inputs/rhf'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import { DEFAULT_APP_CODE, DEFAULT_LOADER_CODE } from '../../../constants'
import {
    getLoaderFromLoaderCode,
    getTemplateLoader,
    saveUILoaderContent,
} from '../../../services/Template/templateService'
import type {
    IAddLoaderModalProps,
    ILoaderMessageItem,
} from '../../../types/Template/template.types'

// ─── Schema ──────────────────────────────────────────────────────────────────

const LOADER_TYPE_OPTIONS = [{ label: 'Loader 1', value: 'LOADER1' }]

const addLoaderSchema = z.object({
    templateLoadername: z.string().trim().min(1, 'This field is required'),
    loaderType: z.string().min(1, 'This field is required'),
    messages: z.array(
        z.object({
            message: z.string().trim(),
            sequence: z.number(),
        })
    ),
})

type AddLoaderFormData = z.infer<typeof addLoaderSchema>

const DEFAULT_VALUES: AddLoaderFormData = {
    templateLoadername: '',
    loaderType: 'LOADER1',
    messages: [{ message: '', sequence: 1 }],
}

// ─── Component ───────────────────────────────────────────────────────────────

export const AddLoaderModal: React.FC<IAddLoaderModalProps> = ({
    isOpen,
    templateId,
    companycode,
    editItem,
    onClose,
    onSaveSuccess,
}) => {
    const { t } = useTranslation()
    const [isSaving, setIsSaving] = useState(false)
    const [isFetchingMessages, setIsFetchingMessages] = useState(false)

    const user = getUser()
    const isEditMode = !!editItem

    const form = useForm<AddLoaderFormData>({
        resolver: zodResolver(addLoaderSchema),
        defaultValues: DEFAULT_VALUES,
    })

    const { fields, append, remove, replace } = useFieldArray({
        control: form.control,
        name: 'messages',
    })

    // ─── Fetch messages on modal open ────────────────────────────────────────
    useEffect(() => {
        if (!isOpen) return

        form.reset({
            ...DEFAULT_VALUES,
            templateLoadername: editItem?.templateloadername ?? '',
        })

        const loaderCode = editItem?.loadercode ?? DEFAULT_LOADER_CODE

        const fetchMessages = async () => {
            try {
                setIsFetchingMessages(true)
                const res = editItem
                    ? await getTemplateLoader({
                          loadercontentuid: editItem.loadercontentid,
                          loadercode: loaderCode,
                          companycode,
                      })
                    : await getLoaderFromLoaderCode({
                          loadercontentuid: null,
                          loadercode: loaderCode,
                          companycode,
                      })
                const response = res?.data?.response
                if (response?.loadercontrolvalue) {
                    const parsed: ILoaderMessageItem[] = JSON.parse(
                        response.loadercontrolvalue
                    )
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        replace(
                            parsed.map((item, idx) => ({
                                message: item.message,
                                sequence: idx + 1,
                            }))
                        )
                    }
                }
            } catch (error) {
                console.error('Failed to fetch loader messages:', error)
                toast.error(
                    t(
                        'config.template.content.loaders.fetchMessagesFailed',
                        'Something went wrong while fetching loader messages'
                    )
                )
            } finally {
                setIsFetchingMessages(false)
            }
        }

        fetchMessages()
    }, [isOpen, companycode, editItem, form, replace])

    // ─── Add message row ─────────────────────────────────────────────────────
    const handleAddMessage = useCallback(
        (_index: number) => {
            append({ message: '', sequence: fields.length + 1 })
            const currentValues = form.getValues('messages')
            currentValues.forEach((_, i) => {
                form.setValue(`messages.${i}.sequence`, i + 1)
            })
        },
        [fields.length, append, form]
    )

    // ─── Remove message row ──────────────────────────────────────────────────
    const handleRemoveMessage = useCallback(
        (index: number) => {
            if (fields.length <= 1) return
            remove(index)
            setTimeout(() => {
                const currentValues = form.getValues('messages')
                currentValues.forEach((_, i) => {
                    form.setValue(`messages.${i}.sequence`, i + 1)
                })
            }, 0)
        },
        [fields.length, remove, form]
    )

    // ─── Save handler ────────────────────────────────────────────────────────
    const onValid = async (data: AddLoaderFormData) => {
        try {
            setIsSaving(true)

            const loadercontrolvalues = JSON.stringify(
                data.messages.map((msg, idx) => ({
                    message: msg.message,
                    sequence: idx + 1,
                }))
            )

            await saveUILoaderContent({
                temploadercontentuid: editItem?.loadercontentid ?? null,
                fktemplateuid: templateId,
                loadercode: editItem?.loadercode ?? DEFAULT_LOADER_CODE,
                loadercontrolvalues,
                templateloadername: data.templateLoadername,
                metadata: null,
                addedby: user?.email ?? 'System',
                companycode,
                appcode: DEFAULT_APP_CODE,
            })

            toast.success(
                isEditMode
                    ? t(
                          'config.template.content.loaders.updateSuccess',
                          'Loader updated successfully'
                      )
                    : t(
                          'config.template.content.loaders.saveSuccess',
                          'Loader saved successfully'
                      )
            )
            onSaveSuccess?.()
            onClose()
        } catch (error) {
            console.error('Failed to save loader content:', error)
            toast.error(
                t(
                    'config.template.content.loaders.saveFailed',
                    'Something went wrong while saving loader'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'config.template.content.loaders.editLoader',
                          'Edit Loader'
                      )
                    : t(
                          'config.template.content.loaders.addLoader',
                          'Add Loader'
                      )
            }
            size="md"
            footer={
                <div className="flex items-center justify-end gap-2.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={form.handleSubmit(onValid)}
                        loading={isSaving}
                        disabled={isFetchingMessages}
                        className="min-w-20"
                    >
                        {isEditMode
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-5">
                    {/* Loader Type */}
                    <RHFDropdown
                        name="loaderType"
                        label={t(
                            'config.template.content.loaders.loaderType',
                            'Loader Type'
                        )}
                        required
                        options={LOADER_TYPE_OPTIONS}
                        placeholder={t(
                            'config.template.content.loaders.loaderTypePlaceholder',
                            'Select loader type'
                        )}
                        disabled
                    />

                    {/* Template Loader Name */}
                    <RHFTextInput
                        name="templateLoadername"
                        label={t(
                            'config.template.content.loaders.templateLoaderName',
                            'Template Loader Name'
                        )}
                        required
                        placeholder={t(
                            'config.template.content.loaders.templateLoaderNamePlaceholder',
                            'Enter loader name'
                        )}
                    />

                    {/* Loader Messages */}
                    <div>
                        <div className="mb-2.5">
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {t(
                                    'config.template.content.loaders.loaderMessage',
                                    'Loader Messages'
                                )}
                            </span>
                        </div>

                        {isFetchingMessages ? (
                            <div className="flex flex-col items-center gap-2 py-8 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50">
                                <SectionLoader padding="none" />
                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                    {t('common.loading', 'Loading...')}
                                </span>
                            </div>
                        ) : Array.isArray(fields) && fields.length > 0 ? (
                            <div className="space-y-2">
                                {fields.map((field, index) => (
                                    <div
                                        key={field.id}
                                        className="flex items-center gap-2 group"
                                    >
                                        {/* Sequence badge */}
                                        <span className="shrink-0 w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs font-bold flex items-center justify-center">
                                            {index + 1}
                                        </span>

                                        {/* Input */}
                                        <div className="flex-1">
                                            <RHFTextInput
                                                name={`messages.${index}.message`}
                                                placeholder={t(
                                                    'config.template.content.loaders.messagePlaceholder',
                                                    'Enter message'
                                                )}
                                            />
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-1 shrink-0">
                                            <IconButton
                                                aria-label="Add message"
                                                icon={
                                                    <Plus className="w-3.5 h-3.5" />
                                                }
                                                onClick={() =>
                                                    handleAddMessage(index)
                                                }
                                                className="!w-7 !h-7 !rounded-lg text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/30 border border-primary-200 dark:border-primary-700/50"
                                            />
                                            <IconButton
                                                aria-label="Remove message"
                                                icon={
                                                    <Minus className="w-3.5 h-3.5" />
                                                }
                                                onClick={() =>
                                                    handleRemoveMessage(index)
                                                }
                                                disabled={fields.length <= 1}
                                                className={clsx(
                                                    '!w-7 !h-7 !rounded-lg border',
                                                    'text-red-400 hover:bg-red-50 border-red-200',
                                                    'dark:hover:bg-red-900/20 dark:border-red-800/50',
                                                    fields.length <= 1 &&
                                                        'opacity-30 cursor-not-allowed'
                                                )}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </div>
            </FormProvider>
        </Modal>
    )
}
