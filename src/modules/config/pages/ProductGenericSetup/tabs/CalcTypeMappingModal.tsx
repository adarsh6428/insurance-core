/**
 * Calculation Type Mapping Modal
 * Used by AddOnManagement tab for HLTH LOB riders
 */

import { useEffect, useState } from 'react'
import { MinusCircle, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IRiderRow,
    ICalcTypeMappingRow,
    ICalcTypeMappingModalProps,
} from '@/modules/config/types/ProductGenericSetup/addOnManagement.types'

const COVERAGE_TYPE_OPTIONS = [
    { label: 'Individual', value: 'INDI' },
    { label: 'Family Floater', value: 'INFF' },
    { label: 'Family Individual', value: 'INFI' },
]

const CALCULATION_TYPE_OPTIONS = [
    { label: 'Policy Detail', value: 'POLICY_DETAIL' },
    { label: 'Insured Detail', value: 'INSURED_DETAIL' },
]

export const CalcTypeMappingModal: React.FC<ICalcTypeMappingModalProps> = ({
    isOpen,
    onClose,
    riderRow,
    onSave,
    mappings: initialMappings,
    isLoading = false,
    isSaving: externalIsSaving = false,
}) => {
    const { t } = useTranslation()
    const [mappings, setMappings] = useState<ICalcTypeMappingRow[]>([])
    const [internalIsSaving, setInternalIsSaving] = useState(false)

    // Use external isSaving if provided, otherwise use internal
    const isSaving = externalIsSaving || internalIsSaving

    // Update mappings when prop changes
    useEffect(() => {
        if (initialMappings.length > 0) {
            setMappings(initialMappings)
        }
    }, [initialMappings])

    const handleAddRow = () => {
        setMappings((prev) => [
            ...prev,
            {
                id: crypto.randomUUID(),
                coverageType: '',
                calculationType: 'INSURED_DETAIL',
            },
        ])
    }

    const handleRemoveRow = (id: string) => {
        setMappings((prev) => prev.filter((row) => row.id !== id))
    }

    const handleFieldChange = (
        id: string,
        field: 'coverageType' | 'calculationType',
        value: string
    ) => {
        setMappings((prev) =>
            prev.map((row) =>
                row.id === id ? { ...row, [field]: value } : row
            )
        )
    }

    const handleSave = async () => {
        if (!riderRow) return
        setInternalIsSaving(true)
        try {
            await onSave(riderRow, mappings)
        } finally {
            setInternalIsSaving(false)
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.products.addOnManagement.mappingForCalcType',
                'Mapping For Calculation Type'
            )}
            size="lg"
            footer={
                <div className="flex justify-end">
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleSave}
                        loading={isSaving}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-3 p-2 relative">
                {/* Loading Overlay */}
                {isLoading && (
                    <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 flex items-center justify-center z-10">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                    </div>
                )}

                {/* Header */}
                <div className="grid grid-cols-[1fr_1fr_40px] gap-3 px-2 py-2 bg-gray-100 dark:bg-gray-700 rounded-md">
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 text-center">
                        {t(
                            'config.products.addOnManagement.coverageType',
                            'Coverage Type'
                        )}
                    </span>
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 text-center">
                        {t(
                            'config.products.addOnManagement.calculationType',
                            'Calculation Type'
                        )}
                    </span>
                    <span />
                </div>

                {/* Rows */}
                {mappings.map((row) => (
                    <div
                        key={row.id}
                        className="grid grid-cols-[1fr_1fr_40px] gap-3 items-center"
                    >
                        <Select
                            value={row.coverageType}
                            options={COVERAGE_TYPE_OPTIONS}
                            onChange={(val) =>
                                handleFieldChange(
                                    row.id,
                                    'coverageType',
                                    String(val)
                                )
                            }
                            placeholder={t(
                                'config.products.addOnManagement.selectCoverage',
                                'Select Coverage'
                            )}
                            size="sm"
                        />
                        <Select
                            value={row.calculationType}
                            options={CALCULATION_TYPE_OPTIONS}
                            onChange={(val) =>
                                handleFieldChange(
                                    row.id,
                                    'calculationType',
                                    String(val)
                                )
                            }
                            size="sm"
                        />
                        <button
                            type="button"
                            onClick={() => handleRemoveRow(row.id)}
                            className="flex items-center justify-center text-orange-500 hover:text-orange-700 transition-colors"
                            aria-label="Remove row"
                        >
                            <MinusCircle className="w-5 h-5" />
                        </button>
                    </div>
                ))}

                {/* Add Item */}
                <div className="flex justify-end">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleAddRow}
                        className="text-primary-600"
                    >
                        <Plus className="w-4 h-4 mr-1" />
                        {t(
                            'config.products.addOnManagement.addItem',
                            '+ Add Item'
                        )}
                    </Button>
                </div>
            </div>
        </Modal>
    )
}
