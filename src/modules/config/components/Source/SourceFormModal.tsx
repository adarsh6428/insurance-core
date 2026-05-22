import { clsx } from 'clsx'
import { Layers, Key, Save } from 'lucide-react'
import React from 'react'
import type {
    UseFormRegister,
    UseFormSetValue,
    UseFormWatch,
    FieldErrors,
} from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import { formatColumnHeader } from '../../hooks/Source/useSourceConfig'
import type {
    ISourceColumnDefinition,
    IInputDataSource,
} from '../../types/Source/source.types'
import type { ISourceFormModalProps } from '../../types/Source/sourceComponent.types'

const renderField = (
    col: ISourceColumnDefinition,
    dynamicOptions: Record<string, { value: string; label: string }[]>,
    register: UseFormRegister<Record<string, string>>,
    setValue: UseFormSetValue<Record<string, string>>,
    watch: UseFormWatch<Record<string, string>>,
    errors: FieldErrors<Record<string, string>>,
    t: (key: string, fallback: string) => string
) => {
    const key = col.dependencykeyword
    const label = formatColumnHeader(key)
    const errorMessage = errors[key]?.message as string | undefined

    if (col.keywordtype === 'List') {
        let options: { value: string; label: string }[] = []

        if (dynamicOptions[key]) {
            options = dynamicOptions[key]
        } else if (col.inputdatasource) {
            try {
                const raw = JSON.parse(col.inputdatasource)
                const parsed: IInputDataSource[] = Array.isArray(raw)
                    ? raw
                    : [raw]
                if (!parsed[0]?.fieldvaluecode) {
                    options = parsed.map((item) => ({
                        value: item.code,
                        label: item.display,
                    }))
                }
            } catch {
                toast.error(
                    t(
                        'common.somethingWentWrong',
                        'Something went wrong. Please try again.'
                    )
                )
            }
        }

        // Register for validation (Select is controlled, so we register manually)
        register(key, {
            required: col.ismandatory
                ? `${label} ${t('common.isRequired', 'is required')}`
                : false,
        })

        return (
            <Select
                key={col.sourcesubsourcedependencyuid}
                label={label}
                required={col.ismandatory}
                value={watch(key) ?? ''}
                onChange={(val) =>
                    setValue(key, String(val ?? ''), { shouldValidate: true })
                }
                options={options}
                placeholder={`${t('common.select', 'Select')} ${label}`}
                error={errorMessage}
            />
        )
    }

    return (
        <Input
            key={col.sourcesubsourcedependencyuid}
            label={label}
            required={col.ismandatory}
            placeholder={`${t('common.enter', 'Enter')} ${label}`}
            error={errorMessage}
            {...register(key, {
                required: col.ismandatory
                    ? `${label} ${t('common.isRequired', 'is required')}`
                    : false,
            })}
        />
    )
}

export const SourceFormModal: React.FC<ISourceFormModalProps> = ({
    isOpen,
    onClose,
    onSave,
    mandatoryColumns,
    additionalColumns,
    register,
    setValue,
    watch,
    errors,
    dynamicOptions,
    isSaving,
    isEditing,
}) => {
    const { t } = useTranslation()

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditing
                    ? t('config.source.editTitle', 'Edit Source')
                    : t('config.source.addTitle', 'Create New Source')
            }
            subtitle={
                isEditing
                    ? t(
                          'config.source.editSubtitle',
                          'Update source configuration parameters'
                      )
                    : t(
                          'config.source.addSubtitle',
                          'Define source with all configuration parameters'
                      )
            }
            size="xl"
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
                        onClick={onSave}
                        icon={<Save />}
                        disabled={isSaving}
                    >
                        {isSaving
                            ? isEditing
                                ? t('common.updating', 'Updating...')
                                : t('common.saving', 'Saving...')
                            : isEditing
                              ? t('common.update', 'Update')
                              : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            {/* Basic Information */}
            <div>
                <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider mb-3">
                    <Layers className="w-4 h-4" />{' '}
                    {t('config.source.basicInformation', 'Basic Information')}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {mandatoryColumns.map((col) =>
                        renderField(
                            col,
                            dynamicOptions,
                            register,
                            setValue,
                            watch,
                            errors,
                            t
                        )
                    )}
                </div>

                {/* Status toggle */}
                <div className="mt-3">
                    <label className="text-xs font-semibold text-slate-600 mb-1.5 block">
                        {t('common.status', 'Status')}
                    </label>
                    <div className="flex gap-2">
                        {(['active', 'inactive'] as const).map((s) => {
                            const currentStatus = watch('_status') || 'active'
                            const isSelected = currentStatus === s
                            return (
                                <Button
                                    key={s}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setValue('_status', s)}
                                    className={clsx(
                                        'flex-1 rounded-lg! border-[1.5px] text-xs font-semibold capitalize max-w-72!',
                                        isSelected &&
                                            s === 'active' &&
                                            'border-emerald-500! bg-emerald-50! text-emerald-600! dark:bg-emerald-950/20! dark:border-emerald-600!',
                                        isSelected &&
                                            s === 'inactive' &&
                                            'border-red-400! bg-red-50! text-red-500! dark:bg-red-950/20! dark:border-red-600!',
                                        !isSelected &&
                                            'border-slate-200! bg-white! text-slate-400! dark:border-slate-600! dark:bg-slate-800!'
                                    )}
                                >
                                    <span
                                        className={clsx(
                                            'inline-block w-1.5 h-1.5 rounded-full mr-1.5',
                                            isSelected
                                                ? s === 'active'
                                                    ? 'bg-emerald-500'
                                                    : 'bg-red-500'
                                                : 'bg-slate-300'
                                        )}
                                    />
                                    {s}
                                </Button>
                            )
                        })}
                    </div>
                </div>
            </div>

            {/* Additional Parameters */}
            {additionalColumns.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-2 text-xs font-bold text-violet-600 uppercase tracking-wider mb-3">
                        <Key className="w-4 h-4" />{' '}
                        {t(
                            'config.source.additionalParameters',
                            'Additional Parameters'
                        )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {additionalColumns.map((col) =>
                            renderField(
                                col,
                                dynamicOptions,
                                register,
                                setValue,
                                watch,
                                errors,
                                t
                            )
                        )}
                    </div>
                </div>
            )}
        </Modal>
    )
}
