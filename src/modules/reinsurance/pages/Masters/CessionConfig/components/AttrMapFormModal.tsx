/**
 * AttrMapFormModal
 * Side drawer for adding/editing a single RI Cession Group Attribute Mapping row
 */
import { useState, useEffect, useCallback } from 'react'
import { Save, X } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'

import { CompactDatePicker } from '../../../shared'
import type {
    IRICessionGroupAttrMap,
    ISaveRICessionGroupAttrMapRequest,
} from '../types'
import {
    ATTRIBUTE_TYPE_OPTIONS,
    SOURCE_TYPE_OPTIONS,
    AGGREGATION_OPTIONS,
} from '../types'

interface AttrMapFormModalProps {
    isOpen: boolean
    isSaving: boolean
    ricessiongroupid: number
    editingItem: IRICessionGroupAttrMap | null // null = add mode
    transactionCodeOptions: { value: string; label: string }[]
    productOptions: { value: string; label: string }[]
    onSave: (data: ISaveRICessionGroupAttrMapRequest) => void
    onClose: () => void
}

const INITIAL_FORM = {
    attributetype: 'SI',
    sourcetype: 'POLICYLEVEL',
    attributekey: '',
    aggregationoperation: 'SUM',
    transactioncode: '',
    frompolicyyear: '' as string,
    topolicyyear: '' as string,
    constantvalue: '' as string,
    isrequired: true,
    productid: '' as string,
    fromeffectivedate: '',
    toeffectivedate: '',
    remarks: '',
}

