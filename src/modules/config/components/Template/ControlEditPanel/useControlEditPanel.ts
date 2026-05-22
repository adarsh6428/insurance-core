import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'

import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig, useAuthStore } from '@/store/authStore'
import { apiClient } from '@/utils'
import { toast } from '@/utils/toast'

import { EMPTY_UUID, STATIC_FIELDS_TO_MATCH } from '../../../constants'
import type { IModuleFormMappingItem } from '../../../types/Template/template.types'
import type {
    IGetTemplateProductInputPayload,
    IPropertyDef,
    IPropertyRow,
    ISaveInputPropertyItem,
    ISaveTemplateProductInputPayload,
    ITemplateProductInputItem,
} from './types'
import {
    useGetTemplateProductInput,
    saveTemplateProductInput,
} from '../../../services/Template/templateService'
import {
    FIXED_PROPERTIES,
    FUND_FIXED_PROPERTIES,
} from './controlEditPanel.config'

const getProdType = (isRider: boolean, isProduct: boolean): string | null => {
    if (isRider) return 'RIDER'
    if (isProduct) return 'PRODUCT'
    return null
}

/**
 * A row has existing data (should show as selected) when:
 * - templateproductinputuid is a real UUID (not the empty placeholder)
 * - OR addlcondition === "edited"
 * Either condition means the property was previously saved/configured.
 */
const isItemEdited = (item: ITemplateProductInputItem): boolean =>
    item.templateproductinputuid !== EMPTY_UUID ||
    item.addlcondition === 'edited'

const buildRows = (
    apiItems: ITemplateProductInputItem[],
    propertyDefs: IPropertyDef[] = FIXED_PROPERTIES
): IPropertyRow[] => {
    const apiMap = new Map<string, ITemplateProductInputItem>()
    for (const item of apiItems) {
        apiMap.set(item.propertyname, item)
    }

    return propertyDefs.map((def) => {
        const apiItem = apiMap.get(def.key)
        return {
            key: def.key,
            label: def.label,
            value: apiItem?.propertyvalue ?? def.defaultValue,
            inputType: def.inputType,
            options: def.options,
            isSelected: apiItem ? isItemEdited(apiItem) : false,
            hasDependency: apiItem?.hasdependency ?? false,
            templateproductinputuid: apiItem?.templateproductinputuid ?? '',
        }
    })
}

// ─── Dynamic Zod schema ──────────────────────────────────────────────────────

/**
 * Build schema with validation:
 * - Selected rows require a non-empty property value
 * - Non-selected rows accept any string
 */
const buildSchema = (rows: IPropertyRow[]) => {
    const shape: Record<string, z.ZodTypeAny> = {}
    for (const row of rows) {
        if (row.isSelected) {
            shape[row.key] = z.string().min(1, `${row.label} is required`)
        } else {
            shape[row.key] = z.string()
        }
    }
    return z.object(shape)
}

const buildDefaults = (rows: IPropertyRow[]): Record<string, string> => {
    const defaults: Record<string, string> = {}
    for (const row of rows) {
        defaults[row.key] = row.value
    }
    return defaults
}

