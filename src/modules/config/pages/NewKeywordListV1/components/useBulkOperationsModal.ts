import { useQueryClient } from '@tanstack/react-query'
import { useState, useCallback } from 'react'

import { downloadBase64File } from '@/services/bulkUploadService'
import { getSelectedConfig } from '@/utils/apiClient'
import toast from '@/utils/toast'

import { useBulkUploadFlow } from '../../../hooks/useBulkUploadFlow'
import { keywordQueryKeys } from '../../../hooks/useKeywords'
import {
    downloadTemplate,
    validateConfigFile,
    uploadConfigFile,
} from '../../../services/dependencyService'
import { keywordService } from '../../../services/keywordService'
import type {
    IProductKeywordFilter,
    BulkOperationCategory,
    UseBulkUploadFlowReturn,
    CategoryConfig,
    UseBulkOperationsModalReturn,
} from '../../../types'

// ============================================================================
// Template Constants
// ============================================================================

const KEYWORD_UPLOAD_TYPE = 'productkeyword'
const KEYWORD_TEMPLATE_CODE = 'tm_productkeyword'

const LISTVALUE_UPLOAD_TYPE = 'productkeywordvalue'
const LISTVALUE_TEMPLATE_CODE = 'tm_productkeywordvalue'

const DEPENDENCY_UPLOAD_TYPE = 'keydependency'
const DEPENDENCY_TEMPLATE_CODE = 'tm_keydependency'

const DEPLISTVALUE_UPLOAD_TYPE = 'keyvaluedependency'
const DEPLISTVALUE_TEMPLATE_CODE = 'tm_keyvaluedependency'

const DATASOURCE_UPLOAD_TYPE = 'productkeyworddatasource'
const DATASOURCE_TEMPLATE_CODE = 'tm_productkeyworddatasource'

// ============================================================================
// Category Config
// ============================================================================

const CATEGORY_CONFIG: Record<BulkOperationCategory, CategoryConfig> = {
    keywords: {
        uploadtypecode: KEYWORD_UPLOAD_TYPE,
        uploadtemplatecode: KEYWORD_TEMPLATE_CODE,
        uploadtemplateid: 15,
        downloadFilePrefix: 'keywords',
        templateFilename: 'productkeyword_template.xlsx',
    },
    listValues: {
        uploadtypecode: LISTVALUE_UPLOAD_TYPE,
        uploadtemplatecode: LISTVALUE_TEMPLATE_CODE,
        uploadtemplateid: 24,
        downloadFilePrefix: 'keyword_values',
        templateFilename: 'productkeywordvalue_template.xlsx',
    },
    dependencies: {
        uploadtypecode: DEPENDENCY_UPLOAD_TYPE,
        uploadtemplatecode: DEPENDENCY_TEMPLATE_CODE,
        uploadtemplateid: 53,
        downloadFilePrefix: 'dependencies',
        templateFilename: 'keydependency_template.xlsx',
    },
    depListValues: {
        uploadtypecode: DEPLISTVALUE_UPLOAD_TYPE,
        uploadtemplatecode: DEPLISTVALUE_TEMPLATE_CODE,
        uploadtemplateid: 54,
        downloadFilePrefix: 'dependencylistvalue',
        templateFilename: 'keyvaluedependency_template.xlsx',
    },
    dataSource: {
        uploadtypecode: DATASOURCE_UPLOAD_TYPE,
        uploadtemplatecode: DATASOURCE_TEMPLATE_CODE,
        uploadtemplateid: 60,
        downloadFilePrefix: 'datasource',
        templateFilename: 'productkeyworddatasource_template.xlsx',
    },
}

// ============================================================================
// Category-specific extraparams builders
// ============================================================================