export function AttrMapFormModal({
    isOpen,
    isSaving,
    ricessiongroupid,
    editingItem,
    transactionCodeOptions,
    productOptions,
    onSave,
    onClose,
}: AttrMapFormModalProps) {
    const { t } = useTranslation()
    const [form, setForm] = useState(INITIAL_FORM)

    // Populate form when editing
    useEffect(() => {
        if (editingItem) {
            setForm({
                attributetype: editingItem.attributetype || 'SI',
                sourcetype: editingItem.sourcetype || 'POLICYLEVEL',
                attributekey: editingItem.attributekey || '',
                aggregationoperation: editingItem.aggregationoperation || 'SUM',
                transactioncode: editingItem.transactioncode || '',
                frompolicyyear:
                    editingItem.frompolicyyear != null
                        ? String(editingItem.frompolicyyear)
                        : '',
                topolicyyear:
                    editingItem.topolicyyear != null
                        ? String(editingItem.topolicyyear)
                        : '',
                constantvalue:
                    editingItem.constantvalue != null
                        ? String(editingItem.constantvalue)
                        : '',
                isrequired: editingItem.isrequired ?? false,
                productid:
                    editingItem.productid != null
                        ? String(editingItem.productid)
                        : '',
                fromeffectivedate: editingItem.fromeffectivedate
                    ? editingItem.fromeffectivedate.split('T')[0]
                    : '',
                toeffectivedate: editingItem.toeffectivedate
                    ? editingItem.toeffectivedate.split('T')[0]
                    : '',
                remarks: editingItem.remarks || '',
            })
        } else {
            setForm(INITIAL_FORM)
        }
    }, [editingItem, isOpen])

    const handleChange = useCallback(
        (field: string, value: string | number | boolean) => {
            setForm((prev) => ({ ...prev, [field]: value }))
        },
        []
    )

    const handleSubmit = useCallback(() => {
        // Validation
        if (!form.attributetype) return
        if (!form.sourcetype) return
        if (form.sourcetype === 'POLICYLEVEL' && !form.attributekey.trim()) {
            return
        }
        if (form.sourcetype === 'CONSTANT' && form.constantvalue === '') {
            return
        }
        if (form.sourcetype === 'COVERLEVEL' && !form.aggregationoperation) {
            return
        }

        const payload: ISaveRICessionGroupAttrMapRequest = {
            id: editingItem?.ricessiongroupattrmapid ?? 0,
            ricessiongroupid,
            productid: form.productid !== '' ? Number(form.productid) : null,
            attributetype: form.attributetype,
            sourcetype: form.sourcetype,
            logicalcondition: null,
            attributekey:
                form.sourcetype === 'POLICYLEVEL'
                    ? form.attributekey.trim()
                    : null,
            aggregationoperation:
                form.sourcetype === 'COVERLEVEL'
                    ? form.aggregationoperation
                    : null,
            transactioncode: form.transactioncode || null,
            frompolicyyear:
                form.sourcetype === 'POLICYLEVEL' && form.frompolicyyear !== ''
                    ? Number(form.frompolicyyear)
                    : null,
            topolicyyear:
                form.sourcetype === 'POLICYLEVEL' && form.topolicyyear !== ''
                    ? Number(form.topolicyyear)
                    : null,
            constantvalue:
                form.sourcetype === 'CONSTANT' && form.constantvalue !== ''
                    ? Number(form.constantvalue)
                    : null,
            isrequired: form.isrequired,
            fromeffectivedate: form.fromeffectivedate || null,
            toeffectivedate: form.toeffectivedate || null,
            remarks: form.remarks || null,
        }

        onSave(payload)
    }, [form, editingItem, ricessiongroupid, onSave])

    const isEdit = !!editingItem

    // Derive which fields are relevant based on sourcetype
    const showAttributeKey = form.sourcetype === 'POLICYLEVEL'
    const showConstantValue = form.sourcetype === 'CONSTANT'
    const showAggregation = form.sourcetype === 'COVERLEVEL'
    const showPolicyYears = form.sourcetype === 'POLICYLEVEL'

    const inputCls =
        'w-full h-8 px-3 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500'

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEdit
                    ? t(
                          'reinsurance.attrMap.editTitle',
                          'Edit Attribute Mapping'
                      )
                    : t('reinsurance.attrMap.addTitle', 'Add Attribute Mapping')
            }
            size="xl"
            position="right"
            contentClassName="p-5"
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                        icon={<X />}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSubmit}
                        loading={isSaving}
                        icon={<Save className="w-4 h-4" />}
                    >
                        {isEdit
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                {/* Row 0: Product */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('reinsurance.attrMap.product', 'Product')}
                    </label>
                    <select
                        value={form.productid}
                        onChange={(e) =>
                            handleChange('productid', e.target.value)
                        }
                        className={inputCls}
                    >
                        <option value="">All Products (Default)</option>
                        {productOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Row 1: Attribute Type + Source Type */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.attrMap.attributeType',
                                'Attribute Type'
                            )}{' '}
                            *
                        </label>
                        <select
                            value={form.attributetype}
                            onChange={(e) =>
                                handleChange('attributetype', e.target.value)
                            }
                            className={inputCls}
                        >
                            {ATTRIBUTE_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('reinsurance.attrMap.sourceType', 'Source Type')}{' '}
                            *
                        </label>
                        <select
                            value={form.sourcetype}
                            onChange={(e) =>
                                handleChange('sourcetype', e.target.value)
                            }
                            className={inputCls}
                        >
                            {SOURCE_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Row 2: Source-type-specific fields */}
                <div className="grid grid-cols-2 gap-4">
                    {showAttributeKey && (
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.attrMap.attributeKey',
                                    'Attribute Key (Poldata Key)'
                                )}{' '}
                                *
                            </label>
                            <input
                                type="text"
                                value={form.attributekey}
                                onChange={(e) =>
                                    handleChange('attributekey', e.target.value)
                                }
                                placeholder="e.g. IDV, TOTALSI, GWP"
                                className={`${inputCls} font-mono`}
                            />
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                The poldata key name. Resolved as: output.KEY
                                &rarr; input.KEY &rarr; KEY
                            </p>
                        </div>
                    )}
                    {showConstantValue && (
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.attrMap.constantValue',
                                    'Constant Value'
                                )}{' '}
                                *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={form.constantvalue}
                                onChange={(e) =>
                                    handleChange(
                                        'constantvalue',
                                        e.target.value
                                    )
                                }
                                placeholder="e.g. 1000000"
                                className={inputCls}
                            />
                        </div>
                    )}
                    {showAggregation && (
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.attrMap.aggregation',
                                    'Aggregation Operation'
                                )}{' '}
                                *
                            </label>
                            <select
                                value={form.aggregationoperation}
                                onChange={(e) =>
                                    handleChange(
                                        'aggregationoperation',
                                        e.target.value
                                    )
                                }
                                className={inputCls}
                            >
                                {AGGREGATION_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {/* Row 3: Policy Years (POLICYLEVEL only) */}
                {showPolicyYears && (
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.attrMap.fromPolicyYear',
                                    'From Policy Year'
                                )}
                            </label>
                            <input
                                type="number"
                                min={1}
                                value={form.frompolicyyear}
                                onChange={(e) =>
                                    handleChange(
                                        'frompolicyyear',
                                        e.target.value
                                    )
                                }
                                placeholder="All years"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'reinsurance.attrMap.toPolicyYear',
                                    'To Policy Year'
                                )}
                            </label>
                            <input
                                type="number"
                                min={1}
                                value={form.topolicyyear}
                                onChange={(e) =>
                                    handleChange('topolicyyear', e.target.value)
                                }
                                placeholder="All years"
                                className={inputCls}
                            />
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                Inclusive range. Leave empty for all years.
                            </p>
                        </div>
                    </div>
                )}

                {/* Scoping section */}
                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                    <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        {t(
                            'reinsurance.attrMap.scopingTitle',
                            'Scoping (Optional)'
                        )}
                    </h4>
                    <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.attrMap.transactionCode',
                                'Transaction Code'
                            )}
                        </label>
                        <select
                            value={form.transactioncode}
                            onChange={(e) =>
                                handleChange('transactioncode', e.target.value)
                            }
                            className={inputCls}
                        >
                            {transactionCodeOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Leave empty to apply to all transaction types
                        </p>
                    </div>

                    {/* Effective dates */}
                    <div className="grid grid-cols-2 gap-4 mt-4">
                        <CompactDatePicker
                            label={t(
                                'reinsurance.attrMap.fromEffectiveDate',
                                'From Effective Date'
                            )}
                            value={form.fromeffectivedate}
                            onChange={(val) =>
                                handleChange('fromeffectivedate', val)
                            }
                        />
                        <CompactDatePicker
                            label={t(
                                'reinsurance.attrMap.toEffectiveDate',
                                'To Effective Date'
                            )}
                            value={form.toeffectivedate}
                            onChange={(val) =>
                                handleChange('toeffectivedate', val)
                            }
                        />
                    </div>

                    {/* Remarks */}
                    <div className="mt-4">
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('reinsurance.attrMap.remarks', 'Remarks')}
                        </label>
                        <textarea
                            value={form.remarks}
                            onChange={(e) =>
                                handleChange('remarks', e.target.value)
                            }
                            placeholder="Optional notes"
                            rows={2}
                            maxLength={2000}
                            className={inputCls}
                        />
                    </div>
                </div>
            </div>
        </SlidePanel>
    )
}
