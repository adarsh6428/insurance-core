/**
 * CoverageMappingModal Component
 * Option 2: Coverage Group mapping
 * Step 1: Select Coverage Group
 * Step 2: Select RI Program and date range
 */
import { useQuery } from '@tanstack/react-query'
import { Shield, Save, ArrowRight, ArrowLeft, Info } from 'lucide-react'
import { useState, useEffect, useCallback } from 'react'

import { Select } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/store/authStore'

import {
    getCoverageGroups,
    getAvailablePrograms,
    saveCoverageGroupMapping,
} from '../services/reinsuranceProductService'
import { IReinsuranceProduct } from '../types'

// import type { IReinsuranceProduct } from '../types';
// import { getCoverageGroups, getAvailablePrograms, saveCoverageGroupMapping } from '../services';

interface CoverageMappingModalProps {
    isOpen: boolean
    onClose: () => void
    product: IReinsuranceProduct
    onSaveSuccess: () => void
}

export function CoverageMappingModal({
    isOpen,
    onClose,
    product,
    onSaveSuccess,
}: CoverageMappingModalProps) {
    const { t } = useTranslation()
    const { companycode, regcode } = getSelectedConfig()
    const [step, setStep] = useState(1)
    const [selectedCoverageGroup, setSelectedCoverageGroup] = useState('')
    const [selectedProgram, setSelectedProgram] = useState('')
    const [fromDate, setFromDate] = useState('')
    const [toDate, setToDate] = useState('')
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    // Fetch coverage groups
    const { data: coverageGroups = [], isLoading: isLoadingGroups } = useQuery({
        queryKey: ['ri', 'coverageGroups', companycode],
        queryFn: () => getCoverageGroups({ companycode, regcode }),
        staleTime: 30 * 1000,
        enabled: isOpen,
    })

    // Fetch available programs
    const { data: programs = [], isLoading: isLoadingPrograms } = useQuery({
        queryKey: ['ri', 'programs', product.lobcode, companycode],
        queryFn: () =>
            getAvailablePrograms({ companycode, regcode }, product.lobcode),
        staleTime: 30 * 1000,
        enabled: isOpen && step === 2,
    })

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            setStep(1)
            setSelectedCoverageGroup('')
            setSelectedProgram('')
            setFromDate(product.fromeffectivedate?.split('T')[0] || '')
            setToDate(product.toeffectivedate?.split('T')[0] || '')
            setErrors({})
        }
    }, [isOpen, product])

    const validateStep1 = useCallback(() => {
        const newErrors: Record<string, string> = {}

        if (!selectedCoverageGroup) {
            newErrors.coverageGroup = t('common.required', 'Required')
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [selectedCoverageGroup, t])

    const validateStep2 = useCallback(() => {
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

    const handleNext = useCallback(() => {
        if (validateStep1()) {
            setStep(2)
            setErrors({})
        }
    }, [validateStep1])

    const handleBack = useCallback(() => {
        setStep(1)
        setErrors({})
    }, [])

    const handleSave = useCallback(async () => {
        if (!validateStep2()) return

        setIsSaving(true)
        try {
            const selectedGroup = coverageGroups.find(
                (g) => g.id === selectedCoverageGroup
            )

            const success = await saveCoverageGroupMapping(
                { companycode, regcode },
                product.productid,
                selectedCoverageGroup,
                selectedGroup?.code || '',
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
        validateStep2,
        coverageGroups,
        selectedCoverageGroup,
        product.productid,
        selectedProgram,
        fromDate,
        toDate,
        companycode,
        regcode,
        onSaveSuccess,
        t,
    ])

    const coverageGroupOptions = coverageGroups.map((g) => ({
        value: g.id,
        label: `${g.code} - ${g.name}`,
    }))

    const programOptions = programs.map((p) => ({
        value: p.id,
        label: `${p.code} - ${p.name}`,
    }))

    const selectedGroupInfo = coverageGroups.find(
        (g) => g.id === selectedCoverageGroup
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.reinsuranceProduct.coverageGroupMapping',
                'Coverage Group Mapping'
            )}
            icon={<Shield className="w-5 h-5" />}
            size="3xl"
            footer={
                <div className="flex items-center justify-between">
                    <div>
                        {step === 2 && (
                            <Button
                                variant="outline"
                                onClick={handleBack}
                                disabled={isSaving}
                                icon={<ArrowLeft className="w-4 h-4" />}
                            >
                                {t('common.back', 'Back')}
                            </Button>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            onClick={onClose}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        {step === 1 ? (
                            <Button
                                variant="primary"
                                onClick={handleNext}
                                iconPosition="right"
                                icon={<ArrowRight className="w-4 h-4" />}
                            >
                                {t('common.next', 'Next')}
                            </Button>
                        ) : (
                            <Button
                                variant="primary"
                                onClick={handleSave}
                                loading={isSaving}
                                icon={<Save className="w-4 h-4" />}
                            >
                                {t('common.save', 'Save')}
                            </Button>
                        )}
                    </div>
                </div>
            }
        >
            <div className="space-y-6">
                {/* Step Indicator */}
                <div className="flex items-center gap-3">
                    <div
                        className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold ${
                            step >= 1
                                ? 'bg-primary-600 text-white'
                                : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
                        }`}
                    >
                        1
                    </div>
                    <div className="flex-1 h-1 bg-gray-200 dark:bg-slate-700 rounded-full">
                        <div
                            className={`h-full bg-primary-600 rounded-full transition-all ${
                                step >= 2 ? 'w-full' : 'w-0'
                            }`}
                        />
                    </div>
                    <div
                        className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold ${
                            step >= 2
                                ? 'bg-primary-600 text-white'
                                : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
                        }`}
                    >
                        2
                    </div>
                </div>

                {step === 1 ? (
                    <>
                        {/* Step 1: Select Coverage Group */}
                        <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-100 dark:border-emerald-900">
                            <Info className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <div>
                                <h3 className="font-medium text-emerald-800 dark:text-emerald-300">
                                    {t(
                                        'reinsurance.reinsuranceProduct.coverageStep1Title',
                                        'Step 1: Select Coverage Group'
                                    )}
                                </h3>
                                <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                                    {t(
                                        'reinsurance.reinsuranceProduct.coverageStep1Desc',
                                        'Select the coverage group. All coverages under this group will be mapped to the RI program you select in the next step.'
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Product Info */}
                        <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
                            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                {t(
                                    'reinsurance.reinsuranceProduct.product',
                                    'Product'
                                )}
                            </div>
                            <div className="font-medium text-gray-900 dark:text-white">
                                {product.productcode} - {product.productname}
                            </div>
                        </div>

                        {/* Coverage Group Selection */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                {t(
                                    'reinsurance.reinsuranceProduct.coverageGroup',
                                    'Coverage Group'
                                )}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <Select
                                value={selectedCoverageGroup}
                                onChange={(value) => {
                                    setSelectedCoverageGroup(value as string)
                                    if (errors.coverageGroup) {
                                        setErrors((prev) => {
                                            const newErrors = { ...prev }
                                            delete newErrors.coverageGroup
                                            return newErrors
                                        })
                                    }
                                }}
                                options={coverageGroupOptions}
                                placeholder={t(
                                    'reinsurance.reinsuranceProduct.selectCoverageGroup',
                                    'Select a coverage group...'
                                )}
                                searchable
                                searchPlaceholder={t(
                                    'common.search',
                                    'Search...'
                                )}
                                disabled={isLoadingGroups}
                                className="w-full"
                            />
                            {errors.coverageGroup && (
                                <p className="text-sm text-rose-500 mt-1">
                                    {errors.coverageGroup}
                                </p>
                            )}
                        </div>
                    </>
                ) : (
                    <>
                        {/* Step 2: Map Program */}
                        <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-100 dark:border-emerald-900">
                            <Info className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <div>
                                <h3 className="font-medium text-emerald-800 dark:text-emerald-300">
                                    {t(
                                        'reinsurance.reinsuranceProduct.coverageStep2Title',
                                        'Step 2: Select RI Program'
                                    )}
                                </h3>
                                <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                                    {t(
                                        'reinsurance.reinsuranceProduct.coverageStep2Desc',
                                        'Select the RI program and effective dates for this coverage group mapping.'
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Selected Coverage Group Info */}
                        <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                        {t(
                                            'reinsurance.reinsuranceProduct.product',
                                            'Product'
                                        )}
                                    </div>
                                    <div className="font-medium text-gray-900 dark:text-white text-sm">
                                        {product.productcode}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                        {t(
                                            'reinsurance.reinsuranceProduct.coverageGroup',
                                            'Coverage Group'
                                        )}
                                    </div>
                                    <div className="font-medium text-gray-900 dark:text-white text-sm">
                                        {selectedGroupInfo?.code}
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
                                searchPlaceholder={t(
                                    'common.search',
                                    'Search...'
                                )}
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
                                    placeholder={t(
                                        'common.selectDate',
                                        'Select date'
                                    )}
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
                                    placeholder={t(
                                        'common.selectDate',
                                        'Select date'
                                    )}
                                    size="md"
                                />
                            </div>
                        </div>
                    </>
                )}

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

export default CoverageMappingModal
