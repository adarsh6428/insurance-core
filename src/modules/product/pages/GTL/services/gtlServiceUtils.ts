/**
 * GTL Service Utilities
 * Shared helpers for GTL service request construction
 */
import { getUser } from '@/store/authStore'
import { getSelectedConfig } from '@/utils/apiClient'

import { GTL_PRODUCT, GTL_PROD_TYPE } from '../constants/gtl'

interface IGTLProductParams {
    productid: number
    prodtype: typeof GTL_PROD_TYPE
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
}

interface IGTLBaseParams extends IGTLProductParams {
    companycode: string
    userid: string | undefined
}

/** GTL product identification fields for SaveQuotation-style APIs */
export function getGTLProductParams(): IGTLProductParams {
    return {
        productid: GTL_PRODUCT.PRODUCT_ID,
        prodtype: GTL_PROD_TYPE,
        lob: GTL_PRODUCT.LOB,
        sublob: GTL_PRODUCT.SUBLOB,
        transactioncode: GTL_PRODUCT.TRANSACTION_CODE,
        calcstep: GTL_PRODUCT.CALC_STEP,
    }
}

/** GTL product params + companycode + userid */
export function getGTLBaseParams(): IGTLBaseParams {
    return {
        ...getGTLProductParams(),
        companycode: getSelectedConfig().companycode,
        userid: getUser()?.id,
    }
}
