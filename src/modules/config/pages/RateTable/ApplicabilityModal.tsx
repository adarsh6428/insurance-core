import { useEffect } from 'react'
import { useForm, Controller, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { SearchableSelect } from '@/components/ui/form-inputs/SearchableSelect'
import { Settings2, Copy, Calendar, Loader2 } from 'lucide-react'
import { RHFDateInput } from '@/components/ui/form-inputs/rhf'
import {
    applicabilityModalSchema,
    type ApplicabilityModalFormData,
} from '../../schemas/applicabilityModal.schema'
import type { ApplicabilityModalProps } from '../../types/RateTable/ApplicabilityModal.types'

const EMPTY_FORM: ApplicabilityModalFormData = {
    fromEffectiveDate: '',
    toEffectiveDate: '',
    fromVersionId: '',
    toVersionId: '',
}

export default function ApplicabilityModal({
    isOpen,
    onClose,
    onSave,
    mode,
    rateTable,
    isSaving = false,
    versionOptions = [],
}: ApplicabilityModalProps) {
    const { t } = useTranslation()

    const form = useForm<ApplicabilityModalFormData>({
        resolver: zodResolver(applicabilityModalSchema),
        defaultValues: EMPTY_FORM,
    })

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = form

    const isEditMode = mode === 'editApplicability'

    // Reset form when modal opens or rate table changes
    useEffect(() => {
        if (isOpen && rateTable) {
            reset({
                fromEffectiveDate:
                    rateTable.fromeffectivedate?.split('T')[0] || '',
                toEffectiveDate: rateTable.toeffectivedate?.split('T')[0] || '',
                fromVersionId: '',
                toVersionId: '',
            })
        } else if (!isOpen) {
            reset(EMPTY_FORM)
        }
    }, [isOpen, rateTable, reset])

    const onValid = (data: ApplicabilityModalFormData) => onSave(data)

    const headerTitle = isEditMode
        ? t('config.rateTables.editApplicability', 'Edit Applicability')
        : t('config.rateTables.copyWithNewDate', 'Copy with New Effective Date')

    const headerSubtitle = isEditMode
        ? t(
              'config.rateTables.editApplicabilitySubtitle',
              'Update date range and version mapping'
          )
        : t(
              'config.rateTables.copyWithNewDateSubtitle',
              'Create a copy with a new effective date range'
          )

    const HeaderIcon = isEditMode ? Settings2 : Copy

    return (
        <FormProvider {...form}>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                size="md"
                stickyFooter
                closable={!isSaving}
                gradientHeader={{
                    icon: <HeaderIcon className="w-5 h-5" />,
                    title: headerTitle,
                    subtitle: headerSubtitle,
                    gradient: 'from-primary-500 to-primary-600',
                }}
                footer={
                    <div className="flex items-center justify-between">
                        {rateTable && (
                            <div className="flex items-center gap-1.5 truncate max-w-[220px]">
                                <span className="shrink-0 w-5 h-5 rounded-md bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                                    <span className="text-[10px] font-bold text-primary-600 dark:text-primary-400">
                                        RT
                                    </span>
                                </span>
                                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                                    {rateTable.ratetablename}
                                </span>
                            </div>
                        )}
                        <div className="flex items-center gap-2 ml-auto">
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
                                onClick={handleSubmit(onValid)}
                                disabled={isSaving}
                                icon={
                                    isSaving ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : undefined
                                }
                            >
                                {isSaving
                                    ? t('common.saving', 'Saving...')
                                    : t('common.saveChanges', 'Save Changes')}
                            </Button>
                        </div>
                    </div>
                }
            >
                <div className="space-y-5">
                    {/* Date Fields Section */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 p-4">
                        <div className="flex items-center gap-2 mb-4">
                            <Calendar className="w-4 h-4 text-primary-500" />
                            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {t(
                                    'config.rateTables.applicability.dateRange',
                                    'Date Range'
                                )}
                            </h4>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <RHFDateInput
                                name="fromEffectiveDate"
                                label={t(
                                    'config.rateTables.applicability.fromDate',
                                    'Applicable From'
                                )}
                                required
                                storeAsString
                                disabled={isSaving}
                            />
                            <RHFDateInput
                                name="toEffectiveDate"
                                label={t(
                                    'config.rateTables.applicability.toDate',
                                    'Applicable To'
                                )}
                                storeAsString
                                disabled={isSaving}
                                helperText={t(
                                    'config.rateTables.applicability.toDateHint',
                                    'Leave empty for ongoing'
                                )}
                            />
                        </div>
                    </div>

                    {/* Version Fields Section */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 p-4">
                        <div className="flex items-center gap-2 mb-4">
                            <span className="w-4 h-4 rounded bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-[10px] font-bold text-primary-600 dark:text-primary-400">
                                V
                            </span>
                            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {t(
                                    'config.rateTables.applicability.versionMapping',
                                    'Version Mapping'
                                )}
                            </h4>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <Controller
                                control={control}
                                name="fromVersionId"
                                render={({ field }) => (
                                    <SearchableSelect
                                        label={t(
                                            'config.rateTables.applicability.fromVersion',
                                            'From Version Id'
                                        )}
                                        value={field.value}
                                        onChange={field.onChange}
                                        options={versionOptions}
                                        placeholder={t(
                                            'common.select',
                                            'Select...'
                                        )}
                                        size="sm"
                                        disabled={isSaving}
                                        error={errors.fromVersionId?.message}
                                    />
                                )}
                            />
                            <Controller
                                control={control}
                                name="toVersionId"
                                render={({ field }) => (
                                    <SearchableSelect
                                        label={t(
                                            'config.rateTables.applicability.toVersion',
                                            'To Version Id'
                                        )}
                                        value={field.value}
                                        onChange={field.onChange}
                                        options={versionOptions}
                                        placeholder={t(
                                            'common.select',
                                            'Select...'
                                        )}
                                        size="sm"
                                        disabled={isSaving}
                                        error={errors.toVersionId?.message}
                                    />
                                )}
                            />
                        </div>
                    </div>
                </div>
            </Modal>
        </FormProvider>
    )
}
