import { useEffect } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { MapPin, Info, Plus } from 'lucide-react'
import { SlidePanel, Button, Badge } from '@/components/ui'
import {
    RHFTextInput,
    RHFDateInput,
    RHFToggle,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { ConditionBuilder } from '../../../components/ConditionBuilder'
import {
    productCodeMapFormSchema,
    type ProductCodeMapFormData,
    type IFilterGroup,
    PRODUCT_CODE_MAP_FORM_DEFAULTS,
} from '../schemas/productCodeMap.schema'
import type { AddEditProductCodeMapPanelProps } from '../../../types/ProductCodeMap/ProductCodeMap.types'

/* ================= MAIN COMPONENT ================= */

export function AddEditProductCodeMapPanel({
    isOpen,
    onClose,
    productId,
    existingItem = null,
}: AddEditProductCodeMapPanelProps) {
    const { t } = useTranslation()
    const isEditMode = !!existingItem

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const form = useForm<ProductCodeMapFormData>({
        resolver: zodResolver(productCodeMapFormSchema) as any,
        defaultValues: PRODUCT_CODE_MAP_FORM_DEFAULTS,
    })

    const { handleSubmit, reset, control } = form

    // Watch toggle values for conditional rendering
    const applyConditions = useWatch({ control, name: 'applyConditions' })

    // ── Pre-populate form ────────────────────────────────────────────────────

    useEffect(() => {
        if (!isOpen) return

        if (isEditMode && existingItem) {
            let parsedFilter = PRODUCT_CODE_MAP_FORM_DEFAULTS.filterGroup
            let hasFilter = false
            if (existingItem.filterquery) {
                try {
                    const raw =
                        typeof existingItem.filterquery === 'string'
                            ? JSON.parse(existingItem.filterquery)
                            : existingItem.filterquery

                    if (raw?.logicalOperator && Array.isArray(raw.conditions)) {
                        parsedFilter = raw as IFilterGroup
                        hasFilter = true
                    } else if (Array.isArray(raw)) {
                        parsedFilter = {
                            logicalOperator: 'AND',
                            conditions: raw.map(
                                (item: Record<string, unknown>) => {
                                    if (
                                        item.conditions &&
                                        Array.isArray(item.conditions)
                                    ) {
                                        return {
                                            logicalOperator:
                                                ((item.logicalOperator as string) ||
                                                    'AND') as 'AND' | 'OR',
                                            conditions: item.conditions,
                                        } as IFilterGroup
                                    }
                                    return {
                                        attribute:
                                            (item.attribute as string) ?? '',
                                        comparer:
                                            (item.comparer as string) ?? '',
                                        values: (item.values as string) ?? '',
                                    }
                                }
                            ),
                        }
                        hasFilter = raw.length > 0
                    }
                } catch {
                    // invalid JSON — use defaults
                }
            }

            reset({
                applyConditions: hasFilter,
                filterGroup: parsedFilter,
                productcodemap: existingItem.productcodemap ?? '',
                effectivefromdate: existingItem.effectivefromdate ?? '',
                effectivetilldate: existingItem.effectivetilldate ?? '',
                fromversion: String(existingItem.versionid ?? ''),
                toversion: String(existingItem.toversionid ?? ''),
            })
        } else {
            reset(PRODUCT_CODE_MAP_FORM_DEFAULTS)
        }
    }, [isOpen, isEditMode, existingItem, reset])

    // ── Submit (UI only — no API call) ────────────────────────────────────────

    const onValid = async (_data: ProductCodeMapFormData) => {
        // TODO: Integrate API when ready
        onClose()
    }

    // ── Footer ───────────────────────────────────────────────────────────────

    const footer = (
        <div className="flex items-center justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
                {t('common.cancel', 'Cancel')}
            </Button>
            <Button
                variant="primary"
                onClick={handleSubmit(onValid)}
                className="sm:px-8 shadow-sm hover:shadow-md transition-shadow"
            >
                <Plus className="w-4 h-4 mr-1.5" />
                {isEditMode
                    ? t('common.save', 'Save')
                    : t(
                          'config.productCodeMap.addProductCodeMap',
                          'Add Product Code Map'
                      )}
            </Button>
        </div>
    )

    // ── Render ───────────────────────────────────────────────────────────────

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'config.productCodeMap.editProductCodeMap',
                          'Edit Product Code Map'
                      )
                    : t(
                          'config.productCodeMap.addNewProductCodeMap',
                          'Add New Product Code Map'
                      )
            }
            headerIcon={<MapPin className="w-5 h-5" />}
            size="xl"
            position="right"
            closeOnBackdropClick
            footer={footer}
            contentClassName="px-4 py-4 sm:px-5"
        >
            <FormProvider {...form}>
                <div className="space-y-3">
                    {/* Product ID — compact badge */}
                    {productId ? (
                        <Badge
                            variant="default"
                            size="sm"
                            icon={<Info className="w-3 h-3" />}
                        >
                            {t('config.productCodeMap.productId', 'Product ID')}
                            : {productId}
                        </Badge>
                    ) : null}

                    {/* Apply Conditions toggle */}
                    <RHFToggle
                        name="applyConditions"
                        label={t(
                            'config.productCodeMap.applyConditions',
                            'Apply Conditions'
                        )}
                        size="sm"
                    />

                    {/* Condition builder — shown only when toggled on */}
                    {applyConditions && <ConditionBuilder />}

                    {/* Divider */}
                    <div className="border-t border-slate-100 dark:border-slate-800" />

                    {/* Product Code Map */}
                    <RHFTextInput
                        name="productcodemap"
                        label={t(
                            'config.productCodeMap.productCodeMap',
                            'Product Code Map'
                        )}
                        placeholder={t(
                            'config.productCodeMap.enterProductCodeMap',
                            'Enter Product Code Map'
                        )}
                        required
                        size="sm"
                    />

                    {/* Divider */}
                    <div className="border-t border-slate-100 dark:border-slate-800" />

                    {/* Applicability heading */}
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 pt-1">
                        {t(
                            'config.productCodeMap.applicability',
                            'Applicability'
                        )}
                    </h4>

                    {/* Effective dates */}
                    <div className="grid grid-cols-2 gap-3">
                        <RHFDateInput
                            name="effectivefromdate"
                            label={t(
                                'config.productCodeMap.effectiveFrom',
                                'Effective From'
                            )}
                            storeAsString
                            placeholder="Select date"
                            size="sm"
                        />
                        <RHFDateInput
                            name="effectivetilldate"
                            label={t(
                                'config.productCodeMap.effectiveTo',
                                'Effective To'
                            )}
                            storeAsString
                            placeholder="Select date"
                            size="sm"
                        />
                    </div>

                    {/* Versions */}
                    <div className="grid grid-cols-2 gap-3">
                        <RHFTextInput
                            name="fromversion"
                            label={t(
                                'config.productCodeMap.fromVersion',
                                'From Version'
                            )}
                            placeholder={t(
                                'config.productCodeMap.fromVersionPlaceholder',
                                'Enter version'
                            )}
                            size="sm"
                        />
                        <RHFTextInput
                            name="toversion"
                            label={t(
                                'config.productCodeMap.toVersion',
                                'To Version'
                            )}
                            placeholder={t(
                                'config.productCodeMap.toVersionPlaceholder',
                                'Enter version'
                            )}
                            size="sm"
                        />
                    </div>
                </div>
            </FormProvider>
        </SlidePanel>
    )
}
