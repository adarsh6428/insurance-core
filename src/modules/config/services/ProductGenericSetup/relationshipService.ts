import { API_ENDPOINTS } from '@/constants'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import type {
    IRelationship,
    IMasterRelationshipResponse,
    IProductRelationshipCRUDResponse,
    IProductKeywordConfigResponse,
    IFieldValueCodeResponse,
} from '../../types/ProductGenericSetup/relationship.types'

export const RelationshipService = {
    async getMasterRelationships(): Promise<IMasterRelationshipResponse> {
        const payload = {
            companycode: 'DEFAULT',
            keywordnames: ['INSUREDRELATIONSHIP'],
            param: { key: 'servicecode', value: 'PRODUCTCONFIG' },
        }

        const response = await apiClient.post<IMasterRelationshipResponse>(
            API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
            payload
        )

        return response?.data
    },

    async getProductRelationships(): Promise<IProductRelationshipCRUDResponse> {
        const { companycode } = getSelectedConfig()

        const payload = {
            req: {
                tablename: 'productkeywordvalue',
                conditions: `keyword='INSUREDRELATIONSHIP' and companycode= '${companycode}'`,
                filterparam: {
                    StartFrom: '0',
                    skipcompanycodefilter: true,
                    NoOfRecord: '200',
                },
                databasename: 'productconfig',
            },
            methodname: 'GetData',
            param: {
                0: { key: 'servicecode', value: 'PRODUCTCONFIG' },
                key: 'servicecode',
                value: 'PRODUCTCONFIG',
            },
        }

        const response = await apiClient.post<IProductRelationshipCRUDResponse>(
            API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS,
            payload
        )

        return response?.data
    },

    async getProductKeywordConfig(): Promise<IProductKeywordConfigResponse> {
        const { productid, companycode } = getSelectedConfig()

        const payload = {
            productid: String(productid),
            fieldsToMatch: ['productid'],
            riderid: null,
            lob: null,
            transactioncode: 'ISSU',
            calcstep: 'NBQUOTE',
            sublob: null,
            prodtype: 'PRODUCT',
            companycode,
            versionid: '1',
            keywordsection: null,
            keywordgroupid: [],
            isdependacy: false,
            keyword: 'INSUREDRELATIONSHIP',
            param: { keyword: 'INSUREDRELATIONSHIP' },
        }

        const response = await apiClient.post<IProductKeywordConfigResponse>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST,
            payload
        )

        return response?.data
    },

    async getCoverageTypeOptions(): Promise<IFieldValueCodeResponse> {
        const { productid, companycode, lob, sublob } = getSelectedConfig()

        const payload = {
            companycode,
            fieldvaluecode: [{ fieldvaluecode: 'COVERAGETYPES' }],
            param: {
                productid: String(productid),
                riderid: '',
                lob: lob || 'HLTH',
                sublob: sublob || 'TERM',
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                prodtype: 'PRODUCT',
                COMPANYCODE: companycode,
                versionid: '1',
            },
            appcode: 'INSURANCEAPP',
        }

        const response = await apiClient.post<IFieldValueCodeResponse>(
            API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS,
            payload
        )

        return response?.data
    },

    async getCrossRelationshipOptions(): Promise<IFieldValueCodeResponse> {
        const { productid, companycode, lob, sublob } = getSelectedConfig()

        const payload = {
            companycode,
            fieldvaluecode: [{ fieldvaluecode: 'CROSSRELATIONSHIPS' }],
            param: {
                productid: String(productid),
                riderid: '',
                lob: lob || 'HLTH',
                sublob: sublob || 'TERM',
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                prodtype: 'PRODUCT',
                COMPANYCODE: companycode,
                versionid: '1',
            },
            appcode: 'INSURANCEAPP',
        }

        const response = await apiClient.post<IFieldValueCodeResponse>(
            API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS,
            payload
        )

        return response?.data
    },

    async upsertProductKeywordValues(
        relationships: IRelationship[]
    ): Promise<unknown> {
        const { productid, companycode, lob, sublob } = getSelectedConfig()

        const today = new Date().toISOString().split('T')[0]

        const productkeywordvalues = relationships
            .filter((item) => item?.isApplicable)
            .map((item) => ({
                keyword: 'INSUREDRELATIONSHIP',
                keyworddisplay: item?.relationshipName,
                keywordvalue: item?.keywordValue,
                keywordvalueId: item?.keywordvalueid || null,
                metadata: JSON.stringify({
                    gender: item?.gender,
                    category: item?.category,
                    crossrelationship: item?.crossRelationship,
                    coveragetype: item?.coverageType,
                }),
                fromeffectivedate: today,
                companycode,
                fromversionid: 1,
                isdeleted: false,
            }))

        const payload = {
            lob: lob || 'HLTH',
            sublob: sublob || 'TERM',
            productid: String(productid),
            transactioncode: 'ISSU',
            calcstep: 'NBQUOTE',
            companycode,
            productkeywordvalues,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.UPSERT_VALUE,
            payload
        )

        return response?.data
    },
}
