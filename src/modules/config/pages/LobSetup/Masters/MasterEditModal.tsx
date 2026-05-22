import { useEffect } from 'react'
import { useForm, FormProvider, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Modal, Button, IconButton } from '@/components/ui'
import { RHFTextInput, RHFToggle } from '@/components/ui/form-inputs/rhf'
import type { MasterItem } from './types'
import {
    masterEditSchema,
    DEFAULT_VALUES,
    DEFAULT_ENTRY,
    type MasterEditFormData,
} from './schemas/masterEdit.schema'

// ─── Props

interface MasterEditModalProps {
    isOpen: boolean
    item: MasterItem | null
    masterLabel: string
    /** API keyword name (e.g. "INPUTMODE") — pre-filled and read-only */
    keywordName?: string
    isSaving?: boolean
    onClose: () => void
    onSave: (data: MasterEditFormData, item: MasterItem | null) => void
}

// ─── Component

export function MasterEditModal({
    isOpen,
    item,
    masterLabel,
    keywordName,
    isSaving = false,
    onClose,
    onSave,
}: MasterEditModalProps) {
    const { t } = useTranslation()
    const isEditMode = !!item

    const form = useForm<MasterEditFormData>({
        resolver: zodResolver(masterEditSchema),
        defaultValues: DEFAULT_VALUES,
    })

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'entries',
    })

    useEffect(() => {
        if (isOpen) {
            form.reset(
                item
                    ? {
                          entries: [
                              {
                                  keyword:
                                      keywordName || item.keyword || item.name,
                                  keyworddisplay:
                                      item.keyworddisplay || item.name,
                                  keywordvalue: item.keywordvalue || item.name,
                                  keyworddescription: item.description || '',
                                  defaultselected:
                                      item.defaultselected ?? false,
                              },
                          ],
                      }
                    : {
                          entries: [
                              {
                                  ...DEFAULT_ENTRY,
                                  keyword: keywordName || '',
                              },
                          ],
                      }
            )
        }
    }, [isOpen, item, form, keywordName])

    const onValid = (data: MasterEditFormData) => {
        onSave(data, item)
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t('config.masters.editTitle', 'Edit {{master}}', {
                          master: masterLabel,
                      })
                    : t('config.masters.addTitle', 'Add {{master}}', {
                          master: masterLabel,
                      })
            }
            size="lg"
            footer={
                <div className="flex justify-between items-center">
                    {!isEditMode && (
                        <Button
                            variant="outline"
                            onClick={() => append({ ...DEFAULT_ENTRY })}
                            size="sm"
                        >
                            <Plus className="w-4 h-4 mr-1" />
                            {t('config.masters.addAnother', 'Add Another')}
                        </Button>
                    )}
                    <div className="flex gap-3 ml-auto">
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
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-6">
                    {fields.map((field, index) => (
                        <div key={field.id}>
                            {fields.length > 1 && (
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'config.masters.entryLabel',
                                            'Entry {{number}}',
                                            { number: index + 1 }
                                        )}
                                    </span>
                                    <IconButton
                                        icon={<Trash2 className="w-4 h-4" />}
                                        size="sm"
                                        variant="ghost"
                                        className="hover:text-rose-600 dark:hover:text-rose-400"
                                        aria-label={t(
                                            'common.remove',
                                            'Remove'
                                        )}
                                        onClick={() => remove(index)}
                                    />
                                </div>
                            )}
                            <div className="space-y-4">
                                {/* keyword is hidden — passed in payload but not shown in UI */}
                                <RHFTextInput
                                    name={`entries.${index}.keyworddisplay`}
                                    label={t(
                                        'config.masters.fields.keyworddisplay',
                                        'Keyword Display'
                                    )}
                                    required
                                />
                                <RHFTextInput
                                    name={`entries.${index}.keywordvalue`}
                                    label={t(
                                        'config.masters.fields.keywordvalue',
                                        'Keyword Value'
                                    )}
                                    required
                                />
                                <RHFTextInput
                                    name={`entries.${index}.keyworddescription`}
                                    label={t(
                                        'config.masters.fields.keyworddescription',
                                        'Keyword Value Description'
                                    )}
                                />
                                <RHFToggle
                                    name={`entries.${index}.defaultselected`}
                                    label={t(
                                        'config.masters.fields.defaultselected',
                                        'Default Selected'
                                    )}
                                />
                            </div>
                            {index < fields.length - 1 && (
                                <div className="border-b border-slate-200 dark:border-slate-700 mt-6" />
                            )}
                        </div>
                    ))}
                </div>
            </FormProvider>
        </Modal>
    )
}
