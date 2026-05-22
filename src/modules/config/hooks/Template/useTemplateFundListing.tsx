import { ChevronRight } from 'lucide-react'
import { useMemo, useState, useCallback, useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import { IconButton } from '@/components/ui/Button'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/store/authStore'
import { toast } from '@/utils/toast'

import { getTemplateProductMetaDetail } from '../../services/Template/templateService'
import type {
    IFundStrategyItem,
    IFundListingNavState,
} from '../../types/Template/template.types'
import { useGetProductKeywordValue } from '../ProductGenericSetup/useGenericInput'

// ============ CONSTANTS ============

const INPUT_KEY = 'FUNDSTRATEGYID'

export const useTemplateFundListing = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { templateId, productId } = useParams<{
        templateId: string
        productId: string
    }>()
    const location = useLocation()
    const selectedConfig = getSelectedConfig() ?? {}
    const { companycode, lob, sublob } = selectedConfig

    // ============ RESOLVED IDS ============
    const resolvedTemplateId = templateId ?? selectedConfig.templateuid ?? ''
    const resolvedProductId = productId
        ? Number(productId)
        : ((selectedConfig.productid as number) ?? 0)

    // ============ NAVIGATION STATE ============
    const navState = location?.state as IFundListingNavState | null
    const templateName = navState?.templateName ?? resolvedTemplateId
    const productName = navState?.productName ?? String(resolvedProductId)

    // ============ STATE ============
    const [fundList, setFundList] = useState<IFundStrategyItem[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [allowedMap, setAllowedMap] = useState<Record<string, boolean>>({})

    const handleToggleAllowed = useCallback((keywordvalue: string) => {
        setAllowedMap((prev) => ({
            ...prev,
            [keywordvalue]:
                prev[keywordvalue] === undefined ? false : !prev[keywordvalue],
        }))
    }, [])

    // ============ FETCH FUND STRATEGIES ============
    const { data: masterKeywordValues = [], isLoading: isMasterLoading } =
        useGetProductKeywordValue(
            {
                productId: resolvedProductId,
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                companycode: companycode ?? '',
                keyword: INPUT_KEY,
            },
            !!resolvedProductId && !!companycode
        )

    // ============ FETCH META DETAIL (allowed map) ============
    const fetchMetaDetail = useCallback(async () => {
        if (
            !resolvedProductId ||
            !companycode ||
            !resolvedTemplateId ||
            !masterKeywordValues?.length
        )
            return

        setIsLoading(true)
        try {
            const metaRes = await getTemplateProductMetaDetail({
                templateuid: resolvedTemplateId,
                productid: resolvedProductId,
                referencetype: 'FUNDSTRATEGY',
                companycode,
                param: {
                    templateuid: resolvedTemplateId,
                    productid: resolvedProductId,
                    referencetype: 'FUNDSTRATEGY',
                },
            })

            const metaResponse = metaRes?.data?.response
            const metaRaw = Array.isArray(metaResponse) ? metaResponse : []
            const configuredSet = new Set(
                metaRaw.map((item) =>
                    typeof item === 'string'
                        ? item
                        : String(item?.refid ?? item)
                )
            )

            const funds: IFundStrategyItem[] = masterKeywordValues.map(
                (item) => {
                    const kv = item?.keywordvalue ?? ''
                    return {
                        ...item,
                        keywordvalue: kv,
                        keyworddisplay: item?.keyworddisplay ?? kv,
                        isAllowed: !configuredSet.has(kv),
                    }
                }
            )

            const initialAllowedMap: Record<string, boolean> = {}
            for (const fund of funds) {
                initialAllowedMap[fund.keywordvalue] = !configuredSet.has(
                    fund.keywordvalue
                )
            }

            setFundList(funds)
            setAllowedMap(initialAllowedMap)
        } catch {
            toast.error(
                t(
                    'config.template.fund.loadError',
                    'Failed to load fund strategy list'
                )
            )
            setFundList([])
            setAllowedMap({})
        } finally {
            setIsLoading(false)
        }
    }, [
        resolvedProductId,
        resolvedTemplateId,
        companycode,
        masterKeywordValues,
        t,
    ])

    useEffect(() => {
        if (masterKeywordValues?.length) {
            fetchMetaDetail()
        }
    }, [fetchMetaDetail, masterKeywordValues?.length])

    // ============ FORWARD ACTION ============
    const handleForward = useCallback(
        (item: IFundStrategyItem) => {
            navigate(
                `/config/template/fund-details/${resolvedTemplateId}/${resolvedProductId}/${item.keywordvalue}`,
                {
                    state: {
                        templateId: resolvedTemplateId,
                        templateName,
                        productId: resolvedProductId,
                        productName,
                        fundStrategyCode: item.keywordvalue,
                        fundStrategyName: item.keyworddisplay,
                        companycode: companycode ?? '',
                    },
                }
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
    const columns = useMemo<IDraggableColumn<IFundStrategyItem>[]>(
        () => [
            {
                key: 'isAllowed',
                header: (
                    <span className="block text-center w-full">
                        {t('config.template.fund.allowed', 'Allowed')}
                    </span>
                ),
                width: '80px',
                align: 'center',
                render: (item: IFundStrategyItem) => {
                    const isChecked = allowedMap[item.keywordvalue] ?? true
                    return (
                        <div
                            className="flex pl-2 w-full"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Checkbox
                                checked={isChecked}
                                onChange={(e) => {
                                    e.stopPropagation()
                                    handleToggleAllowed(item.keywordvalue)
                                }}
                                size="sm"
                            />
                        </div>
                    )
                },
            },
            {
                key: 'keyworddisplay',
                header: t('config.template.fund.fundStrategy', 'Fund Strategy'),
                width: '250px',
                render: (item: IFundStrategyItem) => (
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {item.keyworddisplay ?? '—'}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: '',
                width: '3rem',
                align: 'center',
                cellType: 'actions',
                render: (item: IFundStrategyItem) => {
                    const isAllowed = allowedMap[item.keywordvalue] ?? true
                    if (!isAllowed) return null
                    return (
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
                    )
                },
            },
        ],
        [t, allowedMap, handleToggleAllowed, handleForward]
    )

    const searchKeys = useMemo<string[]>(
        () => ['keyworddisplay', 'keywordvalue'],
        []
    )

    return {
        t,
        templateId: resolvedTemplateId,
        productId: resolvedProductId,
        templateName,
        productName,
        companycode: companycode ?? '',
        lob: (lob as string) ?? '',
        sublob: (sublob as string) ?? '',
        fundList,
        columns,
        isLoading: isLoading || isMasterLoading,
        searchKeys,
        refetch: fetchMetaDetail,
        handleForward,
        handleBack: useCallback(() => navigate(-1), [navigate]),
    }
}
