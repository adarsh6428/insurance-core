import type { AxiosResponse } from 'axios'

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'

import {
    CommonCRUDRequest,
    CommonCRUDResponse,
    ProductMasterRecord,
} from '../../types/ProductGenericSetup/types'

export class BasicInformationService {
    static async getProductDetails(
        lob: string,
        sublob: string,
        productId: string
    ): Promise<AxiosResponse<CommonCRUDResponse>> {
        const payload: CommonCRUDRequest = {
            req: {
                tablename: 'productmaster',
                conditions: `
          lob='${lob}'
          and sublob='${sublob}'
          and productid='${productId}'
        `,
                databasename: 'productconfig',
                filterparams: {
                    StartFrom: '0',
                    NoOfRecord: '200',
                },
            },
            methodname: 'GetData',
        }

        return apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS,
            payload,
            {
                skipAppCode: true,
                skipCompanyCode: true,
            }
        )
    }

    static async updateProductDetails(
        productData: ProductMasterRecord
    ): Promise<AxiosResponse<CommonCRUDResponse>> {
        return apiClient.post(
            `${API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.UPDATE_BASIC_INFORMATION}`,
            productData,
            {
                skipAppCode: true,
                skipCompanyCode: true,
            }
        )
    }
}
