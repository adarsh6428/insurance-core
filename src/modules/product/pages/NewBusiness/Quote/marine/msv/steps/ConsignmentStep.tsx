/**
 * ConsignmentStep - Consignment shipping details
 * Maps to: Consignment Details section
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Package, FileText, Truck } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicFieldGroup,
    ConfigLoadingSpinner,
} from '../../../../Shared/components'
import { useStepFieldHandler } from '../../../../Shared/hooks'
import { MARINE_SECTIONS } from '../../../../Shared/constants/sectionNames'
import type { MsvFormData } from '../../types'
import { Select } from '@/components/ui'

interface ConsignmentStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const ConsignmentStep: React.FC<ConsignmentStepProps> = ({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const {
        config,
        getSectionFields,
        getKeywordOptions,
        checkFieldVisibility,
    } = useProductConfig()

    // Resolve from FormProvider context when props not provided
    const formContext = useFormContext()
    const formData = (propsFormData ?? formContext?.getValues()) as MsvFormData
    const updateFormData =
        propsUpdateFormData ??
        ((updates: Partial<MsvFormData>) => {
            if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Get dynamic fields from ProductConfig
    const consignmentFields = getSectionFields(
        MARINE_SECTIONS.CONSIGNMENT_DETAILS
    )
    const shippingFields = getSectionFields(MARINE_SECTIONS.SHIPPING_DOCUMENTS)
    const partyFields = getSectionFields(MARINE_SECTIONS.CONSIGNOR_CONSIGNEE)

    // Update consignment field
    const updateConsignment = (field: string, value: string) => {
        updateFormData({
            consignment: { ...formData.consignment, [field]: value },
        })
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('marine.consignmentDetails', 'Consignment Details')}
                subtitle={t(
                    'marine.consignmentDetailsDesc',
                    'Shipping and cargo information'
                )}
            />

            {/* Shipping Documents */}
            <Section
                title={t('marine.shippingDocuments', 'Shipping Documents')}
                icon={<FileText className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.blAwbNumber', 'BL/AWB/LR/RR/CN Number')}
                        </label>
                        <input
                            type="text"
                            value={formData.consignment.blAwbNumber || ''}
                            onChange={(e) =>
                                updateConsignment('blAwbNumber', e.target.value)
                            }
                            disabled={readOnly}
                            placeholder={t(
                                'marine.enterNumber',
                                'Enter number'
                            )}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.blAwbDate', 'BL/AWB/LR/RR/CN Date')}
                        </label>
                        <input
                            type="date"
                            value={formData.consignment.blAwbDate || ''}
                            onChange={(e) =>
                                updateConsignment('blAwbDate', e.target.value)
                            }
                            disabled={readOnly}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.invoiceNumber', 'Invoice Number')}
                        </label>
                        <input
                            type="text"
                            value={formData.consignment.invoiceNumber || ''}
                            onChange={(e) =>
                                updateConsignment(
                                    'invoiceNumber',
                                    e.target.value
                                )
                            }
                            disabled={readOnly}
                            placeholder={t(
                                'marine.enterNumber',
                                'Enter number'
                            )}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.invoiceDate', 'Invoice Date')}
                        </label>
                        <input
                            type="date"
                            value={formData.consignment.invoiceDate || ''}
                            onChange={(e) =>
                                updateConsignment('invoiceDate', e.target.value)
                            }
                            disabled={readOnly}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                </div>

                {/* L/C Details */}
                <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                        {t('marine.lcData', 'L/C Data')}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('marine.lcNumber', 'L/C Number')}
                            </label>
                            <input
                                type="text"
                                value={formData.consignment.lcNumber || ''}
                                onChange={(e) =>
                                    updateConsignment(
                                        'lcNumber',
                                        e.target.value
                                    )
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'marine.enterLcNumber',
                                    'Enter L/C number'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('marine.lcDate', 'L/C Date')}
                            </label>
                            <input
                                type="date"
                                value={formData.consignment.lcDate || ''}
                                onChange={(e) =>
                                    updateConsignment('lcDate', e.target.value)
                                }
                                disabled={readOnly}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                    </div>
                </div>

                {/* Dynamic shipping fields from ProductConfig */}
                {shippingFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={shippingFields}
                            values={values}
                            onChange={handleFieldChange}
                            getOptions={getKeywordOptions}
                            checkVisibility={checkFieldVisibility}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            columns={4}
                        />
                    </div>
                )}
            </Section>

            {/* Consignor & Consignee */}
            <Section
                title={t('marine.parties', 'Consignor & Consignee')}
                icon={<Truck className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Consignor */}
                    <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800">
                        <h4 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mb-3">
                            {t('marine.consignor', 'Consignor (Shipper)')}
                        </h4>
                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                                    {t('common.name', 'Name')}
                                    <span className="text-rose-500 ml-0.5">
                                        *
                                    </span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.consignment.consignorName}
                                    onChange={(e) =>
                                        updateConsignment(
                                            'consignorName',
                                            e.target.value
                                        )
                                    }
                                    disabled={readOnly}
                                    placeholder={t(
                                        'marine.enterConsignorName',
                                        'Enter consignor name'
                                    )}
                                    className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-emerald-200 dark:border-emerald-700 focus:border-emerald-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                                    {t('common.address', 'Address')}
                                    <span className="text-rose-500 ml-0.5">
                                        *
                                    </span>
                                </label>
                                <textarea
                                    value={
                                        formData.consignment.consignorAddress
                                    }
                                    onChange={(e) =>
                                        updateConsignment(
                                            'consignorAddress',
                                            e.target.value
                                        )
                                    }
                                    disabled={readOnly}
                                    rows={2}
                                    placeholder={t(
                                        'marine.enterConsignorAddress',
                                        'Enter consignor address'
                                    )}
                                    className="w-full px-4 py-3 rounded-lg bg-white dark:bg-slate-800 border-2 border-emerald-200 dark:border-emerald-700 focus:border-emerald-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Consignee */}
                    <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800">
                        <h4 className="text-sm font-semibold text-blue-700 dark:text-blue-400 mb-3">
                            {t('marine.consignee', 'Consignee (Receiver)')}
                        </h4>
                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide">
                                    {t('common.name', 'Name')}
                                    <span className="text-rose-500 ml-0.5">
                                        *
                                    </span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.consignment.consigneeName}
                                    onChange={(e) =>
                                        updateConsignment(
                                            'consigneeName',
                                            e.target.value
                                        )
                                    }
                                    disabled={readOnly}
                                    placeholder={t(
                                        'marine.enterConsigneeName',
                                        'Enter consignee name'
                                    )}
                                    className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-blue-200 dark:border-blue-700 focus:border-blue-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide">
                                    {t('common.address', 'Address')}
                                    <span className="text-rose-500 ml-0.5">
                                        *
                                    </span>
                                </label>
                                <textarea
                                    value={
                                        formData.consignment.consigneeAddress
                                    }
                                    onChange={(e) =>
                                        updateConsignment(
                                            'consigneeAddress',
                                            e.target.value
                                        )
                                    }
                                    disabled={readOnly}
                                    rows={2}
                                    placeholder={t(
                                        'marine.enterConsigneeAddress',
                                        'Enter consignee address'
                                    )}
                                    className="w-full px-4 py-3 rounded-lg bg-white dark:bg-slate-800 border-2 border-blue-200 dark:border-blue-700 focus:border-blue-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 resize-none"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Dynamic party fields from ProductConfig */}
                {partyFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={partyFields}
                            values={values}
                            onChange={handleFieldChange}
                            getOptions={getKeywordOptions}
                            checkVisibility={checkFieldVisibility}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            columns={2}
                        />
                    </div>
                )}
            </Section>

            {/* Container & Load Details */}
            <Section
                title={t('marine.loadDetails', 'Load & Container Details')}
                icon={<Package className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.typeOfLoad', 'Type of Load')}
                        </label>
                        <Select
                            value={formData.consignment.typeOfLoad || ''}
                            onChange={(value) =>
                                updateConsignment('typeOfLoad', value as string)
                            }
                            options={[
                                {
                                    value: 'FCL',
                                    label: t(
                                        'marine.fcl',
                                        'FCL (Full Container Load)'
                                    ),
                                },
                                {
                                    value: 'LCL',
                                    label: t(
                                        'marine.lcl',
                                        'LCL (Less than Container Load)'
                                    ),
                                },
                                {
                                    value: 'BULK',
                                    label: t('marine.bulk', 'Bulk'),
                                },
                                {
                                    value: 'BREAK_BULK',
                                    label: t('marine.breakBulk', 'Break Bulk'),
                                },
                            ]}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.containerSize', 'Size of Container')}
                        </label>
                        <Select
                            value={formData.consignment.containerSize || ''}
                            onChange={(value) =>
                                updateConsignment(
                                    'containerSize',
                                    value as string
                                )
                            }
                            options={[
                                { value: '20FT', label: '20 ft' },
                                { value: '40FT', label: '40 ft' },
                                { value: '40FT_HC', label: '40 ft HC' },
                                { value: '45FT', label: '45 ft' },
                            ]}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.perBottomLimit', 'Per Bottom Limit')}
                        </label>
                        <input
                            type="number"
                            value={formData.consignment.perBottomLimit || ''}
                            onChange={(e) =>
                                updateConsignment(
                                    'perBottomLimit',
                                    e.target.value
                                )
                            }
                            disabled={readOnly}
                            placeholder="0"
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.limitPerLocation', 'Limit Per Location')}
                        </label>
                        <input
                            type="number"
                            value={formData.consignment.limitPerLocation || ''}
                            onChange={(e) =>
                                updateConsignment(
                                    'limitPerLocation',
                                    e.target.value
                                )
                            }
                            disabled={readOnly}
                            placeholder="0"
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                </div>

                {/* Dynamic consignment fields from ProductConfig */}
                {consignmentFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={consignmentFields}
                            values={values}
                            onChange={handleFieldChange}
                            getOptions={getKeywordOptions}
                            checkVisibility={checkFieldVisibility}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            columns={4}
                        />
                    </div>
                )}
            </Section>
        </div>
    )
}

export default ConsignmentStep
