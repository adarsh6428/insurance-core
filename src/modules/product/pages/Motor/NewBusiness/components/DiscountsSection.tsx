/**
 * DiscountsSection
 * Green-tinted accordion section showing available discounts.
 * Collapsed by default — expand to see discount cards.
 */
import { Tag } from 'lucide-react'
import React, { useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { AccordionItem } from '@/components/ui/Accordion'
import type { ProductConfig } from '@/services/productConfig/types'

import { ADDON_CARD_GRID_CLASS } from '../../constants/motor'
import type { IMotorAddOn } from '../../types/motor.types'
import { AddOnCard } from './AddOnCard'

interface IDiscountsSectionProps {
    discounts: IMotorAddOn[]
    selectedAddOns: string[]
    onToggle: (code: string) => void
    addOnInputValues: Record<string, Record<string, string>>
    onAddOnInputChange: (
        addOnCode: string,
        keyword: string,
        value: string
    ) => void
    productConfig?: ProductConfig | null
    formValues?: Record<string, string>
}

export const DiscountsSection: React.FC<IDiscountsSectionProps> = ({
    discounts,
    selectedAddOns,
    onToggle,
    addOnInputValues,
    onAddOnInputChange,
    productConfig,
    formValues,
}) => {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)

    const selectedCount = discounts.filter((a) =>
        selectedAddOns.includes(a.addOnCode)
    ).length

    return (
        <div className="rounded-xl border border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-900/10 overflow-hidden">
            <AccordionItem
                id="discounts-section"
                isOpen={isOpen}
                onToggle={() => setIsOpen((v) => !v)}
                header={
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-green-100 dark:bg-green-900/40">
                            <Tag className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-green-800 dark:text-green-300">
                                {t(
                                    'motor.discounts.title',
                                    'Discounts & Savings'
                                )}
                            </p>
                            <p className="text-xs text-green-600 dark:text-green-500">
                                {t(
                                    'motor.discounts.subtitle',
                                    'Apply applicable discounts to reduce your premium'
                                )}
                            </p>
                        </div>
                        {selectedCount > 0 && (
                            <span className="mr-3 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300">
                                {selectedCount}{' '}
                                {t('motor.addons.selected', 'selected')}
                            </span>
                        )}
                    </div>
                }
            >
                <div className={`px-5 pb-5 pt-1 ${ADDON_CARD_GRID_CLASS}`}>
                    {discounts.map((addOn) => (
                        <AddOnCard
                            key={addOn.addOnCode}
                            addOn={addOn}
                            isSelected={selectedAddOns.includes(
                                addOn.addOnCode
                            )}
                            onToggle={onToggle}
                            colorClass="green"
                            inputValues={
                                addOnInputValues[addOn.addOnCode] ?? {}
                            }
                            onInputChange={(kw, val) =>
                                onAddOnInputChange(addOn.addOnCode, kw, val)
                            }
                            productConfig={productConfig}
                            formValues={formValues}
                        />
                    ))}
                </div>
            </AccordionItem>
        </div>
    )
}
