/** Key definition from the Define Keys panel (keyword + comparor) */
export interface ISubSourceKey {
    keyword: string
    comparor: string
    label?: string
    options?: { value: string; label: string }[]
}

/** Form data for creating a sub-source */
export interface ISubSourceFormData {
    subSourceName: string
    keyValues: Record<string, string>
}

/** Payload for saving a sub-source via API */
export interface ISaveSubSourcePayload {
    sourceId: string
    subSourceName: string
    keyValues: Record<string, string>
    companycode: string
    addedby: string
}
