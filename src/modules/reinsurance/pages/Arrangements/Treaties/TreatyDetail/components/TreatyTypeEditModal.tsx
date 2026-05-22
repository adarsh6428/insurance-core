/**
 * TreatyTypeEditModal - Modal for creating/editing Treaty Type Master
 * Migrated to React Hook Form + Zod (Phase 4A)
 */
import { Button, Modal } from '@/components/ui'
import {
    RHFCheckbox,
    RHFDateInput,
    RHFNumberInput,
    RHFSelect,
    RHFTextInput,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { CURRENCY_OPTIONS } from '@/constants/currency'
import {
    BUSINESS_TYPE_OPTIONS,
    REINSURANCE_METHOD_OPTIONS,
    REINSURANCE_TYPE_OPTIONS,
} from '@/constants/reinsurance/types'
import { useTranslation } from '@/context/LanguageContext'
import type { TreatyTypeMaster } from '@/types/reinsurance/masters.types'
import { zodResolver } from '@hookform/resolvers/zod'
import { clsx } from 'clsx'
import { FileText, Save } from 'lucide-react'
import { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { treatyFormSchema } from '../../schemas/treaty.schema'
import { type TreatyTypeFormData } from '../../types'

interface TreatyTypeEditModalProps {
    isOpen: boolean
    treaty: TreatyTypeMaster | null
    initialFormData: TreatyTypeFormData
    isSaving: boolean
    onClose: () => void
    onSave: (data: TreatyTypeFormData) => void
}

export function TreatyTypeEditModal({
    isOpen,
    treaty,
    initialFormData,
    isSaving,
    onClose,
    onSave,
}: TreatyTypeEditModalProps) {
    const { t } = useTranslation()
    const isEditMode = !!treaty

    const form = useForm<TreatyTypeFormData>({
        resolver: zodResolver(treatyFormSchema),
        defaultValues: initialFormData,
        mode: 'onSubmit',
    })

    const { watch, setValue, handleSubmit } = form

    // Reset form when modal opens with new data
    useEffect(() => {
        if (isOpen) {
            form.reset(initialFormData)
        }
    }, [isOpen, initialFormData, form])

    const category = watch('treatycategory')
    const fromEffectiveDate = watch('fromeffectivedate')

    const businessTypeOptions = BUSINESS_TYPE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t(`reinsurance.businessTypes.${opt.value}`, opt.label),
    }))

    const reinsuranceTypeOptions = REINSURANCE_TYPE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t(`reinsurance.reinsuranceTypes.${opt.value}`, opt.label),
    }))

    const reinsuranceMethodOptions = REINSURANCE_METHOD_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t(`reinsurance.reinsuranceMethods.${opt.value}`, opt.label),
    }))

    const currencyOptions = CURRENCY_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
    }))

    const toEffectiveMinDate = fromEffectiveDate
        ? (() => {
              const nextDay = new Date(fromEffectiveDate)
              nextDay.setDate(nextDay.getDate() + 1)
              return nextDay
          })()
        : undefined

    const onSubmit = handleSubmit((data) => {
        onSave(data)
    })

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'reinsurance.pages.treaties.editTreaty',
                          'Edit Treaty Type'
                      )
                    : t('reinsurance.pages.treaties.addNew', 'New Treaty Type')
            }
            icon={<FileText className="w-5 h-5" />}
            size="xl"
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
                        onClick={onSubmit}
                        loading={isSaving}
                        icon={<Save />}
                    >
                        {isEditMode
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    {/* Category Selection (Only in Add Mode) */}
                    {!isEditMode && (
                        <div className="grid grid-cols-2 gap-4 p-1 bg-gray-100 dark:bg-slate-800 rounded-lg mb-4">
                            {(['proportional', 'nonproportional'] as const).map(
                                (cat) => (
                                    <button
                                        key={cat}
                                        onClick={() => {
                                            setValue('treatycategory', cat)
                                            setValue('treatytypecode', '')
                                        }}
                                        className={clsx(
                                            'py-2 px-4 text-sm font-medium rounded-md transition-all',
                                            category === cat
                                                ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-xs'
                                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                        )}
                                    >
                                        {cat === 'proportional'
                                            ? t(
                                                  'reinsurance.pages.treaties.proportional',
                                                  'Proportional'
                                              )
                                            : t(
                                                  'reinsurance.pages.treaties.nonProportional',
                                                  'Non-Proportional'
                                              )}
                                    </button>
                                )
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Code */}
                        <RHFTextInput
                            name="treatytypecode"
                            label={t(
                                'reinsurance.pages.treaties.treatyCode',
                                'Treaty Code'
                            )}
                            disabled={isEditMode}
                            required
                            placeholder="e.g., QS001"
                        />

                        {/* Name */}
                        <RHFTextInput
                            name="treatyname"
                            label={t(
                                'reinsurance.pages.treaties.treatyName',
                                'Treaty Name'
                            )}
                            required
                            placeholder="Enter treaty name"
                        />

                        {/* Business Type */}
                        <RHFSelect
                            name="businesstype"
                            label={t(
                                'reinsurance.pages.treaties.businessType',
                                'Business Type'
                            )}
                            options={businessTypeOptions}
                            placeholder={t('common.select', 'Select...')}
                            required
                        />

                        {/* Reinsurance Type */}
                        <RHFSelect
                            name="reinsurancetype"
                            label={t(
                                'reinsurance.pages.treaties.reinsuranceType',
                                'Reinsurance Type'
                            )}
                            options={reinsuranceTypeOptions}
                            placeholder={t('common.select', 'Select...')}
                            required
                        />

                        {/* Accounting Basis */}
                        <RHFSelect
                            name="accountingbasis"
                            label={t(
                                'reinsurance.pages.treaties.accountingBasis',
                                'Accounting Basis'
                            )}
                            options={reinsuranceMethodOptions}
                            placeholder={t('common.select', 'Select...')}
                            required
                        />

                        {/* Currency */}
                        <RHFSelect
                            name="currencycode"
                            label={t(
                                'reinsurance.pages.treaties.currency',
                                'Currency'
                            )}
                            options={currencyOptions}
                            placeholder={t('common.select', 'Select...')}
                            searchable
                            required
                        />

                        {/* From Effective Date */}
                        <RHFDateInput
                            name="fromeffectivedate"
                            label={
                                t(
                                    'reinsurance.pages.treaties.fromEffectiveDate',
                                    'From Effective Date'
                                ) + ' *'
                            }
                            storeAsString
                        />

                        {/* To Effective Date */}
                        <RHFDateInput
                            name="toeffectivedate"
                            label={
                                t(
                                    'reinsurance.pages.treaties.toEffectiveDate',
                                    'To Effective Date'
                                ) + ' *'
                            }
                            storeAsString
                            minDate={toEffectiveMinDate}
                        />

                        {/* Renewal Date */}
                        <RHFDateInput
                            name="renewaldate"
                            label={
                                t(
                                    'reinsurance.pages.treaties.renewalDate',
                                    'Renewal Date'
                                ) + ' *'
                            }
                            storeAsString
                        />

                        {/* Sort Order */}
                        <RHFNumberInput
                            name="sortorder"
                            label={t(
                                'reinsurance.pages.treaties.sortOrder',
                                'Sort Order'
                            )}
                            min={1}
                            placeholder="1"
                            integer
                        />

                        {/* Description */}
                        <div className="sm:col-span-2">
                            <RHFTextarea
                                name="description"
                                label={t('common.description', 'Description')}
                                rows={2}
                                placeholder="Add description..."
                            />
                        </div>

                        {/* Status */}
                        <div className="sm:col-span-2 pt-2">
                            <RHFCheckbox
                                name="isactive"
                                label={t('common.active', 'Active')}
                            />
                        </div>
                    </div>
                </div>
            </FormProvider>
        </Modal>
    )
}
