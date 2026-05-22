import { API_ENDPOINTS } from '@/constants/api'
import { ApiResponse } from '@/types/api.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { fileToBase64 } from '@/services/bulkUploadService'
import { storage } from '@/hooks/useStorage'
import { toast } from '@/utils/toast'
import type {
    FamilyComboItem,
    FamilyComboResponse,
} from '../../types/ProductGenericSetup/types'

interface CommonCrudResponse {
    statusCode?: number
    statusMsg?: string
    response?: {
        Item1?: {
            datatableresponse?: FamilyComboItem[]
            status?: string
            message?: Array<{ value?: string }>
        }
    }
    Item1?: {
        datatableresponse?: FamilyComboItem[]
        status?: string
        message?: Array<{ value?: string }>
    }
    datatableresponse?: FamilyComboItem[]
    status?: string
    message?: Array<{ value?: string }>
}

interface DownloadTemplateResponse {
    response: string // base64 encoded file
    messages?: Array<{ message: string; messageType: string }>
}

interface UploadFileResponse {
    response: string // batch ID or result
    messages?: Array<{ message: string; messageType: string }>
}

export class FamilyComboService {
    /**
     * Download family combo template (CreateUploadDataTemplate)
     */
    static async downloadTemplate(productid?: string): Promise<string | null> {
        const config = getSelectedConfig()
        const pid = productid || config.productid

        const response = await apiClient.post<DownloadTemplateResponse>(
            API_ENDPOINTS.BULK_UPLOAD.CREATE_TEMPLATE,
            {
                productid: pid,
                riderid: null,
                lob: config.lob || 'HLTH',
                sublob: config.sublob || 'TERM',
                regcode: config.regcode,
                transactioncode: config.transactioncode || 'ISSU',
                calcstep: config.calcstep || 'NBQUOTE',
                prodtype: config.prodtype || 'PRODUCT',
                companycode: config.companycode,
                versionid: config.versionid ? Number(config.versionid) : 1,
                uploadtypecode: 'replaceproductkeywordvalue',
                uploadtemplatecode: 'tm_replaceproductkeywordvalue',
                extraparams: JSON.stringify({
                    param: {
                        productid: String(pid),
                        companycode: config.companycode,
                        keywordlist: 'FAMILYID',
                    },
                }),
            }
        )

        if ((response?.data as DownloadTemplateResponse)?.messages?.length) {
            ;(response.data as DownloadTemplateResponse).messages!.forEach(
                (msg) => {
                    const type = msg.messageType?.toLowerCase() as
                        | 'success'
                        | 'error'
                        | 'warning'
                        | 'info'
                        | undefined
                    toast[type || 'info'](msg.message)
                }
            )
        }

        return (response?.data as DownloadTemplateResponse)?.response || null
    }

    /**
     * Upload family combo file (Uploadfile)
     */
    static async uploadFile(
        file: File,
        productid?: string
    ): Promise<string | null> {
        const config = getSelectedConfig()
        const pid = productid || config.productid
        const fileBase64 = await fileToBase64(file)
        const userEmail = storage.getData<string>('useremail')
        const fileExtension = file.name.toLowerCase().endsWith('.xlsx')
            ? '.xlsx'
            : '.xls'

        const response = await apiClient.post<UploadFileResponse>(
            API_ENDPOINTS.BULK_UPLOAD.UPLOAD_FILE,
            {
                productid: pid,
                prodtype: config.prodtype || 'PRODUCT',
                companycode: config.companycode,
                filebase64: fileBase64,
                uploadtypecode: 'productkeywordvalue',
                uploadtemplateid: 11,
                fileextension: fileExtension,
                addedby: userEmail,
                istargettable: false,
            }
        )

        if ((response?.data as UploadFileResponse)?.messages?.length) {
            ;(response.data as UploadFileResponse).messages!.forEach((msg) => {
                const type = msg.messageType?.toLowerCase() as
                    | 'success'
                    | 'error'
                    | 'warning'
                    | 'info'
                    | undefined
                toast[type || 'info'](msg.message)
            })
        }

        return (response?.data as UploadFileResponse)?.response || null
    }

