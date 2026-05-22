/**
 * Basic Info Step
 * First step of the Product Wizard - Product details
 */

import { useMemo, useEffect, useRef } from 'react'
import { useFormContext, Controller } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    Package,
    FileText,
    Calendar,
    Lock,
    Unlock,
    Upload,
    Image,
    Tag,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getUniqueLobs, getSubLobsByLob } from '@/services/lobService'
import {
    RHFTextInput,
    RHFTextarea,
    RHFDropdown,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'
import type { ProductWizardFormData } from '../../schemas/productWizard.schema'

// ============================================================================
// Main Component
// ============================================================================

export default function BasicInfoStep() {
    const { t } = useTranslation()
    const { watch, setValue, control } = useFormContext<ProductWizardFormData>()

    // Fetch LOB/SubLOB master
    const { data: lobSubLobData = [], isLoading: lobsLoading } =
        useLobSubLobMaster()

    const lobList = useMemo(
        () =>
            getUniqueLobs(lobSubLobData).filter(
                (lob) => lob.value !== 'ALL' && lob.value !== 'all'
            ),
        [lobSubLobData]
    )

    const lobcode = watch('lobcode')
    const islocked = watch('islocked')

    const prevLobRef = useRef(lobcode)
    useEffect(() => {
        if (prevLobRef.current !== lobcode) {
            setValue('sublobcode', '', { shouldDirty: true })
            prevLobRef.current = lobcode
        }
    }, [lobcode, setValue])

    const filteredSublobs = useMemo(() => {
        if (!lobcode) return []
        return getSubLobsByLob(lobSubLobData, lobcode)
    }, [lobSubLobData, lobcode])

    // Product type options
    const productTypes = [
        {
            value: 'PRODUCT' as const,
            label: t('config.products.type.product', 'Product'),
            icon: Package,
        },
        {
            value: 'RIDER' as const,
            label: t('config.products.type.rider', 'Rider'),
            icon: Tag,
        },
        {
            value: 'COMBO' as const,
            label: t('config.products.type.combo', 'Combo'),
            icon: FileText,
        },
    ]

    const producttype = watch('producttype')

    return (
        <div className="space-y-8">
            {/* Product Type Selection */}
            <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Package className="w-5 h-5 text-primary-500" />
                    {t('config.wizard.basicInfo.productType', 'Product Type')}
                </h3>
                <div className="grid grid-cols-3 gap-4">
                    {productTypes.map((type) => {
                        const Icon = type.icon
                        const isSelected = producttype === type.value
                        return (
                            <button
                                key={type.value}
                                type="button"
                                onClick={() =>
                                    setValue('producttype', type.value, {
                                        shouldDirty: true,
                                    })
                                }
                                className={clsx(
                                    'relative p-4 rounded-xl border-2 transition-all duration-200 text-left',
                                    isSelected
                                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20'
                                        : 'border-gray-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                                )}
                            >
                                <div
                                    className={clsx(
                                        'w-10 h-10 rounded-lg flex items-center justify-center mb-3',
                                        isSelected
                                            ? 'bg-primary-500 text-white'
                                            : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
                                    )}
                                >
                                    <Icon className="w-5 h-5" />
                                </div>
                                <div className="font-medium text-gray-900 dark:text-white">
                                    {type.label}
                                </div>
                                {isSelected && (
                                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center">
                                        <svg
                                            className="w-3 h-3 text-white"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={3}
                                                d="M5 13l4 4L19 7"
                                            />
                                        </svg>
                                    </div>
                                )}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Product Details */}
            <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary-500" />
                    {t(
                        'config.wizard.basicInfo.productDetails',
                        'Product Details'
                    )}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                        <RHFTextInput<ProductWizardFormData>
                            name="productname"
                            label={t(
                                'config.wizard.basicInfo.productName',
                                'Product Name'
                            )}
                            placeholder={t(
                                'config.wizard.basicInfo.productNamePlaceholder',
                                'Enter product name'
                            )}
                            required
                        />
                    </div>

                    <RHFTextInput<ProductWizardFormData>
                        name="productcode"
                        label={t(
                            'config.wizard.basicInfo.productCode',
                            'Product Code'
                        )}
                        placeholder={t(
                            'config.wizard.basicInfo.productCodePlaceholder',
                            'e.g., FIRE_CPIP'
                        )}
                        helperText={t(
                            'config.wizard.basicInfo.productCodeHint',
                            'Auto-generated if left empty'
                        )}
                    />

                    <RHFTextInput<ProductWizardFormData>
                        name="uin"
                        label={t(
                            'config.wizard.basicInfo.uin',
                            'UIN (Unique Identification Number)'
                        )}
                        placeholder={t(
                            'config.wizard.basicInfo.uinPlaceholder',
                            'Enter UIN'
                        )}
                    />

                    <RHFDropdown<ProductWizardFormData>
                        name="lobcode"
                        label={t(
                            'config.wizard.basicInfo.lob',
                            'Line of Business'
                        )}
                        options={lobList}
                        placeholder={t(
                            'config.wizard.basicInfo.selectLob',
                            'Select LOB'
                        )}
                        disabled={lobsLoading}
                        required
                    />

                    <RHFDropdown<ProductWizardFormData>
                        name="sublobcode"
                        label={t('config.wizard.basicInfo.subLob', 'Sub LOB')}
                        options={filteredSublobs}
                        placeholder={t(
                            'config.wizard.basicInfo.selectSubLob',
                            'Select Sub LOB'
                        )}
                        disabled={!lobcode || lobsLoading}
                        required
                    />
                </div>
            </div>

            {/* Dates & Description */}
            <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary-500" />
                    {t(
                        'config.wizard.basicInfo.datesAndDescription',
                        'Dates & Description'
                    )}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <RHFDateInput<ProductWizardFormData>
                        name="effectivedate"
                        label={t(
                            'config.wizard.basicInfo.effectiveDate',
                            'Effective Date'
                        )}
                        storeAsString
                    />

                    <RHFDateInput<ProductWizardFormData>
                        name="expirydate"
                        label={t(
                            'config.wizard.basicInfo.expiryDate',
                            'Expiry Date'
                        )}
                        storeAsString
                    />

                    <div className="md:col-span-2">
                        <RHFTextarea<ProductWizardFormData>
                            name="description"
                            label={t(
                                'config.wizard.basicInfo.description',
                                'Description'
                            )}
                            placeholder={t(
                                'config.wizard.basicInfo.descriptionPlaceholder',
                                'Enter product description'
                            )}
                            rows={3}
                        />
                    </div>
                </div>
            </div>

            {/* Product Image & Lock Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Product Image Upload */}
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                        <Image className="w-5 h-5 text-primary-500" />
                        {t(
                            'config.wizard.basicInfo.productImage',
                            'Product Image'
                        )}
                    </h3>
                    <Controller
                        name="imageurl"
                        control={control}
                        render={({ field }) => (
                            <div
                                className={clsx(
                                    'relative border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer',
                                    'border-gray-200 dark:border-slate-600',
                                    'hover:border-primary-400 dark:hover:border-primary-500',
                                    'bg-gray-50 dark:bg-slate-700/50'
                                )}
                            >
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg"
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0]
                                        if (file) field.onChange(file.name)
                                    }}
                                />
                                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                <p className="text-sm text-gray-600 dark:text-gray-300">
                                    {t(
                                        'config.wizard.basicInfo.uploadHint',
                                        'Click to upload or drag and drop'
                                    )}
                                </p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                    {t(
                                        'config.wizard.basicInfo.imageFormat',
                                        'PNG or JPEG file'
                                    )}
                                </p>
                                {field.value && (
                                    <p className="text-sm text-primary-600 dark:text-primary-400 mt-2">
                                        {field.value}
                                    </p>
                                )}
                            </div>
                        )}
                    />
                </div>

                {/* Lock Status */}
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                        {islocked ? (
                            <Lock className="w-5 h-5 text-primary-500" />
                        ) : (
                            <Unlock className="w-5 h-5 text-primary-500" />
                        )}
                        {t('config.wizard.basicInfo.lockStatus', 'Lock Status')}
                    </h3>
                    <button
                        type="button"
                        onClick={() =>
                            setValue('islocked', !islocked, {
                                shouldDirty: true,
                            })
                        }
                        className={clsx(
                            'w-full p-4 rounded-xl border-2 transition-all text-left flex items-center gap-4',
                            islocked
                                ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                                : 'border-gray-200 dark:border-slate-600 hover:border-gray-300 dark:hover:border-slate-500'
                        )}
                    >
                        <div
                            className={clsx(
                                'w-12 h-12 rounded-xl flex items-center justify-center',
                                islocked
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
                            )}
                        >
                            {islocked ? (
                                <Lock className="w-6 h-6" />
                            ) : (
                                <Unlock className="w-6 h-6" />
                            )}
                        </div>
                        <div>
                            <div className="font-medium text-gray-900 dark:text-white">
                                {islocked
                                    ? t(
                                          'config.wizard.basicInfo.productLocked',
                                          'Product Locked'
                                      )
                                    : t(
                                          'config.wizard.basicInfo.productUnlocked',
                                          'Product Unlocked'
                                      )}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                {islocked
                                    ? t(
                                          'config.wizard.basicInfo.lockedHint',
                                          'No further changes allowed'
                                      )
                                    : t(
                                          'config.wizard.basicInfo.unlockedHint',
                                          'Configuration can be modified'
                                      )}
                            </div>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    )
}
