import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core'
import {
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
    sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { useForm, FormProvider, useFieldArray } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
    Plus,
    Trash2,
    Save,
    Download,
    Upload,
    Loader2,
    GripVertical,
} from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf/RHFTextInput'
import { useTranslation } from '@/context/LanguageContext'
import {
    useProductKeywordValueFull,
    useMasterKeywordValuesForKeyword,
    useUpsertProductKeywordValueFull,
    useDeleteProductKeywordValueById,
    useUpsertMasterKeywordValue,
    useDeleteMasterKeywordValues,
} from '../../../hooks/useKeywords'
import { useDownloadTemplate } from '../../../hooks/useDependencies'
import { useBulkUploadFlow } from '../../../hooks/useBulkUploadFlow'
import { BulkUploadFlowPanel } from './BulkUploadFlowPanel'
import { keywordService } from '../../../services/keywordService'
import { downloadBase64File } from '@/services/bulkUploadService'
import { getSelectedConfig, getUser } from '@/store/authStore'
import toast from '@/utils/toast'
import type { KeywordValue, ListValuesTabProps } from '../../../types'

// ============================================================================
// Schema
// ============================================================================

const localRowSchema = z.object({
    id: z.string(),
    keywordvalue: z.string(),
    keyworddisplay: z.string(),
    keyvalsequence: z.number(),
    keywordvalueid: z.union([z.string(), z.null()]).optional(),
})

const listValuesFormSchema = z.object({
    localRows: z.array(localRowSchema),
})

type ListValuesFormData = z.infer<typeof listValuesFormSchema>

// Stable empty array to avoid new references when query data is undefined
const EMPTY_ARRAY: never[] = []

// ============================================================================
// Per-Row Sub-Component (RHF-isolated for editable rows)
// ============================================================================

const EditableLocalRowItem: React.FC<{
    index: number
}> = ({ index }) => (
    <>
        <RHFTextInput
            name={`localRows.${index}.keyworddisplay`}
            size="sm"
            placeholder="Display text"
        />
        <RHFTextInput
            name={`localRows.${index}.keywordvalue`}
            size="sm"
            placeholder="Value"
        />
    </>
)

// ============================================================================
// Editable Row — receives dragListeners from SortableRow
// ============================================================================

const EditableRow: React.FC<{
    index: number
    form: ReturnType<typeof useForm<ListValuesFormData>>
    isBusy: boolean
    onDelete: (
        index: number,
        row: ListValuesFormData['localRows'][number]
    ) => void
    dragListeners?: Record<string, unknown>
    readOnly?: boolean
}> = ({ index, form, isBusy, onDelete, dragListeners, readOnly = false }) => {
    const { t } = useTranslation()
    return (
        <div
            className={`grid ${readOnly ? 'grid-cols-[1fr_1fr]' : 'grid-cols-[32px_48px_1fr_1fr_48px]'} gap-2 items-center px-2 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-primary-300 dark:hover:border-primary-700 transition-colors`}
        >
            {readOnly ? null : (
                <div
                    className="flex items-center justify-center cursor-grab text-slate-400 touch-none"
                    {...dragListeners}
                >
                    <GripVertical className="w-4 h-4" />
                </div>
            )}
            {readOnly ? null : (
                <div className="flex items-center justify-center">
                    <Checkbox
                        checked
                        onChange={() =>
                            onDelete(
                                index,
                                form.getValues(`localRows.${index}`)
                            )
                        }
                        disabled={isBusy}
                        size="sm"
                    />
                </div>
            )}
            <EditableLocalRowItem index={index} />
            {readOnly ? null : (
                <div className="flex items-center justify-center">
                    <IconButton
                        icon={
                            <Trash2 className="w-4 h-4 text-slate-400 hover:text-rose-500 transition-colors" />
                        }
                        aria-label={t('common.delete', 'Delete')}
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                            onDelete(
                                index,
                                form.getValues(`localRows.${index}`)
                            )
                        }
                        disabled={isBusy}
                        className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                    />
                </div>
            )}
        </div>
    )
}