function buildExtraParams(
    category: BulkOperationCategory,
    apiFilter: IProductKeywordFilter,
    isLobFlow = false
): string {
    switch (category) {
        case 'keywords':
            if (isLobFlow) {
                return JSON.stringify({
                    transactioncode: apiFilter.transactioncode,
                    sublob: apiFilter.sublob || null,
                    lob: apiFilter.lob,
                    calcstep: apiFilter.calcstep,
                    companycode: apiFilter.companycode,
                })
            }
            return JSON.stringify({
                keywordgroupid: apiFilter.keywordgroupid || null,
                isoverride: null,
            })

        case 'listValues':
            return JSON.stringify({
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                transactioncode: apiFilter.transactioncode,
                sublob: apiFilter.sublob,
                lob: apiFilter.lob,
                calcstep: apiFilter.calcstep,
                companycode: apiFilter.companycode,
                isdependacy: apiFilter.isdependacy,
            })

        case 'dependencies':
            return JSON.stringify({
                keywordgroupid: apiFilter.keywordgroupid || null,
                isoverride: false,
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                transactioncode: apiFilter.transactioncode,
                sublob: apiFilter.sublob,
                lob: apiFilter.lob,
                calcstep: apiFilter.calcstep,
                companycode: apiFilter.companycode,
                riderid: apiFilter.riderid || null,
                versionid: apiFilter.versionid,
            })

        case 'depListValues':
            return JSON.stringify({
                keywordgroupid: apiFilter.keywordgroupid || null,
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                transactioncode: apiFilter.transactioncode,
                sublob: apiFilter.sublob,
                lob: apiFilter.lob,
                calcstep: apiFilter.calcstep,
                companycode: apiFilter.companycode,
                isformatedres: true,
            })

        case 'dataSource':
            return JSON.stringify({
                keywordgroupid: apiFilter.keywordgroupid || null,
                isoverride: false,
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                transactioncode: apiFilter.transactioncode,
                sublob: apiFilter.sublob,
                lob: apiFilter.lob,
                calcstep: apiFilter.calcstep,
                companycode: apiFilter.companycode,
                riderid: apiFilter.riderid || null,
                versionid: apiFilter.versionid,
            })
    }
}

// ============================================================================
// Hook
// ============================================================================

// LOB flow overrides for the keywords category
const LOB_KEYWORD_CONFIG: CategoryConfig = {
    uploadtypecode: 'masterkeyword',
    uploadtemplatecode: 'tm_masterkeyword',
    uploadtemplateid: 14,
    downloadFilePrefix: 'keywords',
    templateFilename: 'masterkeyword_template.xlsx',
}

