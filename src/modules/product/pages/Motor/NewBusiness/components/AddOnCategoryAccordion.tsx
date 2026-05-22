/**
 * Add-On Category Accordion
 * Groups add-ons by category in expandable accordion sections.
 * Categories come from add-on metadata (uisubsection) or coveragegroup fallback.
 */
import { Star } from 'lucide-react'
import React, { useMemo, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { AccordionItem } from '@/components/ui/Accordion'
import type { ProductConfig } from '@/services/productConfig/types'

import {
    MOTOR_ADDON_CATEGORIES,
    COVERAGE_GROUP_TO_CATEGORY,
    ADDON_CARD_GRID_CLASS,
} from '../../constants/motor'
import type { IMotorAddOn, MotorAddOnCategory } from '../../types/motor.types'
import { AddOnCard } from './AddOnCard'

const CATEGORY_ORDER: MotorAddOnCategory[] = [
    'OD_COVERS',
    'TP_COVERS',
    'PA_COVERS',
    'LEGAL_LIABILITY',
    'ASSISTANCE',
    'LIFESTYLE',
    'EV_COVERS',
    'DISCOUNTS',
]

// Popular add-on codes always shown prominently
const POPULAR_CODES = new Set(['DEPCVR', 'ENGINEGUARD', 'RSABASIC', 'RTI'])

function resolveCategory(addOn: IMotorAddOn): MotorAddOnCategory {
    if (addOn.category) return addOn.category
    const fromGroup = addOn.coveragegroup
        ? COVERAGE_GROUP_TO_CATEGORY[addOn.coveragegroup]
        : undefined
    return (fromGroup as MotorAddOnCategory | undefined) ?? 'LIFESTYLE'
}

interface IAddOnCategoryAccordionProps {
    addOns: IMotorAddOn[]
    selectedAddOns: string[]
    onToggle: (addOnCode: string) => void
    fuelType?: string
    addOnInputValues: Record<string, Record<string, string>>
    onAddOnInputChange: (
        addOnCode: string,
        keyword: string,
        value: string
    ) => void
    productConfig?: ProductConfig | null
    formValues?: Record<string, string>
}

const AddOnCategoryAccordion: React.FC<IAddOnCategoryAccordionProps> = ({
    addOns,
    selectedAddOns,
    onToggle,
    fuelType,
    addOnInputValues,
    onAddOnInputChange,
    productConfig,
    formValues,
}) => {
    const { t } = useTranslation()
    const isEV = fuelType?.toUpperCase() === 'ELECTRIC'

    // State: which categories are open (default: all open)
    const [openCategories, setOpenCategories] = useState<
        Set<MotorAddOnCategory>
    >(new Set(CATEGORY_ORDER))

    const toggleCategory = (cat: MotorAddOnCategory) => {
        setOpenCategories((prev) => {
            const next = new Set(prev)
            if (next.has(cat)) next.delete(cat)
            else next.add(cat)
            return next
        })
    }

    // Popular add-ons shown at the top
    const popularAddOns = useMemo(
        () => addOns.filter((a) => POPULAR_CODES.has(a.addOnCode)),
        [addOns]
    )

    // Group remaining add-ons by category
    const grouped = useMemo(() => {
        const map = new Map<MotorAddOnCategory, IMotorAddOn[]>()
        for (const addOn of addOns) {
            if (POPULAR_CODES.has(addOn.addOnCode)) continue
            const cat = resolveCategory(addOn)
            if (!map.has(cat)) map.set(cat, [])
            map.get(cat)!.push(addOn)
        }
        return map
    }, [addOns])

    if (addOns.length === 0) {
        return (
            <div className="text-sm text-gray-400 dark:text-gray-500 italic">
                {t(
                    'motor.addons.empty',
                    'No add-ons available for selected coverage'
                )}
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                {t('motor.addons.title', 'Add-On Covers')}
            </p>

            {/* Popular add-ons section */}
            {popularAddOns.length > 0 && (
                <div>
                    <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-2 flex items-center gap-1">
                        <Star className="w-3 h-3" />
                        {t('motor.addons.popular', 'Popular Covers')}
                    </p>
                    <div className={ADDON_CARD_GRID_CLASS}>
                        {popularAddOns.map((addOn) => (
                            <AddOnCard
                                key={addOn.addOnCode}
                                addOn={addOn}
                                isSelected={selectedAddOns.includes(
                                    addOn.addOnCode
                                )}
                                onToggle={onToggle}
                                colorClass="amber"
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
                </div>
            )}

            {/* Category accordion sections */}
            {CATEGORY_ORDER.filter((cat) => {
                if (cat === 'EV_COVERS' && !isEV) return false
                return grouped.has(cat)
            }).map((cat) => {
                const catAddOns = grouped.get(cat) ?? []
                const config = MOTOR_ADDON_CATEGORIES[cat]
                const selectedCount = catAddOns.filter((a) =>
                    selectedAddOns.includes(a.addOnCode)
                ).length

                return (
                    <AccordionItem
                        key={cat}
                        id={`addon-cat-${cat}`}
                        isOpen={openCategories.has(cat)}
                        onToggle={() => toggleCategory(cat)}
                        header={
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <span className="font-medium text-sm text-gray-800 dark:text-gray-200">
                                    {config.label}
                                </span>
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                    ({catAddOns.length})
                                </span>
                                {selectedCount > 0 && (
                                    <span className="ml-auto mr-3 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                                        {selectedCount} selected
                                    </span>
                                )}
                            </div>
                        }
                    >
                        <div className={`${ADDON_CARD_GRID_CLASS} pt-2`}>
                            {catAddOns.map((addOn) => (
                                <AddOnCard
                                    key={addOn.addOnCode}
                                    addOn={addOn}
                                    isSelected={selectedAddOns.includes(
                                        addOn.addOnCode
                                    )}
                                    onToggle={onToggle}
                                    colorClass={config.color}
                                    inputValues={
                                        addOnInputValues[addOn.addOnCode] ?? {}
                                    }
                                    onInputChange={(kw, val) =>
                                        onAddOnInputChange(
                                            addOn.addOnCode,
                                            kw,
                                            val
                                        )
                                    }
                                    productConfig={productConfig}
                                    formValues={formValues}
                                />
                            ))}
                        </div>
                    </AccordionItem>
                )
            })}
        </div>
    )
}

export { AddOnCategoryAccordion }
