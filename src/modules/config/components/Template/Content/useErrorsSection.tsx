import { useCallback, useEffect, useMemo, useState } from 'react'

import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/store/authStore'

import {
    useGetApiErrorMessages,
    useGetSystemErrorMessages,
    useGetProductStandardErrorMessages,
    getProductMasterList,
    getProductCustomErrorMsgs,
} from '../../../services/Template/templateService'
import type {
    ITemplateErrorItem,
    ISystemErrorItem,
    IProductStandardErrorItem,
    IProductMasterItem,
    IProductCustomErrorItem,
    IUseErrorsSectionParams,
} from '../../../types/Template/template.types'

export const useErrorsSection = ({
    templateId,
    companycode,
    activeTab,
    activeProductSubTab,
}: IUseErrorsSectionParams) => {
    const { t } = useTranslation()

    const isApiTab = activeTab === 'API'
    const isSystemTab = activeTab === 'SYSTEM'
    const isProductTab = activeTab === 'PRODUCT'

    // ============ FETCH API ERROR MESSAGES ============
    const {
        data: errorData,
        isLoading,
        refetch: refetchErrors,
    } = useGetApiErrorMessages(
        {
            companycode,
            productid: null,
            riderid: null,
            prodtype: null,
            lob: null,
            sublob: null,
            versionid: null,
            fktemplateuid: templateId,
        },
        !!templateId && !!companycode && isApiTab
    )

    // ============ FETCH PRODUCT STANDARD ERROR MESSAGES ============
    const isStandardSubTab = activeProductSubTab === 'STANDARD'
    const calcstep = getSelectedConfig().calcstep ?? 'NBQUOTE'

    const {
        data: productStandardErrorData,
        isLoading: isProductStandardLoading,
        refetch: refetchProductStandardErrors,
    } = useGetProductStandardErrorMessages(
        {
            calcstep,
            keycategory: 'VALIDATIONMESSAGE',
            keyname: 'VALIDATIONMESSAGE',
            fktemplateuid: templateId,
        },
        !!templateId && isStandardSubTab && isProductTab
    )

    // ============ FETCH SYSTEM ERROR MESSAGES ============
    const {
        data: systemErrorData,
        isLoading: isSystemLoading,
        refetch: refetchSystemErrors,
    } = useGetSystemErrorMessages(
        {
            companycode,
            regcode: companycode,
            appcode: 'CONFIG',
            fktemplateuid: templateId,
        },
        !!templateId && !!companycode && isSystemTab
    )

    const errors = useMemo<ITemplateErrorItem[]>(() => {
        const raw = errorData?.data?.response
        if (!Array.isArray(raw)) return []
        return raw
    }, [errorData])

    const systemErrors = useMemo<ISystemErrorItem[]>(() => {
        const raw = systemErrorData?.data?.response
        if (!Array.isArray(raw)) return []
        return raw
    }, [systemErrorData])

    // ============ TABLE COLUMNS ============
    const columns = useMemo<IDraggableColumn<ITemplateErrorItem>[]>(
        () => [
            {
                key: 'apicode',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.apiCode',
                            'API Code'
                        )}
                    </span>
                ),
                width: '10%',
                render: (item: ITemplateErrorItem) => (
                    <span className="font-semibold text-primary-600 dark:text-primary-400 text-xs">
                        {item.apicode}
                    </span>
                ),
            },
            {
                key: 'apiname',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.apiName',
                            'API Name'
                        )}
                    </span>
                ),
                width: '12%',
                render: (item: ITemplateErrorItem) => (
                    <span className="text-slate-700 dark:text-slate-300 text-xs">
                        {item.apiname}
                    </span>
                ),
            },
            {
                key: 'apirespproperty',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.apiResponseProperty',
                            'API Response Property'
                        )}
                    </span>
                ),
                width: '15%',
                render: (item: ITemplateErrorItem) => (
                    <span className="text-slate-600 dark:text-slate-400 text-xs font-mono">
                        {item.apirespproperty}
                    </span>
                ),
            },
            {
                key: 'apicurrentmsg',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.apiCurrentMessage',
                            'API Current Message'
                        )}
                    </span>
                ),
                width: '30%',
                render: (item: ITemplateErrorItem) => (
                    <span className="text-slate-600 dark:text-slate-400 text-xs break-words whitespace-normal leading-relaxed">
                        {item.apicurrentmsg}
                    </span>
                ),
            },
            {
                key: 'apiresponcemsg',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.revisedMessage',
                            'Revised Message'
                        )}
                    </span>
                ),
                width: '20%',
                render: (item: ITemplateErrorItem) => (
                    <span className="text-slate-800 dark:text-slate-200 text-xs font-medium break-words whitespace-normal leading-relaxed">
                        {item.apiresponcemsg ?? '—'}
                    </span>
                ),
            },
        ],
        [t]
    )

    const searchKeys = useMemo<(keyof ITemplateErrorItem)[]>(
        () => ['apicode', 'apiname', 'apicurrentmsg', 'apiresponcemsg'],
        []
    )

    // ============ SYSTEM TABLE COLUMNS ============
    const systemColumns = useMemo<IDraggableColumn<ISystemErrorItem>[]>(
        () => [
            {
                key: 'messagecodetype',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.messageCodeType',
                            'Message Code Type'
                        )}
                    </span>
                ),
                width: '15%',
                render: (item: ISystemErrorItem) => (
                    <span className="font-semibold text-primary-600 dark:text-primary-400 text-xs">
                        {item.messagecodetype}
                    </span>
                ),
            },
            {
                key: 'messagekeytype',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.messageKeyType',
                            'Message Keytype'
                        )}
                    </span>
                ),
                width: '15%',
                render: (item: ISystemErrorItem) => (
                    <span className="text-slate-700 dark:text-slate-300 text-xs">
                        {item.messagekeytype}
                    </span>
                ),
            },
            {
                key: 'messagetype',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.messageType',
                            'Message Type'
                        )}
                    </span>
                ),
                width: '10%',
                render: (item: ISystemErrorItem) => (
                    <span
                        className={`text-xs font-medium ${
                            item.messagetype === 'ERROR'
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-blue-600 dark:text-blue-400'
                        }`}
                    >
                        {item.messagetype}
                    </span>
                ),
            },
            {
                key: 'message',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t('config.template.content.errors.message', 'Message')}
                    </span>
                ),
                width: '30%',
                render: (item: ISystemErrorItem) => (
                    <span className="text-slate-600 dark:text-slate-400 text-xs break-words whitespace-normal leading-relaxed">
                        {item.message}
                    </span>
                ),
            },
            {
                key: 'responcemessage',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.revisedMessage',
                            'Revised Message'
                        )}
                    </span>
                ),
                width: '20%',
                render: (item: ISystemErrorItem) => (
                    <span className="text-slate-800 dark:text-slate-200 text-xs font-medium break-words whitespace-normal leading-relaxed">
                        {item.responcemessage ?? '—'}
                    </span>
                ),
            },
        ],
        [t]
    )

    const systemSearchKeys = useMemo<(keyof ISystemErrorItem)[]>(
        () => [
            'messagecodetype',
            'messagekeytype',
            'messagetype',
            'message',
            'responcemessage',
        ],
        []
    )

    // ============ PRODUCT STANDARD DATA ============
    const productStandardErrors = useMemo<IProductStandardErrorItem[]>(() => {
        const raw = productStandardErrorData?.data?.response
        if (!Array.isArray(raw)) return []
        return raw
    }, [productStandardErrorData])

    const productStandardColumns = useMemo<
        IDraggableColumn<IProductStandardErrorItem>[]
    >(
        () => [
            {
                key: 'errorcode',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.errorCode',
                            'Error Code'
                        )}
                    </span>
                ),
                width: '20%',
                render: (item: IProductStandardErrorItem) => (
                    <span className="font-semibold text-primary-600 dark:text-primary-400 text-xs">
                        {item.errorcode}
                    </span>
                ),
            },
            {
                key: 'currerrormessage',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.currentErrorMessage',
                            'Current Error Message'
                        )}
                    </span>
                ),
                width: '40%',
                render: (item: IProductStandardErrorItem) => (
                    <span className="text-slate-600 dark:text-slate-400 text-xs break-words whitespace-normal leading-relaxed">
                        {item.currerrormessage}
                    </span>
                ),
            },
            {
                key: 'updatederrormessage',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.revisedErrorMessage',
                            'Revised Error Message'
                        )}
                    </span>
                ),
                width: '30%',
                render: (item: IProductStandardErrorItem) => (
                    <span className="text-slate-800 dark:text-slate-200 text-xs font-medium break-words whitespace-normal leading-relaxed">
                        {item.updatederrormessage ?? '—'}
                    </span>
                ),
            },
        ],
        [t]
    )

    const productStandardSearchKeys = useMemo<
        (keyof IProductStandardErrorItem)[]
    >(() => ['errorcode', 'currerrormessage', 'updatederrormessage'], [])

    // ============ PRODUCT CUSTOM DATA ============
    const isCustomSubTab = activeProductSubTab === 'CUSTOM'
    const [productCustomItems, setProductCustomItems] = useState<
        IProductMasterItem[]
    >([])
    const [isProductCustomLoading, setIsProductCustomLoading] = useState(false)

    const fetchProductCustomList = useCallback(async () => {
        if (!companycode) return
        setIsProductCustomLoading(true)
        try {
            const res = await getProductMasterList(companycode)
            const response = res?.data?.response
            if (Array.isArray(response)) {
                const products = response
                    .map(
                        (item: Record<string, unknown>) =>
                            item.productmaster as IProductMasterItem
                    )
                    .filter(
                        (p): p is IProductMasterItem =>
                            !!p && p.prodtype === 'PRODUCT'
                    )
                setProductCustomItems(products)
                return
            }
            setProductCustomItems([])
        } catch (error) {
            console.error('Failed to fetch product custom list:', error)
            setProductCustomItems([])
        } finally {
            setIsProductCustomLoading(false)
        }
    }, [companycode])

    useEffect(() => {
        if (isProductTab && isCustomSubTab) {
            fetchProductCustomList()
        }
    }, [isProductTab, isCustomSubTab, fetchProductCustomList])

    const productCustomColumns = useMemo<
        IDraggableColumn<IProductMasterItem>[]
    >(
        () => [
            {
                key: 'productname',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.productName',
                            'Product Name'
                        )}
                    </span>
                ),
                width: '40%',
                render: (item: IProductMasterItem) => (
                    <span className="text-slate-700 dark:text-slate-300 text-xs">
                        {item.productname}
                    </span>
                ),
            },
            {
                key: 'lob',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t('config.template.content.errors.lob', 'LOB')}
                    </span>
                ),
                width: '25%',
                render: (item: IProductMasterItem) => (
                    <span className="text-slate-600 dark:text-slate-400 text-xs">
                        {item.lob ?? '—'}
                    </span>
                ),
            },
            {
                key: 'sublob',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t('config.template.content.errors.sublob', 'SubLOB')}
                    </span>
                ),
                width: '25%',
                render: (item: IProductMasterItem) => (
                    <span className="text-slate-600 dark:text-slate-400 text-xs">
                        {item.sublob ?? '—'}
                    </span>
                ),
            },
        ],
        [t]
    )

    const productCustomSearchKeys = useMemo<(keyof IProductMasterItem)[]>(
        () => ['productname', 'lob', 'sublob'],
        []
    )

    // ============ PRODUCT CUSTOM ERROR DETAIL ============
    const [selectedProduct, setSelectedProduct] =
        useState<IProductMasterItem | null>(null)
    const [productCustomErrors, setProductCustomErrors] = useState<
        IProductCustomErrorItem[]
    >([])
    const [isProductCustomErrorLoading, setIsProductCustomErrorLoading] =
        useState(false)

    const fetchProductCustomErrors = useCallback(
        async (product: IProductMasterItem) => {
            if (!companycode || !templateId) return
            setIsProductCustomErrorLoading(true)
            try {
                const today = new Date().toISOString().split('T')[0]
                const res = await getProductCustomErrorMsgs({
                    productid: product.productid,
                    riderid: null,
                    lob: product.lob,
                    sublob: product.sublob,
                    transactioncode: null,
                    calcstep: null,
                    effectivedate: today,
                    versionid: 0,
                    fieldsToMatch: null,
                    prodtype: null,
                    companycode,
                    appcode: 'CONFIG',
                    appliedbyregcode: 'DEFAULT',
                    templatecode: null,
                    fktemplateuid: templateId,
                })
                const raw = res?.data?.response
                setProductCustomErrors(Array.isArray(raw) ? raw : [])
            } catch (error) {
                console.error(
                    'Failed to fetch product custom error messages:',
                    error
                )
                setProductCustomErrors([])
            } finally {
                setIsProductCustomErrorLoading(false)
            }
        },
        [companycode, templateId]
    )

    const handleProductCustomClick = useCallback(
        (product: IProductMasterItem) => {
            setSelectedProduct(product)
            fetchProductCustomErrors(product)
        },
        [fetchProductCustomErrors]
    )

    const handleProductCustomBack = useCallback(() => {
        setSelectedProduct(null)
        setProductCustomErrors([])
    }, [])

    const productCustomErrorColumns = useMemo<
        IDraggableColumn<IProductCustomErrorItem>[]
    >(
        () => [
            {
                key: 'validationcode',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.validationCode',
                            'Validation Code'
                        )}
                    </span>
                ),
                width: '25%',
                render: (item: IProductCustomErrorItem) => (
                    <span className="font-semibold text-primary-600 dark:text-primary-400 text-xs">
                        {item.validationcode}
                    </span>
                ),
            },
            {
                key: 'message',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t('config.template.content.errors.message', 'Message')}
                    </span>
                ),
                width: '40%',
                render: (item: IProductCustomErrorItem) => (
                    <span className="text-slate-600 dark:text-slate-400 text-xs break-words whitespace-normal leading-relaxed">
                        {item.message}
                    </span>
                ),
            },
            {
                key: 'revisedmessage',
                header: (
                    <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                        {t(
                            'config.template.content.errors.revisedMessage',
                            'Revised Message'
                        )}
                    </span>
                ),
                width: '35%',
                render: (item: IProductCustomErrorItem) => (
                    <span className="text-slate-800 dark:text-slate-200 text-xs font-medium break-words whitespace-normal leading-relaxed">
                        {item.revisedmessage ?? '—'}
                    </span>
                ),
            },
        ],
        [t]
    )

    const productCustomErrorSearchKeys = useMemo<
        (keyof IProductCustomErrorItem)[]
    >(() => ['validationcode', 'message', 'revisedmessage'], [])

    return {
        t,
        errors,
        columns,
        searchKeys,
        isLoading,
        refetchErrors,
        systemErrors,
        systemColumns,
        systemSearchKeys,
        isSystemLoading,
        refetchSystemErrors,
        productStandardErrors,
        productStandardColumns,
        productStandardSearchKeys,
        isProductStandardLoading,
        refetchProductStandardErrors,
        productCustomItems,
        productCustomColumns,
        productCustomSearchKeys,
        isProductCustomLoading,
        selectedProduct,
        handleProductCustomClick,
        handleProductCustomBack,
        productCustomErrors,
        productCustomErrorColumns,
        productCustomErrorSearchKeys,
        isProductCustomErrorLoading,
    }
}