export function useBulkOperationsModal(
    apiFilter: IProductKeywordFilter,
    isLobFlow = false
): UseBulkOperationsModalReturn {
    const queryClient = useQueryClient()
    const [isOpen, setIsOpen] = useState(false)
    const [selectedCategory, setSelectedCategory] =
        useState<BulkOperationCategory>('keywords')
    const [keywordUploadMode, setKeywordUploadMode] = useState<
        'append' | 'overwrite'
    >('append')
    const [isDownloading, setIsDownloading] = useState<
        Record<BulkOperationCategory, boolean>
    >({
        keywords: false,
        listValues: false,
        dependencies: false,
        depListValues: false,
        dataSource: false,
    })

    const userEmail = (() => {
        try {
            const { regcode } = getSelectedConfig()
            return regcode || ''
        } catch {
            return ''
        }
    })()

    const onSaveSuccess = useCallback(() => {
        queryClient.invalidateQueries({ queryKey: keywordQueryKeys.all })
    }, [queryClient])

    // Resolve effective config: LOB flow overrides keywords category
    const getEffectiveConfig = useCallback(
        (category: BulkOperationCategory): CategoryConfig => {
            if (isLobFlow && category === 'keywords') return LOB_KEYWORD_CONFIG
            return CATEGORY_CONFIG[category]
        },
        [isLobFlow]
    )

    // Create validate/upload functions per category
    const createValidateFn = useCallback(
        (category: BulkOperationCategory) => {
            const config = getEffectiveConfig(category)
            return async (file: File) => {
                if (category === 'listValues') {
                    return keywordService.validateKeywordValueFile(
                        file,
                        apiFilter,
                        userEmail
                    )
                }
                return validateConfigFile({
                    file,
                    filter: apiFilter,
                    addedby: userEmail,
                    uploadtypecode: config.uploadtypecode,
                    uploadtemplateid: config.uploadtemplateid,
                })
            }
        },
        [apiFilter, userEmail, getEffectiveConfig]
    )

    const createUploadFn = useCallback(
        (category: BulkOperationCategory) => {
            const config = getEffectiveConfig(category)
            return async (file: File) => {
                if (category === 'listValues') {
                    return keywordService.uploadKeywordValueFile(
                        file,
                        apiFilter,
                        userEmail
                    )
                }
                const extraparams =
                    category === 'keywords'
                        ? isLobFlow
                            ? {
                                  transactioncode: apiFilter.transactioncode,
                                  sublob: apiFilter.sublob,
                                  lob: apiFilter.lob,
                                  calcstep: apiFilter.calcstep,
                                  companycode: apiFilter.companycode,
                              }
                            : {
                                  keywordgroupid:
                                      apiFilter.keywordgroupid || null,
                                  isoverride: keywordUploadMode === 'overwrite',
                              }
                        : category === 'dataSource'
                          ? { keywordgroupid: apiFilter.keywordgroupid || null }
                          : undefined

                return uploadConfigFile({
                    file,
                    filter: apiFilter,
                    addedby: userEmail,
                    uploadtypecode: config.uploadtypecode,
                    uploadtemplateid: config.uploadtemplateid,
                    ...(extraparams && { extraparams }),
                })
            }
        },
        [apiFilter, userEmail, keywordUploadMode, getEffectiveConfig, isLobFlow]
    )

    // 5 independent upload flows
    const keywordsFlow = useBulkUploadFlow({
        validateFn: createValidateFn('keywords'),
        uploadFn: createUploadFn('keywords'),
        onSaveSuccess,
        downloadFilePrefix: CATEGORY_CONFIG.keywords.downloadFilePrefix,
    })

    const listValuesFlow = useBulkUploadFlow({
        validateFn: createValidateFn('listValues'),
        uploadFn: createUploadFn('listValues'),
        onSaveSuccess,
        downloadFilePrefix: CATEGORY_CONFIG.listValues.downloadFilePrefix,
    })

    const dependenciesFlow = useBulkUploadFlow({
        validateFn: createValidateFn('dependencies'),
        uploadFn: createUploadFn('dependencies'),
        onSaveSuccess,
        downloadFilePrefix: CATEGORY_CONFIG.dependencies.downloadFilePrefix,
    })

    const depListValuesFlow = useBulkUploadFlow({
        validateFn: createValidateFn('depListValues'),
        uploadFn: createUploadFn('depListValues'),
        onSaveSuccess,
        downloadFilePrefix: CATEGORY_CONFIG.depListValues.downloadFilePrefix,
    })

    const dataSourceFlow = useBulkUploadFlow({
        validateFn: createValidateFn('dataSource'),
        uploadFn: createUploadFn('dataSource'),
        onSaveSuccess,
        downloadFilePrefix: CATEGORY_CONFIG.dataSource.downloadFilePrefix,
    })

    const flows: Record<BulkOperationCategory, UseBulkUploadFlowReturn> = {
        keywords: keywordsFlow,
        listValues: listValuesFlow,
        dependencies: dependenciesFlow,
        depListValues: depListValuesFlow,
        dataSource: dataSourceFlow,
    }

    const handleDownloadTemplate = useCallback(
        async (category: BulkOperationCategory) => {
            const config = getEffectiveConfig(category)
            setIsDownloading((prev) => ({ ...prev, [category]: true }))
            try {
                const { regcode } = getSelectedConfig()
                const result = await downloadTemplate({
                    productid: isLobFlow
                        ? null
                        : apiFilter.productid
                          ? String(apiFilter.productid)
                          : null,
                    riderid: apiFilter.riderid || null,
                    lob: apiFilter.lob || null,
                    sublob: apiFilter.sublob || null,
                    regcode: regcode || '',
                    transactioncode: apiFilter.transactioncode,
                    calcstep: apiFilter.calcstep,
                    prodtype: apiFilter.prodtype || 'PRODUCT',
                    companycode: apiFilter.companycode,
                    versionid: apiFilter.versionid || null,
                    uploadtypecode: config.uploadtypecode,
                    uploadtemplatecode: config.uploadtemplatecode,
                    extraparams: buildExtraParams(
                        category,
                        apiFilter,
                        isLobFlow
                    ),
                })

                if (result) {
                    downloadBase64File(
                        result.filebase64,
                        result.filename || config.templateFilename
                    )
                    toast.success('Template downloaded successfully')
                }
            } catch {
                toast.error('Failed to download template. Please try again.')
            } finally {
                setIsDownloading((prev) => ({ ...prev, [category]: false }))
            }
        },
        [apiFilter]
    )

    return {
        isOpen,
        open: useCallback(() => setIsOpen(true), []),
        close: useCallback(() => {
            setIsOpen(false)
            setSelectedCategory('keywords')
        }, []),
        selectedCategory,
        setSelectedCategory,
        flows,
        handleDownloadTemplate,
        isDownloading,
        keywordUploadMode,
        setKeywordUploadMode,
    }
}
