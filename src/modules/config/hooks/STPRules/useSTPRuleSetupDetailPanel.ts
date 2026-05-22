/**
 * STP-specific version of useRuleSetupDetailPanel.
 * Same logic as Validation's hook, but sends null/empty transactioncode & calcstep
 * so that keyword lookups and detail fetching work for STP rules.
 */
import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/utils/apiClient'
import { toast } from '@/utils/toast'
import type { ICodeEditorHandle } from '@/components/ui/CodeEditor'

import type {
    IValidationRuleRaw,
    IRuleSetupFormData,
    IInterimRuleRow,
    IVarianceDependencyField,
    IVarianceCaptureField,
    IValidationRuleMasterOption,
    IKeywordLookups,
    VarianceSectionProps,
} from '../../types'
import { formulaService } from '../../services/formulaService'
import {
    fetchFieldValueCodeOptions,
    getProductKeywordValueFull,
    type FieldValueCodeOption,
} from '../../services/keywordService'
import {
    useSaveRuleSetupDetails,
    useSaveRuleErrorDetails,
    useSaveCustomInterimRules,
    useSaveVarianceDependencies,
    useSaveReferRateFromRule,
    useSaveValidationData,
    useValidationDependencyData,
    useValidationRuleMasters,
    validationQueryKeys,
} from '../Validation/useValidationRules'
import {
    useFieldValueCodeOptions,
    buildFieldValueCodeSelectOptions,
} from '../useKeywords'
import { formulaQueryKeys } from '../useFormulas'

import {
    useSTPRuleDetailQuery,
    useSTPRulesConfig,
    stpRulesQueryKeys,
} from './useSTPRules'

function createEmptyDependency(): IVarianceDependencyField {
    return {
        id: crypto.randomUUID(),
        category: 'input',
        fieldName: '',
        dataType: '',
        requirement: 'mandatory',
        conditionType: '',
        isNullable: false,
        prioritySequence: 0,
        priorityScore: 0,
    }
}

function createEmptyCaptureField(): IVarianceCaptureField {
    return {
        id: crypto.randomUUID(),
        category: 'input',
        fieldName: '',
        dataType: '',
        requirement: 'mandatory',
    }
}

function buildVarianceSnapshot(params: {
    varianceDependencies: IVarianceDependencyField[]
    varianceCaptureFields: IVarianceCaptureField[]
    maxMatch: boolean
    defineParameters: boolean
    captureValues: boolean
    hasVarianceAdditionalConditions: boolean
    referRateType: string
    selectedReferRule: string
    rulesForArray: boolean
    selectedDependantArray: string
    hasVarianceInterval: boolean
    varianceInterval: string
}): string {
    return JSON.stringify({
        ...params,
        varianceDependencies: params.varianceDependencies.map((d) => ({
            ...d,
            id: '',
        })),
        varianceCaptureFields: params.varianceCaptureFields.map((f) => ({
            ...f,
            id: '',
        })),
    })
}

function buildDefaults(rule: IValidationRuleRaw | null): IRuleSetupFormData {
    return {
        // Tab 1
        multipleParameters: rule?.dependency ? 'yes' : 'no',
        selectValue: rule?.validvalue ?? '',
        maximumValue: rule?.maxvalidvalue ?? '',
        hasAdditionalConditions: rule?.hasadditionalconditions ?? false,
        additionalCondition: rule?.additionalcondition ?? '',
        hasInterval: rule?.hasintervalcondition ?? false,
        interval: rule?.intervalvalue ?? '',
        customRule: rule?.customrule ?? '',

        // Variance
        varianceAdditionalCondition: '',

        // Tab 2
        applicabilityFormula:
            rule?.ruleapplicabilitycheck ?? rule?.filtercondition ?? '',
        applicableFrom: rule?.fromeffectivedate ?? '',
        applicableUpto: rule?.toeffectivedate ?? '',
        fromVersionId:
            rule?.fromversionid != null ? String(rule.fromversionid) : '',
        toVersionId: rule?.toversionid != null ? String(rule.toversionid) : '',
        country: rule?.countrycode ?? '',
        state: rule?.statecode ?? '',
        errorMessage: rule?.customerrormessage ?? '',
        errorCode: rule?.customerrorcode ?? '',
        validationRuleType: rule?.fkvalidationruletypeuid ?? '',
        onError: rule?.onerror ?? '',
        additionalResponseKeys: rule?.addlresponsekeys ?? '',
    }
}

