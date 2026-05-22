/**
 * PropertiesPanel
 * Settings-style card layout for document properties using RHF components.
 * Each property renders an appropriate RHF input based on its `type`:
 * - dropdown: RHFDropdown with options built from `options` array
 * - number: RHFNumberInput
 * - boolean/checkbox: RHFCheckbox
 * - textarea: RHFTextarea
 * - text (default): RHFTextInput
 */

import { useEffect, useMemo, useCallback } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { clsx } from 'clsx'
import { SlidersHorizontal, Clock, Save, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
    RHFTextInput,
    RHFNumberInput,
    RHFSearchableSelect,
    RHFCheckbox,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { formatDateTime } from '@/utils/formatters'
import type { IDocConfigProperty, IPropertiesPanelProps } from '../types'
import { formatDate, buildOptionsFromArray } from '../constants'

// ============================================================================
// Helpers
// ============================================================================

function normalizeType(type: string | null): string {
    if (!type) return 'text'
    const t = type.toLowerCase().trim()
    if (t === 'dropdown' || t === 'select' || t === 'list') return 'dropdown'
    if (t === 'number' || t === 'numeric' || t === 'integer' || t === 'decimal')
        return 'number'
    if (t === 'boolean' || t === 'checkbox' || t === 'toggle') return 'boolean'
    if (t === 'textarea' || t === 'multiline') return 'textarea'
    return 'text'
}

// ============================================================================
// Property Row
// ============================================================================

function PropertyRow({ property }: { property: IDocConfigProperty }) {
    const inputType = normalizeType(property.type)

    const masterData = property.propertyfieldvaluemasterdata
    const codeKey = masterData?.code || 'code'
    const displayKey = masterData?.display || 'display'

    const options = useMemo(
        () =>
            buildOptionsFromArray(
                property.options as Record<string, unknown>[] | null,
                codeKey,
                displayKey
            ),
        [property.options, codeKey, displayKey]
    )

    return (
        <div
            className={clsx(
                'group border border-slate-200 dark:border-slate-700 rounded-lg',
                'hover:border-primary-300 dark:hover:border-primary-700',
                'transition-colors duration-150'
            )}
        >
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4">
                {/* Name */}
                <div className="sm:w-1/3 shrink-0">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {property.name}
                    </span>
                </div>

                {/* Input */}
                <div className="flex-1 min-w-0">
                    {inputType === 'dropdown' ? (
                        <RHFSearchableSelect
                            name={property.code}
                            options={options}
                            placeholder="Select..."
                            size="sm"
                        />
                    ) : inputType === 'number' ? (
                        <RHFNumberInput name={property.code} size="sm" />
                    ) : inputType === 'boolean' ? (
                        <RHFCheckbox
                            name={property.code}
                            label={property.name}
                        />
                    ) : inputType === 'textarea' ? (
                        <RHFTextarea name={property.code} rows={2} size="sm" />
                    ) : (
                        <RHFTextInput name={property.code} size="sm" />
                    )}
                </div>

                {/* Last Edited */}
                <div className="sm:w-40 shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                    {property.lastedited ? (
                        <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDate(property.lastedited)}
                        </div>
                    ) : (
                        <span className="italic">Not edited</span>
                    )}
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Main Panel
// ============================================================================

export function PropertiesPanel({
    data,
    isLoading,
    onSave,
    isSaving,
}: IPropertiesPanelProps) {
    const { t } = useTranslation()

    // Build default values from API data
    const defaultValues = useMemo(() => {
        const vals: Record<string, unknown> = {}
        for (const prop of data) {
            const inputType = normalizeType(prop.type)
            if (inputType === 'boolean') {
                const v = prop.apiresponsevalue
                vals[prop.code] = v === 'true' || v === '1' || v === 'yes'
            } else {
                vals[prop.code] = prop.apiresponsevalue || ''
            }
        }
        return vals
    }, [data])

    const form = useForm({ defaultValues })

    // Reset form when data changes
    useEffect(() => {
        form.reset(defaultValues)
    }, [defaultValues, form])

    // Build save payload matching SUCDM evalJs format
    const handleSave = useCallback(async () => {
        if (!onSave) return
        const values = form.getValues()
        const lastedited = formatDateTime(new Date())
        const properties = data
            .filter((prop) => {
                const val = values[prop.code]
                return val != null && val !== ''
            })
            .map((prop) => ({
                code: prop.code,
                type: prop.type || 'text',
                apiresponsevalue: String(values[prop.code]),
                lastedited,
            }))
        await onSave(properties)
    }, [form, data, onSave])

    if (isLoading) return <SectionLoader />

    if (data.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                <SlidersHorizontal className="w-10 h-10 mb-2 opacity-40" />
                <p className="text-sm">
                    {t(
                        'config.docConfig.noProperties',
                        'No document properties configured'
                    )}
                </p>
            </div>
        )
    }

    return (
        <FormProvider {...form}>
            <div className="p-4 space-y-2">
                {/* Column labels */}
                <div className="hidden sm:flex items-center gap-3 px-4 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    <div className="w-1/3 shrink-0">
                        {t('config.docConfig.propertyName', 'Property')}
                    </div>
                    <div className="flex-1">
                        {t('config.docConfig.propertyValue', 'Value')}
                    </div>
                    <div className="w-40 shrink-0">
                        {t('config.docConfig.lastEdited', 'Last Edited')}
                    </div>
                </div>

                {/* Property rows */}
                {data.map((prop) => (
                    <PropertyRow key={prop.code} property={prop} />
                ))}

                {/* Save button */}
                {onSave ? (
                    <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleSave}
                            loading={isSaving}
                            icon={
                                isSaving ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Save className="w-4 h-4" />
                                )
                            }
                        >
                            {t(
                                'config.docConfig.saveProperties',
                                'Save Changes'
                            )}
                        </Button>
                    </div>
                ) : null}
            </div>
        </FormProvider>
    )
}
