/**
 * WopConfigSidebar — SlidePanel for WOP (Waiver of Premium) configuration
 * Shows Individual Calculation toggle, Individual Validation toggle,
 * and a multi-select for Products to be Waived.
 */
import { useState, useEffect } from 'react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { Select } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IRiderRow,
    IWopConfig,
    ToggleRowProps,
    WopConfigSidebarProps,
} from '@/modules/config/types/ProductGenericSetup/addOnManagement.types'

export const WopConfigSidebar: React.FC<WopConfigSidebarProps> = ({
    isOpen,
    onClose,
    riderRow,
    productOptions,
    isSaving,
    onSave,
}) => {
    const { t } = useTranslation()
    const [calcIndividual, setCalcIndividual] = useState(false)
    // const [valIndividual, setValIndividual] = useState(false)
    const [selectedProducts, setSelectedProducts] = useState<string[]>([])

    // Reset form when sidebar opens with rider data
    useEffect(() => {
        if (isOpen && riderRow) {
            setCalcIndividual(riderRow.wopcalcindividual)
            // setValIndividual(riderRow.wopvalindividual)
            setSelectedProducts(
                riderRow.wopproducts
                    ? riderRow.wopproducts.split(',').filter(Boolean)
                    : []
            )
        }
    }, [isOpen, riderRow])

    const handleSave = () => {
        onSave({
            wopcalcindividual: calcIndividual,
            // wopvalindividual: valIndividual,
            wopproducts: selectedProducts,
        })
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.products.addOnManagement.wopConfiguration',
                'WOP Configuration'
            )}
            size="sm"
            position="right"
            footer={
                <div className="flex justify-end w-full">
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleSave}
                        loading={isSaving}
                    >
                        {t(
                            'config.products.addOnManagement.saveConfiguration',
                            'Save Configuration'
                        )}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4 p-4">
                {/* Individual Calculation Toggle */}
                <ToggleRow
                    label={t(
                        'config.products.addOnManagement.individualCalculation',
                        'Individual Calculation'
                    )}
                    checked={calcIndividual}
                    onChange={setCalcIndividual}
                />

                {/* Individual Validation Toggle */}
                {/* <ToggleRow
                    label={t(
                        'config.products.addOnManagement.individualValidation',
                        'Individual Validation'
                    )}
                    checked={valIndividual}
                    onChange={setValIndividual}
                /> */}

                {/* Products to be Waived */}
                <Select
                    multiSelect={true}
                    value={selectedProducts}
                    onChange={(val) => setSelectedProducts(val as string[])}
                    options={productOptions}
                    label={t(
                        'config.products.addOnManagement.productsToBeWaived',
                        'Products to be Waived'
                    )}
                    placeholder={t(
                        'config.products.addOnManagement.selectProducts',
                        'Select products'
                    )}
                    size="sm"
                />
            </div>
        </SlidePanel>
    )
}

// ─── Toggle Row ──────────────────────────────────────────────────────────────

const ToggleRow: React.FC<ToggleRowProps> = ({ label, checked, onChange }) => (
    <div className="flex items-center justify-between px-3 py-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <Switch checked={checked} onChange={onChange} size="sm" />
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {label}
        </span>
    </div>
)
