/**
 * ProductMappingModal Component
 * Option 1: Direct product to RI Program mapping
 * User selects an RI Program and date range
 */
import { useQuery } from '@tanstack/react-query'
import { FolderKanban, Save, Info, Package } from 'lucide-react'
import { useState, useCallback, useEffect } from 'react'

import { Select } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/store/authStore'

import {
    getAvailablePrograms,
    saveDirectMapping,
} from '../services/reinsuranceProductService'
import { IReinsuranceProduct } from '../types'

interface ProductMappingModalProps {
    isOpen: boolean
    onClose: () => void
    product: IReinsuranceProduct
    onSaveSuccess: () => void
}

export function ProductMappingModal({
    isOpen,
    onClose,
    product,
    onSaveSuccess,
}: ProductMappingModalProps) {
    const { t } = useTranslation()
    const { companycode, regcode } = getSelectedConfig()
    const [selectedProgram, setSelectedProgram] = useState('')
    const [fromDate, setFromDate] = useState('')
    const [toDate, setToDate] = useState('')
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    // Fetch available programs
    const { data: programs = [], isLoading: isLoadingPrograms } = useQuery({
        queryKey: ['ri', 'programs', product.lobcode, companycode],
        queryFn: () =>
            getAvailablePrograms({ companycode, regcode }, product.lobcode),
        staleTime: 30 * 1000,
        enabled: isOpen,
    })

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            setSelectedProgram('')
            setFromDate(product.fromeffectivedate?.split('T')[0] || '')
            setToDate(product.toeffectivedate?.split('T')[0] || '')
            setErrors({})
        }
    }, [isOpen, product])

    const validate = useCallback(() => {
        const newErrors: Record<string, string> = {}

        if (!selectedProgram) {
            newErrors.program = t('common.required', 'Required')
        }
        if (!fromDate) {
            newErrors.fromDate = t('common.required', 'Required')
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [selectedProgram, fromDate, t])

    const handleSave = useCallback(async () => {
        if (!validate()) return

        setIsSaving(true)
        try {
            const success = await saveDirectMapping(
                { companycode, regcode },
                product.productid,
                selectedProgram,
                fromDate,
                toDate
            )

            if (success) {
                onSaveSuccess()
            } else {
                setErrors({ general: t('common.error.save', 'Failed to save') })
            }
        } catch (error) {
            console.error('Failed to save mapping:', error)
            setErrors({ general: t('common.error.save', 'Failed to save') })
        } finally {
            setIsSaving(false)
        }
    }, [
        validate,
        companycode,
        regcode,
        product.productid,
        selectedProgram,
        fromDate,
        toDate,
        onSaveSuccess,
        t,
    ])

    const programOptions = programs.map((p) => ({
        value: p.id,
        label: `${p.code} - ${p.name}`,
    }))

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.reinsuranceProduct.riProgramMapping',
                'RI Program Mapping'
            )}
            icon={<FolderKanban className="w-5 h-5" />}
            size="3xl"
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
                        onClick={handleSave}
                        loading={isSaving}
                        icon={<Save className="w-4 h-4" />}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-6">
                {/* Info Banner */}
                <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-900">
                    <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div>
                        <h3 className="font-medium text-blue-800 dark:text-blue-300">
                            {t(
                                'reinsurance.reinsuranceProduct.directMappingTitle',
                                'Direct RI Program Mapping'
                            )}
                        </h3>
                        <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                            {t(
                                'reinsurance.reinsuranceProduct.directMappingDesc',
                                'Map this product directly to an RI Program. All policies under this product will be ceded to the selected program.'
                            )}
                        </p>
                    </div>
                </div>

                {/* Product Info */}
                <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
                            <Package className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div>
                            <div className="font-medium text-gray-900 dark:text-white">
                                {product.productcode}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                {product.productname}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Program Selection */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                        {t(
                            'reinsurance.reinsuranceProduct.selectProgram',
                            'RI Program'
                        )}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <Select
                        value={selectedProgram}
                        onChange={(value) => {
                            setSelectedProgram(value as string)
                            if (errors.program) {
                                setErrors((prev) => {
                                    const newErrors = { ...prev }
                                    delete newErrors.program
                                    return newErrors
                                })
                            }
                        }}
                        options={programOptions}
                        placeholder={t(
                            'reinsurance.reinsuranceProduct.selectProgramPlaceholder',
                            'Select a program...'
                        )}
                        searchable
                        searchPlaceholder={t('common.search', 'Search...')}
                        disabled={isLoadingPrograms}
                        className="w-full"
                    />
                    {errors.program && (
                        <p className="text-sm text-rose-500 mt-1">
                            {errors.program}
                        </p>
                    )}
                </div>

                {/* Date Range */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            {t('common.fromDate', 'From Date')}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <DatePicker
                            value={null}
                            onChange={() => {}}
                            stringValue={fromDate}
                            onStringChange={(value) => {
                                setFromDate(value)
                                if (errors.fromDate) {
                                    setErrors((prev) => {
                                        const newErrors = { ...prev }
                                        delete newErrors.fromDate
                                        return newErrors
                                    })
                                }
                            }}
                            placeholder={t('common.selectDate', 'Select date')}
                            size="md"
                        />
                        {errors.fromDate && (
                            <p className="text-sm text-rose-500 mt-1">
                                {errors.fromDate}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            {t('common.toDate', 'To Date')}
                        </label>
                        <DatePicker
                            value={null}
                            onChange={() => {}}
                            stringValue={toDate}
                            onStringChange={(value) => setToDate(value)}
                            placeholder={t('common.selectDate', 'Select date')}
                            size="md"
                        />
                    </div>
                </div>

                {/* General Error */}
                {errors.general && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg">
                        <p className="text-sm text-rose-600 dark:text-rose-400">
                            {errors.general}
                        </p>
                    </div>
                )}
            </div>
        </Modal>
    )
}

export default ProductMappingModal
