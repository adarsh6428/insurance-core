import {
    IGeography,
    GeographyApiResponse,
    GeographyPayload,
    GeographyDataItem,
    StateMasterResponse,
    CityMasterResponse,
} from '@/modules/config/types/ProductGenericSetup/geography.types'

import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants'
import { BulkUploadBatchResponse } from '@/types/bulkUpload.types'

export const GeographyService = {
    async getGeographyData(): Promise<GeographyApiResponse> {
        const { productid, companycode } = getSelectedConfig()

        const payload = {
            req: {
                tablename: 'productgeography',
                conditions: `productgeography.productid='${String(productid)}' and productgeography.companycode='${companycode}'`,
                filterparam: {
                    NoOfRecord: '200',
                    productid: String(productid),
                    skipcompanycodefilter: true,
                },
                databasename: 'productconfig',
            },
            methodname: 'GetData',
            param: {
                0: {
                    key: 'servicecode',
                    value: 'PRODUCTCONFIG',
                },
            },
        }

        const response = await apiClient.post<GeographyApiResponse>(
            API_ENDPOINTS.PRODUCT_CONFIG.GEOGRAPHY.GET_GEOGRAPHY,
            payload
        )

        const data = response?.data?.Item1?.datatableresponse

        const transformedData = data
            ? data.map((item: GeographyDataItem) => ({
                  id: item?.id,
                  name: item?.geography || '',
                  code: item?.statecode || '',
                  type: item?.citycode || '',
                  isActive: item?.isActive || false,
                  loadingFactor: item?.pincode
                      ? parseFloat(String(item?.pincode))
                      : 0,
                  serviceTax: 0,
              }))
            : []

        return {
            ...data,
            transformedData,
            message: 'Geography data retrieved successfully',
        }
    },

    async getStateMasterData(): Promise<StateMasterResponse> {
        try {
            const config = getSelectedConfig()

            const payload = {
                companycode: config?.companycode || 'TESTING',
                fieldvaluecode: [
                    {
                        fieldvaluecode: 'STATEMASTER',
                    },
                ],
                appcode: 'INSURANCEAPP',
            }

            const response = await apiClient.post<{
                response: {
                    fieldvaluecoderesponse: StateMasterResponse['data']
                }
            }>(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)

            return {
                data: response?.data?.response?.fieldvaluecoderesponse || [],
            }
        } catch (error) {
            console.error('getStateMasterData - error:', error)
            return {
                data: [],
            }
        }
    },

    async getCityMasterData(): Promise<CityMasterResponse> {
        try {
            const config = getSelectedConfig()

            const payload = {
                companycode: config?.companycode || 'TESTING',
                fieldvaluecode: [
                    {
                        fieldvaluecode: 'CITYMASTER',
                    },
                ],
                appcode: 'INSURANCEAPP',
            }

            const response = await apiClient.post<{
                response: {
                    fieldvaluecoderesponse: CityMasterResponse['data']
                }
            }>(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)

            return {
                data: response?.data?.response?.fieldvaluecoderesponse || [],
            }
        } catch (error) {
            console.error('getCityMasterData - error:', error)
            return {
                data: [],
            }
        }
    },

    async deleteGeographyItem(id: string): Promise<unknown> {
        const payload = {
            req: {
                tablename: 'productgeography',
                conditions: `id = '${id}'`,
                databasename: 'productconfig',
            },
            methodname: 'DeleteData',
            param: {
                servicecode: 'PRODUCTCONFIG',
                wherecondition: `id = '${id}'`,
            },
        }

        const response = await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.GENERIC_SETUP.GET_PRODUCT_DETAILS,
            payload
        )

        return response?.data
    },

    async saveGeographyData(
        geographyData: IGeography[],
        userId: string
    ): Promise<GeographyApiResponse> {
        const { productid, companycode } = getSelectedConfig()

        // Delete items marked for deletion
        const deletedItems = geographyData?.filter(
            (item) => item?.isDeleted && item?.isActive && item?.id
        )
        if (deletedItems?.length) {
            await Promise.all(
                deletedItems.map((item) =>
                    this.deleteGeographyItem(String(item.id))
                )
            )
        }

        // Only send active items to the save API
        const productZoneList = geographyData
            ?.filter((item) => item?.isActive && !item?.isDeleted)
            ?.map((item) => ({
                pincode: item?.loadingFactor ? Number(item?.loadingFactor) : 0,
                geography: item?.name || '',
                addeddate: new Date().toISOString(),
                updateddate: new Date().toISOString(),
                addedby: userId,
                updatedby: userId,
                regcode: companycode,
                statecode: item?.code || '',
                citycode: item?.type || '',
                ...(item?.id ? { id: item.id } : {}),
            }))

        const payload: GeographyPayload = {
            productid: String(productid),
            riderid: null,
            companycode: companycode,
            productZoneList,
        }

        try {
            const response = await apiClient.post<GeographyApiResponse>(
                API_ENDPOINTS.PRODUCT_CONFIG.GEOGRAPHY.SAVE_GEOGRAPHY,
                payload,
                { skipAppCode: true }
            )

            const responseData = response?.data

            return {
                status: responseData?.status || { success: 'true' },
                message:
                    responseData?.message ||
                    'Geography data saved successfully',
                transformedData: responseData?.transformedData || [],
                ...responseData,
            }
        } catch (error) {
            console.error('Save API Error:', error)
            throw error
        }
    },

    async downloadGeographyTemplate(): Promise<string> {
        const { productid, companycode } = getSelectedConfig()

        const payload = {
            uploadtypecode: 'productgeography',
            uploadtemplatecode: 'tm_productgeography',
            extraparams: JSON.stringify({
                productcode: String(productid),
                companycode: companycode,
                servicecode: 'PRODUCTCONFIG',
            }),
        }

        const response = await apiClient.post<{ response: string }>(
            API_ENDPOINTS.BULK_UPLOAD.CREATE_TEMPLATE,
            payload
        )

        return response?.data?.response
    },

    async uploadGeographyFile(params: {
        fileBase64: string
        fileName: string
        userId: string
    }): Promise<BulkUploadBatchResponse> {
        const { productid, companycode } = getSelectedConfig()
        const fileExtension = params?.fileName?.toLowerCase().endsWith('.xlsx')
            ? '.xlsx'
            : '.xls'

        const payload = {
            productid: String(productid),
            prodtype: 'PRODUCT',
            companycode: companycode,
            filebase64: params?.fileBase64,
            uploadtypecode: 'productgeography',
            uploadtemplateid: 11,
            fileextension: fileExtension,
            addedby: params?.userId || 'SYSTEM',
            istargettable: false,
        }

        const response = await apiClient.post(
            API_ENDPOINTS.BULK_UPLOAD.UPLOAD_FILE,
            payload
        )

        return response?.data
    },
}