    /**
     * Complete setup - upsert applicable family combo items as product keyword values
     * POST /productconfig/api/UpsertProductKeywordValue
     */
    static async completeSetup(
        allItems: FamilyComboItem[],
        productid?: string
    ): Promise<boolean> {
        const config = getSelectedConfig()
        const pid = String(productid || config.productid)
        const userEmail = storage.getData<string>('useremail') || 'system'

        const productkeywordvalues = allItems.map((item) => ({
            keyword: 'FAMILYID',
            keyworddisplay: item.keyworddisplay || item.keywordvalue || '',
            keywordvalue: item.keywordvalue || '',
            regcode: config.regcode,
            addedby: (item.addedby as string) || userEmail,
            updateddate: (item.updateddate as string) || null,
            defaultselected: (item.defaultselected as boolean) || false,
            keyvalsequence: (item.keyvalsequence as number) || null,
            metadata: (item.metadata as string) || null,
            keywordvalueid: (item.keywordvalueid as string) || null,
            updatedby: (item.updatedby as string) || null,
            isdeleted: !item.applicable,
            fromeffectivedate: (item.fromeffectivedate as string) || null,
            toeffectivedate: (item.toeffectivedate as string) || null,
            fromversionid: (item.fromversionid as number) || 1,
            toversionid: (item.toversionid as number) || null,
            fkkeywordgroupid: (item.fkkeywordgroupid as string) || null,
        }))

        const payload = {
            transactioncode: null,
            calcstep: config.calcstep || 'NBQUOTE',
            productid: pid,
            companycode: config.companycode,
            lob: config.lob || 'HLTH',
            sublob: config.sublob || 'TERM',
            prodtype: null,
            productkeywordvalues,
        }

        const response = await apiClient.post<ApiResponse<{ message: string }>>(
            API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.UPSERT_VALUE,
            payload
        )

        return response?.data?.statusCode === 200
    }

    static async getFamilyComboData(
        productid?: string
    ): Promise<FamilyComboResponse> {
        const config = getSelectedConfig()
        const pid = productid || config.productid
        const companycode = config.companycode

        const response = await apiClient.post<ApiResponse<CommonCrudResponse>>(
            API_ENDPOINTS.COMMON.COMMON_CRUD_OPERATION,
            {
                req: {
                    tablename: 'productkeywordvalue',
                    conditions: `keyword ='FAMILYID' AND productid = '${pid}' AND companycode='${companycode}'`,
                    filterparam: {
                        StartFrom: '0',
                        NoOfRecord: '200',
                        skipcompanycodefilter: true,
                    },
                    databasename: 'productconfig',
                },
                methodname: 'GetData',
                param: {
                    '0': {
                        key: 'servicecode',
                        value: 'PRODUCTCONFIG',
                    },
                },
            }
        )

        const rawData = response?.data as unknown as Record<string, unknown>

        const item1 =
            (rawData?.response as Record<string, unknown>)?.Item1 ||
            rawData?.Item1 ||
            (rawData?.response as Record<string, unknown>) ||
            rawData

        const datatableresponse =
            ((item1 as Record<string, unknown>)
                ?.datatableresponse as FamilyComboItem[]) || []

        const statusCode =
            (rawData?.statusCode as number) === 200 ||
            ((item1 as Record<string, unknown>)?.status as string) ===
                'Success' ||
            (Array.isArray(datatableresponse) && datatableresponse.length > 0)
                ? 200
                : 500

        return {
            statusCode,
            statusMsg:
                (rawData?.statusMsg as string) ||
                ((
                    (
                        (item1 as Record<string, unknown>)?.message as unknown[]
                    )?.[0] as Record<string, unknown>
                )?.value as string) ||
                '',
            response: datatableresponse,
        }
    }
}
