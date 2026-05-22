import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'

export const statusMappingService = {
    async getStatusMapping() {
        const { productid, transactioncode } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
            {
                req: {
                    tablename: 'productstatusmap',
                    databasename: 'productconfig',
                    conditions: `productstatusmap.productid = ${productid ?? 'null'}`,
                    filterparams: {
                        StartFrom: '0',
                        NoOfRecord: '200',
                    },
                    columns: [
                        { name: 'productstatusmap.status' },
                        { name: 'producttransactionstatusmap.activestatus' },
                    ],
                    joinedtabledetails: [
                        {
                            columns: [
                                { name: 'activestatus' },
                                { name: 'transactioncode' },
                                { name: 'productid' },
                                { name: 'regcode' },
                                { name: 'metadata' },
                                { name: 'updatedby' },
                                { name: 'fromversionid' },
                                { name: 'toversionid' },
                                { name: 'fromeffectivedate' },
                                { name: 'toeffectivedate' },
                                { name: 'id' },
                            ],
                            jointype: 'LEFT JOIN',
                            tablename: 'producttransactionstatusmap',
                            databasename: 'productconfig',
                            joincondition: `productstatusmap.productid = producttransactionstatusmap.productid AND productstatusmap.status = producttransactionstatusmap.status AND producttransactionstatusmap.transactioncode = '${transactioncode ?? 'null'}'`,
                        },
                    ],
                },
                methodname: 'GetData',
                param: {},
            }
        )

        return response.data
    },

    async saveStatusMapping(
        producttransactionstatusmaps: Record<string, unknown>[]
    ) {
        const { productid } = getSelectedConfig()

        const response = await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.TRANSACTION.SAVE_STATUS_MAP,
            {
                productid: productid ? Number(productid) : null,
                transactioncode: 'ISSU',
                producttransactionstatusmaps,
            }
        )

        return response.data
    },
}
