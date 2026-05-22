import { getSelectedConfig } from '@/store/authStore'

/**
 * Build fieldsToMatch dynamically from non-null selectedConfig values.
 * LOBLEVEL → ['lob'], PRODUCTLEVEL → all non-null config fields, default → []
 */
export function buildFieldsToMatch(): string[] {
    const config = getSelectedConfig()
    if (config.from === 'LOBLEVEL') return ['lob']
    if (config.from === 'PRODUCTLEVEL') {
        const fields: string[] = []
        if (config.productid) fields.push('productid')
        if (config.lob) fields.push('lob')
        if (config.sublob) fields.push('sublob')
        if (config.transactioncode) fields.push('transactioncode')
        if (config.calcstep) fields.push('calcstep')
        if (config.prodtype) fields.push('prodtype')
        if (config.riderid != null) fields.push('riderid')
        return fields
    }
    return []
}
