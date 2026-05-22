import { useState, useMemo, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckSquare, Square } from 'lucide-react'

import { type IDraggableColumn } from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store'

import type {
    IFlatRecommendedRule,
    IAddNewRuleFormData,
    ISaveNewCustomRuleItem,
    IValidationRuleRaw,
} from '../../types'
import {
    useRecommendedRules,
    useSaveNewCustomRule,
    useSaveTemplateValidationRule,
} from './useValidationRules'

export function useRecommendedRulesPanel(
    productId: number | string | null,
    version: number,
    isOpen: boolean,
    onClose: () => void,
    onRuleCreated?: (rule: IValidationRuleRaw) => void,
    _riderId?: number | null,
    activeTab?: string,
    groupName?: string | null
) {
    const { t } = useTranslation()
    const { selectedConfig } = useAuthStore()
    const [searchParams] = useSearchParams()
    const isRiderMode = searchParams.get('mode') === 'rider'
    const rulecategory = isRiderMode ? 'STANDARD' : 'CUSTOM'

    const [selectedRuleUids, setSelectedRuleUids] = useState<Set<string>>(
        new Set()
    )
    const [isAddNewRuleOpen, setIsAddNewRuleOpen] = useState(false)

    const { data: categories = [], isLoading } = useRecommendedRules(
        productId,
        version,
        isOpen,
        'STANDARD'
    )
    const saveNewRuleMutation = useSaveNewCustomRule()
    const saveTemplateMutation = useSaveTemplateValidationRule()

    // Flatten categories into a single list for DraggableTable
    const flatRules: IFlatRecommendedRule[] = useMemo(() => {
        return categories.flatMap((cat) =>
            cat.rules.map((rule) => ({
                ...rule,
                validationcategoryname: cat.validationcategoryname,
            }))
        )
    }, [categories])

    const toggleRule = useCallback((uid: string) => {
        setSelectedRuleUids((prev) => {
            const next = new Set(prev)
            if (next.has(uid)) next.delete(uid)
            else next.add(uid)
            return next
        })
    }, [])

    const toggleAll = useCallback(() => {
        setSelectedRuleUids((prev) => {
            const allSelected =
                flatRules.length > 0 &&
                flatRules.every((r) => prev.has(r.validationruleuid))
            if (allSelected) {
                return new Set()
            }
            return new Set(flatRules.map((r) => r.validationruleuid))
        })
    }, [flatRules])

    const allSelected =
        flatRules.length > 0 &&
        flatRules.every((r) => selectedRuleUids.has(r.validationruleuid))
    const someSelected = selectedRuleUids.size > 0 && !allSelected

    // DraggableTable columns
    const columns: IDraggableColumn<IFlatRecommendedRule>[] = useMemo(
        () => [
            {
                key: '_select',
                header: (
                    <button
                        type="button"
                        className="flex items-center justify-center"
                        onClick={(e) => {
                            e.stopPropagation()
                            toggleAll()
                        }}
                    >
                        {allSelected ? (
                            <CheckSquare className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        ) : someSelected ? (
                            <div className="w-4 h-4 rounded border-2 border-primary-500 bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                                <div className="w-2 h-0.5 bg-primary-500 rounded-full" />
                            </div>
                        ) : (
                            <Square className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        )}
                    </button>
                ),
                width: '50px',
                render: (item: IFlatRecommendedRule) => {
                    const isSelected = selectedRuleUids.has(
                        item.validationruleuid
                    )
                    return (
                        <button
                            type="button"
                            className="flex items-center justify-center"
                            onClick={(e) => {
                                e.stopPropagation()
                                toggleRule(item.validationruleuid)
                            }}
                        >
                            {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                            ) : (
                                <Square className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                            )}
                        </button>
                    )
                },
            },
            {
                key: 'validationcategoryname',
                header: t('config.validations.ruleSetup.category', 'Category'),
                minWidth: '120px',
                render: (item: IFlatRecommendedRule) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.validationcategoryname || '-'}
                    </span>
                ),
            },
            {
                key: 'validationcode',
                header: t('config.validations.ruleSetup.ruleCode', 'Rule Code'),
                minWidth: '120px',
                render: (item: IFlatRecommendedRule) => (
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        {item.validationcode || '-'}
                    </span>
                ),
            },
            {
                key: 'validationkeyword',
                header: t('config.validations.ruleSetup.keyword', 'Keyword'),
                minWidth: '120px',
                render: (item: IFlatRecommendedRule) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.validationkeyword || '-'}
                    </span>
                ),
            },
            {
                key: 'validationkeywordtype',
                header: t(
                    'config.validations.ruleSetup.keywordType',
                    'Keyword Type'
                ),
                minWidth: '100px',
                render: (item: IFlatRecommendedRule) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.validationkeywordtype || '-'}
                    </span>
                ),
            },
            {
                key: 'comparer',
                header: t('config.validations.ruleSetup.comparer', 'Comparer'),
                minWidth: '100px',
                render: (item: IFlatRecommendedRule) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.comparer || '-'}
                    </span>
                ),
            },
        ],
        [t, selectedRuleUids, toggleRule, toggleAll, allSelected, someSelected]
    )

    const handleAddSelected = useCallback(async () => {
        if (selectedRuleUids.size === 0) return

        try {
            const config = selectedConfig
            const validationruletypename =
                activeTab === 'individual-riders'
                    ? 'INDIVIDUALRIDER'
                    : activeTab === 'aggregator-rider-rule'
                      ? 'AGGREGATERIDER'
                      : activeTab === 'validation-rule-group' && groupName
                        ? groupName
                        : ''

            const selectedRules = flatRules.filter((r) =>
                selectedRuleUids.has(r.validationruleuid)
            )

            const commaSeparatedUids = selectedRules
                .map((r) => r.validationruleuid)
                .join(',')

            // Send a single rule entry with comma-separated UIDs
            const firstRule = selectedRules[0]
            const rules: ISaveNewCustomRuleItem[] = [
                {
                    lob: config?.lob || '',
                    sublob: config?.sublob || '',
                    transactioncode: config?.transactioncode || null,
                    calcstep: config?.calcstep || null,
                    prodtype: config?.prodtype || null,
                    rulecategory,
                    validationruletypename,
                    validationkeywordtype:
                        firstRule.validationkeywordtype || 'SINGLE',
                    ruleseq: firstRule.ruleseq || 1,
                    validationcode: firstRule.validationcode,
                    validationkeyword: firstRule.validationkeyword || '',
                    comparer: firstRule.comparer || '',
                    productid: config?.productid ?? null,
                    riderid:
                        activeTab === 'individual-riders'
                            ? (config?.riderid ?? null)
                            : null,
                    companycode: config?.companycode || '',
                    fromversionid: String(version ?? 1),
                    toversionid: null,
                    validationkeywordinputoutputtype: 'input',
                    isrefferedfrommaster: true,
                    onerror: 'CONTINUE',
                    validationkeywordcaption: '',
                    templateuid: firstRule.templateuid ?? null,
                    validationruleuid: commaSeparatedUids,
                },
            ]

            const createdRules = await saveNewRuleMutation.mutateAsync(rules)

            setSelectedRuleUids(new Set())
            onClose()

            if (onRuleCreated && createdRules.length > 0) {
                onRuleCreated({
                    ...createdRules[0],
                    rulecategory,
                })
            }
        } catch {
            // Error is handled by React Query's mutation error state
        }
    }, [
        selectedRuleUids,
        flatRules,
        selectedConfig,
        saveNewRuleMutation,
        version,
        onClose,
        onRuleCreated,
        activeTab,
        groupName,
        rulecategory,
    ])

    const handleClose = useCallback(() => {
        setSelectedRuleUids(new Set())
        onClose()
    }, [onClose])

    const handleSkipTemplates = useCallback(() => {
        setSelectedRuleUids(new Set())
        onClose()
        setIsAddNewRuleOpen(true)
    }, [onClose])

    const handleInitiateSetup = useCallback(
        async (data: IAddNewRuleFormData) => {
            const config = selectedConfig

            const validationkeywordtype =
                data.ruleSettingType === 'input' ||
                data.ruleSettingType === 'output'
                    ? 'SINGLE'
                    : 'CUSTOM'

            const ruleItem: ISaveNewCustomRuleItem = {
                lob: config?.lob || '',
                sublob: config?.sublob || '',
                transactioncode: config?.transactioncode || null,
                calcstep: config?.calcstep || null,
                prodtype: config?.prodtype || null,
                rulecategory: isRiderMode
                    ? 'STANDARD'
                    : data.saveAsTemplate
                      ? 'STANDARD'
                      : 'CUSTOM',
                validationruletypename:
                    activeTab === 'individual-riders'
                        ? 'INDIVIDUALRIDER'
                        : activeTab === 'aggregator-rider-rule'
                          ? 'AGGREGATERIDER'
                          : activeTab === 'validation-rule-group' && groupName
                            ? groupName
                            : '',
                validationkeywordtype,
                ruleseq: 1,
                validationcode: data.ruleCode,
                validationkeyword:
                    data.ruleSettingType === 'custom' ? '' : data.keyword,
                comparer:
                    data.ruleSettingType === 'custom' ? '' : data.comparer,
                productid: config?.productid ?? null,
                riderid: config?.riderid ?? null,
                companycode: config?.companycode || '',
                fromversionid: String(version ?? 1),
                toversionid: null,
                validationkeywordinputoutputtype: data.ruleSettingType,
                isrefferedfrommaster: false,
                onerror: 'CONTINUE',
                validationkeywordcaption:
                    data.ruleSettingType === 'custom'
                        ? ''
                        : data.keywordCaption,
                templateuid: null,
                metadata: data.isEditableByUW
                    ? JSON.stringify([{ editableby: 'UW' }])
                    : undefined,
            }

            const createdRules = await saveNewRuleMutation.mutateAsync([
                ruleItem,
            ])

            // When saveAsTemplate is checked, also call SaveTemplateValidationRuleAsync
            if (data.saveAsTemplate && createdRules.length > 0) {
                await saveTemplateMutation.mutateAsync({
                    ruleuids: createdRules.map((r) => r.validationruleuid),
                    rulecategory: data.saveAsTemplate ? 'STANDARD' : 'CUSTOM',
                    productid: config?.productid ?? null,
                    riderid: config?.riderid ?? null,
                    lob: config?.lob || '',
                    sublob: config?.sublob || '',
                    transactioncode: config?.transactioncode || 'ISSU',
                    calcstep: config?.calcstep || null,
                    versionid: String(version ?? 1),
                    prodtype: config?.prodtype || null,
                    companycode: config?.companycode || '',
                })
            }

            setIsAddNewRuleOpen(false)
            onClose()

            if (onRuleCreated && createdRules.length > 0) {
                onRuleCreated({
                    ...createdRules[0],
                    rulecategory:
                        data.saveAsTemplate || isRiderMode
                            ? 'STANDARD'
                            : 'CUSTOM',
                })
            }
        },
        [
            selectedConfig,
            version,
            saveNewRuleMutation,
            saveTemplateMutation,
            onClose,
            onRuleCreated,
            activeTab,
            groupName,
            isRiderMode,
        ]
    )

    const selectedCount = selectedRuleUids.size

    return {
        // Data
        flatRules,
        columns,
        isLoading,
        selectedCount,
        saveMutation: saveNewRuleMutation,

        // Add new rule popup
        isAddNewRuleOpen,
        setIsAddNewRuleOpen,

        // Handlers
        handleAddSelected,
        handleClose,
        handleSkipTemplates,
        handleInitiateSetup,
    }
}
