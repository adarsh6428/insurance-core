import { ChevronRight } from 'lucide-react'
import { useMemo, useState, useCallback, useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import { IconButton } from '@/components/ui/Button'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig, getUser, useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'

import {
    getRiderMasterList,
    getTemplateProductMetaDetail,
    saveTemplateProductMetaDetail,
} from '../../services/Template/templateService'
import type { IRiderDetailNavigationState } from '../../types/Template/riderDetail.types'
import type {
    IRiderMasterItem,
    IRiderListingNavState,
} from '../../types/Template/template.types'

export const useTemplateRiderListing = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { templateId, productId } = useParams<{
        templateId: string
        productId: string
    }>()
    const location = useLocation()
    const selectedConfig = getSelectedConfig() ?? {}
    const { companycode } = selectedConfig
    const user = getUser()

    // ============ RESOLVED IDS ============
    const resolvedTemplateId = templateId ?? selectedConfig.templateuid ?? ''
    const resolvedProductId = productId
        ? Number(productId)
        : ((selectedConfig.productid as number) ?? 0)

    // ============ NAVIGATION STATE ============
    const navState = location?.state as IRiderListingNavState | null
    const templateName = navState?.templateName ?? resolvedTemplateId
    const productName = navState?.productName ?? String(resolvedProductId)

    // ============ STATE ============
    const [riderList, setRiderList] = useState<IRiderMasterItem[]>([])
    const [isLoading, setIsLoading] = useState(false)

    // Tracks checked/unchecked state for each rider by productid
    // true = checked (allowed), false = unchecked (not allowed)
    const [allowedMap, setAllowedMap] = useState<Record<number, boolean>>({})

    const handleToggleAllowed = useCallback((riderId: number) => {
        setAllowedMap((prev) => ({
            ...prev,
            [riderId]: prev[riderId] === undefined ? false : !prev[riderId],
        }))
    }, [])

    // ============ FETCH DATA ============
    const fetchData = useCallback(async () => {
        if (!resolvedProductId || !companycode || !resolvedTemplateId) return
        setIsLoading(true)
        try {
            // 1. Fetch all riders for this product
            // 2. Fetch which riders are already configured in meta detail
            const [ridersRes, metaRes] = await Promise.all([
                getRiderMasterList(resolvedProductId, companycode),
                getTemplateProductMetaDetail({
                    templateuid: resolvedTemplateId,
                    productid: resolvedProductId,
                    referencetype: 'RIDER',
                    companycode,
                    param: {
                        templateuid: resolvedTemplateId,
                        productid: resolvedProductId,
                        referencetype: 'RIDER',
                    },
                }),
            ])

            const riders: IRiderMasterItem[] = Array.isArray(
                ridersRes?.data?.response
            )
                ? ridersRes.data.response
                : []

            // GetTemplateProductMetaDetail returns a string[] of productids
            const metaResponse = metaRes?.data?.response
            const metaProductIds: string[] = Array.isArray(metaResponse)
                ? metaResponse.map((item: any) =>
                      typeof item === 'string'
                          ? item
                          : String(item?.refid ?? '')
                  )
                : []

            // Convert to number Set so comparison with rider.productid (number) works
            const configuredIds = new Set(
                metaProductIds.map((id) => Number(id))
            )

            // Build the allowed map:
            // - productid present in meta detail → false (unchecked)
            // - productid NOT present in meta detail → true (checked/allowed)
            const initialAllowedMap: Record<number, boolean> = {}
            for (const rider of riders) {
                initialAllowedMap[rider.productid] = !configuredIds.has(
                    rider.productid
                )
            }

            setRiderList(riders)
            setAllowedMap(initialAllowedMap)
        } catch {
            toast.error(
                t(
                    'config.template.riders.loadError',
                    'Failed to load rider list'
                )
            )
            setRiderList([])
            setAllowedMap({})
        } finally {
            setIsLoading(false)
        }
    }, [resolvedProductId, resolvedTemplateId, companycode, t])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    // ============ SAVE ============
    const [isSaving, setIsSaving] = useState(false)

    const handleSave = useCallback(async () => {
        if (!resolvedTemplateId || !resolvedProductId || !companycode) return

        const refobj = riderList.map((rider) => ({
            refid: rider.productid,
            flagvalue: allowedMap[rider.productid] ?? true,
        }))

        setIsSaving(true)
        try {
            await saveTemplateProductMetaDetail({
                templateuid: resolvedTemplateId,
                productid: resolvedProductId,
                refobj,
                referencetype: 'RIDER',
                companycode,
                addedby: user?.email ?? 'System',
            })
            toast.success(
                t(
                    'config.template.riders.saved',
                    'Rider configuration saved successfully'
                )
            )
        } catch (error: unknown) {
            const err = error as {
                response?: { data?: { statusMsg?: string; message?: string } }
                message?: string
            }
            toast.error(
                err?.response?.data?.statusMsg ||
                    err?.response?.data?.message ||
                    err?.message ||
                    'Failed to save rider configuration'
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        resolvedTemplateId,
        resolvedProductId,
        companycode,
        riderList,
        allowedMap,
        user,
        t,
    ])

    // ============ FORWARD ACTION ============
    const handleForward = useCallback(
        (item: IRiderMasterItem) => {
            useAuthStore.getState().setSelectedConfig({
                ...getSelectedConfig(),
                riderid: item.productid,
            })
            const navState: IRiderDetailNavigationState = {
                templateId: resolvedTemplateId,
                templateName,
                productId: resolvedProductId,
                productName,
                riderId: item.productid,
                riderName: item.productname ?? '',
                lob: (item.lob as string) ?? '',
                sublob: (item.sublob as string) ?? '',
                companycode: companycode ?? '',
            }
            navigate(
                `/config/template/rider-details/${resolvedTemplateId}/${item.productid}`,
                { state: navState }
            )
        },
        [
            resolvedTemplateId,
            resolvedProductId,
            templateName,
            productName,
            companycode,
            navigate,
        ]
    )

    // ============ COLUMNS ============
    const columns = useMemo<IDraggableColumn<IRiderMasterItem>[]>(
        () => [
            {
                key: 'productname',
                header: t('config.template.riders.riderName', 'Rider Name'),
                render: (item: IRiderMasterItem) => (
                    <span className="text-sm text-slate-700 dark:text-slate-300">
                        {item.productname ?? '—'}
                    </span>
                ),
            },
            {
                key: 'shortform',
                header: t('config.template.riders.shortForm', 'Short Form'),
                render: (item: IRiderMasterItem) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {(item.shortform as string) ?? '—'}
                    </span>
                ),
            },
            {
                key: 'isAllowed',
                header: t('config.template.riders.allowed', 'Allowed'),
                width: '5rem',
                align: 'center',
                render: (item: IRiderMasterItem) => {
                    const isChecked = allowedMap[item.productid] ?? true
                    return (
                        <div
                            className="flex items-center justify-center"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Checkbox
                                checked={isChecked}
                                onChange={(e) => {
                                    e.stopPropagation()
                                    handleToggleAllowed(item.productid)
                                }}
                                size="sm"
                            />
                        </div>
                    )
                },
            },
            {
                key: 'actions',
                header: '',
                width: '3rem',
                align: 'center',
                cellType: 'actions',
                render: (item: IRiderMasterItem) => (
                    <IconButton
                        icon={<ChevronRight className="w-4 h-4" />}
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation()
                            handleForward(item)
                        }}
                        aria-label={t('common.view', 'View')}
                    />
                ),
            },
        ],
        [t, allowedMap, handleToggleAllowed, handleForward]
    )

    const searchKeys = useMemo<string[]>(() => ['propertyname'], [])

    return {
        t,
        templateId: resolvedTemplateId,
        productId: resolvedProductId,
        templateName,
        productName,
        riderList,
        columns,
        isLoading,
        searchKeys,
        isSaving,
        handleSave,
        handleForward,
        handleBack: useCallback(() => navigate(-1), [navigate]),
    }
}
