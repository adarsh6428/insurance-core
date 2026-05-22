import { useMemo, useState, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { toast } from '@/utils/toast'

import { useGetTemplateProductInput } from '../../services/Template/templateService'
import { STATIC_FIELDS_TO_MATCH } from '../../constants'
import type {
    IFundMoreDetailsNavState,
    IFundInputRow,
    IProductKeywordRow,
    IValidationRuleRow,
} from '../../types/Template/template.types'
import type {
    IGetTemplateProductInputPayload,
    ITemplateProductInputItem,
} from '../../components/Template/ControlEditPanel/types'
import type {
    IValidationRuleRaw,
    IValidationRuleTypeGroup,
} from '../../types/Validations/ValidationRule.types'

// Re-export types for consumers
export type {
    IFundInputRow,
    IProductKeywordRow,
    IValidationRuleRow,
} from '../../types/Template/template.types'

// ============ TABS ============

export const FUND_MORE_DETAIL_TABS = [
    { id: 'PRODUCT_INPUT', label: 'Product Input' },
    { id: 'PRODUCT_PTPPT', label: 'Product PTPPT' },
    { id: 'PRODUCT_VALIDATION', label: 'Product Validation' },
]

// ============ HOOK ============

export const useTemplateFundMoreDetails = () => {
    const { t } = useTranslation()
    const location = useLocation()

    const navState = location?.state as IFundMoreDetailsNavState | null
    const templateId = navState?.templateId ?? ''
    const templateName = navState?.templateName ?? ''
    const productId = navState?.productId ?? 0
    const productName = navState?.productName ?? ''
    const fundStrategyCode = navState?.fundStrategyCode ?? ''
    const fundStrategyName = navState?.fundStrategyName ?? ''
    const companycode = navState?.companycode ?? ''
    const fundCode = navState?.fundCode ?? ''
    const fundName = navState?.fundName ?? ''

    const selectedConfig = getSelectedConfig() ?? {}
    const lob = navState?.lob ?? (selectedConfig.lob as string) ?? ''
    const sublob = navState?.sublob ?? (selectedConfig.sublob as string) ?? ''

    // ============ TAB STATE ============
    const [activeTab, setActiveTab] = useState(FUND_MORE_DETAIL_TABS[0].id)

    // ============ FETCH PRODUCT INPUT ============
    const payload: IGetTemplateProductInputPayload = useMemo(
        () => ({
            fktemplateuid: templateId,
            productid: productId,
            riderid: null,
            keywordgroupid: null,
            inputkey: fundCode,
            module: null,
            moduleformcode: null,
            parentcontrolid: null,
            companycode,
            lob: lob || null,
            sublob: sublob || null,
            transactioncode: selectedConfig.transactioncode ?? null,
            calcstep: selectedConfig.calcstep ?? null,
            fieldsToMatch: STATIC_FIELDS_TO_MATCH,
            prodtype: selectedConfig.prodtype ?? null,
            frombondliquid: null,
            fundstrategycode: fundStrategyCode,
        }),
        [
            templateId,
            productId,
            fundCode,
            companycode,
            lob,
            sublob,
            fundStrategyCode,
        ]
    )

    const { data: inputData, isLoading } = useGetTemplateProductInput(
        payload,
        !!templateId && !!productId && !!fundCode && !!companycode
    )

    // ============ BUILD ROWS ============
    const inputRows: IFundInputRow[] = useMemo(() => {
        const items: ITemplateProductInputItem[] =
            inputData?.data?.response ?? []
        return items.map((item) => ({
            propertyname: item.propertyname,
            propertyvalue: item.propertyvalue,
            hasdependency: item.hasdependency,
            templateproductinputuid: item.templateproductinputuid,
        }))
    }, [inputData])

    // ============ FETCH PRODUCT KEYWORDS ============
    const keywordPayload = useMemo(
        () => ({
            productid: productId,
            riderid: null,
            keywordgroupid: [] as string[],
            lob: lob || 'LIFE',
            sublob: sublob || 'ULIP',
            transactioncode:
                (selectedConfig.transactioncode as string) || 'ISSU',
            calcstep: (selectedConfig.calcstep as string) || 'NBQUOTE',
            fieldsToMatch: STATIC_FIELDS_TO_MATCH,
            prodtype: (selectedConfig.prodtype as string) || 'PRODUCT',
            companycode,
            versionid: (selectedConfig.versionid as string) || '1',
        }),
        [productId, lob, sublob, companycode, selectedConfig]
    )

    const { data: productKeywordsRaw = [], isLoading: isLoadingKeywords } =
        useQuery({
            queryKey: ['productKeywords', productId, companycode, lob, sublob],
            queryFn: async () => {
                const response = await apiClient.post<{
                    statusCode: number
                    statusMsg: string
                    response: Array<{
                        keywordid: string
                        keyword: string
                        keywordcaption: string
                        keywordtype: string
                    }>
                }>(
                    API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST,
                    keywordPayload
                )
                return response?.data?.response ?? []
            },
            enabled:
                activeTab === 'PRODUCT_INPUT' && !!productId && !!companycode,
        })

    const keywordRows: IProductKeywordRow[] = useMemo(
        () =>
            productKeywordsRaw.map((kw) => ({
                keywordid: kw.keywordid,
                keyword: kw.keyword,
                keywordcaption: kw.keywordcaption,
                keywordtype: kw.keywordtype,
            })),
        [productKeywordsRaw]
    )

    // ============ SEARCH ============
    const searchKeys = useMemo<string[]>(
        () => ['propertyname', 'propertyvalue'],
        []
    )

    const keywordSearchKeys = useMemo<string[]>(
        () => ['keywordcaption', 'keyword', 'keywordtype'],
        []
    )

    // ============ FETCH VALIDATION RULES ============

    const validationPayload = useMemo(
        () => ({
            filterparam: {
                rulecategory: 'CUSTOM',
                validationruletypename: null,
                templateuid: templateId,
            },
            inforequired: { VALIDATIONRULE: '' },
            companycode,
            productid: productId,
            riderid: selectedConfig.riderid ? selectedConfig.riderid : null,
            lob: lob || (selectedConfig.lob as string),
            sublob: sublob || (selectedConfig.sublob as string),
            transactioncode:
                (selectedConfig.transactioncode as string) || 'ISSU',
            calcstep: (selectedConfig.calcstep as string) || 'NBQUOTE',
            prodtype: (selectedConfig.prodtype as string) || 'PRODUCT',
            versionid: selectedConfig.versionid as string,
            effectivedate: null,
            regcode: selectedConfig.regcode,
        }),
        [
            templateId,
            companycode,
            productId,
            lob,
            sublob,
            selectedConfig.regcode,
            selectedConfig.transactioncode,
            selectedConfig.calcstep,
            selectedConfig.prodtype,
            selectedConfig.versionid,
            selectedConfig.riderid,
        ]
    )

    const { data: validationRulesRaw = [], isLoading: isLoadingValidation } =
        useQuery({
            queryKey: [
                'templateValidationRules',
                templateId,
                productId,
                companycode,
            ],
            queryFn: async () => {
                const response = await apiClient.post<{
                    statusCode: number
                    statusMsg: string
                    response?: {
                        validationrules?: IValidationRuleRaw[]
                        validationruletypegroups?: IValidationRuleTypeGroup[]
                    }
                    validationrules?: IValidationRuleRaw[]
                    validationruletypegroups?: IValidationRuleTypeGroup[]
                }>(
                    API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.GET_ALL_CONFIG,
                    validationPayload
                )

                // The API may nest rules inside response or at top level
                const data = response?.data
                const rules =
                    data?.response?.validationrules ??
                    data?.validationrules ??
                    []

                // Also collect rules nested inside type groups
                const typeGroups =
                    data?.response?.validationruletypegroups ??
                    data?.validationruletypegroups ??
                    []

                if (rules.length > 0) return rules

                // Flatten rules from type groups
                return typeGroups.flatMap((g) => g.validationrules ?? [])
            },
            // Only fetch when the Product Validation tab is active
            enabled:
                activeTab === 'PRODUCT_VALIDATION' &&
                !!templateId &&
                !!productId &&
                !!companycode,
        })

    // ============ MAP TO ROWS + REORDER STATE ============

    const [validationRows, setValidationRows] = useState<IValidationRuleRow[]>(
        []
    )

    const mappedRows: IValidationRuleRow[] = useMemo(() => {
        return validationRulesRaw
            .sort((a, b) => (a.ruleseq ?? 0) - (b.ruleseq ?? 0))
            .map((rule, idx) => ({
                id: rule.validationruleuid,
                ruleName: rule.validationcode ?? '',
                type: rule.validationkeywordtype ?? '',
                keyword: rule.validationkeyword ?? '',
                conditionType: rule.comparer ?? '',
                dependency: rule.dependency
                    ? (rule.dependencykeywords ?? 'Yes')
                    : 'No',
                sequenceNo: rule.ruleseq ?? idx + 1,
            }))
    }, [validationRulesRaw])

    // Sync fetched data into local state when first loaded
    useMemo(() => {
        if (mappedRows.length > 0 && validationRows.length === 0) {
            setValidationRows(mappedRows)
        }
    }, [mappedRows])

    const handleValidationReorder = useCallback(
        (reorderedItems: IValidationRuleRow[]) => {
            setValidationRows(
                reorderedItems.map((row, idx) => ({
                    ...row,
                    sequenceNo: idx + 1,
                }))
            )
        },
        []
    )

    const [isSavingSequence, setIsSavingSequence] = useState(false)

    const handleSaveSequence = useCallback(async () => {
        const currentRows =
            validationRows.length > 0 ? validationRows : mappedRows

        const rules = currentRows.map((row, idx) => ({
            validationruleuid: row.id,
            ruleseq: idx + 1,
        }))

        setIsSavingSequence(true)
        try {
            await apiClient.post(
                API_ENDPOINTS.PRODUCT_CONFIG.VALIDATION.SAVE_RULES,
                {
                    rules,
                    companycode,
                }
            )
            toast.success(
                t(
                    'config.template.fundMore.sequenceSaved',
                    'Validation rule sequence saved successfully'
                )
            )
        } catch (err) {
            const error = err as {
                response?: { data?: { statusMsg?: string; message?: string } }
            }
            toast.error(
                error?.response?.data?.statusMsg ||
                    error?.response?.data?.message ||
                    t(
                        'config.template.fundMore.sequenceSaveFailed',
                        'Failed to save validation rule sequence'
                    )
            )
        } finally {
            setIsSavingSequence(false)
        }
    }, [validationRows, mappedRows, companycode, t])

    // ============ TABS (translated) ============
    const tabs = useMemo(
        () =>
            FUND_MORE_DETAIL_TABS.map((tab) => ({
                id: tab.id,
                label: t(`config.template.fundMore.tab.${tab.id}`, tab.label),
            })),
        [t]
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
        fundCode,
        fundName,
        lob,
        sublob,
        activeTab,
        setActiveTab,
        tabs,
        inputRows,
        isLoading,
        searchKeys,
        keywordRows,
        isLoadingKeywords,
        keywordSearchKeys,
        validationRows: validationRows.length > 0 ? validationRows : mappedRows,
        isLoadingValidation,
        handleValidationReorder,
        handleSaveSequence,
        isSavingSequence,
    }
}
