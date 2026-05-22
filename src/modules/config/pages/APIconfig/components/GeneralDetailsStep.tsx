/**
 * GeneralDetailsStep - Step 1 of Add API form
 * Uses RHF components via FormProvider from parent
 *
 * Sections:
 *  1. Basic Details (conditional fields based on API Source)
 *  2. API Request & Response (file upload zones)
 *  3. Environment Endpoints (dynamic rows)
 *  4. Additional Fields (log filter, dependent API, API log)
 *  5. Additional Properties (toggle-controlled)
 *  6. Encryption Details (toggle-controlled, dynamic rows)
 */

import {
    useFormContext,
    useForm,
    useWatch,
    FormProvider,
} from 'react-hook-form'
import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import {
    FileText,
    Code2,
    Globe,
    PlusCircle,
    MinusCircle,
    Upload,
    Sparkles,
    ShieldCheck,
    Settings2,
} from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { CodeEditor } from '@/components/ui/CodeEditor'
import { Tabs } from '@/components/ui/Tabs'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { FormField, FormSection } from '@/components/ui/form-inputs'
import {
    RHFTextInput,
    RHFDropdown,
    RHFToggle,
    RHFSelect,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import {
    useApiList,
    useApiConfigMasters,
    MASTER_TYPES,
} from '../../../hooks/APIconfig/useApiConfig'
import { useLobSubLobFieldMasters } from '../../../hooks/ProductSetup/useLobSubLobFieldMasters'
import { useAuthStore } from '@/store/authStore'
import type { AddApiFormData } from '../schemas/addApi.schema'
import type {
    GeneralDetailsStepProps,
    ApiConfigMasterValidOption,
    AddCodeFormData,
} from '../../../types/apiConfig/apiConfig.types'
import { AddNewEnvironmentPanel } from './AddNewEnvironmentPanel'

export function GeneralDetailsStep({
    endpointFields,
    encryptionFields,
    onAddEndpoint,
    onRemoveEndpoint,
    onAddEncryptionRow,
    onRemoveEncryptionRow,
}: GeneralDetailsStepProps) {
    const { t } = useTranslation()
    const { setValue, control } = useFormContext<AddApiFormData>()
    const selectedConfig = useAuthStore((s) => s.selectedConfig)

    const [
        apiSource,
        addAdditionalProperties,
        addEncryptionDetails,
        apiLevel,
        selectedLob,
        selectedSublob,
        selectedTransactionCode,
    ] = useWatch({
        control,
        name: [
            'apiSource',
            'addAdditionalProperties',
            'addEncryptionDetails',
            'apiLevel',
            'lob',
            'sublob',
            'transactionCode',
        ],
    })

    const isUIConfig = apiSource === 'UICONFIG'
    const [isAddCodeOpen, setIsAddCodeOpen] = useState(false)
    const [isManageEnvOpen, setIsManageEnvOpen] = useState(false)
    const [customCodes, setCustomCodes] = useState<
        { value: string; label: string }[]
    >([])

    // API Level cascading fields

    // API Level cascading visibility flags
    const API_LEVEL_HIERARCHY: string[] = [
        'lob',
        'sublob',
        'transaction',
        'productid',
    ]
    const levelIndex = API_LEVEL_HIERARCHY.indexOf(apiLevel)
    const showLob = levelIndex >= 0
    const showSublob = levelIndex >= 1
    const showTransaction = levelIndex >= 2
    const showProduct = levelIndex >= 3

    // Fetch LOB & SubLOB options using existing hook
    const { lobOptions: rawLobOptions, sublobOptions: rawSublobOptions } =
        useLobSubLobFieldMasters({
            selectedConfig: selectedConfig,
            selectedLob: selectedLob === 'All' ? null : selectedLob || null,
        })

    const lobOptions = useMemo(
        () => [{ value: 'All', label: 'All' }, ...rawLobOptions],
        [rawLobOptions]
    )
    const sublobOptions = useMemo(
        () => [{ value: 'All', label: 'All' }, ...rawSublobOptions],
        [rawSublobOptions]
    )

    // Clear child values when parent changes (cascading reset)
    const prevValuesRef = useRef({
        apiLevel,
        lob: selectedLob,
        sublob: selectedSublob,
        transaction: selectedTransactionCode,
    })

    useEffect(() => {
        const prev = prevValuesRef.current
        const cascadeFields = [
            'lob',
            'sublob',
            'transactionCode',
            'productId',
        ] as const

        // Determine which level changed (higher level clears all below)
        let clearFromIndex = -1
        if (prev.apiLevel !== apiLevel) clearFromIndex = 0
        else if (prev.lob !== selectedLob) clearFromIndex = 1
        else if (prev.sublob !== selectedSublob) clearFromIndex = 2
        else if (prev.transaction !== selectedTransactionCode)
            clearFromIndex = 3

        if (clearFromIndex >= 0) {
            for (let i = clearFromIndex; i < cascadeFields.length; i++) {
                setValue(cascadeFields[i], 'All')
            }
        }

        prevValuesRef.current = {
            apiLevel,
            lob: selectedLob,
            sublob: selectedSublob,
            transaction: selectedTransactionCode,
        }
    }, [
        apiLevel,
        selectedLob,
        selectedSublob,
        selectedTransactionCode,
        setValue,
    ])

    // Fetch API list for Code dropdown
    const apiParams = {
        productid: selectedConfig?.productid || null,
        lob: selectedConfig?.lob || null,
        sublob: selectedConfig?.sublob || null,
        transactioncode: selectedConfig?.transactioncode || null,
        effectivedate: null,
        versionid: Number(selectedConfig?.versionid || 1),
        companycode: selectedConfig?.companycode || '',
        filterparam: { noofrecord: -1 },
    }

    const { data: apiListData } = useApiList(apiParams, null)
    const { data: moduleOptionsData } = useApiConfigMasters(MASTER_TYPES.MODL)
    const { data: moduleFormCodeData } = useApiConfigMasters(
        MASTER_TYPES.MODULEFORMMASTER
    )
    const { data: apiLevelData } = useApiConfigMasters(MASTER_TYPES.APILEVEL)
    const { data: apiCategoryData } = useApiConfigMasters(
        MASTER_TYPES.APICATEGORYMASTER
    )
    const { data: serviceMasterData } = useApiConfigMasters(
        MASTER_TYPES.SERVICEMASTER
    )
    const { data: encryptionMasterData } = useApiConfigMasters(
        MASTER_TYPES.ENCRYPTIONMASTER
    )
    const { data: methodNameData } = useApiConfigMasters(MASTER_TYPES.ENVMN)
    const { data: environmentData } = useApiConfigMasters(
        MASTER_TYPES.ENVIRONMENT
    )
    const { data: apiLogData } = useApiConfigMasters(MASTER_TYPES.APILOG)
    const { data: transactionMasterData } = useApiConfigMasters(
        MASTER_TYPES.TRANSACTIONMASTER
    )
    const { data: productMasterData } = useApiConfigMasters(
        MASTER_TYPES.PRODUCTMASTER
    )

    // Watch module value for dependency
    const selectedModule = useWatch({ control, name: 'module' })

    // Transform API list data for Code dropdown (merge with custom codes)
    const codeOptions = useMemo(() => {
        const apiOptions = apiListData
            ? apiListData
                  .filter((api) => api.apicode)
                  .map((api) => ({
                      value: api.apicode || '',
                      label: api.apiname || api.apicode || '',
                  }))
            : []
        return [...customCodes, ...apiOptions]
    }, [apiListData, customCodes])

    // Transform API list data for Dependent API dropdown (apicode + apiname)
    const dependentApiOptions = useMemo(() => {
        if (!apiListData) return []
        return apiListData
            .filter((api) => api.apicode && api.apiname)
            .map((api) => ({
                value: api.apicode || '',
                label: api.apiname || '',
            }))
    }, [apiListData])

    // Transform module options for Module dropdown
    const moduleOptions = useMemo(() => {
        if (!moduleOptionsData || moduleOptionsData.length === 0) return []
        // Get validoptions array from the first (and only) response item
        const validOptions = moduleOptionsData[0]?.validoptions || []
        // Add "ALL" option at the beginning and sort the rest
        const allOption = { value: 'ALL', label: 'All' }
        const otherOptions = validOptions
            .filter((option) => option.code !== 'ALL')
            .map((option) => ({
                value: option.code, // Use code as value for backend
                label: option.display, // Use display as UI label
            }))

        return [allOption, ...otherOptions]
    }, [moduleOptionsData])

    // Transform module form code options for Module Form Code dropdown
    const moduleFormCodeOptions = useMemo(() => {
        if (!moduleFormCodeData || moduleFormCodeData.length === 0) return []
        // Get validoptions array from the first (and only) response item
        const validOptions = moduleFormCodeData[0]?.validoptions || []

        // Filter based on selected module
        let filteredOptions = validOptions
        if (selectedModule && selectedModule !== 'ALL') {
            filteredOptions = validOptions.filter(
                (option: ApiConfigMasterValidOption) =>
                    String(option.module) === selectedModule
            )
        }

        // Add "ALL" option at the beginning and sort the rest
        const allOption = { value: 'ALL', label: 'All' }

        // Transform other options to dropdown format
        const otherOptions = filteredOptions.map(
            (option: ApiConfigMasterValidOption) => ({
                value: String(option.moduleformcode || ''),
                label: String(option.moduleformname || ''),
            })
        )

        return [allOption, ...otherOptions]
    }, [moduleFormCodeData, selectedModule])

    // Transform API level options for API Level dropdown
    const apiLevelOptions = useMemo(() => {
        if (!apiLevelData || apiLevelData.length === 0) return []
        // Get validoptions array from the first (and only) response item
        const validOptions = apiLevelData[0]?.validoptions || []

        // Transform to dropdown format
        return validOptions.map((option: ApiConfigMasterValidOption) => ({
            value: option.code,
            label: option.display,
        }))
    }, [apiLevelData])

    // Transform API category options for API Category dropdown
    const apiCategoryOptions = useMemo(() => {
        if (!apiCategoryData || apiCategoryData.length === 0) return []
        const validOptions = apiCategoryData[0]?.validoptions || []
        return validOptions.map((option: ApiConfigMasterValidOption) => ({
            value: String(option.keywordvalue || option.code || ''),
            label: String(option.keyworddisplay || option.display || ''),
        }))
    }, [apiCategoryData])

    // Transform service master options for Endpoint Type dropdown
    const serviceTypeOptions = useMemo(() => {
        if (!serviceMasterData || serviceMasterData.length === 0) return []
        const validOptions = serviceMasterData[0]?.validoptions || []
        return validOptions.map((option: ApiConfigMasterValidOption) => ({
            value: String(option['servicename'] ?? ''),
            label: String(option['servicename'] ?? ''),
        }))
    }, [serviceMasterData])

    // Transform method name options for Method Name dropdown
    const methodNameOptions = useMemo(() => {
        if (!methodNameData || methodNameData.length === 0) return []
        const validOptions = methodNameData[0]?.validoptions || []
        return validOptions.map((option: ApiConfigMasterValidOption) => ({
            value: option.code,
            label: option.display,
        }))
    }, [methodNameData])

    // Transform encryption master options for Encryption Code dropdown
    const encryptionCodeOptions = useMemo(() => {
        if (!encryptionMasterData || encryptionMasterData.length === 0)
            return []
        const validOptions = encryptionMasterData[0]?.validoptions || []
        return validOptions.map((option: ApiConfigMasterValidOption) => ({
            value: String(option['encrcode'] ?? option.code ?? ''),
            label: String(option['encrcode'] ?? option.display ?? ''),
        }))
    }, [encryptionMasterData])

    // Transform environment options for Choose Environment dropdown
    const environmentOptions = useMemo(() => {
        const allOption = { value: 'All', label: 'All' }
        if (!environmentData || environmentData.length === 0) return [allOption]
        const validOptions = environmentData[0]?.validoptions || []
        const apiOptions = validOptions.map(
            (option: ApiConfigMasterValidOption) => ({
                value: String(option.keywordvalue || option.code || ''),
                label: String(option.keyworddisplay || option.display || ''),
            })
        )
        return [allOption, ...apiOptions]
    }, [environmentData])

    // "All or specific" toggle: selecting "All" clears others, selecting others clears "All"
    // Track previous values per field so "All" toggle works correctly
    // (onAfterChange fires after field.onChange already updated form state)
    const envPrevRef = useRef<Record<string, string[]>>({})

    const handleExclusiveSelect = useCallback(
        (
            fieldName: string,
            values: string | string[],
            exclusiveValue = 'All'
        ) => {
            const selected = Array.isArray(values) ? values : [values]
            const prev = envPrevRef.current[fieldName] || [exclusiveValue]
            const hadExclusive = prev.includes(exclusiveValue)
            const hasExclusive = selected.includes(exclusiveValue)

            let next: string[]
            if (hasExclusive && !hadExclusive) {
                next = [exclusiveValue]
            } else if (hadExclusive && selected.length > 1) {
                next = selected.filter((v) => v !== exclusiveValue)
            } else if (selected.length === 0) {
                next = []
            } else {
                next = selected
            }

            envPrevRef.current[fieldName] = next
            setValue(
                fieldName as unknown as Parameters<typeof setValue>[0],
                next as never
            )
        },
        [setValue]
    )

    const handleEnvironmentChange = useCallback(
        (fieldName: string, values: string | string[]) =>
            handleExclusiveSelect(fieldName, values, 'All'),
        [handleExclusiveSelect]
    )

    const handleApiLogChange = useCallback(
        (values: string | string[]) =>
            handleExclusiveSelect('apiLog', values, 'NONE'),
        [handleExclusiveSelect]
    )

    // Transform API log options for API Log dropdown
    const apiLogOptions = useMemo(() => {
        if (!apiLogData || apiLogData.length === 0) return []
        const validOptions = apiLogData[0]?.validoptions || []
        return validOptions.map((option: ApiConfigMasterValidOption) => ({
            value: String(option.keywordvalue || option.code || ''),
            label: String(option.keyworddisplay || option.display || ''),
        }))
    }, [apiLogData])

    // Transform transaction master options for Transaction dropdown
    const transactionOptions = useMemo(() => {
        const allOption = { value: 'All', label: 'All' }
        if (!transactionMasterData || transactionMasterData.length === 0)
            return [allOption]
        const validOptions = transactionMasterData[0]?.validoptions || []
        const apiOptions = validOptions.map(
            (option: ApiConfigMasterValidOption) => ({
                value: String(option['transactioncode'] || option.code || ''),
                label: String(
                    option['transactionname'] || option.display || ''
                ),
            })
        )
        return [allOption, ...apiOptions]
    }, [transactionMasterData])

    // Transform product master options for Product ID dropdown (filtered by companycode)
    const productOptions = useMemo(() => {
        const allOption = { value: 'All', label: 'All' }
        if (!productMasterData || productMasterData.length === 0)
            return [allOption]
        const validOptions = productMasterData[0]?.validoptions || []
        const companycode = selectedConfig?.companycode
        const filtered = companycode
            ? validOptions.filter(
                  (option: ApiConfigMasterValidOption) =>
                      option['companycode'] === companycode
              )
            : validOptions
        const apiOptions = filtered.map(
            (option: ApiConfigMasterValidOption) => ({
                value: String(
                    option['productid'] ||
                        option.keywordvalue ||
                        option.code ||
                        ''
                ),
                label: String(
                    option['productname'] ||
                        option.keyworddisplay ||
                        option.display ||
                        ''
                ),
            })
        )
        return [allOption, ...apiOptions]
    }, [productMasterData, selectedConfig?.companycode])

    return (
        <div className="space-y-6">
            {/* ── 1. Basic Details ── */}
            <FormSection
                icon={<FileText className="w-4 h-4" />}
                title={t(
                    'config.apiConfig.addApi.basicDetails',
                    'Basic Details'
                )}
                theme="blue"
            >
                <div className="space-y-4">
                    <FormField
                        label={t(
                            'config.apiConfig.addApi.apiSource',
                            'API Source'
                        )}
                        size="sm"
                    >
                        <Tabs
                            tabs={[
                                {
                                    id: 'UICONFIG',
                                    label: t(
                                        'config.apiConfig.purpose.uiConfig',
                                        'UI Config'
                                    ),
                                },
                                {
                                    id: 'EXTERNALSEND',
                                    label: t(
                                        'config.apiConfig.purpose.externalSend',
                                        'External Send'
                                    ),
                                },
                                {
                                    id: 'EXTERNALPULL',
                                    label: t(
                                        'config.apiConfig.purpose.externalPull',
                                        'External Pull'
                                    ),
                                },
                            ]}
                            activeTab={apiSource}
                            onChange={(val) => setValue('apiSource', val)}
                            variant="boxed"
                            size="sm"
                        />
                    </FormField>

                    <FormLayout columns={2} gap="md">
                        <div className="flex items-end gap-2">
                            <div className="flex-1">
                                <RHFSelect
                                    name="code"
                                    label={t(
                                        'config.apiConfig.addApi.code',
                                        'Code'
                                    )}
                                    options={codeOptions}
                                    placeholder={t(
                                        'config.apiConfig.addApi.selectCode',
                                        'Type or select code'
                                    )}
                                    size="sm"
                                    required
                                    searchable
                                    allowFreeText
                                    labelClassName="text-xs font-semibold"
                                />
                            </div>
                            <IconButton
                                icon={<PlusCircle className="w-5 h-5" />}
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsAddCodeOpen(true)}
                                aria-label={t(
                                    'config.apiConfig.addApi.addCode',
                                    'Add Code'
                                )}
                                className="mb-1 text-primary-600 dark:text-primary-400"
                            />
                        </div>
                        <RHFDropdown
                            name="apiCategory"
                            label={t(
                                'config.apiConfig.addApi.apiCategory',
                                'API Category'
                            )}
                            options={apiCategoryOptions}
                            placeholder={t(
                                'config.apiConfig.addApi.selectCategory',
                                'Select Category'
                            )}
                            size="sm"
                            required
                        />
                    </FormLayout>

                    <FormLayout columns={2} gap="md">
                        <RHFTextInput
                            name="apiName"
                            label={t(
                                'config.apiConfig.addApi.apiName',
                                'API Name'
                            )}
                            placeholder={t(
                                'config.apiConfig.addApi.enterApiName',
                                'Enter API Name'
                            )}
                            size="sm"
                        />
                        {isUIConfig ? (
                            <RHFDropdown
                                name="module"
                                label={t(
                                    'config.apiConfig.addApi.module',
                                    'Module'
                                )}
                                options={moduleOptions}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectModule',
                                    'Select Module'
                                )}
                                size="sm"
                            />
                        ) : (
                            <RHFDropdown
                                name="apiLevel"
                                label={t(
                                    'config.apiConfig.addApi.apiLevel',
                                    'API Level'
                                )}
                                options={apiLevelOptions}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectLevel',
                                    'Select Level'
                                )}
                                size="sm"
                                required
                            />
                        )}
                    </FormLayout>

                    {/* Module Form Code & API Level — only for UI Config */}
                    {isUIConfig ? (
                        <FormLayout columns={2} gap="md">
                            <RHFSelect
                                name="moduleFormCode"
                                label={t(
                                    'config.apiConfig.addApi.moduleFormCode',
                                    'Module Form Code'
                                )}
                                options={moduleFormCodeOptions}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectModuleFormCode',
                                    'Select Module Form Code'
                                )}
                                size="sm"
                                multiSelect={true}
                                searchable={true}
                                searchPlaceholder="Search module form codes..."
                                labelClassName="text-xs font-semibold"
                            />
                            <RHFDropdown
                                name="apiLevel"
                                label={t(
                                    'config.apiConfig.addApi.apiLevel',
                                    'API Level'
                                )}
                                options={apiLevelOptions}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectLevel',
                                    'Select Level'
                                )}
                                size="sm"
                                required
                            />
                        </FormLayout>
                    ) : null}

                    {/* API Level Cascading Dropdowns + Company Code */}
                    <FormLayout columns={2} gap="md">
                        {showLob ? (
                            <RHFDropdown
                                name="lob"
                                label={t('config.apiConfig.addApi.lob', 'LOB')}
                                options={lobOptions}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectLob',
                                    'Select LOB'
                                )}
                                size="sm"
                                required
                            />
                        ) : null}
                        {showSublob ? (
                            <RHFDropdown
                                name="sublob"
                                label={t(
                                    'config.apiConfig.addApi.sublob',
                                    'Sub LOB'
                                )}
                                options={sublobOptions}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectSublob',
                                    'Select Sub LOB'
                                )}
                                size="sm"
                                required
                            />
                        ) : null}
                        {showTransaction ? (
                            <RHFSelect
                                name="transactionCode"
                                label={t(
                                    'config.apiConfig.addApi.transaction',
                                    'Transaction'
                                )}
                                options={transactionOptions}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectTransaction',
                                    'Select Transaction'
                                )}
                                size="sm"
                                required
                                searchable
                            />
                        ) : null}
                        {showProduct ? (
                            <RHFSelect
                                name="productId"
                                label={t(
                                    'config.apiConfig.addApi.productId',
                                    'Product ID'
                                )}
                                options={productOptions}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectProduct',
                                    'Select Product'
                                )}
                                size="sm"
                                required
                                searchable
                            />
                        ) : null}
                        <RHFDropdown
                            name="companyCode"
                            label={t(
                                'config.apiConfig.addApi.companyCode',
                                'Company Code'
                            )}
                            options={[
                                ...(selectedConfig?.companycode
                                    ? [
                                          {
                                              value: selectedConfig.companycode,
                                              label: selectedConfig.companycode,
                                          },
                                      ]
                                    : []),
                                { value: 'DEFAULT', label: 'DEFAULT' },
                            ]}
                            placeholder={t(
                                'config.apiConfig.addApi.selectCompanyCode',
                                'Select Company Code'
                            )}
                            size="sm"
                        />
                    </FormLayout>
                </div>
            </FormSection>

            {/* ── 2. API Request & Response ── */}
            <FormSection
                icon={<Code2 className="w-4 h-4" />}
                title={t(
                    'config.apiConfig.addApi.apiRequestResponse',
                    'API Request & Response'
                )}
                theme="emerald"
            >
                <FormLayout columns={2} gap="md">
                    <ApiCodeInput
                        fieldName="requestFormat"
                        bodyFieldName="requestBody"
                        label={t(
                            'config.apiConfig.addApi.apiRequest',
                            'API Request'
                        )}
                        t={t}
                    />
                    <ApiCodeInput
                        fieldName="responseFormat"
                        bodyFieldName="responseBody"
                        label={t(
                            'config.apiConfig.addApi.apiResponse',
                            'API Response'
                        )}
                        t={t}
                    />
                </FormLayout>
            </FormSection>

            {/* ── 3. Environment Endpoints ── */}
            <FormSection
                icon={<Globe className="w-4 h-4" />}
                title={t(
                    'config.apiConfig.addApi.environmentEndpoints',
                    'Environment Endpoints'
                )}
                theme="amber"
            >
                <div className="space-y-3">
                    {endpointFields.fields.map((field, index) => (
                        <div key={field.id} className="flex items-end gap-2">
                            <FormLayout columns={4} gap="sm" className="flex-1">
                                <RHFSelect
                                    name={`endpoints.${index}.environment`}
                                    options={environmentOptions}
                                    placeholder={t(
                                        'config.apiConfig.addApi.chooseEnv',
                                        'Choose Environment'
                                    )}
                                    size="sm"
                                    multiSelect
                                    onAfterChange={(val) =>
                                        handleEnvironmentChange(
                                            `endpoints.${index}.environment`,
                                            val as string[]
                                        )
                                    }
                                />
                                <RHFDropdown
                                    name={`endpoints.${index}.methodName`}
                                    options={methodNameOptions}
                                    placeholder={t(
                                        'config.apiConfig.addApi.methodName',
                                        'Method Name'
                                    )}
                                    size="sm"
                                />
                                <div className="flex items-center gap-1">
                                    <div className="flex-1">
                                        <RHFSelect
                                            name={`endpoints.${index}.type`}
                                            options={serviceTypeOptions}
                                            size="sm"
                                            searchable
                                            labelClassName="text-xs font-semibold"
                                        />
                                    </div>
                                    <IconButton
                                        icon={
                                            <PlusCircle className="w-4 h-4" />
                                        }
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setIsManageEnvOpen(true)}
                                        aria-label={t(
                                            'config.apiConfig.addApi.manageEnvironments',
                                            'Manage Environments'
                                        )}
                                        className="text-primary-600 dark:text-primary-400"
                                    />
                                </div>
                                <RHFTextInput
                                    name={`endpoints.${index}.url`}
                                    placeholder={t(
                                        'config.apiConfig.addApi.enterEndpoint',
                                        'Enter endpoint'
                                    )}
                                    size="sm"
                                />
                            </FormLayout>
                            <div className="flex items-center gap-1 mb-1">
                                <IconButton
                                    icon={<PlusCircle className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    onClick={onAddEndpoint}
                                    aria-label={t(
                                        'config.apiConfig.addApi.addEndpoint',
                                        'Add Endpoint'
                                    )}
                                    className="text-primary-600 dark:text-primary-400"
                                />
                                <IconButton
                                    icon={<MinusCircle className="w-4 h-4" />}
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onRemoveEndpoint(index)}
                                    disabled={endpointFields.fields.length <= 1}
                                    aria-label={t(
                                        'config.apiConfig.addApi.removeEndpoint',
                                        'Remove Endpoint'
                                    )}
                                    className="text-slate-400 hover:text-red-500"
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </FormSection>

            {/* ── 4. API Log & Dependencies ── */}
            <FormSection
                icon={<Settings2 className="w-4 h-4" />}
                title={t(
                    'config.apiConfig.addApi.apiLogAndDependencies',
                    'API Log & Dependencies'
                )}
                theme="primary"
            >
                <FormLayout columns={3} gap="md">
                    <RHFTextInput
                        name="logFilterQuery"
                        label={t(
                            'config.apiConfig.addApi.logFilterQuery',
                            'API Log Filter Data Query'
                        )}
                        placeholder={t(
                            'config.apiConfig.addApi.enterLogFilter',
                            'Enter API Log Filter Data Query'
                        )}
                        size="sm"
                    />

                    <RHFSelect
                        name="dependentApi"
                        label={t(
                            'config.apiConfig.addApi.dependentApi',
                            'Dependent API'
                        )}
                        options={dependentApiOptions}
                        placeholder={t(
                            'config.apiConfig.addApi.selectDependentApi',
                            'Select Dependent API'
                        )}
                        size="sm"
                        searchable
                        multiSelect
                        labelClassName="text-xs font-semibold"
                    />

                    <RHFSelect
                        name="apiLog"
                        label={t('config.apiConfig.addApi.apiLog', 'API Log')}
                        labelClassName="text-xs font-semibold"
                        options={apiLogOptions}
                        size="sm"
                        multiSelect
                        onAfterChange={(val) =>
                            handleApiLogChange(val as string[])
                        }
                    />
                </FormLayout>
            </FormSection>

            {/* Toggle: Additional Properties */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <RHFToggle
                    name="addAdditionalProperties"
                    label={t(
                        'config.apiConfig.addApi.addAdditionalProperties',
                        'Do you want to Add Additional Properties?'
                    )}
                    size="sm"
                />
            </div>

            {/* ── 5. Additional Properties (conditional) ── */}
            {addAdditionalProperties ? (
                <FormSection
                    icon={<Sparkles className="w-4 h-4" />}
                    title={t(
                        'config.apiConfig.addApi.additionalProperties',
                        'Additional Properties'
                    )}
                    theme="violet"
                >
                    <div className="space-y-4">
                        <FormLayout columns={4} gap="md">
                            <RHFTextInput
                                name="defaultKeywords"
                                label={t(
                                    'config.apiConfig.addApi.defaultKeywords',
                                    'Add Default Key Words'
                                )}
                                placeholder={t(
                                    'config.apiConfig.addApi.enterKeywords',
                                    'Enter Keywords'
                                )}
                                size="sm"
                            />
                            <RHFSelect
                                name="returnSampleResponse"
                                label={t(
                                    'config.apiConfig.addApi.returnSampleResponse',
                                    'Return Sample Response ?'
                                )}
                                options={environmentOptions}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectReturnSample',
                                    'Select Return Sample Response'
                                )}
                                size="sm"
                                multiSelect
                                labelClassName="text-xs font-semibold"
                                onAfterChange={(val) =>
                                    handleEnvironmentChange(
                                        'returnSampleResponse',
                                        val as string[]
                                    )
                                }
                            />
                            <RHFDropdown
                                name="persistLogs"
                                label={t(
                                    'config.apiConfig.addApi.persistLogs',
                                    'Persist Logs ?'
                                )}
                                options={[
                                    { value: 'true', label: 'True' },
                                    { value: 'false', label: 'False' },
                                ]}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectPersistLogs',
                                    'Select Persist Logs'
                                )}
                                size="sm"
                            />
                            <RHFTextInput
                                name="expireDays"
                                label={t(
                                    'config.apiConfig.addApi.expireDays',
                                    'Expire Days'
                                )}
                                placeholder={t(
                                    'config.apiConfig.addApi.enterExpireDays',
                                    'Enter Expire Days'
                                )}
                                size="sm"
                            />
                        </FormLayout>
                        <FormLayout columns={4} gap="md">
                            <RHFDropdown
                                name="reuseApi"
                                label={t(
                                    'config.apiConfig.addApi.reuseApi',
                                    'Reuse Api ?'
                                )}
                                options={[
                                    { value: 'true', label: 'True' },
                                    { value: 'false', label: 'False' },
                                ]}
                                placeholder={t(
                                    'config.apiConfig.addApi.selectReuseApi',
                                    'Select Reuse Api'
                                )}
                                size="sm"
                            />
                            <RHFTextInput
                                name="reuseApiExpiryTime"
                                label={t(
                                    'config.apiConfig.addApi.reuseApiExpiryTime',
                                    'Reuse Api Expiry Time (ms)'
                                )}
                                placeholder={t(
                                    'config.apiConfig.addApi.enterReuseApiExpiryTime',
                                    'Enter Expiry Time'
                                )}
                                size="sm"
                            />
                        </FormLayout>
                    </div>
                </FormSection>
            ) : null}

            {/* Toggle: Encryption Details */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <RHFToggle
                    name="addEncryptionDetails"
                    label={t(
                        'config.apiConfig.addApi.addEncryptionDetails',
                        'Do you want to Add Encryption Details?'
                    )}
                    size="sm"
                />
            </div>

            {/* ── 6. Encryption Details (conditional) ── */}
            {addEncryptionDetails ? (
                <FormSection
                    icon={<ShieldCheck className="w-4 h-4" />}
                    title={t(
                        'config.apiConfig.addApi.encryptionDetails',
                        'Encryption Details'
                    )}
                    theme="rose"
                >
                    <div className="space-y-4">
                        {encryptionFields.fields.map((field, index) => (
                            <div
                                key={field.id}
                                className={`flex items-end gap-2 ${index > 0 ? 'pt-4 border-t border-dashed border-slate-200 dark:border-slate-700' : ''}`}
                            >
                                <div className="flex-1 space-y-3">
                                    <FormLayout columns={4} gap="sm">
                                        <RHFSelect
                                            name={`encryptionRows.${index}.environment`}
                                            label={t(
                                                'config.apiConfig.addApi.chooseEnv',
                                                'Choose Environment'
                                            )}
                                            options={environmentOptions}
                                            placeholder={t(
                                                'config.apiConfig.addApi.chooseEnv',
                                                'Choose Environment'
                                            )}
                                            size="sm"
                                            required
                                            multiSelect
                                            labelClassName="text-xs font-semibold"
                                            onAfterChange={(val) =>
                                                handleEnvironmentChange(
                                                    `encryptionRows.${index}.environment`,
                                                    val as string[]
                                                )
                                            }
                                        />
                                        <RHFSelect
                                            name={`encryptionRows.${index}.requestEncryptionCode`}
                                            label={t(
                                                'config.apiConfig.addApi.requestEncryptionCode',
                                                'Request Encryption Code'
                                            )}
                                            options={encryptionCodeOptions}
                                            placeholder={t(
                                                'config.apiConfig.addApi.requestEncryptionCode',
                                                'Request Encryption Code'
                                            )}
                                            size="sm"
                                            required
                                            searchable
                                            multiSelect
                                            labelClassName="text-xs font-semibold"
                                        />
                                        <RHFTextInput
                                            name={`encryptionRows.${index}.requestEncryptionProp`}
                                            label={t(
                                                'config.apiConfig.addApi.requestEncryptionProp',
                                                'Request Encryption Prop'
                                            )}
                                            placeholder={t(
                                                'config.apiConfig.addApi.requestEncryptionProp',
                                                'Request Encryption Prop'
                                            )}
                                            size="sm"
                                        />
                                        <RHFDropdown
                                            name={`encryptionRows.${index}.requestEncryptionFlag`}
                                            label={t(
                                                'config.apiConfig.addApi.requestEncryptionFlag',
                                                'Request Encryption Flag'
                                            )}
                                            options={[
                                                {
                                                    value: 'true',
                                                    label: 'True',
                                                },
                                                {
                                                    value: 'false',
                                                    label: 'False',
                                                },
                                            ]}
                                            placeholder={t(
                                                'config.apiConfig.addApi.requestEncryptionFlag',
                                                'Request Encryption Flag'
                                            )}
                                            size="sm"
                                        />
                                    </FormLayout>
                                    <FormLayout columns={4} gap="sm">
                                        <RHFSelect
                                            name={`encryptionRows.${index}.apiLog`}
                                            label={t(
                                                'config.apiConfig.addApi.apiLog',
                                                'Api Log'
                                            )}
                                            options={apiLogOptions}
                                            placeholder={t(
                                                'config.apiConfig.addApi.apiLog',
                                                'Api Log'
                                            )}
                                            size="sm"
                                            labelClassName="text-xs font-semibold"
                                            multiSelect
                                        />
                                        <RHFSelect
                                            name={`encryptionRows.${index}.apiResponseEncryptionCode`}
                                            label={t(
                                                'config.apiConfig.addApi.apiResponseEncryptionCode',
                                                'Api Response Encryption Code'
                                            )}
                                            options={encryptionCodeOptions}
                                            placeholder={t(
                                                'config.apiConfig.addApi.apiResponseEncryptionCode',
                                                'Api Response Encryption Code'
                                            )}
                                            size="sm"
                                            searchable
                                            multiSelect
                                            labelClassName="text-xs font-semibold"
                                        />
                                        <RHFTextInput
                                            name={`encryptionRows.${index}.apiResponseEncryptionProp`}
                                            label={t(
                                                'config.apiConfig.addApi.apiResponseEncryptionProp',
                                                'Api Response Encryption Prop'
                                            )}
                                            placeholder={t(
                                                'config.apiConfig.addApi.apiResponseEncryptionProp',
                                                'Api Response Encryption Prop'
                                            )}
                                            size="sm"
                                        />
                                        <RHFDropdown
                                            name={`encryptionRows.${index}.responseEncryptionFlag`}
                                            label={t(
                                                'config.apiConfig.addApi.responseEncryptionFlag',
                                                'Response Encryption Flag'
                                            )}
                                            options={[
                                                {
                                                    value: 'True',
                                                    label: 'True',
                                                },
                                                {
                                                    value: 'False',
                                                    label: 'False',
                                                },
                                            ]}
                                            placeholder={t(
                                                'config.apiConfig.addApi.responseEncryptionFlag',
                                                'Response Encryption Flag'
                                            )}
                                            size="sm"
                                        />
                                    </FormLayout>
                                </div>
                                <div className="flex items-center gap-1 mb-1">
                                    <IconButton
                                        icon={
                                            <PlusCircle className="w-4 h-4" />
                                        }
                                        variant="ghost"
                                        size="sm"
                                        onClick={onAddEncryptionRow}
                                        aria-label={t(
                                            'config.apiConfig.addApi.addEncryptionRow',
                                            'Add Encryption Row'
                                        )}
                                        className="text-primary-600 dark:text-primary-400"
                                    />
                                    <IconButton
                                        icon={
                                            <MinusCircle className="w-4 h-4" />
                                        }
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            onRemoveEncryptionRow(index)
                                        }
                                        disabled={
                                            encryptionFields.fields.length <= 1
                                        }
                                        aria-label={t(
                                            'config.apiConfig.addApi.removeEncryptionRow',
                                            'Remove Encryption Row'
                                        )}
                                        className="text-slate-400 hover:text-red-500"
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </FormSection>
            ) : null}

            {/* Add Code Modal */}
            <AddCodeModal
                isOpen={isAddCodeOpen}
                onClose={() => setIsAddCodeOpen(false)}
                onSave={(data) => {
                    setCustomCodes((prev) => [
                        ...prev.filter((c) => c.value !== data.apiCode),
                        { value: data.apiCode, label: data.apiCode },
                    ])
                    setValue('code', data.apiCode)
                    setValue('apiName', data.apiName)
                    setValue('apiCategory', data.apiCategory)
                    setIsAddCodeOpen(false)
                }}
                t={t}
                categoryOptions={apiCategoryOptions}
            />

            {/* Add New Environment Side Panel */}
            <AddNewEnvironmentPanel
                isOpen={isManageEnvOpen}
                onClose={() => setIsManageEnvOpen(false)}
            />
        </div>
    )
}

// ============================================================================
// AddCodeModal — modal to add a new API code
// ============================================================================

function AddCodeModal({
    isOpen,
    onClose,
    onSave,
    t,
    categoryOptions,
}: {
    isOpen: boolean
    onClose: () => void
    onSave: (data: AddCodeFormData) => void
    t: (key: string, fallback: string) => string
    categoryOptions: { value: string; label: string }[]
}) {
    const form = useForm<AddCodeFormData>({
        defaultValues: { apiName: '', apiCode: '', apiCategory: '' },
    })

    useEffect(() => {
        if (isOpen) form.reset({ apiName: '', apiCode: '', apiCategory: '' })
    }, [isOpen, form])

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.apiConfig.addApi.addNewCode', 'Add New API Code')}
            size="md"
            footer={
                <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={onClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={form.handleSubmit(onSave)}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    <RHFTextInput
                        name="apiName"
                        label={t('config.apiConfig.addApi.apiName', 'API Name')}
                        placeholder={t(
                            'config.apiConfig.addApi.enterApiName',
                            'Enter API Name'
                        )}
                        size="sm"
                        required
                    />
                    <RHFTextInput
                        name="apiCode"
                        label={t('config.apiConfig.addApi.code', 'API Code')}
                        placeholder={t(
                            'config.apiConfig.addApi.enterCode',
                            'Enter API Code'
                        )}
                        size="sm"
                        required
                        transform={(v: string) => v.toUpperCase()}
                    />
                    <RHFDropdown
                        name="apiCategory"
                        label={t(
                            'config.apiConfig.addApi.apiCategory',
                            'API Category'
                        )}
                        options={categoryOptions}
                        placeholder={t(
                            'config.apiConfig.addApi.selectCategory',
                            'Select Category'
                        )}
                        size="sm"
                        required
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}

// ============================================================================
// ApiCodeInput — upload zone + paste code modal for request/response
// ============================================================================

function ApiCodeInput({
    fieldName,
    bodyFieldName,
    label,
    t,
}: {
    fieldName: 'requestFormat' | 'responseFormat'
    bodyFieldName: 'requestBody' | 'responseBody'
    label: string
    t: (key: string, fallback: string) => string
}) {
    const [isPasteOpen, setIsPasteOpen] = useState(false)
    const [pasteContent, setPasteContent] = useState('')
    const [fileName, setFileName] = useState('')
    const [isReUploading, setIsReUploading] = useState(false)
    const { setValue, control } = useFormContext<AddApiFormData>()
    const [format, rawCodeContent] = useWatch({
        control,
        name: [fieldName, bodyFieldName],
    })
    const codeContent = rawCodeContent || ''
    const setCodeContent = (val: string) =>
        setValue(bodyFieldName, val, { shouldDirty: true })
    const fileInputRef = useRef<HTMLInputElement>(null)

    const acceptMap: Record<string, string> = {
        json: '.json',
        xml: '.xml',
        text: '.txt',
    }

    const formatContent = (content: string, type: string): string => {
        if (type === 'json') {
            try {
                return JSON.stringify(JSON.parse(content), null, 2)
            } catch {
                return content
            }
        }
        if (type === 'xml') {
            try {
                // Simple XML indent: add newlines after closing tags
                return content
                    .replace(/>\s*</g, '>\n<')
                    .split('\n')
                    .reduce((acc: string[], line, _i, arr) => {
                        const indent = '  '.repeat(
                            arr
                                .slice(0, acc.length)
                                .filter(
                                    (l) =>
                                        l.match(/^<[^/!?]/) && !l.match(/\/>/)
                                ).length -
                                arr
                                    .slice(0, acc.length)
                                    .filter((l) => l.match(/^<\//)).length
                        )
                        acc.push(indent + line.trim())
                        return acc
                    }, [])
                    .join('\n')
            } catch {
                return content
            }
        }
        return content
    }

    const handleFileUpload = (file: File) => {
        const reader = new FileReader()
        reader.onload = (e) => {
            const content = e.target?.result as string
            setCodeContent(formatContent(content, format))
            setFileName(file.name)
            setIsReUploading(false)
        }
        reader.readAsText(file)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
        if (file) handleFileUpload(file)
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) handleFileUpload(file)
    }

    const handlePasteSubmit = () => {
        setCodeContent(pasteContent)
        setFileName('')
        setIsPasteOpen(false)
    }

    const handleOpenEditor = () => {
        setPasteContent(codeContent)
        setIsPasteOpen(true)
    }

    const handleReUpload = () => {
        setIsReUploading(true)
    }

    const handleCancelReUpload = () => {
        setIsReUploading(false)
    }

    const editorLanguage =
        format === 'xml' ? 'xml' : format === 'json' ? 'json' : undefined

    // Inline diagnostics — validates JSON/XML and shows errors at the exact line
    const jsonDiagnostics = useCallback(
        (view: import('@codemirror/view').EditorView) => {
            const content = view.state.doc.toString()
            if (!content.trim() || format === 'text') return []

            if (format === 'json') {
                try {
                    JSON.parse(content)
                    return []
                } catch (error) {
                    const msg = (error as Error).message
                    // Extract line number from "at position X" or "at line X"
                    const posMatch = msg.match(/position\s+(\d+)/)
                    const pos = posMatch
                        ? Math.min(Number(posMatch[1]), content.length)
                        : 0
                    return [
                        {
                            from: pos,
                            to: Math.min(pos + 1, content.length),
                            severity: 'error' as const,
                            message: msg,
                        },
                    ]
                }
            }

            if (format === 'xml') {
                const parser = new DOMParser()
                const doc = parser.parseFromString(content, 'text/xml')
                const errorNode = doc.querySelector('parsererror')
                if (errorNode) {
                    const msg = errorNode.textContent || 'Invalid XML'
                    return [
                        {
                            from: 0,
                            to: Math.min(1, content.length),
                            severity: 'error' as const,
                            message: msg,
                        },
                    ]
                }
            }

            return []
        },
        [format]
    )

    return (
        <div className="space-y-2">
            {/* Label + Type Selector */}
            <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {label}
                </span>
                <RHFDropdown
                    name={fieldName}
                    options={[
                        { value: 'json', label: 'JSON' },
                        { value: 'xml', label: 'XML' },
                        { value: 'text', label: 'Text' },
                    ]}
                    size="sm"
                    className="w-20"
                />
            </div>

            {/* Hidden file input — always in DOM so ref works for re-upload */}
            <input
                ref={fileInputRef}
                type="file"
                accept={acceptMap[format] || '.json'}
                onChange={handleFileChange}
                className="hidden"
            />

            {/* Content Area */}
            {codeContent && !isReUploading ? (
                <div className="flex items-center justify-between px-4 py-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary-100 dark:bg-primary-900/30">
                            <FileText className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                            {fileName ||
                                (bodyFieldName === 'requestBody'
                                    ? t(
                                          'config.apiConfig.addApi.requestFile',
                                          'Request File'
                                      )
                                    : t(
                                          'config.apiConfig.addApi.responseFile',
                                          'Response File'
                                      ))}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleReUpload}
                        >
                            {t('config.apiConfig.addApi.reUpload', 'Re-upload')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleOpenEditor}
                        >
                            {t('common.preview', 'Preview')}
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="space-y-2">
                    <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3 cursor-pointer hover:border-primary-300 dark:hover:border-primary-500 transition-colors flex items-center justify-between gap-4"
                    >
                        <div className="flex items-center gap-3">
                            <Upload className="w-5 h-5 text-slate-400" />
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    <span className="text-primary-600 dark:text-primary-400 font-medium">
                                        {t(
                                            'config.apiConfig.addApi.clickToUpload',
                                            'Click to upload'
                                        )}
                                    </span>{' '}
                                    {t(
                                        'config.apiConfig.addApi.orDragDrop',
                                        'or drag and drop'
                                    )}
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    {format.toUpperCase()}{' '}
                                    {t(
                                        'config.apiConfig.addApi.fileRequired',
                                        'file required'
                                    )}
                                </p>
                            </div>
                        </div>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                handleOpenEditor()
                            }}
                        >
                            {t('config.apiConfig.addApi.paste', 'Paste')}
                        </Button>
                    </div>
                    {isReUploading && (
                        <div className="flex justify-end">
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleCancelReUpload}
                                className="bg-orange-500 hover:bg-orange-600 border-orange-500 hover:border-orange-600"
                            >
                                {t(
                                    'config.apiConfig.addApi.cancelReUpload',
                                    'Cancel Re-upload'
                                )}
                            </Button>
                        </div>
                    )}
                </div>
            )}

            {/* Code SlidePanel (Edit / Preview) */}
            <SlidePanel
                isOpen={isPasteOpen}
                onClose={() => setIsPasteOpen(false)}
                title={label}
                size="wide"
                contentClassName="p-0 flex flex-col h-full"
            >
                {/* Toolbar */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                            {format}
                        </span>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                            {pasteContent.split('\n').length}{' '}
                            {t('config.apiConfig.addApi.lines', 'lines')}
                            {pasteContent.length > 0
                                ? ` · ${pasteContent.length} chars`
                                : ''}
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                if (format === 'json') {
                                    try {
                                        setPasteContent(
                                            JSON.stringify(
                                                JSON.parse(pasteContent),
                                                null,
                                                2
                                            )
                                        )
                                    } catch {
                                        /* ignore */
                                    }
                                }
                            }}
                            className="!px-2.5 !py-1 !text-[11px] !font-medium !text-slate-500 hover:!text-slate-800 hover:!bg-slate-200/60 dark:!text-slate-400 dark:hover:!text-white dark:hover:!bg-slate-700/50"
                        >
                            {t('config.apiConfig.addApi.format', 'Format')}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPasteContent('')}
                            className="!px-2.5 !py-1 !text-[11px] !font-medium !text-slate-500 hover:!text-red-600 hover:!bg-red-50 dark:!text-slate-400 dark:hover:!text-red-400 dark:hover:!bg-red-900/20"
                        >
                            {t('config.apiConfig.addApi.clear', 'Clear')}
                        </Button>
                    </div>
                </div>

                {/* Editor */}
                <div className="flex-1 overflow-hidden [&_.code-editor-root]:h-full [&_.code-editor-root>div]:!h-full [&_.code-editor-root>div]:!min-h-0 [&_.code-editor-root>div]:!max-h-none [&_.code-editor-root>div]:!rounded-none [&_.code-editor-root>div]:!border-0 [&_.code-editor-root>div]:!shadow-none">
                    <CodeEditor
                        value={pasteContent}
                        onChange={setPasteContent}
                        language={editorLanguage}
                        diagnostics={jsonDiagnostics}
                        className="h-full"
                    />
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-2 px-4 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsPasteOpen(false)}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handlePasteSubmit}
                    >
                        {t('common.apply', 'Apply')}
                    </Button>
                </div>
            </SlidePanel>
        </div>
    )
}
