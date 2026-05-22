import { useEffect, useMemo } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Fingerprint, Info, Plus } from 'lucide-react'
import { SlidePanel, Button, Badge } from '@/components/ui'
import {
    RHFTextInput,
    RHFDateInput,
    RHFDropdown,
    RHFToggle,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { useProductCoverageMap } from '../../../hooks/UINDetails/useConditionKeywords'
import { useSaveProductUIN } from '../../../hooks/UINDetails/useProductUINList'
import { ConditionBuilder } from '../../../components/ConditionBuilder'
import {
    uinFormSchema,
    type UINFormData,
    type IFilterGroup,
    UIN_FORM_DEFAULTS,
} from '../schemas/uin.schema'
import type {
    AddEditUINPanelProps,
    ISaveProductUINItem,
} from '../../../types/UINDetails/UINDetails.types'

/* ================= MAIN COMPONENT ================= */

export function AddEditUINPanel({
    isOpen,
    onClose,
    productId,
    existingItem = null,
    onSaveSuccess,
}: AddEditUINPanelProps) {
    const { t } = useTranslation()
    const { user, selectedConfig } = useAuthStore()
    const isEditMode = !!existingItem

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const form = useForm<UINFormData>({
        resolver: zodResolver(uinFormSchema) as any,
        defaultValues: UIN_FORM_DEFAULTS,
    })

    const { handleSubmit, reset, control } = form

    const saveUINMutation = useSaveProductUIN(productId)

    // Watch toggle values for conditional rendering
    const applyConditions = useWatch({ control, name: 'applyConditions' })
    const hasCoverageCode = useWatch({ control, name: 'hasCoverageCode' })

    // Fetch coverage map for dropdown
    const { data: coverages = [] } = useProductCoverageMap(
        isOpen && hasCoverageCode
    )

    const coverageOptions = useMemo(
        () =>
            coverages.map((c) => ({
                value: c.coveragecode,
                label: c.coveragename || c.coveragecode,
            })),
        [coverages]
    )

    // ── Pre-populate form ────────────────────────────────────────────────────

    useEffect(() => {
        if (!isOpen) return

        if (isEditMode && existingItem) {
            // Parse filterquery — handles multiple shapes:
            // 1. { logicalOperator, conditions } — nested group structure
            // 2. [{ attribute, comparer, values }, ...] — flat array of conditions
            // 3. JSON string of either shape
            let parsedFilter = UIN_FORM_DEFAULTS.filterGroup
            let hasFilter = false
            if (existingItem.filterquery) {
                try {
                    const raw =
                        typeof existingItem.filterquery === 'string'
                            ? JSON.parse(existingItem.filterquery)
                            : existingItem.filterquery

                    if (raw?.logicalOperator && Array.isArray(raw.conditions)) {
                        // Shape 1: already nested group
                        parsedFilter = raw as IFilterGroup
                        hasFilter = true
                    } else if (Array.isArray(raw)) {
                        // Shape 2: flat array — wrap into a group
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
                uin: existingItem.uin ?? '',
                hasCoverageCode: !!existingItem.coveragecode,
                coveragecode: existingItem.coveragecode ?? '',
                effectivefromdate: existingItem.effectivefromdate ?? '',
                effectivetilldate: existingItem.effectivetilldate ?? '',
                fromversion: String(existingItem.versionid ?? ''),
                toversion: String(existingItem.toversionid ?? ''),
            })
        } else {
            reset(UIN_FORM_DEFAULTS)
        }
    }, [isOpen, isEditMode, existingItem, reset])

    // ── Submit ───────────────────────────────────────────────────────────────

    const onValid = async (data: UINFormData) => {
        if (!productId) return

        const payload: ISaveProductUINItem = {
            productid: productId,
            riderid: selectedConfig?.riderid
                ? Number(selectedConfig.riderid)
                : null,
            uin: data.uin,
            coveragecode: data.hasCoverageCode
                ? data.coveragecode || null
                : null,
            effectivefromdate: data.effectivefromdate,
            effectivetilldate: data.effectivetilldate || null,
            versionid: data.fromversion || '',
            toversionid: data.toversion || null,
            addedby: user?.id ?? '',
            companycode: selectedConfig.companycode,
            filterquery: data.applyConditions ? data.filterGroup : null,
        }

        await saveUINMutation.mutateAsync([payload])
        onSaveSuccess?.()
        onClose()
    }

    // ── Footer ───────────────────────────────────────────────────────────────

    const isBusy = saveUINMutation.isPending

    const footer = (
        <div className="flex items-center justify-end gap-3">
            <Button variant="outline" onClick={onClose} disabled={isBusy}>
                {t('common.cancel', 'Cancel')}
            </Button>
            <Button
                variant="primary"
                onClick={handleSubmit(onValid)}
                loading={isBusy}
                disabled={isBusy}
                className="sm:px-8 shadow-sm hover:shadow-md transition-shadow"
            >
                <Plus className="w-4 h-4 mr-1.5" />
                {isEditMode
                    ? t('common.save', 'Save')
                    : t('config.uinDetails.addUin', 'Add UIN')}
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
                    ? t('config.uinDetails.editUin', 'Edit UIN')
                    : t('config.uinDetails.addNewUin', 'Add New UIN')
            }
            headerIcon={<Fingerprint className="w-5 h-5" />}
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
                            {t('config.uinDetails.productId', 'Product ID')}:{' '}
                            {productId}
                        </Badge>
                    ) : null}

                    {/* Apply Conditions toggle */}
                    <RHFToggle
                        name="applyConditions"
                        label={t(
                            'config.uinDetails.applyConditions',
                            'Apply Conditions'
                        )}
                        size="sm"
                    />

                    {/* Condition builder — shown only when toggled on */}
                    {applyConditions && <ConditionBuilder />}

                    {/* Divider */}
                    <div className="border-t border-slate-100 dark:border-slate-800" />

                    {/* UIN */}
                    <RHFTextInput
                        name="uin"
                        label={t('config.uinDetails.uin', 'UIN')}
                        placeholder={t(
                            'config.uinDetails.enterUin',
                            'Enter UIN'
                        )}
                        required
                        size="sm"
                    />

                    {/* Coverage Code toggle + dropdown */}
                    <RHFToggle
                        name="hasCoverageCode"
                        label={t(
                            'config.uinDetails.coverageCode',
                            'Coverage Code'
                        )}
                        size="sm"
                    />

                    {hasCoverageCode && (
                        <RHFDropdown
                            name="coveragecode"
                            label={t(
                                'config.uinDetails.coverageCode',
                                'Coverage Code'
                            )}
                            options={coverageOptions}
                            placeholder={t(
                                'config.uinDetails.selectCoverageCode',
                                'Select Coverage Code'
                            )}
                            size="sm"
                        />
                    )}

                    {/* Divider */}
                    <div className="border-t border-slate-100 dark:border-slate-800" />

                    {/* Applicability heading */}
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 pt-1">
                        {t('config.uinDetails.applicability', 'Applicability')}
                    </h4>

                    {/* Effective dates */}
                    <div className="grid grid-cols-2 gap-3">
                        <RHFDateInput
                            name="effectivefromdate"
                            label={t(
                                'config.uinDetails.effectiveFrom',
                                'Effective From'
                            )}
                            storeAsString
                            placeholder="Select date"
                            size="sm"
                        />
                        <RHFDateInput
                            name="effectivetilldate"
                            label={t(
                                'config.uinDetails.effectiveTo',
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
                                'config.uinDetails.fromVersion',
                                'From Version'
                            )}
                            placeholder={t(
                                'config.uinDetails.fromVersionPlaceholder',
                                'Enter version'
                            )}
                            size="sm"
                        />
                        <RHFTextInput
                            name="toversion"
                            label={t(
                                'config.uinDetails.toVersion',
                                'To Version'
                            )}
                            placeholder={t(
                                'config.uinDetails.toVersionPlaceholder',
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
