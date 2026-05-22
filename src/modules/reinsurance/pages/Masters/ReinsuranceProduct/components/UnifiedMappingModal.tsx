/**
 * UnifiedMappingModal Component
 * Combined mapping modal with 3 tabs:
 * 1. Product: Direct mapping with product group, cession variation, RI program group
 * 2. Coverage: Coverage group mapping
 * 3. Custom: Cession rules with program variations
 */
import { useQuery } from '@tanstack/react-query'
import { FolderKanban, Save, Info } from 'lucide-react'
import { useState, useCallback, useEffect, useMemo } from 'react'

import { Select } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { Modal } from '@/components/ui/Modal'
import { Tabs, TabPanel } from '@/components/ui/Tabs'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/store/authStore'

import {
    getAvailablePrograms,
    getCoverageGroups,
    saveDirectMapping,
    saveCoverageGroupMapping,
} from '../services/reinsuranceProductService'
import { IReinsuranceProduct } from '../types'
import { CustomMappingWizard } from './CustomMappingWizard'

interface UnifiedMappingModalProps {
    isOpen: boolean
    onClose: () => void
    product: IReinsuranceProduct
    onSaveSuccess: () => void
}

export function UnifiedMappingModal({
    isOpen,
    onClose,
    product,
    onSaveSuccess,
}: UnifiedMappingModalProps) {
    const { t } = useTranslation()
    const { companycode, regcode } = getSelectedConfig()
    const [activeTab, setActiveTab] = useState('product')

    // Product Tab State
    const [productGroupCode, setProductGroupCode] = useState('')
    const [cessionVariation, setCessionVariation] = useState('')
    const [riProgramGroup, setRiProgramGroup] = useState('')
    const [productFromDate, setProductFromDate] = useState('')
    const [productToDate, setProductToDate] = useState('')

    // Coverage Tab State
    const [riGroupCode, setRiGroupCode] = useState('')
    const [selectedCoverageGroup, setSelectedCoverageGroup] = useState('')
    const [coverageGroupCode, setCoverageGroupCode] = useState('')
    const [cessionVariationCov, setCessionVariationCov] = useState('')
    const [riProgramGroupCov, setRiProgramGroupCov] = useState('')
    const [covFromDate, setCovFromDate] = useState('')
    const [covToDate, setCovToDate] = useState('')

    const [errors, setErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    // Fetch programs
    const { data: programs = [] } = useQuery({
        queryKey: ['ri', 'programs', product.lobcode, companycode],
        queryFn: () =>
            getAvailablePrograms({ companycode, regcode }, product.lobcode),
        staleTime: 30 * 1000,
        enabled: isOpen,
    })

    // Fetch coverage groups
    const { data: coverageGroups = [] } = useQuery({
        queryKey: ['ri', 'coverageGroups', companycode],
        queryFn: () => getCoverageGroups({ companycode, regcode }),
        staleTime: 30 * 1000,
        enabled: isOpen,
    })

    // Reset form on modal open
    useEffect(() => {
        if (isOpen) {
            setActiveTab('product')
            setProductGroupCode('')
            setCessionVariation('')
            setRiProgramGroup('')
            setProductFromDate(product.fromeffectivedate?.split('T')[0] || '')
            setProductToDate(product.toeffectivedate?.split('T')[0] || '')

            setRiGroupCode('')
            setSelectedCoverageGroup('')
            setCoverageGroupCode('')
            setCessionVariationCov('')
            setRiProgramGroupCov('')
            setCovFromDate(product.fromeffectivedate?.split('T')[0] || '')
            setCovToDate(product.toeffectivedate?.split('T')[0] || '')

            setErrors({})
        }
    }, [isOpen, product])

    const validateProductTab = useCallback(() => {
        const newErrors: Record<string, string> = {}
        if (!productGroupCode)
            newErrors.productGroupCode = t('common.required', 'Required')
        if (!cessionVariation)
            newErrors.cessionVariation = t('common.required', 'Required')
        if (!riProgramGroup)
            newErrors.riProgramGroup = t('common.required', 'Required')
        if (!productFromDate)
            newErrors.productFromDate = t('common.required', 'Required')
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [productGroupCode, cessionVariation, riProgramGroup, productFromDate, t])

    const validateCoverageTab = useCallback(() => {
        const newErrors: Record<string, string> = {}
        if (!riGroupCode)
            newErrors.riGroupCode = t('common.required', 'Required')
        if (!selectedCoverageGroup)
            newErrors.coverageGroup = t('common.required', 'Required')
        if (!coverageGroupCode)
            newErrors.coverageGroupCode = t('common.required', 'Required')
        if (!cessionVariationCov)
            newErrors.cessionVariationCov = t('common.required', 'Required')
        if (!riProgramGroupCov)
            newErrors.riProgramGroupCov = t('common.required', 'Required')
        if (!covFromDate)
            newErrors.covFromDate = t('common.required', 'Required')
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [
        riGroupCode,
        selectedCoverageGroup,
        coverageGroupCode,
        cessionVariationCov,
        riProgramGroupCov,
        covFromDate,
        t,
    ])

    const handleSaveProduct = useCallback(async () => {
        if (!validateProductTab()) return
        setIsSaving(true)
        try {
            const success = await saveDirectMapping(
                { companycode, regcode },
                product.productid,
                riProgramGroup,
                productFromDate,
                productToDate
            )
            if (success) onSaveSuccess()
            else
                setErrors({ general: t('common.error.save', 'Failed to save') })
        } catch (error) {
            setErrors({ general: t('common.error.save', 'Failed to save') })
        } finally {
            setIsSaving(false)
        }
    }, [
        validateProductTab,
        companycode,
        regcode,
        product.productid,
        riProgramGroup,
        productFromDate,
        productToDate,
        onSaveSuccess,
        t,
    ])

    const handleSaveCoverage = useCallback(async () => {
        if (!validateCoverageTab()) return
        setIsSaving(true)
        try {
            const success = await saveCoverageGroupMapping(
                { companycode, regcode },
                product.productid,
                selectedCoverageGroup,
                coverageGroupCode,
                riProgramGroupCov,
                covFromDate,
                covToDate
            )
            if (success) onSaveSuccess()
            else
                setErrors({ general: t('common.error.save', 'Failed to save') })
        } catch (error) {
            setErrors({ general: t('common.error.save', 'Failed to save') })
        } finally {
            setIsSaving(false)
        }
    }, [
        validateCoverageTab,
        companycode,
        regcode,
        product.productid,
        selectedCoverageGroup,
        coverageGroupCode,
        riProgramGroupCov,
        covFromDate,
        covToDate,
        onSaveSuccess,
        t,
    ])

    const tabs = useMemo(
        () => [
            {
                id: 'product',
                label: t('reinsurance.reinsuranceProduct.product', 'PRODUCT'),
            },
            {
                id: 'coverage',
                label: t('reinsurance.reinsuranceProduct.coverage', 'COVERAGE'),
            },
            {
                id: 'custom',
                label: t('reinsurance.reinsuranceProduct.custom', 'CUSTOM'),
            },
        ],
        [t]
    )

    const programOptions = useMemo(
        () =>
            programs.map((p) => ({
                value: p.id,
                label: `${p.code} - ${p.name}`,
            })),
        [programs]
    )

    const coverageGroupOptions = useMemo(
        () =>
            coverageGroups.map((g) => ({
                value: g.id,
                label: `${g.code} - ${g.name}`,
            })),
        [coverageGroups]
    )

    const selectedGroupInfo = useMemo(
        () => coverageGroups.find((g) => g.id === selectedCoverageGroup),
        [coverageGroups, selectedCoverageGroup]
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.reinsuranceProduct.mapping',
                'PROGRAM MAPPING'
            )}
            icon={<FolderKanban className="w-5 h-5" />}
            size="4xl"
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'CANCEL')}
                    </Button>
                    {activeTab !== 'custom' && (
                        <Button
                            variant="primary"
                            onClick={
                                activeTab === 'product'
                                    ? handleSaveProduct
                                    : handleSaveCoverage
                            }
                            loading={isSaving}
                            icon={<Save className="w-4 h-4" />}
                        >
                            {t('common.save', 'SAVE')}
                        </Button>
                    )}
                </div>
            }
        >
            <div className="space-y-6">
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    variant="pills"
                    fullWidth
                />

                {/* Product Tab */}
                <TabPanel tabId="product" activeTab={activeTab}>
                    <div className="space-y-5">
                        <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-900">
                            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                            <div>
                                <h3 className="font-medium text-blue-800 dark:text-blue-300">
                                    {t(
                                        'reinsurance.reinsuranceProduct.productMapping',
                                        'PRODUCT MAPPING'
                                    )}
                                </h3>
                                <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                                    {t(
                                        'reinsurance.reinsuranceProduct.productMappingDesc',
                                        'MAP PRODUCT WITH GROUP CODE, CESSION VARIATION, AND RI PROGRAM GROUP'
                                    )}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'reinsurance.reinsuranceProduct.productGroupCode',
                                        'PRODUCT GROUP CODE'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={productGroupCode}
                                    onChange={(e) => {
                                        setProductGroupCode(e.target.value)
                                        if (errors.productGroupCode)
                                            setErrors((prev) => {
                                                const n = { ...prev }
                                                delete n.productGroupCode
                                                return n
                                            })
                                    }}
                                    placeholder="ENTER CODE"
                                    className="w-full h-10 px-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                />
                                {errors.productGroupCode && (
                                    <p className="text-sm text-rose-500 mt-1">
                                        {errors.productGroupCode}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'reinsurance.reinsuranceProduct.cessionVariation',
                                        'CESSION VARIATION'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={cessionVariation}
                                    onChange={(e) => {
                                        setCessionVariation(e.target.value)
                                        if (errors.cessionVariation)
                                            setErrors((prev) => {
                                                const n = { ...prev }
                                                delete n.cessionVariation
                                                return n
                                            })
                                    }}
                                    placeholder="ENTER VARIATION"
                                    className="w-full h-10 px-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                />
                                {errors.cessionVariation && (
                                    <p className="text-sm text-rose-500 mt-1">
                                        {errors.cessionVariation}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                {t(
                                    'reinsurance.reinsuranceProduct.riProgramGroup',
                                    'RI PROGRAM GROUP'
                                )}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <Select
                                value={riProgramGroup}
                                onChange={(value) => {
                                    setRiProgramGroup(value as string)
                                    if (errors.riProgramGroup)
                                        setErrors((prev) => {
                                            const n = { ...prev }
                                            delete n.riProgramGroup
                                            return n
                                        })
                                }}
                                options={programOptions}
                                placeholder="SELECT PROGRAM GROUP..."
                                searchPlaceholder="SEARCH..."
                                searchable
                                className="w-full"
                            />
                            {errors.riProgramGroup && (
                                <p className="text-sm text-rose-500 mt-1">
                                    {errors.riProgramGroup}
                                </p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t('common.fromDate', 'FROM DATE')}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <DatePicker
                                    value={null}
                                    onChange={() => {}}
                                    stringValue={productFromDate}
                                    onStringChange={(value) => {
                                        setProductFromDate(value)
                                        if (errors.productFromDate)
                                            setErrors((prev) => {
                                                const n = { ...prev }
                                                delete n.productFromDate
                                                return n
                                            })
                                    }}
                                    placeholder={t(
                                        'common.selectDate',
                                        'Select date'
                                    )}
                                    size="md"
                                />
                                {errors.productFromDate && (
                                    <p className="text-sm text-rose-500 mt-1">
                                        {errors.productFromDate}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t('common.toDate', 'TO DATE')}
                                </label>
                                <DatePicker
                                    value={null}
                                    onChange={() => {}}
                                    stringValue={productToDate}
                                    onStringChange={(value) =>
                                        setProductToDate(value)
                                    }
                                    placeholder={t(
                                        'common.selectDate',
                                        'Select date'
                                    )}
                                    size="md"
                                />
                            </div>
                        </div>
                    </div>
                </TabPanel>

                {/* Coverage Tab */}
                <TabPanel tabId="coverage" activeTab={activeTab}>
                    <div className="space-y-5">
                        <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-100 dark:border-emerald-900">
                            <Info className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <div>
                                <h3 className="font-medium text-emerald-800 dark:text-emerald-300">
                                    {t(
                                        'reinsurance.reinsuranceProduct.coverageMapping',
                                        'COVERAGE GROUP MAPPING'
                                    )}
                                </h3>
                                <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                                    {t(
                                        'reinsurance.reinsuranceProduct.coverageMappingDesc',
                                        'MAP COVERAGE WITH GROUP DETAILS AND RI PROGRAM'
                                    )}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'reinsurance.reinsuranceProduct.riGroupCode',
                                        'RI GROUP CODE'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={riGroupCode}
                                    onChange={(e) => {
                                        setRiGroupCode(e.target.value)
                                        if (errors.riGroupCode)
                                            setErrors((prev) => {
                                                const n = { ...prev }
                                                delete n.riGroupCode
                                                return n
                                            })
                                    }}
                                    placeholder="ENTER CODE"
                                    className="w-full h-10 px-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                />
                                {errors.riGroupCode && (
                                    <p className="text-sm text-rose-500 mt-1">
                                        {errors.riGroupCode}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'reinsurance.reinsuranceProduct.coverageGroup',
                                        'COVERAGE GROUP'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <Select
                                    value={selectedCoverageGroup}
                                    onChange={(value) => {
                                        setSelectedCoverageGroup(
                                            value as string
                                        )
                                        if (errors.coverageGroup)
                                            setErrors((prev) => {
                                                const n = { ...prev }
                                                delete n.coverageGroup
                                                return n
                                            })
                                    }}
                                    options={coverageGroupOptions}
                                    placeholder="SELECT GROUP..."
                                    searchPlaceholder="SEARCH..."
                                    searchable
                                    className="w-full"
                                />
                                {errors.coverageGroup && (
                                    <p className="text-sm text-rose-500 mt-1">
                                        {errors.coverageGroup}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                {t(
                                    'reinsurance.reinsuranceProduct.coverageGroupCode',
                                    'COVERAGE GROUP CODE'
                                )}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={coverageGroupCode}
                                onChange={(e) => {
                                    setCoverageGroupCode(e.target.value)
                                    if (errors.coverageGroupCode)
                                        setErrors((prev) => {
                                            const n = { ...prev }
                                            delete n.coverageGroupCode
                                            return n
                                        })
                                }}
                                placeholder="ENTER CODE"
                                className="w-full h-10 px-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                            />
                            {errors.coverageGroupCode && (
                                <p className="text-sm text-rose-500 mt-1">
                                    {errors.coverageGroupCode}
                                </p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'reinsurance.reinsuranceProduct.cessionVariation',
                                        'CESSION VARIATION'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={cessionVariationCov}
                                    onChange={(e) => {
                                        setCessionVariationCov(e.target.value)
                                        if (errors.cessionVariationCov)
                                            setErrors((prev) => {
                                                const n = { ...prev }
                                                delete n.cessionVariationCov
                                                return n
                                            })
                                    }}
                                    placeholder="ENTER VARIATION"
                                    className="w-full h-10 px-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                />
                                {errors.cessionVariationCov && (
                                    <p className="text-sm text-rose-500 mt-1">
                                        {errors.cessionVariationCov}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t(
                                        'reinsurance.reinsuranceProduct.riProgramGroup',
                                        'RI PROGRAM GROUP'
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <Select
                                    value={riProgramGroupCov}
                                    onChange={(value) => {
                                        setRiProgramGroupCov(value as string)
                                        if (errors.riProgramGroupCov)
                                            setErrors((prev) => {
                                                const n = { ...prev }
                                                delete n.riProgramGroupCov
                                                return n
                                            })
                                    }}
                                    options={programOptions}
                                    placeholder="SELECT PROGRAM..."
                                    searchPlaceholder="SEARCH..."
                                    searchable
                                    className="w-full"
                                />
                                {errors.riProgramGroupCov && (
                                    <p className="text-sm text-rose-500 mt-1">
                                        {errors.riProgramGroupCov}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t('common.fromDate', 'FROM DATE')}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <DatePicker
                                    value={null}
                                    onChange={() => {}}
                                    stringValue={covFromDate}
                                    onStringChange={(value) => {
                                        setCovFromDate(value)
                                        if (errors.covFromDate)
                                            setErrors((prev) => {
                                                const n = { ...prev }
                                                delete n.covFromDate
                                                return n
                                            })
                                    }}
                                    placeholder={t(
                                        'common.selectDate',
                                        'Select date'
                                    )}
                                    size="md"
                                />
                                {errors.covFromDate && (
                                    <p className="text-sm text-rose-500 mt-1">
                                        {errors.covFromDate}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                    {t('common.toDate', 'TO DATE')}
                                </label>
                                <DatePicker
                                    value={null}
                                    onChange={() => {}}
                                    stringValue={covToDate}
                                    onStringChange={(value) =>
                                        setCovToDate(value)
                                    }
                                    placeholder={t(
                                        'common.selectDate',
                                        'Select date'
                                    )}
                                    size="md"
                                />
                            </div>
                        </div>
                    </div>
                </TabPanel>

                {/* Custom Tab */}
                <TabPanel tabId="custom" activeTab={activeTab}>
                    <CustomMappingWizard
                        isOpen={activeTab === 'custom'}
                        onClose={onClose}
                        product={product}
                        onSaveSuccess={onSaveSuccess}
                        isEmbedded
                    />
                </TabPanel>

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

export default UnifiedMappingModal
