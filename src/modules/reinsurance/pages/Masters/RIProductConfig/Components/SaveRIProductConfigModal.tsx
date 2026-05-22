/**
 * SaveRIProductConfigModal - 2-step wizard for creating/editing RI Product Groups
 * Step 1: Group details (code, name, description)
 * Step 2: Product mapping with multi-select and date configuration
 */
import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    Package,
    Save,
    ArrowRight,
    ArrowLeft,
    Check,
    Trash2,
    Pencil,
    Search,
    X,
} from 'lucide-react'
import { useState, useEffect, useMemo } from 'react'
import { useProductsList } from '@/hooks/queries/useProductsList'
import type { ProductMaster } from '@/services/productService'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import type {
    IRIProductGroupMaster,
    IRIProductGroupFormData,
    IProductMappingFormData,
    WizardStep,
} from './types'

interface SaveRIProductConfigModalProps {
    isOpen: boolean
    onClose: () => void
    selectedGroup: IRIProductGroupMaster | null
    formData: IRIProductGroupFormData
    formErrors: Record<string, string>
    isSaving: boolean
    wizardStep: WizardStep
    setWizardStep: (step: WizardStep) => void
    productMappings: IProductMappingFormData[]
    onUpdateField: <K extends keyof IRIProductGroupFormData>(
        field: K,
        value: IRIProductGroupFormData[K]
    ) => void
    onSaveWithoutMapping: () => Promise<boolean>
    onNextStep: () => Promise<void>
    onSaveProductMappings: () => Promise<boolean>
    onAddProductMapping: (product: {
        productid: number
        productname: string
    }) => void
    onUpdateProductMapping: (
        index: number,
        updates: Partial<IProductMappingFormData>
    ) => void
    onDeleteProductMapping: (index: number) => void
    onEditProductMapping: (index: number) => void
    onSaveProductMappingRow: (index: number) => void
}

