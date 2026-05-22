import { useQuery } from '@tanstack/react-query'

import { API_ENDPOINTS } from '@/constants/api'
import { CACHE_TIMES } from '@/lib/queryClient'
import { apiClient } from '@/utils'
import type { SelectOption } from '@/components/ui/form-inputs/Select'

import type { IGetTemplateMasterPayload } from '../../types/Source/source.types'
import type {
    IGetTemplateProductInputPayload,
    ISaveTemplateProductInputPayload,
    ITemplateProductInputItem,
} from '../../types/Template/controlEditPanel.types'
import type {
    IDirectDependencyResponseItem,
    ISaveDirectDependencyPayload,
    ISaveInputDependencyPayload,
    ISaveInputDataPayload,
} from '../../types/Template/variation.types'
import type {
    IDeleteTemplateMasterPayload,
    IGetUIWorkflowDataPayload,
    IMasterKeywordsApiResponse,
    ISaveTemplateMasterPayload,
    ISaveWorkflowConditionPayload,
    ISaveWorkflowStepMapCoordinatePayload,
    ISaveWorkflowStepMapPayload,
    ISaveWorkflowTransitionPayload,
    ITemplateCustomConfigItem,
    ISaveTemplateCustomConfigPayload,
    IUISectionItem,
    IGetModuleFormMappingPayload,
    IModuleFormMappingResponse,
    IGetTemplateLogoPayload,
    ITemplateLogoResponse,
    ISaveTemplateLogoPayload,
    IDeleteTemplateLogoPayload,
    IGetTemplateLoaderListPayload,
    ITemplateLoaderItem,
    IGetLoaderFromLoaderCodePayload,
    IGetTemplateLoaderPayload,
    ILoaderDetailResponse,
    ISaveUILoaderContentPayload,
    IGetUISectionLoaderListPayload,
    IUISectionLoaderItem,
    ISaveSectionLoaderMappingPayload,
    IGetTemplateLoaderSectionsListPayload,
    IDeleteLoaderPayload,
    IGetBannerFromBannerCodePayload,
    IBannerDetailResponse,
    ISaveUIBannerContentPayload,
    IGetTemplateBannerListPayload,
    ITemplateBannerItem,
    IGetTemplateBannerPayload,
    IGetUISectionBannerListPayload,
    IUISectionBannerItem,
    ISaveSectionBannerMappingPayload,
    IGetTemplateBannerSectionsListPayload,
    IDeleteBannerPayload,
    IUpdateDefaultProductPayload,
    IUpdateTemplateProductAccessPayload,
    ISaveTemplateProductsPayload,
    IProductMasterItem,
    IRiderMasterItem,
    IGetTemplateProductMetaDetailPayload,
    ITemplateProductMetaDetailItem,
    ISaveTemplateProductMetaDetailPayload,
    IGetFundsMasterListPayload,
    IFundMasterItem,
    ISaveTemplateFundAllocationPayload,
    IGetApiErrorMessagesPayload,
    IGetSystemErrorMessagesPayload,
    ITemplateErrorItem,
    ISystemErrorItem,
    ISaveApiMsgTemplatePayload,
    IGetAllThemePayload,
    IGetAllThemeListPayload,
    IThemeItem,
    ISaveAllThemePayload,
    IUpdateThemeMasterPayload,
    ISaveThemeMasterPayload,
    ISaveTemplateThemeMappingPayload,
    ITemplateThemeResponse,
    IGetProductStandardErrorPayload,
    IProductStandardErrorItem,
    IGetProductCustomErrorPayload,
    IProductCustomErrorItem,
} from '../../types/Template/template.types'
import type { IKeywordGroupTemplateProductMapRow } from '../../types/Template/proposal.types'

const SOURCE_CONFIG_MASTER_DATA = import.meta.env.VITE_SOURCE_MASTER_API_URL

