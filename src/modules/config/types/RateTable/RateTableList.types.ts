export interface RateTableListProps {
    /** Use the new config list API instead of the standard list */
    useConfigApi?: boolean
    /** Hide the Add button and filter controls in the header */
    hideHeaderActions?: boolean
    /** Filter by editableby (e.g. 'UW') */
    editableby?: string
    /** Override the default View action (e.g. navigate to a different page) */
    onViewOverride?: (item: import('../index').RateTableConfig) => void
    /** Parameters for the config API */
    configApiParams?: {
        productid: number | string | null
        riderid?: number | string | null
        lob: string | null
        sublob: string | null
        transactioncode: string | null
        calcstep: string | null
        effectivedate?: string | null
        prodtype: string | null
        companycode: string
        versionid: string | null
        fieldsToMatch: string[]
        ratetype: string
        fromEffectiveDate?: string
        toEffectiveDate?: string
        skipDateFilter?: boolean
    }
}
