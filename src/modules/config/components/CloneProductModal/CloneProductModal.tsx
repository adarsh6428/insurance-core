/**
 * Clone Product Modal
 * Modal for cloning/copying an existing product with all its configurations
 */

import { useEffect, useMemo, useState } from 'react'
import {
    X,
    Copy,
    Package,
    CheckCircle,
    Info,
    Loader2,
    ArrowRight,
} from 'lucide-react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useConfigStore } from '../../store'
import { useCloneProduct } from '../../hooks/useProducts'
import {
    createCloneProductSchema,
    type CloneProductFormData,
} from '../../schemas/cloneProduct.schema'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'

export default function CloneProductModal() {
    const { cloneModalOpen, cloneSourceProduct, closeCloneModal } =
        useConfigStore()
    const cloneProduct = useCloneProduct()

    const schema = useMemo(
        () => createCloneProductSchema(cloneSourceProduct?.productname ?? ''),
        [cloneSourceProduct?.productname]
    )

    const defaultValues = useMemo<CloneProductFormData>(
        () => ({
            newProductName: `Copy of ${cloneSourceProduct?.productname ?? ''}`,
        }),
        [cloneSourceProduct?.productname]
    )

    const form = useForm<CloneProductFormData>({
        resolver: zodResolver(schema),
        defaultValues,
        mode: 'onBlur',
    })

    const [cloneSuccess, setCloneSuccess] = useState(false)
    const [clonedProductInfo, setClonedProductInfo] = useState<{
        productid: number
        productcode: string
    } | null>(null)

    // Reset form when modal opens with a new source product
    useEffect(() => {
        if (cloneModalOpen && cloneSourceProduct) {
            form.reset({
                newProductName: `Copy of ${cloneSourceProduct.productname}`,
            })
            setCloneSuccess(false)
            setClonedProductInfo(null)
        }
    }, [cloneModalOpen, cloneSourceProduct, form])

    // Don't render if modal is not open
    if (!cloneModalOpen || !cloneSourceProduct) {
        return null
    }

    const onValid = async (data: CloneProductFormData) => {
        try {
            const result = await cloneProduct.mutateAsync({
                sourceProductId: cloneSourceProduct.productid,
                newName: data.newProductName.trim(),
            })
            setClonedProductInfo(result)
            setCloneSuccess(true)
        } catch {
            // Error handling is done by the mutation via toast
        }
    }

    const handleClose = () => {
        closeCloneModal()
        form.reset({ newProductName: '' })
        setCloneSuccess(false)
        setClonedProductInfo(null)
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-gray-200 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                            <Copy className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                Clone Product
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Create a copy of an existing product
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleClose}
                        className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-5 space-y-5">
                    {cloneSuccess ? (
                        // Success State
                        <div className="text-center py-6">
                            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-4">
                                <CheckCircle className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                Product Cloned Successfully
                            </h3>
                            <p className="text-gray-500 dark:text-gray-400 mb-4">
                                The product has been cloned with all its
                                configurations.
                            </p>
                            {clonedProductInfo && (
                                <div className="bg-gray-50 dark:bg-slate-900 rounded-lg p-4 text-left mb-4">
                                    <div className="grid grid-cols-2 gap-3 text-sm">
                                        <div>
                                            <span className="text-gray-500 dark:text-gray-400">
                                                Product ID
                                            </span>
                                            <p className="font-medium text-gray-900 dark:text-gray-100">
                                                {clonedProductInfo.productid}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-gray-500 dark:text-gray-400">
                                                Product Code
                                            </span>
                                            <p className="font-medium text-gray-900 dark:text-gray-100 font-mono">
                                                {clonedProductInfo.productcode}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <button
                                onClick={handleClose}
                                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                            >
                                Done
                            </button>
                        </div>
                    ) : (
                        // Form State
                        <FormProvider {...form}>
                            <form
                                onSubmit={form.handleSubmit(onValid)}
                                className="space-y-4"
                            >
                                {/* Source Product Info */}
                                <div className="bg-gray-50 dark:bg-slate-900 rounded-xl p-4 border border-gray-200 dark:border-slate-700">
                                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-3">
                                        <Package className="w-4 h-4" />
                                        <span>Source Product</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-900-20 flex items-center justify-center">
                                            <Package className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                        </div>
                                        <div>
                                            <h4 className="font-medium text-gray-900 dark:text-gray-100">
                                                {cloneSourceProduct.productname}
                                            </h4>
                                            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                <span className="font-mono">
                                                    {
                                                        cloneSourceProduct.productcode
                                                    }
                                                </span>
                                                <span>•</span>
                                                <span>
                                                    {cloneSourceProduct.lobname}
                                                </span>
                                                <span>•</span>
                                                <span>
                                                    v
                                                    {cloneSourceProduct.version}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-center">
                                    <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-700 flex items-center justify-center">
                                        <ArrowRight className="w-4 h-4 text-gray-500 rotate-90" />
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <RHFTextInput<CloneProductFormData>
                                        name="newProductName"
                                        label="New Product Name"
                                        placeholder="Enter new product name"
                                        required
                                        size="sm"
                                    />
                                </div>

                                {/* Info Box */}
                                <div className="flex gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                    <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                    <div className="text-sm text-blue-700 dark:text-blue-300">
                                        <p className="font-medium mb-1">
                                            What gets cloned?
                                        </p>
                                        <ul className="text-blue-600 dark:text-blue-400 space-y-0.5">
                                            <li>
                                                • All keywords and their values
                                            </li>
                                            <li>
                                                • Rate tables and configurations
                                            </li>
                                            <li>• Formulas and calculations</li>
                                            <li>
                                                • Validation rules and
                                                dependencies
                                            </li>
                                            <li>
                                                • Coverage and risk mappings
                                            </li>
                                        </ul>
                                    </div>
                                </div>

                                {/* Footer */}
                                <div className="flex items-center justify-between pt-2">
                                    <button
                                        type="button"
                                        onClick={handleClose}
                                        className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={cloneProduct.isPending}
                                        className="flex items-center gap-2 px-5 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {cloneProduct.isPending ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Cloning...
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="w-4 h-4" />
                                                Clone Product
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </FormProvider>
                    )}
                </div>
            </div>
        </div>
    )
}