export function useSTPRuleSetupDetailPanel(
    rule: IValidationRuleRaw | null,
    productId: number | string | null,
    version: number,
    isOpen: boolean,
    onClose: () => void
) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const config = getSelectedConfig()
    const [activeTab, setActiveTab] = useState('rule-setup')

    // ── Filter params for master dropdowns (FPVL, GCML, VRTM, FMKEYWORDTYPE) ──
    const validVersionFilters = useMemo(
        () => ({
            productid: config.productid ?? null,
            fieldsToMatch: null,
            riderid: config.riderid ?? null,
            lob: config.lob || null,
            transactioncode: config.transactioncode || 'ISSU',
            calcstep: config.calcstep || 'NBQUOTE',
            sublob: config.sublob || null,
            prodtype: config.prodtype || 'PRODUCT',
            companycode: config.companycode,
            versionid: version ?? null,
            keywordsection: null,
            keywordgroupid: null,
            isdependacy: false,
            keyword: null,
        }),
        [productId, version, config]
    )
    const { data: valideVersionOptions = [] } = useFieldValueCodeOptions(
        'FPVL',
        validVersionFilters,
        undefined,
        isOpen
    )

    // Keyword lookups for FormulaTextarea
    const formulaParams = useMemo(
        () => ({
            productid: config.productid ?? null,
            lob: config.lob || '',
            sublob: config.sublob || '',
            transactioncode: config.transactioncode || 'ISSU',
            calcstep: config.calcstep || 'NBQUOTE',
            prodtype: config.prodtype || 'PRODUCT',
            riderid: config.riderid ?? null,
            versionid: String(version ?? 1),
            fieldsToMatch: [],
            ignoreNullKeys: ['productid'],
            withrefformula: false,
            isformuladata: false,
            formulasgroupid: null,
        }),
        [productId, version, config]
    )
    // STP-specific: fetch categorized keywords without requiring productid
    const { data: categorizedData } = useQuery({
        queryKey: [
            ...formulaQueryKeys.all,
            'categorizedKeywords',
            formulaParams,
        ] as const,
        queryFn: () => formulaService.getCategorizedKeywords(formulaParams),
        enabled: isOpen,
        staleTime: 10 * 60 * 1000,
    })

    const keywordLookups = useMemo<IKeywordLookups>(() => {
        if (!categorizedData) {
            return {
                functionKeywords: new Set<string>(),
                systemKeywords: new Set<string>(),
                inputKeywords: new Set<string>(),
                productKeywords: new Set<string>(),
                allBracketKeywords: new Set<string>(),
            }
        }
        const functionKeywords = new Set(
            categorizedData.functionkeyword?.map((k) => k.keyword) ?? []
        )
        const systemKeywords = new Set(
            categorizedData.systemkeyword?.map((k) => k.keyword) ?? []
        )
        const inputKeywords = new Set(
            categorizedData.inputkeyword?.map((k) => k.keyword) ?? []
        )
        const allBracketKeywords = new Set<string>()
        for (const categoryKey of Object.keys(categorizedData)) {
            const items = (categorizedData as Record<string, unknown[]>)[
                categoryKey
            ]
            if (Array.isArray(items)) {
                for (const item of items) {
                    if ((item as { keyword?: string })?.keyword) {
                        allBracketKeywords.add(
                            (item as { keyword: string }).keyword
                        )
                    }
                }
            }
        }
        return {
            functionKeywords,
            systemKeywords,
            inputKeywords,
            productKeywords: new Set<string>(),
            allBracketKeywords,
        }
    }, [categorizedData])
    const additionalConditionRef = useRef<ICodeEditorHandle>(null)
    const applicabilityFormulaRef = useRef<ICodeEditorHandle>(null)

    // Fetch GCML (Country), VRTM (Validation Rule Type) masters
    const { data: rawCountryOpts = [] } = useFieldValueCodeOptions(
        'GCML',
        validVersionFilters,
        undefined,
        isOpen
    )
    const { data: rawRuleTypeOpts = [] } = useFieldValueCodeOptions(
        'VRTM',
        validVersionFilters,
        undefined,
        isOpen
    )

    // Fetch FMKEYWORDTYPE master for interim keywords data type dropdown
    const { data: rawInterimDataTypeOpts = [] } = useFieldValueCodeOptions(
        'FMKEYWORDTYPE',
        validVersionFilters,
        undefined,
        isOpen
    )

    // ── STP-specific detail fetch (uses null transactioncode/calcstep) ──
    // (moved before GTCK so effectiveRule is available for comparer-based queries)
    const { data: ruleDetail, isLoading: isLoadingDetail } =
        useSTPRuleDetailQuery(rule?.validationruleuid, isOpen && !!rule)

    // Fetch dependency data for rate table
    // STP rules are LOB-level — always fetch dependency data when panel is open
    // (the dependency flag may not be set by the backend for STP rules)
    const shouldFetchDeps = isOpen && !!rule
    const { data: dependencyColumns = [] } = useValidationDependencyData(
        rule?.validationruleuid,
        productId,
        version,
        shouldFetchDeps
    )

    // Use fetched detail if available, otherwise fall back to the rule prop
    const effectiveRule = ruleDetail ?? rule

    // Fetch GTCK master for keyword-based comparers (EQ, NOTEQ, CONT, NOTCONT)
    const comparerLower = (effectiveRule?.comparer ?? '').toLowerCase()
    const isContainsComparer =
        comparerLower === 'cont' || comparerLower === 'notcont'
    const isDropdownComparer =
        comparerLower === 'eq' ||
        comparerLower === 'noteq' ||
        isContainsComparer
    const gtckCustomParam = useMemo(
        () => ({
            onlyfilterdata: true,
            productid: config.productid ?? null,
            lob: config.lob || '',
            sublob: config.sublob || '',
            companycode: config.companycode || '',
            transactioncode: config.transactioncode || 'ISSU',
            calcstep: config.calcstep || 'NBQUOTE',
            versionid: version ?? 1,
            keyword: effectiveRule?.validationkeyword || '',
        }),
        [
            productId,
            version,
            config,
            effectiveRule?.validationkeyword,
            isContainsComparer,
        ]
    )
    const { data: rawComparerKeywordOpts = [] } = useFieldValueCodeOptions(
        'GTCK',
        validVersionFilters,
        gtckCustomParam,
        isOpen && isDropdownComparer
    )

    // Fetch all STP rules for "refer rate from existing rule" dropdown
    const { data: allSTPRules = [] } = useSTPRulesConfig(
        config.lob || '',
        isOpen
    )

    const ruleOptions = useMemo(
        () =>
            allSTPRules
                .filter((r) => r.validationruleuid !== rule?.validationruleuid)
                .map((r) => ({
                    value: r.validationruleuid,
                    label: r.validationcode,
                })),
        [allSTPRules, rule]
    )

    const saveMutation = useSaveRuleSetupDetails()
    const saveErrorMutation = useSaveRuleErrorDetails()
    const saveCustomMutation = useSaveCustomInterimRules()
    const saveVarianceMutation = useSaveVarianceDependencies()
    const saveReferRateMutation = useSaveReferRateFromRule()
    const saveRateTableMutation = useSaveValidationData()

    // Interim rules state (for Custom Expressions section)
    const [interimRules, setInterimRules] = useState<IInterimRuleRow[]>([])
    const customRuleRef = useRef<ICodeEditorHandle>(null)
    const interimSnapshotRef = useRef('')
    const [isRateTableDirty, setIsRateTableDirty] = useState(false)

    // Variance state (when multipleParameters === 'yes')
    const [varianceDependencies, setVarianceDependencies] = useState<
        IVarianceDependencyField[]
    >([createEmptyDependency()])
    const [varianceCaptureFields, setVarianceCaptureFields] = useState<
        IVarianceCaptureField[]
    >([createEmptyCaptureField()])
    const [maxMatch, setMaxMatch] = useState(false)
    const varianceSnapshotRef = useRef('')
    const [defineParameters, setDefineParameters] = useState(false)
    const [captureValues, setCaptureValues] = useState(false)
    const [
        hasVarianceAdditionalConditions,
        setHasVarianceAdditionalConditions,
    ] = useState(false)
    const [referRateType, setReferRateType] = useState<'' | 'no' | 'yes'>('no')
    const [selectedReferRule, setSelectedReferRule] = useState('')
    const [rulesForArray, setRulesForArray] = useState(false)
    const [selectedDependantArray, setSelectedDependantArray] = useState('')
    const [hasVarianceInterval, setHasVarianceInterval] = useState(false)
    const [varianceInterval, setVarianceInterval] = useState('')

    // Computed dirty: compare current serialized state vs snapshot taken on data load
    const currentVarianceSnapshot = buildVarianceSnapshot({
        varianceDependencies,
        varianceCaptureFields,
        maxMatch,
        defineParameters,
        captureValues,
        hasVarianceAdditionalConditions,
        referRateType,
        selectedReferRule,
        rulesForArray,
        selectedDependantArray,
        hasVarianceInterval,
        varianceInterval,
    })
    const currentVarianceSnapshotRef = useRef(currentVarianceSnapshot)
    currentVarianceSnapshotRef.current = currentVarianceSnapshot
    const isVarianceDirty =
        varianceSnapshotRef.current !== '' &&
        currentVarianceSnapshot !== varianceSnapshotRef.current

    // Fetch validation masters (RTCD, RTKD, etc.)
    const { data: masters = [] } = useValidationRuleMasters(isOpen)

    // Process masters into UI options for variance
    const {
        VARIANCE_CATEGORY_OPTIONS,
        VARIANCE_KEYWORD_OPTIONS,
        VARIANCE_DATA_TYPE_OPTIONS,
        VARIANCE_COMPARER_OPTIONS,
        VARIANCE_STRATEGY_OPTIONS,
    } = useMemo(() => {
        const findMaster = (code: string) =>
            masters.find(
                (m: { mastertypecode: string }) => m.mastertypecode === code
            )?.validoptions || []

        const rtkdOptions = findMaster('RTKD')
        const rtcdOptions = findMaster('RTCD')
        const dataTypeOptions = findMaster('RTNTKEYWORDTYPE')
        const inputTypeOptions = findMaster('INPUTTYPE')
        const strategyOptions = findMaster('RTDMO')

        return {
            VARIANCE_CATEGORY_OPTIONS: inputTypeOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.code ?? '').toLowerCase(),
                    label: String(o.display ?? ''),
                })
            ),
            VARIANCE_KEYWORD_OPTIONS: rtkdOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.keyword ?? ''),
                    label: String(o.keyword ?? ''),
                    type: String(o.keywordtype ?? ''),
                    datatype: String(o.keyworddatatype ?? ''),
                })
            ),
            VARIANCE_DATA_TYPE_OPTIONS: dataTypeOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.code ?? ''),
                    label: String(o.display ?? ''),
                })
            ),
            VARIANCE_COMPARER_OPTIONS: rtcdOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.keywordvalue ?? ''),
                    label: String(o.keyworddisplay ?? ''),
                })
            ),
            VARIANCE_STRATEGY_OPTIONS: strategyOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.display ?? '').toLowerCase(),
                    label: String(o.display ?? ''),
                })
            ),
        }
    }, [masters])

    const formMethods = useForm<IRuleSetupFormData>({
        defaultValues: buildDefaults(rule),
    })

    const {
        handleSubmit,
        control,
        setValue: rawSetValue,
        reset: rawReset,
        formState: { errors, isDirty: isFormDirty },
    } = formMethods

    const isResettingRef = useRef(true)

    const setValue = useCallback(
        (...args: Parameters<typeof rawSetValue>) => {
            const [name, value, options] = args
            rawSetValue(name, value, {
                ...(isResettingRef.current ? {} : { shouldDirty: true }),
                ...options,
            })
        },
        [rawSetValue]
    ) as typeof rawSetValue

    const reset = useCallback(
        (...args: Parameters<typeof rawReset>) => {
            isResettingRef.current = true
            rawReset(...args)
        },
        [rawReset]
    ) as typeof rawReset

    // Watched values — Tab 1
    const multipleParameters = useWatch({
        control,
        name: 'multipleParameters',
    })
    const selectValue = useWatch({ control, name: 'selectValue' })
    const maximumValue = useWatch({ control, name: 'maximumValue' })
    const hasAdditionalConditions = useWatch({
        control,
        name: 'hasAdditionalConditions',
    })
    const additionalCondition = useWatch({
        control,
        name: 'additionalCondition',
    })
    const hasInterval = useWatch({ control, name: 'hasInterval' })
    const interval = useWatch({ control, name: 'interval' })
    const customRule = useWatch({ control, name: 'customRule' })

    // Custom expressions dirty: compare interim rules + custom rule vs snapshot
    const currentInterimSnapshot = JSON.stringify({ interimRules, customRule })
    const isCustomExpressionsDirty =
        interimSnapshotRef.current !== '' &&
        currentInterimSnapshot !== interimSnapshotRef.current

    // Watched values — Tab 2
    const applicabilityFormula = useWatch({
        control,
        name: 'applicabilityFormula',
    })
    const applicableFrom = useWatch({ control, name: 'applicableFrom' })
    const applicableUpto = useWatch({ control, name: 'applicableUpto' })
    const fromVersionId = useWatch({ control, name: 'fromVersionId' })
    const toVersionId = useWatch({ control, name: 'toVersionId' })
    const country = useWatch({ control, name: 'country' })
    const state = useWatch({ control, name: 'state' })
    const errorMessage = useWatch({ control, name: 'errorMessage' })
    const errorCode = useWatch({ control, name: 'errorCode' })
    const validationRuleType = useWatch({
        control,
        name: 'validationRuleType',
    })
    const onError = useWatch({ control, name: 'onError' })
    const additionalResponseKeys = useWatch({
        control,
        name: 'additionalResponseKeys',
    })

    const mapInterimRules = useCallback(
        (raw: IValidationRuleRaw['custominterimrules']): IInterimRuleRow[] => {
            const rows = (raw ?? []).map((r) => ({
                custominterimruleuid: r.custominterimruleuid,
                interimkeyword: r.interimkeyword,
                interimrule: r.interimrule,
                datatype: r.datatype,
                sequence: r.sequence,
            }))
            return rows.length > 0
                ? rows
                : [
                      {
                          custominterimruleuid: null,
                          interimkeyword: '',
                          interimrule: '',
                          datatype: 'STRING',
                          sequence: 1,
                      },
                  ]
        },
        []
    )

    // Sync panel state from rule data (initial prop or fetched detail)
    const activeDataSource = ruleDetail ?? rule
    const prevDataSourceRef = useRef<IValidationRuleRaw | null>(null)
    useEffect(() => {
        if (!isOpen) {
            prevDataSourceRef.current = null
            return
        }
        if (!activeDataSource || activeDataSource === prevDataSourceRef.current)
            return
        prevDataSourceRef.current = activeDataSource

        reset(buildDefaults(activeDataSource))
        setActiveTab('rule-setup')
        setInterimRules(mapInterimRules(activeDataSource.custominterimrules))
        interimSnapshotRef.current = JSON.stringify({
            interimRules: mapInterimRules(activeDataSource.custominterimrules),
            customRule: activeDataSource.customrule ?? '',
        })

        if (activeDataSource.dependency) {
            const filterDeps = (activeDataSource.dependencies ?? []).filter(
                (d) => d.filterorfetch === 'filter'
            )
            const fetchDeps = (activeDataSource.dependencies ?? []).filter(
                (d) => d.filterorfetch === 'fetch'
            )

            const mapDepToState = (d: (typeof filterDeps)[0]) => ({
                id: crypto.randomUUID(),
                validationdependencyuid: d.validationdependencyuid ?? null,
                category: (d.inputoroutput?.toLowerCase() === 'input'
                    ? 'input'
                    : d.inputoroutput?.toLowerCase() === 'output'
                      ? 'output'
                      : 'custom') as 'input' | 'custom' | 'output',
                fieldName: d.dependencykeyword ?? '',
                dataType: d.datatype ?? '',
                requirement: (d.ismandatory === false
                    ? 'optional'
                    : 'mandatory') as 'mandatory' | 'optional',
                conditionType: d.comparer ?? '',
                isNullable: d.isnullable ?? false,
                prioritySequence: d.prioritysequence ?? 0,
                priorityScore: d.priorityscore ?? 0,
            })
            const mapCapToState = (f: (typeof fetchDeps)[0]) => ({
                id: crypto.randomUUID(),
                validationdependencyuid: f.validationdependencyuid ?? null,
                category: (f.inputoroutput?.toLowerCase() === 'input'
                    ? 'input'
                    : f.inputoroutput?.toLowerCase() === 'output'
                      ? 'output'
                      : 'custom') as 'input' | 'custom' | 'output',
                fieldName: f.dependencykeyword ?? '',
                dataType: f.datatype ?? '',
                requirement: (f.ismandatory === false
                    ? 'optional'
                    : 'mandatory') as 'mandatory' | 'optional',
            })

            const depState =
                filterDeps.length > 0
                    ? filterDeps.map(mapDepToState)
                    : [createEmptyDependency()]
            const capState =
                fetchDeps.length > 0
                    ? fetchDeps.map(mapCapToState)
                    : [createEmptyCaptureField()]
            const refRuleId =
                activeDataSource.referreddependencydataruleuid ??
                activeDataSource.referredruleuid ??
                ''
            const refType = activeDataSource.hasdependencyreference
                ? ('yes' as const)
                : ('no' as const)
            const addlCond = activeDataSource.hasadditionalconditions ?? false
            const intCond = activeDataSource.hasintervalcondition ?? false
            const intVal = activeDataSource.intervalvalue ?? ''
            const arrFlag = !!activeDataSource.dependentarray
            const arrVal = activeDataSource.dependentarray ?? ''

            setDefineParameters(filterDeps.length > 0)
            setVarianceDependencies(depState)
            setCaptureValues(fetchDeps.length > 0)
            setVarianceCaptureFields(capState)
            setSelectedReferRule(refRuleId)
            setReferRateType(refType)
            setHasVarianceAdditionalConditions(addlCond)
            setHasVarianceInterval(intCond)
            setVarianceInterval(intVal)
            setRulesForArray(arrFlag)
            setSelectedDependantArray(arrVal)
            setMaxMatch(false)

            varianceSnapshotRef.current = buildVarianceSnapshot({
                varianceDependencies: depState,
                varianceCaptureFields: capState,
                maxMatch: false,
                defineParameters: filterDeps.length > 0,
                captureValues: fetchDeps.length > 0,
                hasVarianceAdditionalConditions: addlCond,
                referRateType: refType,
                selectedReferRule: refRuleId,
                rulesForArray: arrFlag,
                selectedDependantArray: arrVal,
                hasVarianceInterval: intCond,
                varianceInterval: intVal,
            })
        } else {
            const emptyDeps = [createEmptyDependency()]
            const emptyCaps = [createEmptyCaptureField()]
            setVarianceDependencies(emptyDeps)
            setVarianceCaptureFields(emptyCaps)
            setMaxMatch(false)
            setDefineParameters(false)
            setCaptureValues(false)
            setHasVarianceAdditionalConditions(false)
            setReferRateType('no')
            setSelectedReferRule('')
            setRulesForArray(false)
            setSelectedDependantArray('')
            setHasVarianceInterval(false)
            setVarianceInterval('')
            varianceSnapshotRef.current = buildVarianceSnapshot({
                varianceDependencies: emptyDeps,
                varianceCaptureFields: emptyCaps,
                maxMatch: false,
                defineParameters: false,
                captureValues: false,
                hasVarianceAdditionalConditions: false,
                referRateType: 'no',
                selectedReferRule: '',
                rulesForArray: false,
                selectedDependantArray: '',
                hasVarianceInterval: false,
                varianceInterval: '',
            })
        }

        const raf = requestAnimationFrame(() => {
            setTimeout(() => {
                isResettingRef.current = false
            }, 0)
        })
        return () => cancelAnimationFrame(raf)
    }, [isOpen, activeDataSource, reset, mapInterimRules])

    // Comparer type for conditional field rendering
    const comparerType = (effectiveRule?.comparer ?? '').toLowerCase()
    const isCustomComparer = comparerType === 'custom'

    // Tab configuration
    const tabs = useMemo(
        () => [
            {
                id: 'rule-setup',
                label: t(
                    'config.validations.ruleSetupDetail.tabRuleSetup',
                    'Rule Setup'
                ),
            },
            {
                id: 'errors',
                label: t(
                    'config.validations.ruleSetupDetail.tabErrors',
                    'Errors & Applicability'
                ),
            },
        ],
        [t]
    )

    // Options
    const multipleParametersOptions = useMemo(
        () => [
            { value: 'no' as const, label: t('common.no', 'No') },
            { value: 'yes' as const, label: t('common.yes', 'Yes') },
        ],
        [t]
    )

    const onErrorOptions = useMemo(
        () => [
            {
                value: 'CONTINUE',
                label: t(
                    'config.validations.ruleSetupDetail.continue',
                    'Continue'
                ),
            },
            {
                value: 'STOP',
                label: t('config.validations.ruleSetupDetail.stop', 'Stop'),
            },
        ],
        [t]
    )

    // Version options
    const versionOptions = useMemo(
        () =>
            valideVersionOptions.map((o) => ({
                value: String(o.versionid ?? ''),
                label: String(o.versionid ?? ''),
            })),
        [valideVersionOptions]
    )

    // Interim data type options (FMKEYWORDTYPE master)
    const interimDataTypeOptions = useMemo(
        () =>
            rawInterimDataTypeOpts.map((o) => ({
                value: String(o.code ?? ''),
                label: String(o.display ?? o.code ?? ''),
            })),
        [rawInterimDataTypeOpts]
    )

    // Country options (GCML master)
    const countryOptions = useMemo(
        () =>
            rawCountryOpts.map((o: Record<string, unknown>) => ({
                value: String(o.countrycode ?? ''),
                label: String(o.countryname ?? o.countrycode ?? ''),
            })),
        [rawCountryOpts]
    )

    // Validation Rule Type options (VRTM master)
    const ruleTypeOptions = useMemo(
        () =>
            rawRuleTypeOpts.map((o) => ({
                value: String(o.validationruletypeuid ?? o.code ?? ''),
                label: String(o.display ?? o.description ?? ''),
            })),
        [rawRuleTypeOpts]
    )

    // Comparer keyword options (GTCK master — used for EQ/NOTEQ/CONT/NOTCONT)
    const comparerKeywordOptions = useMemo(
        () =>
            rawComparerKeywordOpts.map((o) => ({
                value: String(o.keywordvalue ?? ''),
                label: String(o.keyworddisplay ?? o.keyworddisplay ?? ''),
            })),
        [rawComparerKeywordOpts]
    )

    // Handlers
    const handleMultipleParametersChange = useCallback(
        (val: string) => {
            setValue('multipleParameters', val as 'no' | 'yes')
        },
        [setValue]
    )

    const handleAdditionalConditionsToggle = useCallback(
        (checked: boolean) => {
            setValue('hasAdditionalConditions', checked)
        },
        [setValue]
    )

    const handleIntervalToggle = useCallback(
        (checked: boolean) => {
            setValue('hasInterval', checked)
        },
        [setValue]
    )

    const insertOperator = useCallback((op: string) => {
        additionalConditionRef.current?.insertText(op)
    }, [])

    const insertApplicabilityOperator = useCallback((op: string) => {
        applicabilityFormulaRef.current?.insertText(op)
    }, [])

    const insertCustomRuleOperator = useCallback((op: string) => {
        customRuleRef.current?.insertText(op)
    }, [])

    // ── Variance dependency handlers ──
    const addVarianceDependency = useCallback(() => {
        setVarianceDependencies((prev) => [...prev, createEmptyDependency()])
    }, [])

    const removeVarianceDependency = useCallback((id: string) => {
        setVarianceDependencies((prev) => {
            if (prev.length === 1) return [createEmptyDependency()]
            return prev.filter((d) => d.id !== id)
        })
    }, [])

    const updateVarianceDependency = useCallback(
        (id: string, field: keyof IVarianceDependencyField, value: unknown) => {
            setVarianceDependencies((prev) =>
                prev.map((d) => (d.id === id ? { ...d, [field]: value } : d))
            )
        },
        []
    )

    const handleVarianceDependencyCategoryChange = useCallback(
        (id: string, category: IVarianceDependencyField['category']) => {
            setVarianceDependencies((prev) =>
                prev.map((d) => (d.id === id ? { ...d, category } : d))
            )
        },
        []
    )

    const handleVarianceDependencyKeywordChange = useCallback(
        (id: string, keyword: string) => {
            const selected = VARIANCE_KEYWORD_OPTIONS.find(
                (k) => k.value === keyword
            )
            setVarianceDependencies((prev) =>
                prev.map((d) =>
                    d.id === id
                        ? {
                              ...d,
                              fieldName: keyword,
                              dataType: selected?.datatype || d.dataType,
                          }
                        : d
                )
            )
        },
        [VARIANCE_KEYWORD_OPTIONS]
    )

    // ── Variance capture field handlers ──
    const addVarianceCaptureField = useCallback(() => {
        setVarianceCaptureFields((prev) => [...prev, createEmptyCaptureField()])
    }, [])

    const removeVarianceCaptureField = useCallback((id: string) => {
        setVarianceCaptureFields((prev) => {
            if (prev.length === 1) return [createEmptyCaptureField()]
            return prev.filter((f) => f.id !== id)
        })
    }, [])

    const updateVarianceCaptureField = useCallback(
        (id: string, field: keyof IVarianceCaptureField, value: unknown) => {
            setVarianceCaptureFields((prev) =>
                prev.map((f) => (f.id === id ? { ...f, [field]: value } : f))
            )
        },
        []
    )

    const handleVarianceCaptureCategoryChange = useCallback(
        (id: string, category: IVarianceCaptureField['category']) => {
            setVarianceCaptureFields((prev) =>
                prev.map((f) => (f.id === id ? { ...f, category } : f))
            )
        },
        []
    )

    const handleVarianceCaptureKeywordChange = useCallback(
        (id: string, keyword: string) => {
            const selected = VARIANCE_KEYWORD_OPTIONS.find(
                (k) => k.value === keyword
            )
            setVarianceCaptureFields((prev) =>
                prev.map((f) =>
                    f.id === id
                        ? {
                              ...f,
                              fieldName: keyword,
                              dataType: selected?.datatype || f.dataType,
                          }
                        : f
                )
            )
        },
        [VARIANCE_KEYWORD_OPTIONS]
    )

    // ── Variance toggle handlers ──
    const handleMaxMatchToggle = useCallback((checked: boolean) => {
        setMaxMatch(checked)
    }, [])

    const handleDefineParametersToggle = useCallback((checked: boolean) => {
        setDefineParameters(checked)
    }, [])

    const handleCaptureValuesToggle = useCallback((checked: boolean) => {
        setCaptureValues(checked)
    }, [])

    const handleVarianceAdditionalConditionsToggle = useCallback(
        (checked: boolean) => {
            setHasVarianceAdditionalConditions(checked)
        },
        []
    )

    const handleReferRateTypeChange = useCallback((value: string) => {
        setReferRateType(value as '' | 'no' | 'yes')
        if (value !== 'yes') setSelectedReferRule('')
    }, [])

    const handleSelectedReferRuleChange = useCallback((value: string) => {
        setSelectedReferRule(value)
    }, [])

    const handleRulesForArrayToggle = useCallback((checked: boolean) => {
        setRulesForArray(checked)
        if (!checked) setSelectedDependantArray('')
    }, [])

    const handleSelectedDependantArrayChange = useCallback((value: string) => {
        setSelectedDependantArray(value)
    }, [])

    const handleVarianceIntervalToggle = useCallback((checked: boolean) => {
        setHasVarianceInterval(checked)
        if (!checked) setVarianceInterval('')
    }, [])

    const handleVarianceIntervalChange = useCallback((value: string) => {
        setVarianceInterval(value)
    }, [])

    const addInterimRow = useCallback(() => {
        setInterimRules((prev) => [
            ...prev,
            {
                custominterimruleuid: null,
                interimkeyword: '',
                interimrule: '',
                datatype: 'STRING',
                sequence: prev.length + 1,
            },
        ])
    }, [])

    const removeInterimRow = useCallback((index: number) => {
        setInterimRules((prev) => prev.filter((_, i) => i !== index))
    }, [])

    const updateInterimRow = useCallback(
        (index: number, field: keyof IInterimRuleRow, value: string) => {
            setInterimRules((prev) =>
                prev.map((row, i) =>
                    i === index ? { ...row, [field]: value } : row
                )
            )
        },
        []
    )

    const handleSaveCustomExpressions = useCallback(async () => {
        if (!effectiveRule) return
        await saveCustomMutation.mutateAsync({
            validationruleuid: effectiveRule.validationruleuid,
            customrule: customRule,
            interimRules,
        })
        interimSnapshotRef.current = JSON.stringify({
            interimRules,
            customRule,
        })

        // Refresh STP rule detail after custom expressions save
        queryClient.invalidateQueries({
            queryKey: stpRulesQueryKeys.ruleDetail(
                effectiveRule.validationruleuid
            ),
        })
    }, [
        effectiveRule,
        saveCustomMutation,
        customRule,
        interimRules,
        queryClient,
    ])

    const handleClose = useCallback(() => {
        reset(buildDefaults(null))
        onClose()
    }, [onClose, reset])

    const handleNextStep = useCallback(() => {
        setActiveTab('errors')
    }, [])

    const onSubmit = useCallback(
        async (data: IRuleSetupFormData) => {
            if (!effectiveRule) return

            if (multipleParameters === 'yes') {
                if (referRateType === 'yes') {
                    await saveReferRateMutation.mutateAsync({
                        validationruleuid: effectiveRule.validationruleuid,
                        referreddependencydataruleuid:
                            selectedReferRule || null,
                    })
                } else {
                    const deps: {
                        dependencykeyword: string
                        filterorfetch: 'filter' | 'fetch'
                        datatype: string
                        comparer?: string
                        datasource: string
                        inputoroutput: string
                        ismandatory: boolean
                        keywordtype: string
                        validationdependencyuid: string | null
                        isnullable?: boolean | null
                        prioritysequence?: number
                        priorityscore?: number
                    }[] = []

                    if (defineParameters) {
                        for (const d of varianceDependencies) {
                            if (!d.fieldName) continue
                            const keywordOption = VARIANCE_KEYWORD_OPTIONS.find(
                                (k) => k.value === d.fieldName
                            )
                            deps.push({
                                dependencykeyword: d.fieldName,
                                filterorfetch: 'filter',
                                datatype: d.dataType || '',
                                comparer: d.conditionType || '',
                                datasource: '',
                                inputoroutput:
                                    d.category.charAt(0).toUpperCase() +
                                    d.category.slice(1),
                                ismandatory: d.requirement === 'mandatory',
                                keywordtype: keywordOption?.type ?? '',
                                validationdependencyuid:
                                    d.validationdependencyuid ?? null,
                                isnullable: d.isNullable ?? null,
                                prioritysequence:
                                    d.prioritySequence || undefined,
                                priorityscore: d.priorityScore || undefined,
                            })
                        }
                    }

                    if (captureValues) {
                        for (const f of varianceCaptureFields) {
                            if (!f.fieldName) continue
                            const keywordOption = VARIANCE_KEYWORD_OPTIONS.find(
                                (k) => k.value === f.fieldName
                            )
                            deps.push({
                                dependencykeyword: f.fieldName,
                                filterorfetch: 'fetch',
                                datatype: f.dataType || '',
                                datasource: '',
                                inputoroutput:
                                    f.category.charAt(0).toUpperCase() +
                                    f.category.slice(1),
                                ismandatory: f.requirement === 'mandatory',
                                keywordtype: keywordOption?.type ?? '',
                                validationdependencyuid:
                                    f.validationdependencyuid ?? null,
                            })
                        }
                    }

                    await saveVarianceMutation.mutateAsync({
                        validationruleuid: effectiveRule.validationruleuid,
                        rule: {
                            dependency: true,
                            isrefferedfrommaster: false,
                            referredruleuid: null,
                            referreddependencydataruleuid: null,
                            hasadditionalconditions:
                                hasVarianceAdditionalConditions,
                            hasintervalcondition: hasVarianceInterval
                                ? hasVarianceInterval
                                : null,
                            dependentarray: rulesForArray
                                ? selectedDependantArray || null
                                : null,
                        },
                        dependencies: deps,
                    })
                    varianceSnapshotRef.current =
                        currentVarianceSnapshotRef.current
                    // Invalidate dependency data cache after variance save
                    queryClient.invalidateQueries({
                        queryKey: validationQueryKeys.dependencyData(
                            effectiveRule.validationruleuid
                        ),
                    })
                }
            } else {
                await saveMutation.mutateAsync({
                    validationruleuid: effectiveRule.validationruleuid,
                    details: {
                        dependency: effectiveRule.dependency ?? false,
                        hasadditionalconditions: data.hasAdditionalConditions,
                        additionalcondition: data.additionalCondition || null,
                        validvalue: data.selectValue || null,
                        maxvalidvalue: data.maximumValue || null,
                        hasintervalcondition: data.hasInterval,
                        intervalvalue: data.interval || null,
                    },
                })
                reset(data, { keepValues: true })
            }

            // Refresh STP rule detail (GetAllValidationConfig) after any save
            queryClient.invalidateQueries({
                queryKey: stpRulesQueryKeys.ruleDetail(
                    effectiveRule.validationruleuid
                ),
            })
        },
        [
            effectiveRule,
            saveMutation,
            saveVarianceMutation,
            saveReferRateMutation,
            multipleParameters,
            defineParameters,
            captureValues,
            varianceDependencies,
            varianceCaptureFields,
            VARIANCE_KEYWORD_OPTIONS,
            referRateType,
            selectedReferRule,
            hasVarianceAdditionalConditions,
            hasVarianceInterval,
            rulesForArray,
            selectedDependantArray,
            queryClient,
        ]
    )

    const onSubmitError = useCallback(
        async (data: IRuleSetupFormData) => {
            if (!effectiveRule) return
            await saveErrorMutation.mutateAsync({
                validationruleuid: effectiveRule.validationruleuid,
                details: {
                    fromversionid: data.fromVersionId || null,
                    toversionid: data.toVersionId || null,
                    fromeffectivedate: data.applicableFrom || null,
                    toeffectivedate: data.applicableUpto || null,
                    ruleapplicabilitycheck: data.applicabilityFormula || null,
                    customerrormessage: data.errorMessage || null,
                    countrycode: data.country || null,
                    statecode: data.state || null,
                    customerrorcode: data.errorCode || null,
                    addlresponsekeys: data.additionalResponseKeys || null,
                    onerror: data.onError || null,
                    fkvalidationruletypeuid: data.validationRuleType || null,
                },
            })

            // Refresh STP rule detail after error details save
            queryClient.invalidateQueries({
                queryKey: stpRulesQueryKeys.ruleDetail(
                    effectiveRule.validationruleuid
                ),
            })
        },
        [effectiveRule, saveErrorMutation, queryClient]
    )

    // Whether variance interval toggle should be visible
    const isIntervalVisible = useMemo(() => {
        if (!effectiveRule) return false
        const isInput =
            effectiveRule.validationinputoutputtype?.toLowerCase() === 'input'
        const isNumber =
            effectiveRule.validationkeywordtype?.toLowerCase() === 'number'
        return isInput && isNumber
    }, [effectiveRule])

    // Build varianceSectionProps when multipleParameters === 'yes'
    const varianceSectionProps: VarianceSectionProps | null = useMemo(() => {
        if (multipleParameters !== 'yes') return null
        return {
            varianceDependencies,
            addVarianceDependency,
            removeVarianceDependency,
            updateVarianceDependency,
            handleVarianceDependencyCategoryChange,
            handleVarianceDependencyKeywordChange,
            varianceCaptureFields,
            addVarianceCaptureField,
            removeVarianceCaptureField,
            updateVarianceCaptureField,
            handleVarianceCaptureCategoryChange,
            handleVarianceCaptureKeywordChange,
            KEYWORD_OPTIONS: VARIANCE_KEYWORD_OPTIONS,
            DATA_TYPE_OPTIONS: VARIANCE_DATA_TYPE_OPTIONS,
            COMPARER_OPTIONS: VARIANCE_COMPARER_OPTIONS,
            CATEGORY_OPTIONS: VARIANCE_CATEGORY_OPTIONS,
            STRATEGY_OPTIONS: VARIANCE_STRATEGY_OPTIONS,
            maxMatch,
            handleMaxMatchToggle,
            hasVarianceAdditionalConditions,
            handleVarianceAdditionalConditionsToggle,
            handleSaveRuleSetup: handleSubmit(onSubmit),
            isSaving:
                saveMutation.isPending ||
                saveVarianceMutation.isPending ||
                saveReferRateMutation.isPending,
            isVarianceDirty,
            defineParameters,
            handleDefineParametersToggle,
            captureValues,
            handleCaptureValuesToggle,
            rulesForArray,
            handleRulesForArrayToggle,
            selectedDependantArray,
            handleSelectedDependantArrayChange,
            isIntervalVisible,
            hasVarianceInterval,
            handleVarianceIntervalToggle,
            varianceInterval,
            handleVarianceIntervalChange,
            referRateType,
            handleReferRateTypeChange,
            selectedReferRule,
            handleSelectedReferRuleChange,
            ruleOptions,
        }
    }, [
        multipleParameters,
        varianceDependencies,
        addVarianceDependency,
        removeVarianceDependency,
        updateVarianceDependency,
        handleVarianceDependencyCategoryChange,
        handleVarianceDependencyKeywordChange,
        varianceCaptureFields,
        addVarianceCaptureField,
        removeVarianceCaptureField,
        updateVarianceCaptureField,
        handleVarianceCaptureCategoryChange,
        handleVarianceCaptureKeywordChange,
        VARIANCE_KEYWORD_OPTIONS,
        VARIANCE_DATA_TYPE_OPTIONS,
        VARIANCE_COMPARER_OPTIONS,
        VARIANCE_CATEGORY_OPTIONS,
        VARIANCE_STRATEGY_OPTIONS,
        maxMatch,
        handleMaxMatchToggle,
        hasVarianceAdditionalConditions,
        handleVarianceAdditionalConditionsToggle,
        handleSubmit,
        onSubmit,
        saveMutation.isPending,
        saveVarianceMutation.isPending,
        saveReferRateMutation.isPending,
        isVarianceDirty,
        defineParameters,
        handleDefineParametersToggle,
        captureValues,
        handleCaptureValuesToggle,
        rulesForArray,
        handleRulesForArrayToggle,
        selectedDependantArray,
        handleSelectedDependantArrayChange,
        isIntervalVisible,
        hasVarianceInterval,
        handleVarianceIntervalToggle,
        varianceInterval,
        handleVarianceIntervalChange,
        referRateType,
        handleReferRateTypeChange,
        selectedReferRule,
        handleSelectedReferRuleChange,
        ruleOptions,
    ])

    // Rule info for header badges
    const ruleInfo = useMemo(() => {
        if (!effectiveRule) return null
        return {
            code: effectiveRule.validationcode,
            keywordCaption:
                effectiveRule.validationkeywordcaption ||
                effectiveRule.validationkeyword ||
                '-',
            settingType: effectiveRule.validationinputoutputtype || 'input',
            comparer: effectiveRule.comparer || '-',
            keyword: effectiveRule.validationkeyword || '-',
        }
    }, [effectiveRule])

    // List-type dependency columns that need async option fetching (no inline productkeywordvalues)
    const listColumnsNeedingFetch = useMemo(
        () =>
            dependencyColumns
                .filter((d) => {
                    const isListType =
                        String(d.keywordtype || '') === 'List' ||
                        String(d.datatype || '') === 'List'
                    return isListType && !d.productkeywordvalues
                })
                .map((d) => ({
                    keyword: String(d.dependencykeyword || ''),
                    datasource: String(d.datasource || ''),
                }))
                .filter((d) => d.keyword),
        [dependencyColumns]
    )

    // Fetch options for each List-type column via React Query (datasource → FVCO, else → GPKV)
    const listColumnQueries = useQueries({
        queries: listColumnsNeedingFetch.map((col) => ({
            queryKey: [
                'listColumnOptions',
                col.keyword,
                col.datasource,
                config.productid,
            ],
            queryFn: async (): Promise<{ value: string; label: string }[]> => {
                if (col.datasource) {
                    const raw = await fetchFieldValueCodeOptions(
                        col.datasource,
                        validVersionFilters
                    )
                    return buildFieldValueCodeSelectOptions(
                        raw,
                        'keywordvalue',
                        'keyworddisplay'
                    )
                }
                // GPKV fallback (STP: empty transactioncode/calcstep)
                const values = await getProductKeywordValueFull(
                    {
                        productid: config.productid ?? 0,
                        riderid: config.riderid ?? null,
                        lob: config.lob || null,
                        sublob: config.sublob || null,
                        transactioncode: '',
                        calcstep: '',
                        versionid: config.versionid || '',
                        fieldsToMatch: null,
                        prodtype: config.prodtype || 'PRODUCT',
                        companycode: config.companycode || '',
                        keywordsection: null,
                        keywordgroupid: null,
                        isdependacy: true,
                        keyword: null,
                    },
                    col.keyword,
                    true
                )
                return (values || []).map((v) => ({
                    value: v.keyvalue,
                    label: v.keytext || v.keyvalue,
                }))
            },
            enabled: isOpen && listColumnsNeedingFetch.length > 0,
            staleTime: 5 * 60 * 1000,
        })),
    })

    // Build keyword → options lookup from query results (ref-stabilized to prevent infinite re-renders)
    const prevListColumnOptionsRef = useRef<
        Record<string, { value: string; label: string }[]>
    >({})
    const listColumnOptions = useMemo(() => {
        const map: Record<string, { value: string; label: string }[]> = {}
        let changed = false
        listColumnsNeedingFetch.forEach((col, i) => {
            const data = listColumnQueries[i]?.data
            if (data) {
                map[col.keyword] = data
                if (data !== prevListColumnOptionsRef.current[col.keyword])
                    changed = true
            }
        })
        if (
            !changed &&
            Object.keys(map).length ===
                Object.keys(prevListColumnOptionsRef.current).length
        ) {
            return prevListColumnOptionsRef.current
        }
        prevListColumnOptionsRef.current = map
        return map
    }, [listColumnsNeedingFetch, listColumnQueries])

    // Rate table columns from dependency API
    // Follows GVDD dynamic control properties: control type via switch case
    const rateTableColumns = useMemo(
        () =>
            dependencyColumns.map((d) => {
                const keyword = String(d.dependencykeyword || '')
                const keywordtype = String(d.keywordtype || '')
                const datatype = String(d.datatype || 'string')
                const comparer = String(d.comparer || '')
                const isListType = keywordtype === 'List' || datatype === 'List'

                // Caption mapping: VALIDVALUE → AMOUNT, MAXVALIDVALUE → MAX_AMOUNT
                const caption =
                    keyword === 'VALIDVALUE'
                        ? 'AMOUNT'
                        : keyword === 'MAXVALIDVALUE'
                          ? 'MAX_AMOUNT'
                          : keyword

                // Build select options: inline productkeywordvalues first, then async fallback
                let options: { value: string; label: string }[] = []
                if (isListType && d.productkeywordvalues) {
                    options = buildFieldValueCodeSelectOptions(
                        d.productkeywordvalues as FieldValueCodeOption[],
                        'keywordvalue',
                        'keyworddisplay'
                    )
                } else if (isListType && listColumnOptions[keyword]) {
                    options = listColumnOptions[keyword]
                }

                // GVDD dynamic control type determination
                const controlType = (() => {
                    if (isListType && options.length > 0)
                        return 'select' as const
                    switch (datatype.toLowerCase()) {
                        case 'integer':
                        case 'decimal':
                        case 'number':
                            return 'number' as const
                        case 'date':
                        case 'dob':
                            return 'date' as const
                        default:
                            return 'text' as const
                    }
                })()

                return {
                    key: keyword,
                    caption,
                    datatype,
                    keywordtype,
                    comparer,
                    isListType,
                    isMultiSelect:
                        comparer === 'CONT' || comparer === 'NOTCONT',
                    controlType,
                    options,
                }
            }),
        [dependencyColumns, listColumnOptions]
    )

    // Editable rate table rows state
    const [rateTableRows, setRateTableRows] = useState<
        Record<string, string>[]
    >([])

    // Save rate table data to API
    const handleSaveRateTable = useCallback(
        async (rows: Record<string, string>[]) => {
            if (!effectiveRule) return
            try {
                const metadata = rows.map((row) => {
                    const clean: Record<string, unknown> = {}
                    for (const col of rateTableColumns) {
                        const val = row[col.key] ?? ''
                        clean[col.key] =
                            col.datatype === 'number' && val !== ''
                                ? Number(val)
                                : val
                    }
                    return clean
                })
                await saveRateTableMutation.mutateAsync([
                    {
                        productid: config.productid ?? null,
                        riderid: config.riderid ?? null,
                        transactioncode: null,
                        jsonsizeinkb: 0,
                        fkvalidationruleuid: effectiveRule.validationruleuid,
                        metadata: JSON.stringify(metadata),
                    },
                ])
                setIsRateTableDirty(false)

                // Refresh STP rule detail after rate table save
                queryClient.invalidateQueries({
                    queryKey: stpRulesQueryKeys.ruleDetail(
                        effectiveRule.validationruleuid
                    ),
                })
            } catch {
                // toast handled by mutation onError
            }
        },
        [effectiveRule, rateTableColumns, saveRateTableMutation, queryClient]
    )

    const handleRateTableDataChange = useCallback(() => {
        setIsRateTableDirty(true)
    }, [])

    // Populate rate table rows from metadata when dependency columns are available
    // Uses dependencyColumns (stable from React Query) instead of rateTableColumns to avoid infinite loops
    useEffect(() => {
        if (dependencyColumns.length === 0) return
        const colKeys = dependencyColumns.map((d) =>
            String(d.dependencykeyword || '')
        )
        let meta: unknown[] = []
        const raw = effectiveRule?.metadata as unknown
        if (Array.isArray(raw)) {
            meta = raw
        } else if (typeof raw === 'string' && raw.trim().length > 0) {
            try {
                const parsed = JSON.parse(raw)
                if (Array.isArray(parsed)) meta = parsed
            } catch {
                toast.error(
                    t(
                        'config.stp.toast.failedParseMetadata',
                        'Failed to parse rate table metadata'
                    )
                )
            }
        }
        if (meta.length > 0) {
            setRateTableRows(
                meta.map((row) => {
                    const r: Record<string, string> = {
                        _id: crypto.randomUUID(),
                    }
                    for (const key of colKeys) {
                        const val = (row as Record<string, unknown>)[key]
                        r[key] = val != null ? String(val) : ''
                    }
                    return r
                })
            )
        } else {
            const empty: Record<string, string> = {
                _id: crypto.randomUUID(),
            }
            for (const key of colKeys) {
                empty[key] = ''
            }
            setRateTableRows([empty])
        }
    }, [dependencyColumns, effectiveRule])

    return {
        // Form methods (for FormProvider)
        formMethods,
        // Tab state
        activeTab,
        setActiveTab,
        tabs,

        // Rule info
        ruleInfo,

        // Loading state
        isLoadingDetail,

        // Tab 1 values
        multipleParameters,
        comparerType,
        selectValue,
        maximumValue,
        keywordOptions: comparerKeywordOptions,
        hasAdditionalConditions,
        additionalCondition,
        hasInterval,
        interval,

        // Custom expressions (shown when comparer is CUSTOM)
        isCustomComparer,
        customRule,
        interimRules,
        interimDataTypeOptions,
        customRuleRef,
        insertCustomRuleOperator,
        addInterimRow,
        removeInterimRow,
        updateInterimRow,
        handleSaveCustomExpressions,

        // Tab 2 values
        applicabilityFormula,
        applicableFrom,
        applicableUpto,
        fromVersionId,
        toVersionId,
        country,
        state,
        errorMessage,
        errorCode,
        validationRuleType,
        onError,
        additionalResponseKeys,
        errors,

        // Options
        multipleParametersOptions,
        onErrorOptions,
        versionOptions,
        countryOptions,
        ruleTypeOptions,

        // Formula editor props
        keywordLookups,
        categorizedData,
        additionalConditionRef,
        insertOperator,
        applicabilityFormulaRef,
        insertApplicabilityOperator,

        // Handlers
        handleSaveRuleSetup: handleSubmit(onSubmit),
        handleSaveErrorDetails: handleSubmit(onSubmitError),
        handleClose,
        handleMultipleParametersChange,
        handleAdditionalConditionsToggle,
        handleIntervalToggle,
        handleNextStep,
        setValue,

        // Variance
        varianceSectionProps,

        // Rate table data
        rateTableColumns,
        rateTableRows,
        handleSaveRateTable,
        handleRateTableDataChange,
        isRateTableDirty,
        hasRateTableData: rateTableColumns.length > 0,

        // Refer rate type (used for rate table preview condition)
        referRateType,

        // Dirty state for save button enable/disable
        isFormDirty,
        isCustomExpressionsDirty,

        // Mutation state
        isSaving:
            saveMutation.isPending ||
            saveErrorMutation.isPending ||
            saveCustomMutation.isPending ||
            saveVarianceMutation.isPending ||
            saveReferRateMutation.isPending ||
            saveRateTableMutation.isPending,
    }
}