export const useControlEditPanel = (
    item: IModuleFormMappingItem | null,
    templateId: string,
    module: string,
    moduleformcode: string,
    companycode: string,
    onSaveSuccess?: () => void,
    fundstrategycode?: string | null,
    isFundPanel?: boolean
) => {
    const { t } = useTranslation()
    const [rows, setRows] = useState<IPropertyRow[]>([])
    const [isSaving, setIsSaving] = useState(false)
    const queryClient = useQueryClient()
    const navigate = useNavigate()
    const { groupCode } = useParams<{ groupCode: string }>()

    // Derive rider-specific fields from item when available, fallback to session
    const selectedConfig = getSelectedConfig() ?? {}
    const productId = item?.productid ? Number(item.productid) : null
    const sessionProductId = selectedConfig.productid
        ? Number(selectedConfig.productid)
        : null
    const resolvedProductId = productId ?? sessionProductId

    const itemRiderId = item?.riderid ? Number(item.riderid) : null
    const sessionRiderId = selectedConfig.riderid
        ? Number(selectedConfig.riderid)
        : null
    const riderId = itemRiderId ?? sessionRiderId

    const isRiderContext = !!riderId
    // Fund context: productid present, no riderid, no moduleformcode
    const isFundContext = !!resolvedProductId && !riderId && !moduleformcode
    // Individual fund row context: explicit prop or fundstrategycode present
    const isFundRowContext = !!isFundPanel || !!fundstrategycode
    // Keyword edit within fund panel (fieldvaluemasterdata === 'KEYWORD')
    const isKeywordEdit = item?.fieldvaluemasterdata === 'KEYWORD'
    // For keyword edits fundstrategycode must be null (keywords are product-level)
    const resolvedFundStrategyCode = isKeywordEdit
        ? null
        : (fundstrategycode ?? null)

    // Refetch trigger — incremented after save to re-fetch fund data
    const [fetchVersion, setFetchVersion] = useState(0)

    // Build API payload — use item's lob/sublob/transactioncode for rider context
    const payload: IGetTemplateProductInputPayload = useMemo(
        () => ({
            fktemplateuid: templateId,
            productid: resolvedProductId,
            riderid: riderId,
            keywordgroupid: null,
            inputkey: item?.controlid ?? '',
            module: module || null,
            moduleformcode: moduleformcode || null,
            parentcontrolid: item?.parentid || null,
            companycode,
            lob:
                item?.lob ??
                (isFundRowContext
                    ? ((selectedConfig.lob as string) ?? null)
                    : null),
            sublob:
                item?.sublob ??
                (isFundRowContext
                    ? ((selectedConfig.sublob as string) ?? null)
                    : null),
            transactioncode:
                item?.transactioncode ?? (isFundRowContext ? 'ISSU' : null),
            calcstep:
                isRiderContext || isFundContext || isFundRowContext
                    ? 'NBQUOTE'
                    : null,
            fieldsToMatch: STATIC_FIELDS_TO_MATCH,
            prodtype: getProdType(
                isRiderContext,
                isFundContext || isFundRowContext
            ),
            frombondliquid: null,
            fundstrategycode: resolvedFundStrategyCode,
        }),
        [
            templateId,
            item?.controlid,
            item?.parentid,
            item?.lob,
            item?.sublob,
            item?.transactioncode,
            module,
            moduleformcode,
            companycode,
            isRiderContext,
            isFundContext,
            isFundRowContext,
            riderId,
            resolvedProductId,
            resolvedFundStrategyCode,
            fetchVersion,
        ]
    )

    // For fund context, call API directly (shared hook requires moduleformcode or riderid)
    const [fundData, setFundData] = useState<{
        data?: { response?: ITemplateProductInputItem[] }
    } | null>(null)
    const [isFundLoading, setIsFundLoading] = useState(false)

    useEffect(() => {
        if (
            (!isFundContext && !isFundRowContext) ||
            !item?.controlid ||
            !templateId
        )
            return

        let cancelled = false
        const fetchFundInput = async () => {
            setIsFundLoading(true)
            try {
                const res = await apiClient.post<{
                    response: ITemplateProductInputItem[]
                }>(
                    API_ENDPOINTS.SOURCECONFIG.GET_TEMPLATE_PRODUCT_INPUT,
                    payload,
                    {
                        customBaseUrl: import.meta.env
                            .VITE_SOURCE_MASTER_API_URL,
                        skipAppCode: true,
                    }
                )
                if (!cancelled) setFundData(res)
            } catch {
                if (!cancelled) {
                    setFundData(null)
                    toast.error(
                        t(
                            'config.template.controlEdit.fundLoadFailed',
                            'Failed to load fund input data'
                        )
                    )
                }
            } finally {
                if (!cancelled) setIsFundLoading(false)
            }
        }
        fetchFundInput()
        return () => {
            cancelled = true
        }
    }, [isFundContext, isFundRowContext, item?.controlid, templateId, payload])

    // Use shared hook for non-fund contexts
    const useFundDirect = isFundContext || isFundRowContext
    const { data: sharedData, isLoading: isSharedLoading } =
        useGetTemplateProductInput(
            payload,
            !!item?.controlid && !!templateId && !useFundDirect
        )

    // Merge: use fund data when in fund context, shared data otherwise
    const data = useFundDirect ? fundData : sharedData
    const isLoading = useFundDirect ? isFundLoading : isSharedLoading

    const schema = useMemo(() => buildSchema(rows), [rows])

    const form = useForm<Record<string, string>>({
        resolver: zodResolver(schema) as never,
        defaultValues: {},
    })

    // Stable ref for form — prevents the build-rows effect from re-running on every render
    const formRef = useRef(form)
    formRef.current = form

    // Keys only visible when keywordtype is "List"
    const LIST_ONLY_KEYS = useMemo(
        () => new Set(['hiddenoption', 'defaultvalue']),
        []
    )

    // Build fixed rows + fetch keyword dropdown options when API data arrives
    // IMPORTANT: deps use primitives only (no `form` or `item` object) to prevent
    // re-running on unrelated re-renders which would overwrite user checkbox toggles
    useEffect(() => {
        let cancelled = false
        const apiItems = data?.data?.response ?? []

        // Use fund-specific properties when editing individual fund rows
        const propertyDefs = isFundRowContext
            ? FUND_FIXED_PROPERTIES
            : FIXED_PROPERTIES
        let newRows = buildRows(apiItems, propertyDefs)

        // For fund row context, handle based on controltype
        if (isFundRowContext) {
            // List type: fetch keyword values for defaultvalue (dropdown) and hiddenoption (multiselect)
            if (
                item?.controltype === 'List' &&
                item?.controlid &&
                companycode
            ) {
                setRows(newRows)
                formRef.current.reset(buildDefaults(newRows))

                const fetchListOptions = async () => {
                    try {
                        const res = await apiClient.post<{
                            response: {
                                keywordvalue: string
                                keyworddisplay: string
                                [key: string]: unknown
                            }[]
                        }>(API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_VALUES, {
                            productid: item.productid
                                ? Number(item.productid)
                                : null,
                            riderid: item.riderid ? Number(item.riderid) : null,
                            keywordgroupid: [],
                            prodtype: getProdType(
                                !!item.riderid,
                                !!item.productid
                            ),
                            lob: item.lob ?? null,
                            sublob: item.sublob ?? null,
                            transactioncode: item.transactioncode ?? 'ISSU',
                            calcstep: 'NBQUOTE',
                            companycode,
                            keyword: item.controlid,
                            appcode: (selectedConfig.appcode as string) || '',
                        })

                        if (cancelled) return

                        const values = res?.data?.response ?? []
                        if (values.length === 0) return

                        const listOptions = values.map((v) => ({
                            label: v.keyworddisplay || v.keywordvalue,
                            value: v.keywordvalue,
                        }))

                        setRows((prev) =>
                            prev.map((row) => {
                                if (row.key === 'defaultvalue') {
                                    return {
                                        ...row,
                                        inputType: 'dropdown' as const,
                                        options: listOptions,
                                    }
                                }
                                if (row.key === 'hiddenoption') {
                                    return {
                                        ...row,
                                        inputType: 'multiselect' as const,
                                        options: listOptions,
                                    }
                                }
                                return row
                            })
                        )
                    } catch {
                        if (!cancelled) {
                            toast.error(
                                t(
                                    'config.template.controlEdit.keywordLoadFailed',
                                    'Failed to load keyword options'
                                )
                            )
                        }
                    }
                }
                fetchListOptions()
                return
            }

            // Integer/Text/String: hide hiddenoption row
            newRows = newRows.filter((row) => row.key !== 'hiddenoption')
            setRows(newRows)
            formRef.current.reset(buildDefaults(newRows))
            return
        }

        // If keywordtype is NOT List, remove hiddenoption & defaultvalue rows
        if (item?.controltype !== 'List') {
            newRows = newRows.filter((row) => !LIST_ONLY_KEYS.has(row.key))
            setRows(newRows)
            formRef.current.reset(buildDefaults(newRows))
            return
        }

        // For List type: fetch keyword values then set rows with dropdowns
        const buildRowsWithDropdowns = async () => {
            // Show rows immediately (text inputs as placeholder)
            setRows(newRows)
            formRef.current.reset(buildDefaults(newRows))

            if (!item?.controlid || !companycode) return

            try {
                const res = await apiClient.post<{
                    response: {
                        keywordvalue: string
                        keyworddisplay: string
                        [key: string]: unknown
                    }[]
                }>(API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_VALUES, {
                    productid: item.productid ? Number(item.productid) : null,
                    riderid: item.riderid ? Number(item.riderid) : null,
                    keywordgroupid: [],
                    prodtype: getProdType(!!item.riderid, !!item.productid),
                    lob: item.lob ?? null,
                    sublob: item.sublob ?? null,
                    transactioncode: item.transactioncode ?? 'ISSU',
                    calcstep: 'NBQUOTE',
                    companycode,
                    keyword: item.controlid,
                    appcode: 'INSURANCEAPP',
                })

                if (cancelled) return

                const values = res?.data?.response ?? []
                if (values.length === 0) return

                const listOptions = values.map((v) => ({
                    label: v.keyworddisplay || v.keywordvalue,
                    value: v.keywordvalue,
                }))

                // Update hiddenoption as multiselect, defaultvalue as dropdown (same options)
                setRows((prev) =>
                    prev.map((row) => {
                        if (row.key === 'hiddenoption') {
                            return {
                                ...row,
                                inputType: 'multiselect' as const,
                                options: listOptions,
                            }
                        }
                        if (row.key === 'defaultvalue') {
                            return {
                                ...row,
                                inputType: 'dropdown' as const,
                                options: listOptions,
                            }
                        }
                        return row
                    })
                )
            } catch {
                toast.error(
                    t(
                        'config.template.controlEdit.keywordLoadFailed',
                        'Failed to load keyword options'
                    )
                )
            }
        }

        buildRowsWithDropdowns()
        return () => {
            cancelled = true
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        data,
        item?.controlid,
        item?.controltype,
        companycode,
        LIST_ONLY_KEYS,
        isFundRowContext,
    ])

    const title = useMemo(() => {
        if (!item) return ''
        // For fund row context, prefer caption (fund name) over controlid (numeric inputkey)
        if (isFundRowContext && item.caption) return item.caption
        return item.controlid || item.caption || 'Control'
    }, [item, isFundRowContext])

    const handleSelectToggle = useCallback((key: string) => {
        setRows((prev) =>
            prev.map((row) => {
                if (row.key !== key) return row
                const newSelected = !row.isSelected
                return {
                    ...row,
                    isSelected: newSelected,
                    hasDependency: newSelected ? row.hasDependency : false,
                }
            })
        )
    }, [])

    const handleDependencyToggle = useCallback((key: string) => {
        setRows((prev) =>
            prev.map((row) =>
                row.key === key
                    ? { ...row, hasDependency: !row.hasDependency }
                    : row
            )
        )
    }, [])

    const handleSave = useCallback(async () => {
        const selectedRows = Array.isArray(rows)
            ? rows.filter((row) => row.isSelected)
            : []

        if (!selectedRows?.length) return

        // Validate selected fields — show toast instead of inline errors
        const formValues = form.getValues()
        const emptyFields = selectedRows.filter(
            (row) => !formValues?.[row.key]?.trim()
        )
        if (emptyFields?.length > 0) {
            const names = emptyFields.map((r) => r.label).join(', ')
            toast.error(`Please fill required values: ${names}`)
            return
        }

        const user = useAuthStore.getState()?.user
        const addedby = user?.email ?? ''

        const listinputproperties: ISaveInputPropertyItem[] = selectedRows.map(
            (row) => ({
                propertyname: row.key,
                propertyvalue: formValues[row.key] ?? '',
                hasdependency: row.hasDependency,
            })
        )

        const savePayload: ISaveTemplateProductInputPayload = {
            fktemplateuid: templateId,
            productid: resolvedProductId,
            riderid: riderId,
            keywordgroupid: null,
            inputkey: item?.controlid ?? '',
            listinputproperties,
            metadata: null,
            hasaddlcondition: null,
            addlcondition: null,
            fromversionid: null,
            toversionid: null,
            fromeffectivedate: null,
            toeffectivedate: null,
            addedby,
            module: module || null,
            moduleformcode: moduleformcode || null,
            parentcontrolid: item?.parentid || null,
            fundstrategycode: resolvedFundStrategyCode,
            frombondliquid: null,
            companycode,
        }

        setIsSaving(true)
        try {
            await saveTemplateProductInput(savePayload)
            toast.success(
                t(
                    'config.template.controlEdit.saveSuccess',
                    'Properties saved successfully'
                )
            )
            // Refetch data after save — invalidate React Query cache
            queryClient.invalidateQueries({
                queryKey: [
                    'template-product-input',
                    templateId,
                    item?.controlid,
                    moduleformcode || null,
                    riderId,
                ],
            })
            // For fund direct fetch, trigger refetch by incrementing version
            if (useFundDirect) {
                setFetchVersion((v) => v + 1)
            }
            // Notify parent (e.g. close panel + refresh listing)
            onSaveSuccess?.()
        } catch {
            toast.error(
                t(
                    'config.template.controlEdit.saveFailed',
                    'Failed to save properties. Please try again.'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        rows,
        form,
        templateId,
        item?.controlid,
        item?.parentid,
        module,
        moduleformcode,
        companycode,
        queryClient,
        isRiderContext,
        isFundContext,
        productId,
        riderId,
        t,
        onSaveSuccess,
        resolvedFundStrategyCode,
        useFundDirect,
    ])

    // ─── Add Variation ──────────────────────────────────────────────────

    const handleAddVariation = useCallback(
        (propertyKey: string, propertyLabel: string, referenceid: string) => {
            navigate(
                `/config/template/${groupCode}/${templateId}/section/${item?.controlid}/variation`,
                {
                    state: {
                        templateId,
                        controlId: item?.controlid ?? '',
                        parentcontrolid: item?.parentid ?? '',
                        propertyKey,
                        propertyLabel,
                        module,
                        moduleformcode,
                        companycode,
                        referenceid,
                    },
                }
            )
        },
        [
            navigate,
            groupCode,
            templateId,
            item?.controlid,
            item?.parentid,
            module,
            moduleformcode,
            companycode,
        ]
    )

    return {
        title,
        rows,
        form,
        isLoading,
        isSaving,
        handleSelectToggle,
        handleDependencyToggle,
        handleSave,
        handleAddVariation,
    }
}