// ============================================================================
// Sortable Row Wrapper
// ============================================================================

const SortableRow: React.FC<{
    id: string
    children: React.ReactNode
}> = ({ id, children }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id })

    const style: React.CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 10 : undefined,
    }

    return (
        <div ref={setNodeRef} style={style} {...attributes}>
            {React.Children.map(children, (child) =>
                React.isValidElement(child)
                    ? React.cloneElement(
                          child as React.ReactElement<{
                              dragListeners?: Record<string, unknown>
                          }>,
                          { dragListeners: listeners }
                      )
                    : child
            )}
        </div>
    )
}

// ============================================================================
// Main Component
// ============================================================================

export const ListValuesTab: React.FC<ListValuesTabProps> = ({
    keyword,
    apiFilter,
    isLobFlow = false,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { companycode, regcode } = getSelectedConfig()
    const user = getUser()

    // DnD sensors
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    // Fetch master keyword values (all possible options)
    const { data: masterValues = EMPTY_ARRAY, isLoading: isMasterLoading } =
        useMasterKeywordValuesForKeyword(keyword, companycode, !!keyword)

    // Fetch product keyword values (already saved items) — skip in LOB flow
    const { data: productValues = EMPTY_ARRAY, isLoading: isProductLoading } =
        useProductKeywordValueFull(apiFilter, keyword, !!keyword && !isLobFlow)

    const upsertMutation = useUpsertProductKeywordValueFull()
    const deleteMutation = useDeleteProductKeywordValueById()
    const upsertMasterValueMutation = useUpsertMasterKeywordValue()
    const deleteMasterValueMutation = useDeleteMasterKeywordValues()
    const downloadTemplateMutation = useDownloadTemplate()

    // Shared bulk upload flow
    const validateFn = useCallback(
        (file: File) =>
            keywordService.validateKeywordValueFile(
                file,
                apiFilter,
                getUser()?.email ?? ''
            ),
        [apiFilter]
    )
    const uploadFn = useCallback(
        (file: File) =>
            keywordService.uploadKeywordValueFile(
                file,
                apiFilter,
                getUser()?.email ?? ''
            ),
        [apiFilter]
    )
    const flow = useBulkUploadFlow({
        validateFn,
        uploadFn,
        downloadFilePrefix: 'keyword_values',
    })

    // Track which master values are checked (for the unchecked options list)
    const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({})

    // RHF form + field array for ALL editable rows (master checked + extra + new)
    const form = useForm<ListValuesFormData>({
        resolver: zodResolver(listValuesFormSchema),
        defaultValues: { localRows: [] },
    })
    const {
        fields: localRowFields,
        append: appendLocalRow,
        remove: removeLocalRow,
        replace: replaceLocalRows,
        move: moveLocalRow,
    } = useFieldArray({
        control: form.control,
        name: 'localRows',
    })

    // Drag end handler — reorder rows and update keyvalsequence
    const handleDragEnd = useCallback(
        (event: DragEndEvent) => {
            const { active, over } = event
            if (!over || active.id === over.id) return

            const oldIndex = localRowFields.findIndex((f) => f.id === active.id)
            const newIndex = localRowFields.findIndex((f) => f.id === over.id)
            if (oldIndex === -1 || newIndex === -1) return

            moveLocalRow(oldIndex, newIndex)

            // Update keyvalsequence for all rows after reorder
            requestAnimationFrame(() => {
                const rows = form.getValues('localRows')
                rows.forEach((_, idx) => {
                    form.setValue(`localRows.${idx}.keyvalsequence`, idx + 1)
                })
            })
        },
        [localRowFields, moveLocalRow, form]
    )

    // Sortable IDs for DnD context
    const sortableIds = useMemo(
        () => localRowFields.map((f) => f.id),
        [localRowFields]
    )

    // Helper: API may return keywordvalue or keyvalue depending on endpoint
    const getKeywordValue = useCallback(
        (pv: KeywordValue) => (pv.keywordvalue ?? pv.keyvalue ?? '') as string,
        []
    )
    // Build a lookup of product values by keywordvalue -> keywordvalueid
    const productValueMap = useMemo(() => {
        const map: Record<string, string | undefined> = {}
        productValues.forEach((pv) => {
            const val = getKeywordValue(pv)
            const id = pv.keywordvalueid ?? pv.valueid
            if (val) map[val] = id ? String(id) : undefined
        })
        return map
    }, [productValues, getKeywordValue])

    // Sync ALL values into the field array as editable rows
    useEffect(() => {
        if (isLobFlow) {
            // LOB flow: all master values are shown as editable rows directly
            const initial: Record<string, boolean> = {}
            const masterRows: ListValuesFormData['localRows'] = []
            const seenKeys = new Set<string>()
            masterValues.forEach((mv) => {
                if (!seenKeys.has(mv.keywordvalue)) {
                    seenKeys.add(mv.keywordvalue)
                    initial[mv.keywordvalue] = true
                    masterRows.push({
                        id: `master-${mv.keywordvalue}`,
                        keywordvalue: mv.keywordvalue,
                        keyworddisplay: (mv.keyworddisplay as string) ?? '',
                        keyvalsequence: mv.keyvalsequence ?? 0,
                        keywordvalueid: mv.id != null ? String(mv.id) : null,
                    })
                }
            })
            setCheckedMap(initial)

            // Keep user-added rows (new-*)
            const currentNew = form
                .getValues('localRows')
                .filter((r) => r.id.startsWith('new-'))

            replaceLocalRows([...masterRows, ...currentNew])
            return
        }

        // Product flow: sync product values into the field array
        // Build product value lookup (deduplicate by keywordvalue, keep latest)
        const pvMap: Record<string, string | undefined> = {}
        productValues.forEach((pv) => {
            const val = (pv.keywordvalue ?? pv.keyvalue ?? '') as string
            const id = pv.keywordvalueid ?? pv.valueid
            if (val) pvMap[val] = id ? String(id) : undefined
        })

        // Update checkedMap for master values
        const initial: Record<string, boolean> = {}
        masterValues.forEach((mv) => {
            initial[mv.keywordvalue] = mv.keywordvalue in pvMap
        })
        setCheckedMap(initial)

        const mvSet = new Set(masterValues.map((mv) => mv.keywordvalue))

        // Checked master values → editable rows in field array (deduplicate by keywordvalue)
        const masterRows: ListValuesFormData['localRows'] = []
        const seenMasterKeys = new Set<string>()
        masterValues.forEach((mv) => {
            if (
                mv.keywordvalue in pvMap &&
                !seenMasterKeys.has(mv.keywordvalue)
            ) {
                seenMasterKeys.add(mv.keywordvalue)
                // Find the product value to get the saved display text
                const pv = productValues.find(
                    (p) =>
                        ((p.keywordvalue ?? p.keyvalue ?? '') as string) ===
                        mv.keywordvalue
                )
                masterRows.push({
                    id: `master-${mv.keywordvalue}`,
                    keywordvalue: mv.keywordvalue,
                    keyworddisplay:
                        ((pv?.keyworddisplay ??
                            pv?.keytext ??
                            mv.keyworddisplay) as string) ?? '',
                    keyvalsequence:
                        (pv?.keyvalsequence as number) ??
                        pv?.sequence ??
                        mv.keyvalsequence ??
                        0,
                    keywordvalueid: pvMap[mv.keywordvalue] ?? null,
                })
            }
        })

        // Extra product values (not in master) → editable rows (deduplicate by keywordvalue)
        const extraRows: ListValuesFormData['localRows'] = []
        const seenExtraKeys = new Set<string>()
        productValues.forEach((pv) => {
            const val = (pv.keywordvalue ?? pv.keyvalue ?? '') as string
            if (val && !mvSet.has(val) && !seenExtraKeys.has(val)) {
                seenExtraKeys.add(val)
                const pvId = pv.keywordvalueid ?? pv.valueid
                extraRows.push({
                    id: `extra-${val}`,
                    keywordvalue: val,
                    keyworddisplay: (pv.keyworddisplay ??
                        pv.keytext ??
                        pv.keywordvalue ??
                        pv.keyvalue ??
                        '') as string,
                    keyvalsequence:
                        (pv.keyvalsequence as number) ?? pv.sequence ?? 0,
                    keywordvalueid: pvId ? String(pvId) : null,
                })
            }
        })

        // Keep user-added rows (new-*)
        const currentNew = form
            .getValues('localRows')
            .filter((r) => r.id.startsWith('new-'))

        // Sort saved rows by keyvalsequence so display order matches saved order
        const savedRows = [...masterRows, ...extraRows].sort(
            (a, b) => (a.keyvalsequence ?? 0) - (b.keyvalsequence ?? 0)
        )
        replaceLocalRows([...savedRows, ...currentNew])
    }, [masterValues, productValues, replaceLocalRows, form, isLobFlow])

    // Toggle a master value: check → append to field array, uncheck → remove
    const handleToggle = useCallback(
        (keywordvalue: string) => {
            const newChecked = !checkedMap[keywordvalue]
            setCheckedMap((prev) => ({ ...prev, [keywordvalue]: newChecked }))

            if (newChecked) {
                // Add to field array as editable row
                const mv = masterValues.find(
                    (m) => m.keywordvalue === keywordvalue
                )
                if (mv) {
                    appendLocalRow({
                        id: `master-${mv.keywordvalue}`,
                        keywordvalue: mv.keywordvalue,
                        keyworddisplay: mv.keyworddisplay,
                        keyvalsequence:
                            mv.keyvalsequence ??
                            masterValues.length +
                                form.getValues('localRows').length +
                                1,
                        keywordvalueid:
                            productValueMap[mv.keywordvalue] ?? null,
                    })
                }
            } else {
                // Remove from field array
                const currentRows = form.getValues('localRows')
                const idx = currentRows.findIndex(
                    (r) => r.id === `master-${keywordvalue}`
                )
                if (idx >= 0) removeLocalRow(idx)
            }
        },
        [
            checkedMap,
            masterValues,
            form,
            appendLocalRow,
            removeLocalRow,
            productValueMap,
        ]
    )

    const handleAddRow = useCallback(() => {
        const currentRows = form.getValues('localRows')
        appendLocalRow({
            id: `new-${Date.now()}`,
            keywordvalue: '',
            keyworddisplay: '',
            keyvalsequence: masterValues.length + currentRows.length + 1,
            keywordvalueid: null,
        })
    }, [appendLocalRow, masterValues.length, form])

    const handleSave = useCallback(async () => {
        // All values come from the field array (master checked + extra + new)
        const localRows = form.getValues('localRows')
        const validLocalRows = localRows.filter((r) => r.keywordvalue.trim())

        if (validLocalRows.length === 0) {
            toast.info(
                t(
                    'config.addInput.noCheckedValues',
                    'No values selected to save.'
                )
            )
            return
        }

        try {
            if (isLobFlow) {
                // LOB flow: use UpsertMasterKeywordValue with masterkeywordvaluedtoList
                const masterkeywordvaluedtoList = validLocalRows.map((row) => ({
                    id: row.keywordvalueid ? Number(row.keywordvalueid) : 0,
                    keyword,
                    keyworddisplay: row.keyworddisplay || row.keywordvalue,
                    keywordvalue: row.keywordvalue || null,
                    regcode: regcode,
                    companycode,
                    lob: apiFilter.lob || null,
                    sublob: apiFilter.sublob || null,
                    isdeleted: false,
                    defaultselected: false,
                }))

                await upsertMasterValueMutation.mutateAsync({
                    productid: null,
                    riderid: null,
                    lob: apiFilter.lob || null,
                    sublob: apiFilter.sublob || null,
                    transactioncode: apiFilter.transactioncode,
                    calcstep: apiFilter.calcstep,
                    versionid: null,
                    fieldsToMatch: [null],
                    prodtype: null,
                    companycode,
                    masterkeywordvaluedtoList,
                })
            } else {
                // Product flow: use UpsertProductKeywordValue with productkeywordvalues
                const productkeywordvalues = validLocalRows.map((row, idx) => ({
                    productid: apiFilter.productid
                        ? String(apiFilter.productid)
                        : null,
                    riderid: apiFilter.riderid || null,
                    lob: apiFilter.lob || null,
                    transactioncode: apiFilter.transactioncode,
                    calcstep: apiFilter.calcstep,
                    sublob: apiFilter.sublob || null,
                    prodtype: apiFilter.prodtype || null,
                    companycode,
                    versionid: String(apiFilter.versionid ?? '1'),
                    regcode,
                    keywordvalueid: row.keywordvalueid || null,
                    fkkeywordgroupid: apiFilter.keywordgroupid?.[0] || null,
                    keyword,
                    keyworddisplay: row.keyworddisplay || row.keywordvalue,
                    keywordvalue: row.keywordvalue,
                    keyvalsequence: row.keyvalsequence ?? idx + 1,
                    addedby: user?.email ?? '',
                }))

                await upsertMutation.mutateAsync({
                    productid: apiFilter.productid
                        ? String(apiFilter.productid)
                        : null,
                    riderid: apiFilter.riderid || null,
                    lob: apiFilter.lob || null,
                    sublob: apiFilter.sublob || null,
                    transactioncode: apiFilter.transactioncode,
                    calcstep: apiFilter.calcstep,
                    companycode,
                    prodtype: apiFilter.prodtype || null,
                    productkeywordvalues,
                })
            }
            toast.success(
                t('config.addInput.valuesSaved', 'Values saved successfully.')
            )
            // Clear only user-added new rows after save (master + extra will refresh via query)
            const currentRows = form.getValues('localRows')
            replaceLocalRows(
                currentRows.filter((r) => !r.id.startsWith('new-'))
            )
        } catch {
            toast.error(
                t('config.addInput.saveValuesFailed', 'Failed to save values.')
            )
        }
    }, [
        form,
        apiFilter,
        companycode,
        regcode,
        keyword,
        upsertMutation,
        upsertMasterValueMutation,
        user,
        t,
        replaceLocalRows,
        isLobFlow,
    ])

    const handleDeleteRow = useCallback(
        async (index: number, row: ListValuesFormData['localRows'][number]) => {
            const keywordvalueid = row.keywordvalueid

            if (keywordvalueid) {
                try {
                    if (isLobFlow) {
                        // LOB flow: use DeleteMasterKeywordValues
                        await deleteMasterValueMutation.mutateAsync({
                            productid: null,
                            riderid: null,
                            lob: apiFilter.lob || null,
                            sublob: apiFilter.sublob || null,
                            transactioncode: apiFilter.transactioncode,
                            calcstep: apiFilter.calcstep,
                            versionid: null,
                            fieldsToMatch: [null],
                            prodtype: null,
                            companycode,
                            keywordid: keywordvalueid
                                ? Number(keywordvalueid)
                                : null,
                        })
                    } else {
                        await deleteMutation.mutateAsync({
                            productid: apiFilter.productid
                                ? String(apiFilter.productid)
                                : null,
                            riderid: apiFilter.riderid || null,
                            lob: apiFilter.lob || null,
                            sublob: apiFilter.sublob || null,
                            transactioncode: apiFilter.transactioncode,
                            calcstep: apiFilter.calcstep,
                            versionid: String(apiFilter.versionid ?? '1'),
                            fieldsToMatch: ['productid'],
                            prodtype: apiFilter.prodtype || null,
                            companycode,
                            keywordvalueid,
                        })
                    }
                    toast.success(
                        t('config.addInput.valueDeleted', 'Value deleted.')
                    )
                } catch {
                    toast.error(
                        t(
                            'config.addInput.deleteValueFailed',
                            'Failed to delete value.'
                        )
                    )
                }
            } else {
                removeLocalRow(index)
            }

            // If it's a master value row, also uncheck it
            if (row.id.startsWith('master-')) {
                const keywordvalue = row.id.replace('master-', '')
                setCheckedMap((prev) => ({ ...prev, [keywordvalue]: false }))
            }
        },
        [
            apiFilter,
            companycode,
            deleteMutation,
            deleteMasterValueMutation,
            removeLocalRow,
            t,
            isLobFlow,
        ]
    )

    // Download template
    const handleDownload = useCallback(async () => {
        try {
            const result = await downloadTemplateMutation.mutateAsync({
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                riderid: null,
                lob: apiFilter.lob || null,
                sublob: apiFilter.sublob || null,
                regcode: getSelectedConfig().regcode,
                transactioncode: apiFilter.transactioncode,
                calcstep: apiFilter.calcstep,
                prodtype: apiFilter.prodtype || null,
                companycode: apiFilter.companycode,
                versionid: Number(apiFilter.versionid) || 1,
                uploadtypecode: 'productkeywordvalue',
                uploadtemplatecode: 'tm_productkeywordvalue',
                extraparams: JSON.stringify({
                    productid: apiFilter.productid
                        ? String(apiFilter.productid)
                        : null,
                    transactioncode: apiFilter.transactioncode,
                    sublob: apiFilter.sublob,
                    lob: apiFilter.lob,
                    calcstep: apiFilter.calcstep,
                    companycode: apiFilter.companycode,
                    keywordlist: keyword,
                    isdependacy: true,
                    keywordgroupid: apiFilter.keywordgroupid || null,
                }),
            })
            if (result?.filebase64) {
                downloadBase64File(
                    result.filebase64,
                    'productkeywordvalue_template.xlsx'
                )
                toast.success(
                    t('config.addInput.downloaded', 'Template downloaded.')
                )
            }
        } catch {
            toast.error(
                t(
                    'config.addInput.downloadFailed',
                    'Failed to download template.'
                )
            )
        }
    }, [apiFilter, downloadTemplateMutation, t, keyword])

    const isLoading = isMasterLoading || isProductLoading
    const isBusy =
        upsertMutation.isPending ||
        deleteMutation.isPending ||
        upsertMasterValueMutation.isPending ||
        deleteMasterValueMutation.isPending

    // Unchecked master values for the selection list
    const uncheckedMasterValues = useMemo(() => {
        const seen = new Set<string>()
        return masterValues.filter((mv) => {
            if (checkedMap[mv.keywordvalue] || seen.has(mv.keywordvalue))
                return false
            seen.add(mv.keywordvalue)
            return true
        })
    }, [masterValues, checkedMap])

    // Add a default empty row only when there are no rows at all (no API data, no master, no new)
    const defaultRowAddedRef = React.useRef(false)
    useEffect(() => {
        if (
            !defaultRowAddedRef.current &&
            !isLoading &&
            localRowFields.length === 0 &&
            uncheckedMasterValues.length === 0
        ) {
            defaultRowAddedRef.current = true
            handleAddRow()
        }
    }, [
        isLoading,
        localRowFields.length,
        uncheckedMasterValues.length,
        handleAddRow,
    ])

    return (
        <FormProvider {...form}>
            <fieldset disabled={readOnly}>
                <div className="space-y-4">
                    {/* Actions Bar */}
                    {readOnly ? null : (
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={<Download className="w-4 h-4" />}
                                    onClick={handleDownload}
                                    disabled={
                                        downloadTemplateMutation.isPending
                                    }
                                >
                                    {t('config.addInput.download', 'Download')}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={<Upload className="w-4 h-4" />}
                                    onClick={flow.handleUpload}
                                >
                                    {t('config.addInput.upload', 'Upload')}
                                </Button>
                                <input
                                    ref={flow.fileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls"
                                    className="hidden"
                                    onChange={flow.handleFileSelected}
                                />
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={handleAddRow}
                            >
                                {t('config.addInput.addItem', 'Add Item')}
                            </Button>
                        </div>
                    )}

                    {/* Upload Flow Panel */}
                    {readOnly ? null : <BulkUploadFlowPanel flow={flow} />}

                    {isLoading ? (
                        <div className="flex items-center justify-center py-10">
                            <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                        </div>
                    ) : uncheckedMasterValues.length === 0 &&
                      localRowFields.length === 0 ? (
                        <div className="text-center py-10 text-sm text-gray-500 dark:text-slate-400">
                            {t(
                                'config.addInput.noValues',
                                'No list values yet. Click "Add Item" to start.'
                            )}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {/* Unchecked master values — available options to select */}
                            {uncheckedMasterValues.length > 0 && (
                                <>
                                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 px-2 pt-1">
                                        {t(
                                            'config.addInput.availableOptions',
                                            'Available Options'
                                        )}
                                    </div>
                                    {uncheckedMasterValues.map((mv) => (
                                        <div
                                            key={mv.keywordvalue}
                                            className={`grid ${readOnly ? 'grid-cols-[1fr_1fr]' : 'grid-cols-[32px_48px_1fr_1fr_48px]'} gap-2 items-center px-2 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-primary-300 dark:hover:border-primary-700 transition-colors`}
                                        >
                                            {readOnly ? null : <span />}
                                            {readOnly ? null : (
                                                <div className="flex items-center justify-center">
                                                    <Checkbox
                                                        checked={false}
                                                        onChange={() =>
                                                            handleToggle(
                                                                mv.keywordvalue
                                                            )
                                                        }
                                                        size="sm"
                                                    />
                                                </div>
                                            )}
                                            <span className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                                {mv.keyworddisplay}
                                            </span>
                                            <span className="text-sm text-slate-400 dark:text-slate-500 truncate">
                                                {mv.keywordvalue}
                                            </span>
                                            {readOnly ? null : <span />}
                                        </div>
                                    ))}
                                </>
                            )}

                            {/* All editable rows (checked master + extra + new) */}
                            {localRowFields.length > 0 && (
                                <>
                                    <div
                                        className={`grid ${readOnly ? 'grid-cols-[1fr_1fr]' : 'grid-cols-[32px_48px_1fr_1fr_48px]'} gap-2 px-2 text-xs font-medium text-slate-500 dark:text-slate-400 pt-1`}
                                    >
                                        {readOnly ? null : <span />}
                                        {readOnly ? null : (
                                            <span className="text-center">
                                                {t(
                                                    'config.addInput.select',
                                                    'Select'
                                                )}
                                            </span>
                                        )}
                                        <span>
                                            {t(
                                                'config.addInput.fieldText',
                                                'Display'
                                            )}
                                        </span>
                                        <span>
                                            {t(
                                                'config.addInput.fieldKey',
                                                'Value'
                                            )}
                                        </span>
                                        {readOnly ? null : (
                                            <span className="text-center">
                                                {t('common.actions', 'Actions')}
                                            </span>
                                        )}
                                    </div>
                                    <DndContext
                                        sensors={sensors}
                                        collisionDetection={closestCenter}
                                        onDragEnd={handleDragEnd}
                                    >
                                        <SortableContext
                                            items={sortableIds}
                                            strategy={
                                                verticalListSortingStrategy
                                            }
                                        >
                                            {localRowFields.map(
                                                (field, index) => (
                                                    <SortableRow
                                                        key={field.id}
                                                        id={field.id}
                                                    >
                                                        <EditableRow
                                                            index={index}
                                                            form={form}
                                                            isBusy={isBusy}
                                                            onDelete={
                                                                handleDeleteRow
                                                            }
                                                            readOnly={readOnly}
                                                        />
                                                    </SortableRow>
                                                )
                                            )}
                                        </SortableContext>
                                    </DndContext>
                                </>
                            )}
                        </div>
                    )}

                    {/* Save Button */}
                    {readOnly ? null : localRowFields.length > 0 ? (
                        <div className="flex justify-end pt-2">
                            <Button
                                variant="primary"
                                size="sm"
                                icon={
                                    upsertMutation.isPending ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Save className="w-4 h-4" />
                                    )
                                }
                                onClick={handleSave}
                                disabled={isBusy}
                            >
                                {upsertMutation.isPending
                                    ? t('common.saving', 'Saving...')
                                    : t('common.save', 'Save')}
                            </Button>
                        </div>
                    ) : null}
                </div>
            </fieldset>
        </FormProvider>
    )
}
