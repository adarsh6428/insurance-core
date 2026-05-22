/**
 * GHI Service Utilities
 * Shared helpers for GHI service request construction
 */
import { GHI_PRODUCT, GHI_PROD_TYPE } from '../constants/ghi'
import { getUser } from '@/store/authStore'
import { getSelectedConfig } from '@/utils/apiClient'
import { storage } from '@/hooks/useStorage'

interface IGHIProductParams {
    productid: number
    prodtype: typeof GHI_PROD_TYPE
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
}

interface IGHIBaseParams extends IGHIProductParams {
    companycode: string
    userid: string | undefined
}

/** GHI product identification fields for SaveQuotation-style APIs */
export function getGHIProductParams(): IGHIProductParams {
    const sessionConfig = storage.getData<{
        productid?: number | string | null
    }>('selectedConfig')
    return {
        productid: Number(sessionConfig?.productid),
        prodtype: GHI_PROD_TYPE,
        lob: GHI_PRODUCT.LOB,
        sublob: GHI_PRODUCT.SUBLOB,
        transactioncode: GHI_PRODUCT.TRANSACTION_CODE,
        calcstep: GHI_PRODUCT.CALC_STEP,
    }
}

/** GHI product params + companycode + userid */
export function getGHIBaseParams(): IGHIBaseParams {
    return {
        ...getGHIProductParams(),
        companycode: getSelectedConfig().companycode,
        userid: getUser()?.id,
    }
}