export function SaveRIProductConfigModal({
    isOpen,
    onClose,
    selectedGroup,
    formData,
    formErrors,
    isSaving,
    wizardStep,
    setWizardStep,
    productMappings,
    onUpdateField,
    onSaveWithoutMapping,
    onNextStep,
    onSaveProductMappings,
    onAddProductMapping,
    onUpdateProductMapping,
    onDeleteProductMapping,
    onEditProductMapping,
    onSaveProductMappingRow,
}: SaveRIProductConfigModalProps) {
    const { t } = useTranslation()
    const isEditMode = !!selectedGroup

    const [productSearch, setProductSearch] = useState('')
    const [isDropdownOpen, setIsDropdownOpen] = useState(false)

    // Fetch products list using existing hook
    const { data: productsData = [], isLoading: isLoadingProducts } =
        useProductsList()

    // Filter products based on search and already mapped
    const availableProducts = useMemo(() => {
        const mappedProductIds = productMappings.map((m) => m.productid)
        const unmapped = productsData.filter(
            (p: ProductMaster) => !mappedProductIds.includes(p.productid)
        )
        if (!productSearch.trim()) return unmapped
        const term = productSearch.toLowerCase()
        return unmapped.filter(
            (p: ProductMaster) =>
                p.productname?.toLowerCase().includes(term) ||
                String(p.productid).includes(productSearch)
        )
    }, [productsData, productMappings, productSearch])

    // Reset selection when modal opens/closes
    useEffect(() => {
        if (!isOpen) {
            setProductSearch('')
            setIsDropdownOpen(false)
        }
    }, [isOpen])

    // Keep dropdown open while there is search text
    useEffect(() => {
        if (!productSearch.trim()) setIsDropdownOpen(false)
    }, [productSearch])

    const formatDate = (date: string | null | undefined) => {
        if (!date) return '-'
        const d = new Date(date)
        const day = String(d.getDate()).padStart(2, '0')
        const month = d.toLocaleString('en-US', { month: 'short' })
        const year = d.getFullYear()
        return `${day}-${month}-${year}`
    }

    const handleSelectProduct = (product: ProductMaster) => {
        // Directly add to mappings
        onAddProductMapping({
            productid: product.productid,
            productname: product.productname || `Product ${product.productid}`,
        })
        setProductSearch('')
        setIsDropdownOpen(false)
    }

    const handleRemoveMapping = (productid: number) => {
        const index = productMappings.findIndex(
            (m) => m.productid === productid
        )
        if (index !== -1) {
            onDeleteProductMapping(index)
        }
    }

    // Step 1: Group Details
    const renderStep1 = () => (
        <div className="space-y-4">
            {/* General Error */}
            {formErrors.general && (
                <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg">
                    <p className="text-sm text-rose-600 dark:text-rose-400">
                        {formErrors.general}
                    </p>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4">
                {/* Group Code */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('reinsurance.riProductConfig.code', 'Group Code')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={formData.riproductgroupcode}
                        onChange={(e) =>
                            onUpdateField(
                                'riproductgroupcode',
                                e.target.value.toUpperCase()
                            )
                        }
                        disabled={isEditMode}
                        className={clsx(
                            'input-base w-full',
                            formErrors.riproductgroupcode && 'input-error',
                            isEditMode && 'opacity-60 cursor-not-allowed'
                        )}
                        placeholder="e.g., GRP-FIRE-01"
                        maxLength={50}
                    />
                    {formErrors.riproductgroupcode && (
                        <p className="mt-1 text-xs text-rose-500">
                            {formErrors.riproductgroupcode}
                        </p>
                    )}
                </div>

                {/* Group Name */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('reinsurance.riProductConfig.name', 'Group Name')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={formData.riproductgroupname}
                        onChange={(e) =>
                            onUpdateField('riproductgroupname', e.target.value)
                        }
                        className={clsx(
                            'input-base w-full',
                            formErrors.riproductgroupname && 'input-error'
                        )}
                        placeholder="Enter group name"
                        maxLength={100}
                    />
                    {formErrors.riproductgroupname && (
                        <p className="mt-1 text-xs text-rose-500">
                            {formErrors.riproductgroupname}
                        </p>
                    )}
                </div>

                {/* Description */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('reinsurance.common.description', 'Description')}
                    </label>
                    <textarea
                        value={formData.description}
                        onChange={(e) =>
                            onUpdateField('description', e.target.value)
                        }
                        rows={3}
                        className="textarea-base w-full"
                        placeholder="Add description..."
                        maxLength={200}
                    />
                </div>
            </div>
        </div>
    )

    // Step 2: Product Mapping
    const renderStep2 = () => (
        <div className="space-y-4">
            {/* Header with group info */}
            <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 dark:bg-indigo-900/40 rounded-lg">
                        <Package className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div>
                        <div className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                            {formData.riproductgroupname}
                        </div>
                        <div className="font-mono text-xs text-indigo-500 dark:text-indigo-400">
                            {formData.riproductgroupcode}
                        </div>
                    </div>
                </div>
            </div>

            {/* General Error */}
            {formErrors.general && (
                <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg">
                    <p className="text-sm text-rose-600 dark:text-rose-400">
                        {formErrors.general}
                    </p>
                </div>
            )}

            {/* Product Search & Multi-Select */}
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t(
                            'reinsurance.riProductConfig.selectProducts',
                            'Select Products to Map'
                        )}
                    </h4>
                </div>

                {/* Multi-select input with chips inside */}
                <div className="relative">
                    <div className="min-h-[42px] w-full border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 px-3 py-2 flex flex-wrap items-center gap-2 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500">
                        {/* Selected product chips inside input */}
                        {productMappings.map((mapping) => (
                            <span
                                key={mapping.productid}
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-sm rounded-md"
                            >
                                {productsData.find(
                                    (p: ProductMaster) =>
                                        p.productid === mapping.productid
                                )?.productname ||
                                    mapping.productname ||
                                    `Product ${mapping.productid}`}
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleRemoveMapping(mapping.productid)
                                    }
                                    className="p-0.5 hover:bg-indigo-200 dark:hover:bg-indigo-800 rounded transition-colors"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        ))}

                        {/* Search input */}
                        <div className="flex-1 min-w-[120px] flex items-center gap-2">
                            <Search className="w-4 h-4 text-gray-400 shrink-0" />
                            <input
                                type="text"
                                value={productSearch}
                                onChange={(e) =>
                                    setProductSearch(e.target.value)
                                }
                                onFocus={() => setIsDropdownOpen(true)}
                                onBlur={() =>
                                    setTimeout(
                                        () => setIsDropdownOpen(false),
                                        150
                                    )
                                }
                                className="flex-1 border-0 bg-transparent p-0 text-sm focus:outline-hidden focus:ring-0 text-gray-900 dark:text-white placeholder-gray-400"
                                placeholder={
                                    productMappings.length === 0
                                        ? t(
                                              'reinsurance.riProductConfig.searchProducts',
                                              'Search products...'
                                          )
                                        : t(
                                              'reinsurance.riProductConfig.addMore',
                                              'Add more...'
                                          )
                                }
                            />
                        </div>
                    </div>

                    {/* Dropdown */}
                    {isDropdownOpen && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden">
                            {/* Dropdown header */}
                            <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                    {isLoadingProducts
                                        ? t('common.loading', 'Loading...')
                                        : productSearch.trim()
                                          ? `${availableProducts.length} result${availableProducts.length !== 1 ? 's' : ''}`
                                          : `${availableProducts.length} available product${availableProducts.length !== 1 ? 's' : ''}`}
                                </p>
                            </div>

                            <div className="max-h-52 overflow-y-auto">
                                {isLoadingProducts ? (
                                    <div className="flex items-center justify-center gap-2 p-6 text-sm text-gray-400">
                                        <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                                        {t('common.loading', 'Loading...')}
                                    </div>
                                ) : availableProducts.length === 0 ? (
                                    <div className="p-6 text-center">
                                        <Package className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            {t(
                                                'reinsurance.riProductConfig.noProductsFound',
                                                'No products found'
                                            )}
                                        </p>
                                    </div>
                                ) : (
                                    <ul>
                                        {availableProducts
                                            .slice(0, 20)
                                            .map(
                                                (
                                                    product: ProductMaster,
                                                    idx
                                                ) => (
                                                    <li
                                                        key={`${product.productid}-${idx}`}
                                                        className="flex items-center gap-3 px-3 py-2.5 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 cursor-pointer transition-colors border-b border-gray-50 dark:border-gray-800/50 last:border-0"
                                                        onMouseDown={() =>
                                                            handleSelectProduct(
                                                                product
                                                            )
                                                        }
                                                    >
                                                        <div className="p-1.5 bg-indigo-100 dark:bg-indigo-900/40 rounded-md shrink-0">
                                                            <Package className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                                {
                                                                    product.productname
                                                                }
                                                            </p>
                                                            <p className="text-xs text-gray-400 dark:text-gray-500">
                                                                ID:{' '}
                                                                {
                                                                    product.productid
                                                                }
                                                            </p>
                                                        </div>
                                                    </li>
                                                )
                                            )}
                                    </ul>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Mapped Products Table */}
            {productMappings.length > 0 && (
                <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                    <div className="bg-gray-50 dark:bg-gray-800 px-4 py-2 border-b border-gray-200 dark:border-gray-700">
                        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t(
                                'reinsurance.riProductConfig.mappedProducts',
                                'Mapped Products'
                            )}{' '}
                            ({productMappings.length})
                        </h4>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-gray-800">
                                <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                        {t(
                                            'reinsurance.riProductConfig.productName',
                                            'Product Name (ID)'
                                        )}
                                    </th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                        {t(
                                            'reinsurance.riProductConfig.fromEffective',
                                            'From Effective Date'
                                        )}{' '}
                                        <span className="text-rose-500">*</span>
                                    </th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                        {t(
                                            'reinsurance.riProductConfig.toEffective',
                                            'To Effective Date'
                                        )}{' '}
                                        <span className="text-rose-500">*</span>
                                    </th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                        {t(
                                            'reinsurance.riProductConfig.fromUW',
                                            'From Underwriting Date'
                                        )}{' '}
                                        <span className="text-rose-500">*</span>
                                    </th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                                        {t(
                                            'reinsurance.riProductConfig.toUW',
                                            'To Underwriting Date'
                                        )}{' '}
                                        <span className="text-rose-500">*</span>
                                    </th>
                                    <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 uppercase w-24">
                                        {t(
                                            'reinsurance.common.actions',
                                            'Actions'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {productMappings.map((mapping, index) => (
                                    <tr
                                        key={`${mapping.productid}-${index}`}
                                        className="hover:bg-gray-50 dark:hover:bg-gray-800"
                                    >
                                        <td className="px-4 py-2 text-sm text-gray-900 dark:text-white">
                                            {productsData.find(
                                                (p: ProductMaster) =>
                                                    p.productid ===
                                                    mapping.productid
                                            )?.productname ||
                                                mapping.productname ||
                                                `Product ${mapping.productid}`}{' '}
                                            ({mapping.productid})
                                        </td>
                                        <td className="px-4 py-2">
                                            {mapping.isEditing ? (
                                                <DatePicker
                                                    value={
                                                        mapping.fromeffectivedate
                                                            ? new Date(
                                                                  mapping.fromeffectivedate +
                                                                      'T00:00:00'
                                                              )
                                                            : null
                                                    }
                                                    onChange={() => {}}
                                                    stringValue={
                                                        mapping.fromeffectivedate ||
                                                        ''
                                                    }
                                                    onStringChange={(val) =>
                                                        onUpdateProductMapping(
                                                            index,
                                                            {
                                                                fromeffectivedate:
                                                                    val,
                                                            }
                                                        )
                                                    }
                                                    size="sm"
                                                    showClear
                                                />
                                            ) : (
                                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                                    {formatDate(
                                                        mapping.fromeffectivedate
                                                    )}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2">
                                            {mapping.isEditing ? (
                                                <DatePicker
                                                    value={
                                                        mapping.toeffectivedate
                                                            ? new Date(
                                                                  mapping.toeffectivedate +
                                                                      'T00:00:00'
                                                              )
                                                            : null
                                                    }
                                                    onChange={() => {}}
                                                    stringValue={
                                                        mapping.toeffectivedate ||
                                                        ''
                                                    }
                                                    onStringChange={(val) =>
                                                        onUpdateProductMapping(
                                                            index,
                                                            {
                                                                toeffectivedate:
                                                                    val,
                                                            }
                                                        )
                                                    }
                                                    size="sm"
                                                    showClear
                                                />
                                            ) : (
                                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                                    {formatDate(
                                                        mapping.toeffectivedate
                                                    )}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2">
                                            {mapping.isEditing ? (
                                                <DatePicker
                                                    value={
                                                        mapping.fromuwdate
                                                            ? new Date(
                                                                  mapping.fromuwdate +
                                                                      'T00:00:00'
                                                              )
                                                            : null
                                                    }
                                                    onChange={() => {}}
                                                    stringValue={
                                                        mapping.fromuwdate || ''
                                                    }
                                                    onStringChange={(val) =>
                                                        onUpdateProductMapping(
                                                            index,
                                                            { fromuwdate: val }
                                                        )
                                                    }
                                                    size="sm"
                                                    showClear
                                                />
                                            ) : (
                                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                                    {formatDate(
                                                        mapping.fromuwdate
                                                    )}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2">
                                            {mapping.isEditing ? (
                                                <DatePicker
                                                    value={
                                                        mapping.touwdate
                                                            ? new Date(
                                                                  mapping.touwdate +
                                                                      'T00:00:00'
                                                              )
                                                            : null
                                                    }
                                                    onChange={() => {}}
                                                    stringValue={
                                                        mapping.touwdate || ''
                                                    }
                                                    onStringChange={(val) =>
                                                        onUpdateProductMapping(
                                                            index,
                                                            { touwdate: val }
                                                        )
                                                    }
                                                    size="sm"
                                                    showClear
                                                />
                                            ) : (
                                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                                    {formatDate(
                                                        mapping.touwdate
                                                    )}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-2">
                                            <div className="flex items-center justify-center gap-2">
                                                {mapping.isEditing ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onSaveProductMappingRow(
                                                                index
                                                            )
                                                        }
                                                        className="p-1 text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
                                                        title="Save"
                                                    >
                                                        <Check className="w-4 h-4" />
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onEditProductMapping(
                                                                index
                                                            )
                                                        }
                                                        className="p-1 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                                                        title="Edit"
                                                    >
                                                        <Pencil className="w-4 h-4" />
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onDeleteProductMapping(
                                                            index
                                                        )
                                                    }
                                                    className="p-1 text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-300"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )

    // Footer buttons based on step
    const renderFooter = () => {
        if (wizardStep === 1) {
            return (
                <div className="flex justify-between gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <div className="flex gap-3">
                        <Button
                            variant="outline"
                            onClick={onSaveWithoutMapping}
                            loading={isSaving}
                            icon={<Save className="w-4 h-4" />}
                        >
                            {t(
                                'reinsurance.riProductConfig.saveWithoutMapping',
                                'Save Without Mapping'
                            )}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={onNextStep}
                            loading={isSaving}
                            icon={<ArrowRight className="w-4 h-4" />}
                        >
                            {t(
                                'reinsurance.riProductConfig.nextMapProducts',
                                'Next: Map Products'
                            )}
                        </Button>
                    </div>
                </div>
            )
        }

        return (
            <div className="flex justify-between gap-3">
                <Button
                    variant="outline"
                    onClick={() => setWizardStep(1)}
                    disabled={isSaving}
                    icon={<ArrowLeft className="w-4 h-4" />}
                >
                    {t('common.back', 'Back')}
                </Button>
                <div className="flex gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={onSaveProductMappings}
                        loading={isSaving}
                        icon={<Save className="w-4 h-4" />}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                wizardStep === 1
                    ? isEditMode
                        ? t(
                              'reinsurance.riProductConfig.editGroup',
                              'Edit Product Group'
                          )
                        : t(
                              'reinsurance.riProductConfig.addGroup',
                              'Add Product Group'
                          )
                    : t(
                          'reinsurance.riProductConfig.mapProducts',
                          'Map Products'
                      )
            }
            subtitle={
                wizardStep === 1
                    ? t(
                          'reinsurance.riProductConfig.step1',
                          'Step 1: Group Details'
                      )
                    : t(
                          'reinsurance.riProductConfig.step2',
                          'Step 2: Product Mapping'
                      )
            }
            headerIcon={<Package className="w-5 h-5" />}
            size="wide"
            contentClassName="px-6 py-5"
            footer={renderFooter()}
        >
            {/* Step Indicator */}
            <div className="flex items-center justify-center mb-6">
                <div className="flex items-center">
                    <div className="flex flex-col items-center gap-1">
                        <div
                            className={clsx(
                                'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium',
                                wizardStep >= 1
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-gray-200 dark:bg-gray-700 text-gray-500'
                            )}
                        >
                            1
                        </div>
                        <span
                            className={clsx(
                                'text-xs font-medium whitespace-nowrap',
                                wizardStep >= 1
                                    ? 'text-indigo-600 dark:text-indigo-400'
                                    : 'text-gray-400 dark:text-gray-500'
                            )}
                        >
                            {t(
                                'reinsurance.riProductConfig.step1',
                                'Group Details'
                            )}
                        </span>
                    </div>
                    <div className="w-175 h-1 bg-gray-200 dark:bg-gray-700 mx-2 mb-4">
                        <div
                            className={clsx(
                                'h-full transition-all duration-300',
                                wizardStep >= 2 ? 'bg-indigo-600 w-full' : 'w-0'
                            )}
                        />
                    </div>
                    <div className="flex flex-col items-center gap-1">
                        <div
                            className={clsx(
                                'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium',
                                wizardStep >= 2
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-gray-200 dark:bg-gray-700 text-gray-500'
                            )}
                        >
                            2
                        </div>
                        <span
                            className={clsx(
                                'text-xs font-medium whitespace-nowrap',
                                wizardStep >= 2
                                    ? 'text-indigo-600 dark:text-indigo-400'
                                    : 'text-gray-400 dark:text-gray-500'
                            )}
                        >
                            {t(
                                'reinsurance.riProductConfig.step2',
                                'Product Mapping'
                            )}
                        </span>
                    </div>
                </div>
            </div>

            {wizardStep === 1 ? renderStep1() : renderStep2()}
        </SlidePanel>
    )
}
