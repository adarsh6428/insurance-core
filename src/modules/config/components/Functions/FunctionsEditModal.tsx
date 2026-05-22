import React, { useState, useMemo } from 'react'
import { Save, FunctionSquare } from 'lucide-react'
import { Button, Modal, Input, Select } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import {
    useSaveFunction,
    useLobData,
    useSubLobData,
} from '@/modules/config/hooks/useFunctions'
import { useTransactionMasters } from '@/hooks/queries/useAccountingConfig'
import { useProductList } from '@/modules/config/hooks'
import type { IFunctionsEditModalProps } from '@/modules/config/types'

// ============================================================================
// Component
// ============================================================================

export const FunctionsEditModal: React.FC<IFunctionsEditModalProps> = ({
    isOpen,
    onClose,
    functionData,
    mode,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedbackContext()
    const saveFunction = useSaveFunction()

    // Fetch LOB data using our new hook
    const { data: lobOptions = [], isLoading: isLobLoading } = useLobData()
    const { data: transactionData = [] } = useTransactionMasters()
    const { data: productsData } = useProductList({ page: 1, pageSize: 100 })

    // Form state
    const [formData, setFormData] = useState({
        functionname: functionData?.functionname || '',
        lob: functionData?.lob || '',
        sublob: functionData?.sublob || '',
        transactioncode: functionData?.transactioncode || '',
        productid: String(functionData?.productid || ''),
    })

    // Fetch Sub-LOB data based on selected LOB
    const { data: subLobOptions = [], isLoading: isSubLobLoading } =
        useSubLobData(formData.lob)

    const transactionCodeOptions = useMemo(
        () =>
            (transactionData || []).map((transaction) => ({
                value: transaction.transactioncode,
                label:
                    transaction.transactionname || transaction.transactioncode,
            })),
        [transactionData]
    )

    const productOptions = useMemo(
        () =>
            (productsData?.data || []).map((product) => ({
                value: String(product.productid),
                label:
                    product.productname ||
                    `${product.productcode} - ${product.productid}`,
            })),
        [productsData]
    )

    // Reset form when functionData changes
    React.useEffect(() => {
        if (functionData) {
            setFormData({
                functionname: functionData.functionname || '',
                lob: functionData.lob || '',
                sublob: functionData.sublob || '',
                transactioncode: functionData.transactioncode || '',
                productid: String(functionData.productid || ''),
            })
        } else {
            setFormData({
                functionname: '',
                lob: '',
                sublob: '',
                transactioncode: '',
                productid: '',
            })
        }
    }, [functionData])

    // Handle form field changes
    const handleInputChange = (field: string, value: string) => {
        setFormData((prev) => {
            const newData = { ...prev, [field]: value }
            // Clear sublob when lob changes (like other components)
            if (field === 'lob') {
                newData.sublob = ''
            }
            return newData
        })
    }

    // Validate form
    const validateForm = (): boolean => {
        // All fields are optional, no validation required
        return true
    }

    // Handle save
    const handleSave = async () => {
        if (!validateForm()) return

        // Convert productid to number for API
        const dataToSave = {
            ...formData,
            productid: Number(formData.productid),
            ...(mode === 'edit' && { id: functionData?.id }),
            // Preserve existing functionclasscode when editing so it doesn't get cleared
            ...(mode === 'edit' && {
                functionclasscode: functionData?.functionclasscode,
            }),
        }

        saveFunction.mutate(
            { data: dataToSave, mode },
            {
                onSuccess: () => {
                    showSuccess(
                        mode === 'edit'
                            ? t(
                                  'config.formula.functionUpdated',
                                  'Function updated successfully'
                              )
                            : t(
                                  'config.formula.functionCreated',
                                  'Function created successfully'
                              )
                    )
                    onClose()
                },
                onError: () => {
                    showError(
                        t(
                            'config.formula.errorSavingFunction',
                            'Error saving function'
                        )
                    )
                },
            }
        )
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                mode === 'edit'
                    ? t('config.formula.editFunction', 'Edit Function')
                    : t('config.formula.addFunction', 'Add Function')
            }
            icon={<FunctionSquare className="w-5 h-5" />}
            size="md"
        >
            <div className="space-y-4">
                {/* Function Name */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('config.formula.functionName', 'Function Name')}
                    </label>
                    <Input
                        value={formData.functionname}
                        onChange={(e) =>
                            handleInputChange('functionname', e.target.value)
                        }
                        placeholder={t(
                            'config.formula.enterFunctionName',
                            'Enter function name'
                        )}
                        disabled={saveFunction.isPending}
                    />
                </div>

                {/* LOB */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('config.formula.lob', 'LOB')}
                    </label>
                    <Select
                        value={formData.lob}
                        onChange={(value) =>
                            handleInputChange('lob', String(value))
                        }
                        options={lobOptions}
                        placeholder={t(
                            'config.formula.selectLob',
                            'Select LOB'
                        )}
                        disabled={saveFunction.isPending || isLobLoading}
                    />
                </div>

                {/* Sub LOB */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('config.formula.subLob', 'Sub LOB')}
                    </label>
                    <Select
                        value={formData.sublob}
                        onChange={(value) =>
                            handleInputChange('sublob', String(value))
                        }
                        options={subLobOptions}
                        placeholder={t(
                            'config.formula.selectSubLob',
                            'Select Sub LOB'
                        )}
                        disabled={saveFunction.isPending || isSubLobLoading}
                    />
                </div>

                {/* Transaction Code */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t(
                            'config.formula.transactionCode',
                            'Transaction Code'
                        )}
                    </label>
                    <Select
                        value={formData.transactioncode}
                        onChange={(value) =>
                            handleInputChange('transactioncode', String(value))
                        }
                        options={transactionCodeOptions}
                        placeholder={t(
                            'config.formula.selectTransactionCode',
                            'Select transaction code'
                        )}
                        disabled={saveFunction.isPending}
                    />
                </div>

                {/* Product ID */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('config.formula.productId', 'Product ID')}
                    </label>
                    <Select
                        value={formData.productid}
                        onChange={(value) =>
                            handleInputChange('productid', String(value))
                        }
                        options={productOptions}
                        placeholder={t(
                            'config.formula.selectProduct',
                            'Select Product'
                        )}
                        disabled={saveFunction.isPending}
                    />
                </div>
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
                <Button
                    variant="outline"
                    onClick={onClose}
                    disabled={saveFunction.isPending}
                >
                    {t('common.cancel', 'Cancel')}
                </Button>
                <Button
                    variant="primary"
                    onClick={handleSave}
                    disabled={saveFunction.isPending}
                    loading={saveFunction.isPending}
                    icon={<Save className="w-4 h-4" />}
                >
                    {saveFunction.isPending
                        ? t('common.saving', 'Saving...')
                        : mode === 'edit'
                          ? t('common.update', 'Update')
                          : t('common.create', 'Create')}
                </Button>
            </div>
        </Modal>
    )
}

export default FunctionsEditModal
