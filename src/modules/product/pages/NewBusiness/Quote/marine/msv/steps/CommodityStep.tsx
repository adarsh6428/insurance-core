/**
 * CommodityStep - Commodity details management
 * Maps to: Commodity Details section with add/edit table
 */
import React, { useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Package, Plus, Edit2, Trash2 } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicFieldGroup,
    ConfigLoadingSpinner,
} from '../../../../Shared/components'
import { useStepFieldHandler } from '../../../../Shared/hooks'
import { MARINE_SECTIONS } from '../../../../Shared/constants/sectionNames'
import { Button, IconButton } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { formatCurrency } from '@/constants/currency'
import type { MsvFormData, CommodityItem } from '../../types'

interface CommodityStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

// Empty commodity template
const emptyCommodity: Omit<CommodityItem, 'id'> = {
    broadCategory: '',
    commodityType: '',
    description: '',
    packingNature: '',
    packingDetails: '',
    sumInsured: '',
}

export const CommodityStep: React.FC<CommodityStepProps> = ({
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

    // Load master keywords
    const { getOptions } = useMasterKeywordOptions([
        'COMMODITYCATEGORY',
        'PACKINGNATURE',
    ])
    const categoryOptions = getOptions('COMMODITYCATEGORY')
    const packingOptions = getOptions('PACKINGNATURE')

    const [showModal, setShowModal] = useState(false)
    const [editingCommodity, setEditingCommodity] =
        useState<CommodityItem | null>(null)
    const [currentCommodity, setCurrentCommodity] =
        useState<Omit<CommodityItem, 'id'>>(emptyCommodity)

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
    const commodityFields = getSectionFields(MARINE_SECTIONS.COMMODITY_DETAILS)
    const sumInsuredFields = getSectionFields(MARINE_SECTIONS.SUM_INSURED)

    const handleAddCommodity = () => {
        setEditingCommodity(null)
        setCurrentCommodity(emptyCommodity)
        setShowModal(true)
    }

    const handleEditCommodity = (commodity: CommodityItem) => {
        setEditingCommodity(commodity)
        setCurrentCommodity({ ...commodity })
        setShowModal(true)
    }

    const handleDeleteCommodity = (id: string) => {
        updateFormData({
            commodities: formData.commodities.filter((c) => c.id !== id),
        })
    }

    const handleSaveCommodity = () => {
        if (editingCommodity) {
            // Update existing
            updateFormData({
                commodities: formData.commodities.map((c) =>
                    c.id === editingCommodity.id
                        ? { ...currentCommodity, id: c.id }
                        : c
                ),
            })
        } else {
            // Add new
            const newCommodity: CommodityItem = {
                ...currentCommodity,
                id: `commodity_${Date.now()}`,
            }
            updateFormData({
                commodities: [...formData.commodities, newCommodity],
            })
        }
        setShowModal(false)
        setCurrentCommodity(emptyCommodity)
    }

    // Calculate totals
    const totalCommoditySI = formData.commodities.reduce(
        (sum, c) => sum + (parseFloat(c.sumInsured) || 0),
        0
    )

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('marine.commodityDetails', 'Commodity Details')}
                subtitle={t(
                    'marine.commodityDetailsDesc',
                    'Add cargo items to be insured'
                )}
            />

            {/* Sum Insured Type */}
            <Section
                title={t(
                    'marine.sumInsuredConfig',
                    'Sum Insured Configuration'
                )}
                icon={<Package className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.sumInsuredType', 'Type of Sum Insured')}
                        </label>
                        <Select
                            value={formData.sumInsuredType}
                            onChange={(value) =>
                                updateFormData({
                                    sumInsuredType: value as
                                        | 'INDIVIDUAL'
                                        | 'COMBINED',
                                })
                            }
                            options={[
                                {
                                    value: 'INDIVIDUAL',
                                    label: t('common.individual', 'Individual'),
                                },
                                {
                                    value: 'COMBINED',
                                    label: t('marine.combined', 'Combined'),
                                },
                            ]}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>

                    {formData.sumInsuredType === 'COMBINED' && (
                        <>
                            <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                    {t(
                                        'marine.commoditySumInsured',
                                        'Commodity Sum Insured (INR)'
                                    )}
                                </label>
                                <input
                                    type="number"
                                    value={formData.commoditySumInsured}
                                    onChange={(e) =>
                                        updateFormData({
                                            commoditySumInsured: e.target.value,
                                        })
                                    }
                                    disabled={readOnly}
                                    placeholder="0"
                                    className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                    {t(
                                        'marine.incidentalSumInsured',
                                        'Incidental Sum Insured'
                                    )}
                                </label>
                                <input
                                    type="number"
                                    value={formData.incidentalSumInsured}
                                    onChange={(e) =>
                                        updateFormData({
                                            incidentalSumInsured:
                                                e.target.value,
                                        })
                                    }
                                    disabled={readOnly}
                                    placeholder="0"
                                    className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                                />
                            </div>
                        </>
                    )}
                </div>

                {/* Dynamic sum insured fields from ProductConfig */}
                {sumInsuredFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={sumInsuredFields}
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

            {/* Commodities Table */}
            <Section
                title={t('marine.commodities', 'Commodities')}
                icon={<Package className="w-5 h-5" />}
            >
                {/* Add Commodity Button */}
                {!readOnly && formData.commodities.length > 0 && (
                    <div className="flex justify-end mb-4">
                        <Button
                            size="sm"
                            onClick={handleAddCommodity}
                            className="flex items-center gap-2"
                        >
                            <Plus className="w-4 h-4" />
                            {t('marine.addCommodity', 'Add Commodity')}
                        </Button>
                    </div>
                )}
                {formData.commodities.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                        <p className="text-slate-500 dark:text-slate-400">
                            {t(
                                'marine.noCommodities',
                                'No commodities added yet'
                            )}
                        </p>
                        {!readOnly && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleAddCommodity}
                                className="mt-4"
                            >
                                <Plus className="w-4 h-4 mr-2" />
                                {t('marine.addCommodity', 'Add Commodity')}
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-700">
                                    <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">
                                        {t('marine.commodity', 'Commodity')}
                                    </th>
                                    <th className="text-left py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">
                                        {t('marine.packing', 'Packing')}
                                    </th>
                                    <th className="text-right py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">
                                        {t('marine.sumInsured', 'Sum Insured')}
                                    </th>
                                    {!readOnly && (
                                        <th className="text-center py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">
                                            {t('common.actions', 'Actions')}
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {formData.commodities.map((commodity) => (
                                    <tr
                                        key={commodity.id}
                                        className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                    >
                                        <td className="py-3 px-4">
                                            <div className="font-medium text-slate-900 dark:text-slate-100">
                                                {commodity.broadCategory}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                                {commodity.commodityType}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                                            {commodity.packingNature}
                                        </td>
                                        <td className="py-3 px-4 text-right font-medium text-slate-900 dark:text-slate-100">
                                            {formatCurrency(
                                                parseFloat(
                                                    commodity.sumInsured
                                                ) || 0
                                            )}
                                        </td>
                                        {!readOnly && (
                                            <td className="py-3 px-4 text-center">
                                                <IconButton
                                                    icon={<Edit2 />}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleEditCommodity(
                                                            commodity
                                                        )
                                                    }
                                                    className="text-primary-600! dark:text-primary-400! hover:bg-primary-50! dark:hover:bg-slate-700!"
                                                />
                                                <IconButton
                                                    icon={<Trash2 />}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleDeleteCommodity(
                                                            commodity.id
                                                        )
                                                    }
                                                    className="text-rose-600! dark:text-rose-400! hover:bg-rose-50! dark:hover:bg-rose-900/20!"
                                                />
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="bg-primary-50 dark:bg-slate-700">
                                    <td
                                        colSpan={2}
                                        className="py-3 px-4 font-semibold text-primary-700 dark:text-primary-300"
                                    >
                                        {t(
                                            'marine.totalCommoditySI',
                                            'Total Commodity Sum Insured'
                                        )}
                                    </td>
                                    <td className="py-3 px-4 text-right font-bold text-primary-800 dark:text-primary-200">
                                        {formatCurrency(totalCommoditySI)}
                                    </td>
                                    {!readOnly && <td></td>}
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}

                {/* Dynamic commodity fields from ProductConfig */}
                {commodityFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={commodityFields}
                            values={values}
                            onChange={handleFieldChange}
                            getOptions={getKeywordOptions}
                            checkVisibility={checkFieldVisibility}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            columns={3}
                        />
                    </div>
                )}
            </Section>

            {/* Add/Edit Commodity Modal */}
            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={
                    editingCommodity
                        ? t('marine.editCommodity', 'Edit Commodity')
                        : t('marine.addCommodity', 'Add Commodity')
                }
                size="lg"
            >
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('marine.broadCategory', 'Broad Category')}
                                <span className="text-rose-500 ml-0.5">*</span>
                            </label>
                            <Select
                                value={currentCommodity.broadCategory}
                                onChange={(value) =>
                                    setCurrentCommodity({
                                        ...currentCommodity,
                                        broadCategory: value as string,
                                    })
                                }
                                options={categoryOptions}
                                placeholder={t('common.select', 'Select...')}
                                size="md"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('marine.commodityType', 'Commodity Type')}
                                <span className="text-rose-500 ml-0.5">*</span>
                            </label>
                            <input
                                type="text"
                                value={currentCommodity.commodityType}
                                onChange={(e) =>
                                    setCurrentCommodity({
                                        ...currentCommodity,
                                        commodityType: e.target.value,
                                    })
                                }
                                placeholder={t(
                                    'marine.enterCommodityType',
                                    'Enter commodity type'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 text-sm"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.description', 'Description')}
                        </label>
                        <textarea
                            value={currentCommodity.description}
                            onChange={(e) =>
                                setCurrentCommodity({
                                    ...currentCommodity,
                                    description: e.target.value,
                                })
                            }
                            rows={2}
                            placeholder={t(
                                'marine.enterDescription',
                                'Enter commodity description'
                            )}
                            className="w-full px-4 py-3 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 text-sm resize-none"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('marine.packingNature', 'Nature of Packing')}
                                <span className="text-rose-500 ml-0.5">*</span>
                            </label>
                            <Select
                                value={currentCommodity.packingNature}
                                onChange={(value) =>
                                    setCurrentCommodity({
                                        ...currentCommodity,
                                        packingNature: value as string,
                                    })
                                }
                                options={packingOptions}
                                placeholder={t('common.select', 'Select...')}
                                size="md"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('marine.packingDetails', 'Packing Details')}
                            </label>
                            <input
                                type="text"
                                value={currentCommodity.packingDetails || ''}
                                onChange={(e) =>
                                    setCurrentCommodity({
                                        ...currentCommodity,
                                        packingDetails: e.target.value,
                                    })
                                }
                                placeholder={t(
                                    'marine.enterPackingDetails',
                                    'Enter packing details'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 text-sm"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.sumInsured', 'Sum Insured (INR)')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <input
                            type="number"
                            value={currentCommodity.sumInsured}
                            onChange={(e) =>
                                setCurrentCommodity({
                                    ...currentCommodity,
                                    sumInsured: e.target.value,
                                })
                            }
                            placeholder="0"
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 text-sm"
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            variant="outline"
                            onClick={() => setShowModal(false)}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            onClick={handleSaveCommodity}
                            disabled={
                                !currentCommodity.broadCategory ||
                                !currentCommodity.commodityType ||
                                !currentCommodity.packingNature ||
                                !currentCommodity.sumInsured
                            }
                        >
                            {editingCommodity
                                ? t('common.save', 'Save')
                                : t('common.add', 'Add')}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    )
}

export default CommodityStep
