import { useEffect, useRef, useState, useMemo } from 'react'
import { Save } from 'lucide-react'
import { useForm, FormProvider, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/Button'
import DocumentUpload from '@/components/ui/DocumentUpload'
import type { UploadedDocument } from '@/components/ui/DocumentUpload'
import { RadioButton } from '@/components/ui/RadioButton'
import {
    RHFTextInput,
    RHFDropdown,
    RHFTextarea,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store'
import { getSelectedConfig } from '@/utils/apiClient'
import toast from '@/utils/toast'

import { useProductDetails } from '../../../hooks/ProductGenericSetup/useBasicInformation'
import { BasicInformationService } from '../../../services/ProductGenericSetup/basicInformationService'
import {
    basicInformationSchema,
    type BasicInformationFormData,
} from '../../../schemas/basicInformation.schema'
import type {
    ITabProps,
    ProductMasterRecord,
} from '../../../types/ProductGenericSetup/types'
import { useQuery } from '@tanstack/react-query'
import { functionsService } from '../../../services/functionsService'

// Simplified hooks that return all options without conditional filtering
const useSimpleLobData = () => {
    return useQuery({
        queryKey: ['simple-lob'],
        queryFn: () => functionsService.getLob(),
        select: (data: unknown) => {
            const typedData = data as {
                response: {
                    fieldvaluecoderesponse: {
                        validoptions: {
                            keyworddisplay: string
                            keywordvalue: string
                        }[]
                    }[]
                }
            }
            if (
                !typedData?.response?.fieldvaluecoderesponse?.[0]?.validoptions
            ) {
                return []
            }
            return typedData.response.fieldvaluecoderesponse[0].validoptions.map(
                (option: { keyworddisplay: string; keywordvalue: string }) => ({
                    label: option.keyworddisplay,
                    value: option.keywordvalue,
                })
            )
        },
        staleTime: 5 * 60 * 1000,
    })
}

const useSimpleSubLobData = () => {
    return useQuery({
        queryKey: ['simple-sublob'],
        queryFn: () => functionsService.getSubLob(''),
        select: (data: unknown) => {
            const typedData = data as {
                response: {
                    fieldvaluecoderesponse: {
                        validoptions: {
                            keyworddisplay: string
                            keywordvalue: string
                        }[]
                    }[]
                }
            }
            if (
                !typedData?.response?.fieldvaluecoderesponse?.[0]?.validoptions
            ) {
                return []
            }
            return typedData.response.fieldvaluecoderesponse[0].validoptions.map(
                (option: { keyworddisplay: string; keywordvalue: string }) => ({
                    label: option.keyworddisplay,
                    value: option.keywordvalue,
                })
            )
        },
        staleTime: 5 * 60 * 1000,
    })
}

const DEFAULT_VALUES: BasicInformationFormData = {
    productType: '',
    productId: '',
    productName: '',
    version: '',
    uin: '',
    lob: '',
    subLob: '',
    launchDate: '',
    description: '',
    isProductLocked: false,
}

export const BasicInformation: React.FC<ITabProps> = ({ onSave }) => {
    const { t } = useTranslation()
    const [productImage, setProductImage] = useState<UploadedDocument | null>(
        null
    )
    const authData = useAuthStore()
    const { productid, sublob, lob } = getSelectedConfig()

    // Fetch LOB and SubLOB data using simplified hooks (no conditional filtering)
    const { data: lobOptions = [], isLoading: isLobLoading } =
        useSimpleLobData()
    const { data: subLobOptions = [], isLoading: isSubLobLoading } =
        useSimpleSubLobData()

    const {
        data: productData,
        isLoading: isProductLoading,
        error,
    } = useProductDetails(lob ?? '', sublob ?? '', String(productid))

    // Set default values based on session data
    const defaultValues = useMemo(
        () => ({
            ...DEFAULT_VALUES,
            lob: lob || '',
            subLob: sublob || '',
        }),
        [lob, sublob]
    )

    const form = useForm<BasicInformationFormData>({
        resolver: zodResolver(basicInformationSchema),
        defaultValues,
        mode: 'onBlur',
    })

    const lobValue = form.watch('lob')

    // Update form when session data changes using useMemo for better performance
    const sessionDefaults = useMemo(() => {
        if (lob || sublob) {
            return {
                lob: lob || '',
                subLob: sublob || '',
            }
        }
        return {}
    }, [lob, sublob])

    useEffect(() => {
        if (sessionDefaults.lob) {
            form.setValue('lob', sessionDefaults.lob)
        }
        if (sessionDefaults.subLob) {
            form.setValue('subLob', sessionDefaults.subLob)
        }
    }, [sessionDefaults, form])

    const prevLobRef = useRef(lobValue)
    useEffect(() => {
        if (prevLobRef.current !== lobValue) {
            form.setValue('subLob', '')
            prevLobRef.current = lobValue
        }
    }, [lobValue, form])

    // Populate form when API data loads
    useEffect(() => {
        if (productData && productData.length > 0) {
            const data = productData[0] as ProductMasterRecord
            form.reset({
                productType: data.prodtype || '',
                productId: data.productid?.toString() || '',
                productName: data.productname || '',
                version: data.version || '',
                uin: data.productuin || '',
                lob: data.lob || '',
                subLob: data.sublob || '',
                launchDate: data.fromeffectivedate || '',
                description: data.description || '',
                isProductLocked: data.islocked || false,
            })
        }
    }, [productData, form])

    const onValid = async (data: BasicInformationFormData) => {
        try {
            const payload: ProductMasterRecord = {
                productid: parseInt(data.productId),
                version: data.version || null,
                productname: data.productName,
                productuin: data.uin || null,
                effectivetilldate: null,
                prodtype: data.productType,
                effectivefromdate: null,
                fromeffectivedate: data.launchDate,
                description: data.description,
                imageurl: null,
                url: null,
                shortform: null,
                islocked: data.isProductLocked || false,
                regcode: authData.selectedConfig.regcode,
                status: 'ACTV',
                lob: data.lob,
                sublob: data.subLob,
                companycode: authData.selectedConfig.companycode,
                metadata: null,
                toeffectivedate: null,
            }

            const response =
                await BasicInformationService.updateProductDetails(payload)

            if (response?.data?.statusCode === 200) {
                toast.success(
                    t(
                        'config.products.productUpdatedSuccessfully',
                        'Product updated successfully'
                    )
                )
                onSave({ ...data, productImage })
            } else {
                toast.error(
                    t(
                        'config.products.failedToUpdateProduct',
                        'Failed to update product'
                    )
                )
            }
        } catch {
            toast.error(
                t(
                    'config.products.failedToSaveProduct',
                    'Failed to save product'
                )
            )
        }
    }

    return (
        <>
            {isProductLoading ? (
                <div className="flex items-center justify-center p-8">
                    <div className="text-gray-500 dark:text-gray-400">
                        {t(
                            'config.products.loadingProductDetails',
                            'Loading product details...'
                        )}
                    </div>
                </div>
            ) : error ? (
                <div className="flex items-center justify-center p-8">
                    <div className="text-red-500 dark:text-red-400">
                        {t('config.products.error', 'Error')}: {String(error)}
                    </div>
                </div>
            ) : (
                <FormProvider {...form}>
                    <div className="space-y-2">
                        {/* Form Section */}
                        <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-3 sm:p-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                                <RHFTextInput<BasicInformationFormData>
                                    name="productType"
                                    label={t(
                                        'config.products.productType',
                                        'Product Type'
                                    )}
                                    placeholder={t(
                                        'config.products.enterProductType',
                                        'Enter product type'
                                    )}
                                    size="sm"
                                    required
                                />

                                <RHFTextInput<BasicInformationFormData>
                                    name="productId"
                                    label={t(
                                        'config.products.productId',
                                        'Product ID'
                                    )}
                                    placeholder={t(
                                        'config.products.enterProductId',
                                        'Enter product ID'
                                    )}
                                    size="sm"
                                    disabled
                                    required
                                />

                                <RHFTextInput<BasicInformationFormData>
                                    name="productName"
                                    label={t(
                                        'config.products.productName',
                                        'Product Name'
                                    )}
                                    placeholder={t(
                                        'config.products.enterProductName',
                                        'Enter product name'
                                    )}
                                    required
                                    size="sm"
                                />

                                <RHFTextInput<BasicInformationFormData>
                                    name="version"
                                    label={t(
                                        'config.products.version',
                                        'Version'
                                    )}
                                    placeholder={t(
                                        'config.products.enterVersion',
                                        'Enter version'
                                    )}
                                    size="sm"
                                    required
                                />

                                <RHFTextInput<BasicInformationFormData>
                                    name="uin"
                                    label={t('config.products.uin', 'UIN')}
                                    placeholder={t(
                                        'config.products.enterUin',
                                        'Enter UIN'
                                    )}
                                    size="sm"
                                />

                                <RHFDropdown<BasicInformationFormData>
                                    name="lob"
                                    label={t('config.products.lob', 'LOB')}
                                    options={lobOptions}
                                    placeholder={t(
                                        'config.products.selectLob',
                                        'Select LOB'
                                    )}
                                    disabled={isLobLoading}
                                    size="sm"
                                    required
                                />

                                <RHFDropdown<BasicInformationFormData>
                                    name="subLob"
                                    label={t(
                                        'config.products.subLob',
                                        'Sub LOB'
                                    )}
                                    options={subLobOptions}
                                    placeholder={t(
                                        'config.products.selectSubLob',
                                        'Select Sub LOB'
                                    )}
                                    disabled={isSubLobLoading}
                                    size="sm"
                                />

                                <RHFDateInput<BasicInformationFormData>
                                    name="launchDate"
                                    label={t(
                                        'config.products.launchDate',
                                        'Launch Date'
                                    )}
                                    storeAsString
                                    size="sm"
                                    required
                                />

                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                        {t(
                                            'config.products.isProductLocked',
                                            'Is Product Locked'
                                        )}
                                    </label>
                                    <Controller
                                        name="isProductLocked"
                                        control={form.control}
                                        render={({ field }) => (
                                            <RadioButton
                                                value={
                                                    field.value
                                                        ? 'true'
                                                        : 'false'
                                                }
                                                onChange={(value) =>
                                                    field.onChange(
                                                        value === 'true'
                                                    )
                                                }
                                                options={[
                                                    {
                                                        value: 'true',
                                                        label: t(
                                                            'common.yes',
                                                            'Yes'
                                                        ),
                                                    },
                                                    {
                                                        value: 'false',
                                                        label: t(
                                                            'common.no',
                                                            'No'
                                                        ),
                                                    },
                                                ]}
                                            />
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="mt-4 sm:mt-6">
                                <RHFTextarea<BasicInformationFormData>
                                    name="description"
                                    label={t(
                                        'config.products.description',
                                        'Description'
                                    )}
                                    placeholder={t(
                                        'config.products.enterProductDescription',
                                        'Enter product description'
                                    )}
                                    rows={4}
                                />
                            </div>
                        </div>

                        {/* Image Upload Section */}
                        <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-3 sm:p-4">
                            <DocumentUpload
                                label={t(
                                    'config.products.productImage',
                                    'Product Image'
                                )}
                                documentType="PRODUCT_IMAGE"
                                acceptedFormats=".png,.jpg,.jpeg,.gif"
                                maxSizeMB={5}
                                currentDocument={productImage}
                                onUpload={(doc) => setProductImage(doc)}
                                onRemove={() => setProductImage(null)}
                                helperText={t(
                                    'config.products.imageHelperText',
                                    'Upload product image for better visual representation'
                                )}
                            />
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col sm:flex-row justify-end items-start sm:items-center gap-3 p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                            <Button
                                onClick={form.handleSubmit(onValid)}
                                icon={<Save />}
                                variant="primary"
                                className="w-full sm:w-auto"
                            >
                                {t('common.saveChanges', 'Save Changes')}
                            </Button>
                        </div>
                    </div>
                </FormProvider>
            )}
        </>
    )
}
