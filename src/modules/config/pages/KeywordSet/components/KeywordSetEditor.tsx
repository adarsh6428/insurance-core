/**
 * KeywordSetEditor — Right-side drawer for editing a keyword set.
 * Aligned with real API fields for UpsertKeywordSet.
 */

import { useEffect, useMemo } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { Edit3, PlusCircle } from 'lucide-react'
import {
    RHFTextInput,
    RHFSearchableSelect,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { getOptionsForCode } from '@modules/config/services/keywordService'
import {
    keywordSetEditorSchema,
    type KeywordSetEditorFormData,
    DEFAULT_EDITOR_VALUES,
} from '../schemas/keywordSetEditor.schema'
import { CALC_STEP_OPTIONS } from '../constants'
import {
    fetchKeywordSetFieldMasters,
    fetchKeywordSetVersionOptions,
} from '../services/keywordSetService'
import type { IKeywordSetEditorProps } from '../types'

// ============================================================================
// Component
// ============================================================================

export function KeywordSetEditor({
    isOpen,
    onClose,
    editItem,
    onSave,
    isSaving,
}: IKeywordSetEditorProps) {
    const { t } = useTranslation()
    const { selectedConfig } = useAuthStore()

    const form = useForm<KeywordSetEditorFormData>({
        resolver: zodResolver(keywordSetEditorSchema),
        defaultValues: DEFAULT_EDITOR_VALUES,
    })

    // ─── Watch context fields for FPVL re-fetch
    const [
        watchedLob,
        watchedSublob,
        watchedTransaction,
        watchedProduct,
        watchedCalcstep,
    ] = useWatch({
        control: form.control,
        name: ['lob', 'sublob', 'transactioncode', 'productid', 'calcstep'],
    })

    // ─── Fetch field value code masters
    const { data: fieldMasters = [], isLoading: isMastersLoading } = useQuery({
        queryKey: ['keywordSet', 'fieldMasters', selectedConfig.companycode],
        queryFn: fetchKeywordSetFieldMasters,
        enabled: isOpen,
        staleTime: 60 * 60 * 1000,
    })

    // ─── Fetch FPVL (version list) with context params
    const { data: versionMasters = [] } = useQuery({
        queryKey: [
            'keywordSet',
            'fpvl',
            selectedConfig.companycode,
            watchedProduct,
            watchedLob,
            watchedSublob,
            watchedTransaction,
            watchedCalcstep,
        ],
        queryFn: () =>
            fetchKeywordSetVersionOptions({
                productid: watchedProduct ? Number(watchedProduct) : null,
                lob: watchedLob || null,
                sublob: watchedSublob || null,
                transactioncode: watchedTransaction || null,
                calcstep: watchedCalcstep || null,
                companycode: selectedConfig.companycode || null,
                prodtype: selectedConfig.prodtype || null,
            }),
        enabled: isOpen,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Derive dropdown options from masters
    const lobOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'LOBMASTER',
                'keywordvalue',
                'keyworddisplay'
            ),
        [fieldMasters]
    )

    const sublobOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'SUBLOBMASTER',
                'keywordvalue',
                'keyworddisplay'
            ),
        [fieldMasters]
    )

    const productOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'productmaster',
                'productid',
                'productname'
            ),
        [fieldMasters]
    )

    const transactionOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'TRANSACTIONMASTER',
                'transactioncode',
                'transactionname'
            ),
        [fieldMasters]
    )

    const versionOptions = useMemo(
        () =>
            getOptionsForCode(versionMasters, 'FPVL', 'versionid', 'versionid'),
        [versionMasters]
    )

    // ─── Reset form when drawer opens with edit item
    useEffect(() => {
        if (isOpen && editItem) {
            form.reset({
                keywordsetcode: editItem.keywordsetcode || '',
                lob: editItem.lob || '',
                sublob: editItem.sublob || '',
                productid: editItem.productid ? String(editItem.productid) : '',
                transactioncode: editItem.transactioncode || '',
                calcstep: editItem.calcstep || '',
                fromeffectivedate: editItem.fromeffectivedate || '',
                toeffectivedate: editItem.toeffectivedate || '',
                fromversionid: editItem.fromversionid
                    ? String(editItem.fromversionid)
                    : '',
                fromriderversionid: editItem.fromriderversionid
                    ? String(editItem.fromriderversionid)
                    : '',
            })
        } else if (isOpen && !editItem) {
            form.reset(DEFAULT_EDITOR_VALUES)
        }
    }, [isOpen, editItem, form])

    const onValid = async (data: KeywordSetEditorFormData) => {
        await onSave({
            keywordsetid: editItem?.keywordsetid || null,
            keywordsetcode: data.keywordsetcode,
            lob: data.lob || null,
            sublob: data.sublob || null,
            productid: data.productid ? Number(data.productid) : null,
            riderid:
                editItem?.riderid ??
                (selectedConfig.riderid
                    ? Number(selectedConfig.riderid)
                    : null),
            transactioncode: data.transactioncode || null,
            calcstep: data.calcstep || null,
            prodtype: editItem?.prodtype ?? (selectedConfig.prodtype || null),
            metadata: editItem?.metadata ?? null,
            companycode: selectedConfig.companycode || null,
            fromeffectivedate: data.fromeffectivedate || null,
            toeffectivedate: data.toeffectivedate || null,
            fromversionid: data.fromversionid ? Number(data.fromversionid) : 1,
            fromriderversionid: data.fromriderversionid
                ? Number(data.fromriderversionid)
                : null,
            keywordgroupid: editItem?.keywordgroupid ?? null,
            isdeleted: false,
        })
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                editItem
                    ? t('config.keywordSet.editTitle', 'Edit Keyword Set')
                    : t('config.keywordSet.newTitle', 'New Keyword Set')
            }
            headerIcon={
                editItem ? (
                    <Edit3 className="w-5 h-5" />
                ) : (
                    <PlusCircle className="w-5 h-5" />
                )
            }
            size="lg"
            position="right"
            showCloseButton={!isSaving}
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={form.handleSubmit(onValid)}
                        loading={isSaving}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            {isMastersLoading ? (
                <SectionLoader />
            ) : (
                <FormProvider {...form}>
                    <div className="space-y-6 p-5">
                        {/* ── Basic Info Section ── */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">
                                {t(
                                    'config.keywordSet.basicInfo',
                                    'Basic Information'
                                )}
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="sm:col-span-2">
                                    <RHFTextInput
                                        name="keywordsetcode"
                                        label={t(
                                            'config.keywordSet.setCode',
                                            'Set Code'
                                        )}
                                        required
                                        maxLength={100}
                                        transform={(v: string) =>
                                            v.toUpperCase()
                                        }
                                    />
                                </div>
                                <RHFSearchableSelect
                                    name="lob"
                                    label={t('common.lob', 'LOB')}
                                    options={lobOptions}
                                    placeholder={t(
                                        'common.selectLob',
                                        'Select LOB'
                                    )}
                                />
                                <RHFSearchableSelect
                                    name="sublob"
                                    label={t('common.sublob', 'Sub-LOB')}
                                    options={sublobOptions}
                                    placeholder={t(
                                        'common.selectSublob',
                                        'Select Sub-LOB'
                                    )}
                                />
                                <RHFSearchableSelect
                                    name="productid"
                                    label={t('common.product', 'Product')}
                                    options={productOptions}
                                    placeholder={t(
                                        'common.selectProduct',
                                        'Select Product'
                                    )}
                                />
                                <RHFSearchableSelect
                                    name="transactioncode"
                                    label={t(
                                        'common.transactionCode',
                                        'Transaction Code'
                                    )}
                                    options={transactionOptions}
                                    placeholder={t(
                                        'common.selectTransaction',
                                        'Select Transaction'
                                    )}
                                />
                                <div className="sm:col-span-2">
                                    <RHFSearchableSelect
                                        name="calcstep"
                                        label={t(
                                            'config.keywordSet.calcstep',
                                            'Calc Step'
                                        )}
                                        options={CALC_STEP_OPTIONS}
                                        required
                                        placeholder={t(
                                            'config.keywordSet.selectCalcStep',
                                            'Select Calc Step'
                                        )}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* ── Version & Date Section ── */}
                        <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <RHFDateInput
                                    name="fromeffectivedate"
                                    label={t(
                                        'config.keywordSet.fromEffectiveDate',
                                        'From Effective Date'
                                    )}
                                    required
                                    storeAsString
                                />
                                <RHFDateInput
                                    name="toeffectivedate"
                                    label={t(
                                        'config.keywordSet.toEffectiveDate',
                                        'To Effective Date'
                                    )}
                                    storeAsString
                                />
                                <RHFSearchableSelect
                                    name="fromversionid"
                                    label={t(
                                        'config.keywordSet.fromVersionId',
                                        'From Version ID'
                                    )}
                                    options={versionOptions}
                                    placeholder={t(
                                        'config.keywordSet.selectVersion',
                                        'Select Version'
                                    )}
                                />
                                <RHFSearchableSelect
                                    name="fromriderversionid"
                                    label={t(
                                        'config.keywordSet.toVersionId',
                                        'To Version ID'
                                    )}
                                    options={versionOptions}
                                    placeholder={t(
                                        'config.keywordSet.selectToVersion',
                                        'Select Version'
                                    )}
                                />
                            </div>
                        </div>
                    </div>
                </FormProvider>
            )}
        </SlidePanel>
    )
}
