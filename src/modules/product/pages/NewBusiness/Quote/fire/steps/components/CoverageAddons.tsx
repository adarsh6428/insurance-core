import React from 'react'
import { Plus } from 'lucide-react'
import { CURRENCY_CONFIG } from '@/constants/currency'
import type { ProductKeyword } from '@/services/productConfig'
import { handleNumericKeyDown } from './useLocationHelpers'

interface AddonInputFieldsProps {
    fields: ProductKeyword[]
    getFieldValue: (fieldKeyword: string) => string
    onUpdateValue: (fieldKeyword: string, value: string) => void
}

/** Render addon input fields (SI, PCT, MONTHS, LIMIT) */
const AddonInputFields: React.FC<AddonInputFieldsProps> = ({
    fields,
    getFieldValue,
    onUpdateValue,
}) => {
    if (fields.length === 0) return null

    return (
        <div className="mt-2 space-y-1">
            {fields.map((field) => {
                const fieldValue = getFieldValue(field.keyword)
                const isAmount =
                    field.keyword.endsWith('_CVRAMT') ||
                    field.keyword.endsWith('_LIMIT')
                const isPct = field.keyword.endsWith('_PCT')
                const isMonths = field.keyword.endsWith('_MONTHS')

                let label = 'Value'
                let suffix = ''
                if (isAmount) label = 'Sum Insured'
                if (isPct) {
                    label = 'Percentage'
                    suffix = '%'
                }
                if (isMonths) label = 'Months'

                const isInteger = isMonths

                return (
                    <div
                        key={field.keyword}
                        className="flex items-center gap-1"
                    >
                        <span className="text-gray-500 dark:text-gray-400 text-xs">
                            {isAmount ? CURRENCY_CONFIG.symbol : ''}
                        </span>
                        <input
                            type="number"
                            placeholder={label}
                            value={fieldValue}
                            onChange={(e) =>
                                onUpdateValue(field.keyword, e.target.value)
                            }
                            onKeyDown={(e) =>
                                handleNumericKeyDown(e, isInteger)
                            }
                            className="w-full text-xs border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-200 rounded px-2 py-1 focus:outline-hidden focus:border-primary-500 dark:focus:border-primary-400"
                            min={field.keyminvalue}
                            max={field.keymaxvalue}
                            step={isInteger ? '1' : '0.01'}
                            onClick={(e) => e.stopPropagation()}
                        />
                        {suffix && (
                            <span className="text-gray-500 dark:text-gray-400 text-xs">
                                {suffix}
                            </span>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

interface CoverageAddonsProps {
    locationId: string
    addons: ProductKeyword[]
    isAddonSelected: (addonKeyword: string) => boolean
    onToggleAddon: (addonKeyword: string) => void
    getAddonRelatedFields: (addonKeyword: string) => ProductKeyword[]
    getAddonFieldValue: (fieldKeyword: string) => string
    onUpdateAddonValue: (fieldKeyword: string, value: string) => void
}

export const CoverageAddons: React.FC<CoverageAddonsProps> = React.memo(
    ({
        addons,
        isAddonSelected,
        onToggleAddon,
        getAddonRelatedFields,
        getAddonFieldValue,
        onUpdateAddonValue,
    }) => {
        if (addons.length === 0) return null

        return (
            <div className="bg-green-50 dark:bg-slate-800 border border-green-200 dark:border-green-700 rounded-lg p-4">
                <h5 className="font-medium text-green-700 dark:text-green-300 flex items-center gap-2 mb-3">
                    <Plus className="w-4 h-4" />
                    Add-on Covers ({addons.length} available)
                </h5>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                    {addons.map((addon) => {
                        const isChecked = isAddonSelected(addon.keyword)
                        const relatedFields = getAddonRelatedFields(
                            addon.keyword
                        )

                        return (
                            <div
                                key={addon.keyword}
                                className={`p-2 rounded-lg border transition-all text-sm ${
                                    isChecked
                                        ? 'bg-green-100 dark:bg-green-800 border-green-400 dark:border-green-500'
                                        : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-600 hover:border-green-300 dark:hover:border-green-600'
                                }`}
                            >
                                <label className="flex items-start gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() =>
                                            onToggleAddon(addon.keyword)
                                        }
                                        className="mt-0.5 accent-green-600 dark:accent-green-500"
                                    />
                                    <span className="text-gray-700 dark:text-gray-300 text-xs leading-tight">
                                        {addon.keywordcaption}
                                    </span>
                                </label>
                                {isChecked && (
                                    <AddonInputFields
                                        fields={relatedFields}
                                        getFieldValue={getAddonFieldValue}
                                        onUpdateValue={onUpdateAddonValue}
                                    />
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>
        )
    }
)

CoverageAddons.displayName = 'CoverageAddons'
