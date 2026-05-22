import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import {
    useGetFundsMasterList,
    saveTemplateFundAllocation,
} from '../../services/Template/templateService'
import type {
    IFundDetailsNavState,
    IFundMasterItem,
    ISaveFundDetailItem,
} from '../../types/Template/template.types'

// ============ LOCAL TYPES ============

export interface IFundAllocationRow {
    fundid: number
    fundname: string
    fundcode: string
    allocation: number | null
    isVisible: boolean
}

// ============ HOOK ============

export const useTemplateFundDetails = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const queryClient = useQueryClient()

    const navState = location?.state as IFundDetailsNavState | null

    const templateId = navState?.templateId ?? ''
    const templateName = navState?.templateName ?? ''
    const productId = navState?.productId ?? 0
    const productName = navState?.productName ?? ''
    const fundStrategyCode = navState?.fundStrategyCode ?? ''
    const fundStrategyName = navState?.fundStrategyName ?? ''
    const companycode = navState?.companycode ?? ''
    const frombondliquid = navState?.frombondliquid ?? null

    // First-level Bond/Liquid view: fundStrategyCode=4 AND companycode=BALIC AND no frombondliquid
    const isBondLiquidLevel =
        fundStrategyCode === '4' && companycode === 'BALIC' && !frombondliquid

    // ============ FETCH FUNDS ============
    const {
        data: fundsResponse,
        isLoading,
        refetch: refetchFunds,
    } = useGetFundsMasterList(
        {
            fktemplateuid: templateId,
            productid: productId,
            fundstrategycode: fundStrategyCode,
            frombondliquid,
            companycode,
            param: {
                productid: productId,
                fundstrategycode: fundStrategyCode,
            },
        },
        !!templateId && !!productId && !!fundStrategyCode && !!companycode
    )

    // ============ STATE ============
    const [fundRows, setFundRows] = useState<IFundAllocationRow[]>([])
    const [isSaving, setIsSaving] = useState(false)

    // Populate rows from API response
    useEffect(() => {
        const items: IFundMasterItem[] = fundsResponse?.data?.response ?? []
        if (items.length === 0) return

        // For fundStrategyCode=4 & BALIC:
        // First level: show only Bond & Money Market
        // Second level: show everything except Bond & Money Market
        // All other cases: show all funds
        const isBondLiquidFlow =
            fundStrategyCode === '4' && companycode === 'BALIC'

        const isBondLiquidType = (item: IFundMasterItem): boolean => {
            const ft = (item.fundtype ?? '').toLowerCase()
            return ft === 'bond' || ft === 'money market'
        }

        let filtered = items
        if (isBondLiquidFlow) {
            filtered = isBondLiquidLevel
                ? items.filter(isBondLiquidType)
                : items.filter((item) => !isBondLiquidType(item))
        }

        const rows: IFundAllocationRow[] = filtered.map((item) => ({
            fundid: item.fundid ?? 0,
            fundname: item.fundname ?? '',
            fundcode: item.fundcode ?? item.inputkey ?? '',
            allocation:
                item.fundallocated != null ? Number(item.fundallocated) : null,
            isVisible: item.isvisible !== false,
        }))
        setFundRows(rows)
    }, [fundsResponse, isBondLiquidLevel, fundStrategyCode, companycode])

    // ============ ALLOCATION SUM ============
    const allocationSum = useMemo(
        () => fundRows.reduce((sum, row) => sum + (row.allocation ?? 0), 0),
        [fundRows]
    )

    // ============ HANDLERS ============
    const handleAllocationChange = useCallback(
        (fundcode: string, value: number | null) => {
            setFundRows((prev) =>
                prev.map((row) =>
                    row.fundcode === fundcode
                        ? { ...row, allocation: value }
                        : row
                )
            )
        },
        []
    )

    const handleVisibilityToggle = useCallback((fundcode: string) => {
        setFundRows((prev) =>
            prev.map((row) =>
                row.fundcode === fundcode
                    ? { ...row, isVisible: !row.isVisible }
                    : row
            )
        )
    }, [])

    // ============ SAVE ============
    const handleSave = useCallback(async () => {
        if (allocationSum !== 100) {
            toast.error(
                t(
                    'config.template.fund.allocationSumError',
                    'Total allocation must equal 100%. Current total: {{sum}}%'
                ).replace('{{sum}}', String(allocationSum))
            )
            return
        }

        const user = getUser()
        const addedby = user?.email ?? ''

        const fundsdetail: ISaveFundDetailItem[] = fundRows.map((row) => ({
            inputkey: row.fundcode,
            listinputproperties: [
                {
                    propertyname: 'defaultvalue',
                    propertyvalue: row.allocation,
                    hasdependency: false,
                },
                {
                    propertyname: 'defaultuibehavior',
                    propertyvalue: row.isVisible ? 'SHOW' : 'HIDE',
                    hasdependency: false,
                },
            ],
        }))

        setIsSaving(true)
        try {
            await saveTemplateFundAllocation({
                fktemplateuid: templateId,
                productid: productId,
                fundstrategycode: fundStrategyCode,
                fundsdetail,
                metadata: null,
                hasaddlcondition: null,
                addlcondition: null,
                fromversionid: null,
                toversionid: null,
                fromeffectivedate: null,
                toeffectivedate: null,
                addedby,
                keywordgroupid: null,
                module: null,
                moduleformcode: null,
                parentcontrolid: null,
                frombondliquid,
                companycode,
            })
            toast.success(
                t(
                    'config.template.fund.allocationSaved',
                    'Fund allocation saved successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: [
                    'funds-master-list',
                    templateId,
                    productId,
                    fundStrategyCode,
                    frombondliquid,
                    companycode,
                ],
            })
        } catch {
            toast.error(
                t(
                    'config.template.fund.allocationSaveFailed',
                    'Failed to save fund allocation. Please try again.'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        allocationSum,
        fundRows,
        templateId,
        productId,
        fundStrategyCode,
        frombondliquid,
        companycode,
        queryClient,
        t,
    ])

    const handleBack = useCallback(() => navigate(-1), [navigate])

    // Forward: navigate to fund more details page for the selected fund row
    const handleForward = useCallback(
        (row: IFundAllocationRow) => {
            navigate(
                `/config/template/fund-more-details/${templateId}/${productId}/${fundStrategyCode}/${row.fundcode}`,
                {
                    state: {
                        templateId,
                        templateName,
                        productId,
                        productName,
                        fundStrategyCode,
                        fundStrategyName,
                        companycode,
                        fundCode: row.fundcode,
                        fundName: row.fundname,
                    },
                }
            )
        },
        [
            navigate,
            templateId,
            templateName,
            productId,
            productName,
            fundStrategyCode,
            fundStrategyName,
            companycode,
        ]
    )

    return {
        t,
        templateId,
        templateName,
        productId,
        productName,
        fundStrategyCode,
        fundStrategyName,
        companycode,
        fundRows,
        isLoading,
        isSaving,
        allocationSum,
        isBondLiquidLevel,
        handleAllocationChange,
        handleVisibilityToggle,
        handleSave,
        handleBack,
        handleForward,
        refetchFunds,
    }
}
