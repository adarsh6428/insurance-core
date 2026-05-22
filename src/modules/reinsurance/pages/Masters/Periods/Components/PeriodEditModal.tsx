import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { FormSection, Input, Select } from '@/components/ui/form-inputs'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { useLanguage } from '@/context/LanguageContext'
import { useCountryOptions } from '@/hooks/queries/useCountryOptions'
import type { Period } from '@/types/reinsurance'
import { Calendar, Save } from 'lucide-react'
import { CompactDatePicker } from '../../../shared'
import {
    PERIOD_TYPE_OPTIONS,
    type PeriodFormData,
    type PeriodTypeCode,
} from '../types'
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { logger } from '@/utils/logger'

interface PeriodEditModalProps {
    isOpen: boolean
    editingPeriod: Period | null
    formData: PeriodFormData
    formErrors: Record<string, string>
    isSaving: boolean
    onClose: () => void
    onSave: () => void
    onUpdateField: <K extends keyof PeriodFormData>(
        field: K,
        value: PeriodFormData[K]
    ) => void
}

interface ParentPeriodOption {
    value: string
    label: string
}

export const PeriodEditModal = ({
    isOpen,
    editingPeriod,
    formData,
    formErrors,
    isSaving,
    onClose,
    onSave,
    onUpdateField,
}: PeriodEditModalProps) => {
    const { t } = useLanguage()
    const isEditMode = !!editingPeriod
    const { dropdownOptions: countryOptions, isLoading: isLoadingCountries } =
        useCountryOptions()
    const [parentPeriodOptions, setParentPeriodOptions] = useState<
        ParentPeriodOption[]
    >([])
    const [isLoadingParents, setIsLoadingParents] = useState(false)

    const showParentPeriod = formData.periodTypeCode === 'accountingperiod'

    useEffect(() => {
        if (showParentPeriod) {
            loadParentPeriods()
        } else {
            setParentPeriodOptions([])
            onUpdateField('parentPeriodId', null)
        }
    }, [formData.periodTypeCode])

    const loadParentPeriods = async () => {
        setIsLoadingParents(true)
        try {
            const { companycode } = getSelectedConfig()
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_PERIOD_MASTER,
                {
                    periodtypecode: 'accountingyear',
                    isactive: true,
                    companycode,
                }
            )
            if (response.data?.statusCode === 200 && response.data?.response) {
                const options = response.data.response.map(
                    (p: {
                        periodid: string
                        periodcode: string
                        periodname: string
                    }) => ({
                        value: p.periodid,
                        label: `${p.periodcode} - ${p.periodname}`,
                    })
                )
                setParentPeriodOptions(options)
            }
        } catch (error) {
            logger.error('Failed to load parent periods:', error)
        } finally {
            setIsLoadingParents(false)
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t('reinsurance.pages.periods.editPeriod', 'Edit Period')
                    : t('reinsurance.pages.periods.addPeriod', 'Add Period')
            }
            icon={<Calendar className="w-5 h-5" />}
            size="lg"
            closeOnBackdropClick={false}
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
            <div className="space-y-4">
                {/* Period Details */}
                <FormSection
                    step={1}
                    icon={<Calendar />}
                    title={t(
                        'reinsurance.pages.periods.periodDetails',
                        'Period Details'
                    )}
                    subtitle="Period type and identification"
                    theme="blue"
                    compact
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.pages.periods.periodType',
                                    'Period Type'
                                )}{' '}
                                <span className="text-red-500">*</span>
                            </label>
                            <Select
                                value={formData.periodTypeCode}
                                onChange={(
                                    value: SelectValue | SelectValue[]
                                ) =>
                                    onUpdateField(
                                        'periodTypeCode',
                                        value as PeriodTypeCode
                                    )
                                }
                                options={PERIOD_TYPE_OPTIONS}
                                error={formErrors.periodTypeCode}
                                size="sm"
                                disabled={isEditMode}
                            />
                        </div>

                        <Input
                            label={t(
                                'reinsurance.pages.periods.periodCode',
                                'Period Code'
                            )}
                            value={formData.periodCode}
                            onChange={(e) =>
                                onUpdateField(
                                    'periodCode',
                                    e.target.value.toUpperCase()
                                )
                            }
                            placeholder="e.g., AY2024-25"
                            required
                            error={formErrors.periodCode}
                            size="sm"
                            disabled={isEditMode}
                        />

                        <div className="sm:col-span-2">
                            <Input
                                label={t(
                                    'reinsurance.pages.periods.periodName',
                                    'Period Name'
                                )}
                                value={formData.periodName}
                                onChange={(e) =>
                                    onUpdateField('periodName', e.target.value)
                                }
                                placeholder="e.g., Accounting Year 2024-25"
                                required
                                error={formErrors.periodName}
                                size="sm"
                            />
                        </div>
                    </div>
                </FormSection>

                {/* Dates */}
                <FormSection
                    step={2}
                    icon={<Calendar />}
                    title={t(
                        'reinsurance.pages.periods.dateRange',
                        'Date Range'
                    )}
                    subtitle="Period start and end dates"
                    theme="emerald"
                    compact
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <CompactDatePicker
                            label={t(
                                'reinsurance.pages.periods.startDate',
                                'Start Date'
                            )}
                            value={formData.startDate}
                            onChange={(value) =>
                                onUpdateField('startDate', value)
                            }
                            required
                            error={formErrors.startDate}
                        />
                        <CompactDatePicker
                            label={t(
                                'reinsurance.pages.periods.endDate',
                                'End Date'
                            )}
                            value={formData.endDate}
                            onChange={(value) =>
                                onUpdateField('endDate', value)
                            }
                            required
                            error={formErrors.endDate}
                        />

                        {showParentPeriod && (
                            <div className="sm:col-span-2">
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {t(
                                        'reinsurance.pages.periods.parentPeriod',
                                        'Parent Period (Accounting Year)'
                                    )}
                                </label>
                                <Select
                                    value={formData.parentPeriodId || ''}
                                    onChange={(
                                        value: SelectValue | SelectValue[]
                                    ) =>
                                        onUpdateField(
                                            'parentPeriodId',
                                            (value as string) || null
                                        )
                                    }
                                    options={[
                                        {
                                            value: '',
                                            label: 'Select Parent Period...',
                                        },
                                        ...parentPeriodOptions,
                                    ]}
                                    error={formErrors.parentPeriodId}
                                    size="sm"
                                    disabled={isLoadingParents}
                                />
                            </div>
                        )}
                    </div>
                </FormSection>

                {/* Country */}
                <FormSection
                    step={3}
                    icon={<Calendar />}
                    title={t(
                        'reinsurance.pages.periods.regionSettings',
                        'Region'
                    )}
                    subtitle="Country applicability"
                    theme="violet"
                    compact
                >
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('reinsurance.pages.periods.country', 'Country')}{' '}
                            <span className="text-red-500">*</span>
                        </label>
                        <Select
                            value={formData.countryCode || ''}
                            onChange={(value: SelectValue | SelectValue[]) =>
                                onUpdateField('countryCode', value as string)
                            }
                            options={countryOptions}
                            error={formErrors.countryCode}
                            disabled={isLoadingCountries}
                            searchable
                        />
                    </div>
                </FormSection>
            </div>
        </Modal>
    )
}