/** Fetch template master list by group code */
export const useGetTemplateMasterList = (
    payload: IGetTemplateMasterPayload,
    enabled: boolean = true
) => {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['template-master', payload.fk_templategroupcode],
        queryFn: () =>
            apiClient.post(
                API_ENDPOINTS?.SOURCECONFIG?.GETTEMPLATEMASTER,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
    })

    return { data, isLoading, isError }
}

/** Save a new template master record */
export const saveTemplateMaster = (payload: ISaveTemplateMasterPayload) =>
    apiClient.post(API_ENDPOINTS?.SOURCECONFIG?.SAVETEMPLATEMASTER, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Delete a template master record */
export const deleteTemplateMaster = (payload: IDeleteTemplateMasterPayload) =>
    apiClient.post(API_ENDPOINTS?.SOURCECONFIG?.DELETETEMPLATEMASTER, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Save workflow step coordinates */
export const saveWorkflowStepMapCoordinate = (
    payload: ISaveWorkflowStepMapCoordinatePayload
) =>
    apiClient.post(
        API_ENDPOINTS?.UICONFIG?.SAVE_WORKFLOW_STEP_MAP_COORDINATE,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Save workflow step map (isapplicable, dependencies) */
export const saveWorkflowStepMap = (payload: ISaveWorkflowStepMapPayload) =>
    apiClient.post(API_ENDPOINTS?.UICONFIG?.SAVE_WORKFLOW_STEP_MAP, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Save workflow transitions (connections between nodes) */
export const saveWorkflowTransition = (
    payload: ISaveWorkflowTransitionPayload
) =>
    apiClient.post(API_ENDPOINTS?.UICONFIG?.SAVE_WORKFLOW_TRANSITION, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Fetch master keywords for the Key dropdown in condition builder */
export const useGetMasterKeywords = (
    companycode: string,
    enabled: boolean = true
): { keyOptions: SelectOption[]; isLoadingKeys: boolean } => {
    const { data, isLoading } = useQuery({
        queryKey: ['master-keywords', companycode],
        queryFn: () =>
            apiClient.post<IMasterKeywordsApiResponse>(
                API_ENDPOINTS.COMMON.GET_MASTER_KEYWORDS,
                {
                    companycode,
                    filterdataquery: JSON.stringify({ sourcesubsource: true }),
                    lob: null,
                    sublob: null,
                },
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })

    const keyOptions: SelectOption[] = (data?.data?.response ?? []).map(
        (kw) => ({
            value: kw.keyword,
            label: kw.keyword,
        })
    )

    return { keyOptions, isLoadingKeys: isLoading }
}

/** Save workflow conditions for a node (STEP) or edge (TRANSITION) */
export const saveWorkflowCondition = (payload: ISaveWorkflowConditionPayload) =>
    apiClient.post(API_ENDPOINTS.UICONFIG.SAVE_WORKFLOW_CONDITION, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Fetch workflow data (steps, transitions, conditions) for a template */
export const useGetUIWorkflowData = (
    templateId: string,
    companycode: string,
    enabled: boolean = true
) => {
    const payload: IGetUIWorkflowDataPayload = {
        productid: null,
        riderid: 0,
        lob: null,
        sublob: null,
        transactioncode: null,
        calcstep: null,
        effectivedate: null,
        prodtype: '',
        versionid: 0,
        fieldsToMatch: [],
        filterparam: {
            templateid: templateId,
        },
        inforequired: {
            WORKFLOWSTEPMAP: '',
            WORKFLOWCONDITIONMASTER: '',
            WORKFLOWSTEPTRANSITIONMAP: '',
        },
        companycode,
    }

    return useQuery({
        queryKey: ['ui-workflow-data', templateId],
        queryFn: () =>
            apiClient.post(
                API_ENDPOINTS?.UICONFIG?.GET_UI_WORKFLOW_DATA,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!templateId && !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Save custom provision config for a template */
export const saveTemplateCustomConfig = (
    payload: ISaveTemplateCustomConfigPayload
) =>
    apiClient.post(
        API_ENDPOINTS.SOURCECONFIG.SAVE_TEMPLATE_CUSTOM_CONFIG,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch template product access data — GET /:templateId/:companycode */
export const useGetTemplateProductAccessData = (
    templateId: string,
    companycode: string,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: ['template-product-access', templateId, companycode],
        queryFn: () =>
            apiClient.get<{ response: unknown[] }>(
                `${API_ENDPOINTS.SOURCECONFIG.GET_TEMPLATE_PRODUCT_ACCESS_DATA}/${templateId}/${companycode}`,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!templateId && !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch custom provision config for a template — GET /:templateId/:companycode */
export const useGetTemplateCustomConfig = (
    templateId: string,
    companycode: string,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: ['template-custom-config', templateId, companycode],
        queryFn: () =>
            apiClient.get<{ response: ITemplateCustomConfigItem[] }>(
                `${API_ENDPOINTS.SOURCECONFIG.GET_TEMPLATE_CUSTOM_CONFIG}/${templateId}/${companycode}`,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!templateId && !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch UI section list for page-level configuration */
export const useGetUISectionList = (enabled: boolean = true) => {
    return useQuery({
        queryKey: ['ui-section-list'],
        queryFn: () =>
            apiClient.get<{ response: IUISectionItem[] }>(
                API_ENDPOINTS?.UICONFIG?.GET_UI_SECTION_LIST,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch module form mapping data for a section */
export const useGetModuleFormMapping = (
    payload: IGetModuleFormMappingPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'module-form-mapping',
            payload.module,
            payload.moduleformcode,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: IModuleFormMappingResponse }>(
                API_ENDPOINTS?.UICONFIG?.GET_MODULE_FORM_MAPPING_FORM,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!payload?.module && !!payload?.moduleformcode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch template product input (control property rows) for a specific control */
export const useGetTemplateProductInput = (
    payload: IGetTemplateProductInputPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'template-product-input',
            payload.fktemplateuid,
            payload.inputkey,
            payload.moduleformcode,
            payload.riderid,
        ],
        queryFn: () =>
            apiClient.post<{ response: ITemplateProductInputItem[] }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_PRODUCT_INPUT,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled:
            enabled &&
            !!payload.fktemplateuid &&
            !!payload.inputkey &&
            (!!payload.moduleformcode || !!payload.riderid),
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Save template product input (control properties) */
export const saveTemplateProductInput = (
    payload: ISaveTemplateProductInputPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_TEMPLATE_PRODUCT_INPUT,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Save template product input dependencies (variance rows) */
export const saveTemplateProductInputDependency = (
    payload: ISaveInputDependencyPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_TEMPLATE_PRODUCT_INPUT_DEPENDENCY,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Save template product input data (rate table entries) */
export const saveTemplateProductInputData = (payload: ISaveInputDataPayload) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_TEMPLATE_PRODUCT_INPUT_DATA,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Create direct dependency to get templateproductinputuid when referenceid is empty UUID */
export const saveDirectDependency = (payload: ISaveDirectDependencyPayload) =>
    apiClient.post<{ response: IDirectDependencyResponseItem }>(
        API_ENDPOINTS?.SOURCECONFIG
            ?.SAVE_TEMPLATE_PRODUCT_INPUT_DIRECT_DEPENDENCY,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch template logo for content detail page */
export const useGetTemplateLogo = (
    payload: IGetTemplateLogoPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: ['template-logo', payload.templateuid, payload.companycode],
        queryFn: () =>
            apiClient.post<{ response: ITemplateLogoResponse }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_LOGO,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!payload.templateuid && !!payload.companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Save template logo */
export const saveTemplateLogo = (payload: ISaveTemplateLogoPayload) =>
    apiClient.post(API_ENDPOINTS?.SOURCECONFIG?.SAVE_TEMPLATE_LOGO, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Delete template logo */
export const deleteTemplateLogo = (payload: IDeleteTemplateLogoPayload) =>
    apiClient.post(API_ENDPOINTS?.SOURCECONFIG?.DELETE_TEMPLATE_LOGO, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Fetch template loader list */
export const useGetTemplateLoaderList = (
    payload: IGetTemplateLoaderListPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'template-loader-list',
            payload.fktemplateuid,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: ITemplateLoaderItem[] }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_LOADER_LIST,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!payload.fktemplateuid && !!payload.companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch loader details by loader code (for Add mode) */
export const getLoaderFromLoaderCode = (
    payload: IGetLoaderFromLoaderCodePayload
) =>
    apiClient.post<{ response: ILoaderDetailResponse }>(
        API_ENDPOINTS?.UICONFIG?.GET_LOADER_FROM_LOADER_CODE,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch template loader details (for Edit mode) — same payload/response, different endpoint */
export const getTemplateLoader = (payload: IGetTemplateLoaderPayload) =>
    apiClient.post<{ response: ILoaderDetailResponse }>(
        API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_LOADER,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch UI section loader list for a specific loader */
export const useGetUISectionLoaderList = (
    payload: IGetUISectionLoaderListPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'ui-section-loader-list',
            payload.fktemplateuid,
            payload.loadercontentuid,
            payload.loadercode,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: IUISectionLoaderItem[] }>(
                API_ENDPOINTS?.UICONFIG?.GET_UI_SECTION_LOADER_LIST,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled:
            enabled &&
            !!payload.fktemplateuid &&
            !!payload.loadercontentuid &&
            !!payload.loadercode &&
            !!payload.companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch saved section codes for a loader */
export const useGetTemplateLoaderSectionsList = (
    payload: IGetTemplateLoaderSectionsListPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'template-loader-sections-list',
            payload.fktemplateuid,
            payload.loadercontentuid,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: string[] }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_LOADER_SECTIONS_LIST,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled:
            enabled &&
            !!payload.fktemplateuid &&
            !!payload.loadercontentuid &&
            !!payload.companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Save section loader mapping (checked sections for a loader) */
export const saveSectionLoaderMapping = (
    payload: ISaveSectionLoaderMappingPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_SECTION_LOADER_MAPPING,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Delete a loader */
export const deleteLoader = (payload: IDeleteLoaderPayload) =>
    apiClient.post(API_ENDPOINTS?.SOURCECONFIG?.DELETE_LOADER, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Fetch banner details by banner code (for Add mode) */
export const getBannerFromBannerCode = (
    payload: IGetBannerFromBannerCodePayload
) =>
    apiClient.post<{ response: IBannerDetailResponse }>(
        API_ENDPOINTS?.UICONFIG?.GET_BANNER_FROM_BANNER_CODE,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch template banner details (for Edit mode) */
export const getTemplateBanner = (payload: IGetTemplateBannerPayload) =>
    apiClient.post<{ response: IBannerDetailResponse }>(
        API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_BANNER,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Save section banner mapping (checked sections for a banner) */
export const saveSectionBannerMapping = (
    payload: ISaveSectionBannerMappingPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_SECTION_BANNER_MAPPING,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Delete a banner */
export const deleteBanner = (payload: IDeleteBannerPayload) =>
    apiClient.post(API_ENDPOINTS?.SOURCECONFIG?.DELETE_BANNER, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Fetch saved section codes for a banner */
export const useGetTemplateBannerSectionsList = (
    payload: IGetTemplateBannerSectionsListPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'template-banner-sections-list',
            payload.fktemplateuid,
            payload.bannercontentuid,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: string[] }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_SECTIONS_LIST,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled:
            enabled &&
            !!payload.fktemplateuid &&
            !!payload.bannercontentuid &&
            !!payload.companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch UI section banner list for a specific banner */
export const useGetUISectionBannerList = (
    payload: IGetUISectionBannerListPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'ui-section-banner-list',
            payload.fktemplateuid,
            payload.bannercontentuid,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: IUISectionBannerItem[] }>(
                API_ENDPOINTS?.UICONFIG?.GET_UI_SECTION_BANNER_LIST,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled:
            enabled &&
            !!payload.fktemplateuid &&
            !!payload.bannercontentuid &&
            !!payload.companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Save UI banner content */
export const saveUIBannerContent = (payload: ISaveUIBannerContentPayload) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_UI_BANNER_CONTENT,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Save UI loader content */
export const saveUILoaderContent = (payload: ISaveUILoaderContentPayload) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_UI_LOADER_CONTENT,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Update default product for a template */
export const updateDefaultProduct = (payload: IUpdateDefaultProductPayload) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.UPDATE_DEFAULT_PRODUCT,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Update template product access configuration */
export const updateTemplateProductAccessData = (
    payload: IUpdateTemplateProductAccessPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.UPDATE_TEMPLATE_PRODUCT_ACCESS_DATA,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Save template products (multi-select from slide panel) */
export const saveTemplateProducts = (payload: ISaveTemplateProductsPayload) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_TEMPLATE_PRODUCTS,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch all keyword groups by companycode only (Proposal Listing tab) */
export const fetchAllKeywordGroups = (companycode: string) =>
    apiClient.post<{ statusCode: number; response: unknown[] }>(
        API_ENDPOINTS?.PRODUCT_CONFIG?.KEYWORD?.GET_GROUPS,
        { companycode }
    )

/** Fetch keyword group template product mapping (Proposal Product Map tab) */
export const getKeywordGroupTemplateProductMapping = (
    templateId: string,
    companycode: string
) =>
    apiClient.get<{ response: IKeywordGroupTemplateProductMapRow[] }>(
        `${API_ENDPOINTS?.SOURCECONFIG?.GET_KEYWORD_GROUP_TEMPLATE_PRODUCT_MAPPING}/${templateId}/${companycode}`,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

export const saveKeywordGroupTemplateProductMapping = (payload: {
    fktemplateuid: string
    keygrpmodel: {
        productid: number
        lob: string
        sublob: string | null
        prodtype: string
        companycode: string
        fkkeywordgroupuid: string | null
    }[]
    addedby: string
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromversionid: number
    toversionid: number
}) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG
            ?.SAVE_KEYWORD_GROUP_TEMPLATE_PRODUCT_MAPPING,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch product master list via GetAllProductConfig */
export const getProductMasterList = (companycode: string) =>
    apiClient.post<{ response: IProductMasterItem[] }>(
        API_ENDPOINTS?.SOURCECONFIG?.GET_ALL_PRODUCT_CONFIG,
        {
            filterparam: {},
            inforequired: { PRODUCTMASTER: '' },
            companycode,
        },
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch rider master list for a product */
export const getRiderMasterList = (productid: number, companycode: string) =>
    apiClient.post<{ response: IRiderMasterItem[] }>(
        API_ENDPOINTS?.SOURCECONFIG?.GET_RIDER_MASTER_LIST,
        { productid, companycode },
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch template product meta detail (to check which riders are already configured) */
export const getTemplateProductMetaDetail = (
    payload: IGetTemplateProductMetaDetailPayload
) =>
    apiClient.post<{ response: ITemplateProductMetaDetailItem[] }>(
        API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_PRODUCT_META_DETAIL,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Save template product meta detail (rider allowed flags) */
export const saveTemplateProductMetaDetail = (
    payload: ISaveTemplateProductMetaDetailPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_TEMPLATE_PRODUCT_META_DETAIL,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )
/** Fetch funds master list for a product + fund strategy */
export const useGetFundsMasterList = (
    payload: IGetFundsMasterListPayload,
    enabled: boolean = true
) =>
    useQuery({
        queryKey: [
            'funds-master-list',
            payload.fktemplateuid,
            payload.productid,
            payload.fundstrategycode,
            payload.frombondliquid,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: IFundMasterItem[] }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_FUNDS_MASTER_LIST,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled,
        staleTime: CACHE_TIMES.MEDIUM,
    })

/** Save template fund allocation */
export const saveTemplateFundAllocation = (
    payload: ISaveTemplateFundAllocationPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_TEMPLATE_FUND_ALLOCATION,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch API error messages for a template */
export const useGetApiErrorMessages = (
    payload: IGetApiErrorMessagesPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'api-error-messages',
            payload.fktemplateuid,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: ITemplateErrorItem[] }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_API_ERROR_MESSAGES,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!payload.fktemplateuid && !!payload.companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch System error messages for a template */
export const useGetSystemErrorMessages = (
    payload: IGetSystemErrorMessagesPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'system-error-messages',
            payload.fktemplateuid,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: ISystemErrorItem[] }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_SYSTEM_ERROR_MESSAGES,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!payload.fktemplateuid && !!payload.companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch Product Standard error messages for a template */
export const useGetProductStandardErrorMessages = (
    payload: IGetProductStandardErrorPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'product-standard-error-messages',
            payload.fktemplateuid,
            payload.calcstep,
        ],
        queryFn: () =>
            apiClient.post<{ response: IProductStandardErrorItem[] }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_PRODUCT_STANDARD_ERROR_MSGS,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!payload.fktemplateuid,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch Product Custom error messages for a specific product */
export const getProductCustomErrorMsgs = (
    payload: IGetProductCustomErrorPayload
) =>
    apiClient.post<{ response: IProductCustomErrorItem[] }>(
        API_ENDPOINTS?.SOURCECONFIG?.GET_PRODUCT_CUSTOM_ERROR_MSGS,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Save/update revised error message for an API error */
export const saveApiMsgTemplate = (payload: ISaveApiMsgTemplatePayload) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_API_MSG_TEMPLATE,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch template banner list */
export const useGetTemplateBannerList = (
    payload: IGetTemplateBannerListPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [
            'template-banner-list',
            payload.fktemplateuid,
            payload.companycode,
        ],
        queryFn: () =>
            apiClient.post<{ response: ITemplateBannerItem[] }>(
                API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_BANNER_LIST,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!payload.fktemplateuid && !!payload.companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch all theme data */
export const useGetAllTheme = (
    payload: IGetAllThemePayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: ['all-theme', payload.themecode, payload.regcode],
        queryFn: () =>
            apiClient.post<{ response: IThemeItem[] }>(
                API_ENDPOINTS?.UICONFIG?.GET_ALL_THEME,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!payload.themecode && !!payload.regcode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Save/update theme data */
export const saveAllTheme = (payload: ISaveAllThemePayload) =>
    apiClient.post(API_ENDPOINTS?.UICONFIG?.SAVE_ALL_THEME, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Update theme master (colors, fonts, font family) */
export const updateThemeMaster = (payload: IUpdateThemeMasterPayload) =>
    apiClient.post(API_ENDPOINTS?.UICONFIG?.UPDATE_THEME_MASTER, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Create a new theme master (customize flow) */
export const saveThemeMaster = (payload: ISaveThemeMasterPayload) =>
    apiClient.post(API_ENDPOINTS?.UICONFIG?.SAVE_THEME_MASTER, payload, {
        customBaseUrl: SOURCE_CONFIG_MASTER_DATA,
        skipAppCode: true,
    })

/** Fetch all available themes for a regcode (Choose Theme) */
export const useGetAllThemeList = (
    payload: IGetAllThemeListPayload,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: ['all-theme-list', payload.regcode],
        queryFn: () =>
            apiClient.post<{ response: IThemeItem[] }>(
                API_ENDPOINTS?.UICONFIG?.GET_ALL_THEME,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!payload.regcode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Save template theme mapping (Choose Theme → Continue) */
export const saveTemplateThemeMapping = (
    payload: ISaveTemplateThemeMappingPayload
) =>
    apiClient.post(
        API_ENDPOINTS?.SOURCECONFIG?.SAVE_TEMPLATE_THEME_MAPPING,
        payload,
        { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
    )

/** Fetch the currently mapped theme for a template */
export const useGetTemplateTheme = (
    templateuid: string,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: ['template-theme', templateuid],
        queryFn: () =>
            apiClient.get<{ response: ITemplateThemeResponse }>(
                `${API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_THEME}/${templateuid}`,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: enabled && !!templateuid,
        ...CACHE_TIMES.FINANCIAL,
    })
}
