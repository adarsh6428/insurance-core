import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import type {
    IDropdownOption,
    IDBExportDropdownOptions,
} from '@modules/config/types/ADMIN/dbExport.types'

// ============ FIELD VALUE CODES ============
const DBEXPORT_FIELD_VALUE_CODES = [
    { fieldvaluecode: 'REGCODEApp' },
    { fieldvaluecode: 'COMPANYMASTER' },
    { fieldvaluecode: 'LOB' },
    { fieldvaluecode: 'SUBLOB' },
    { fieldvaluecode: 'GETALLSCHEMA' },
    { fieldvaluecode: 'GETPROPOSALID' },
    { fieldvaluecode: 'GCMK' },
    { fieldvaluecode: 'APIMASTER' },
    { fieldvaluecode: 'TRANSACTIONMASTER' },
    { fieldvaluecode: 'GROUPMASTER' },
    { fieldvaluecode: 'MODULEFORMCODE' },
    { fieldvaluecode: 'productmaster' },
    { fieldvaluecode: 'MODL' },
]

interface IFieldMasterItem {
    mastertypecode: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    validoptions: any[]
}

async function fetchDBExportFieldMasters(): Promise<IFieldMasterItem[]> {
    const config = getSelectedConfig()
    const payload = {
        fieldvaluecode: DBEXPORT_FIELD_VALUE_CODES,
        param: {
            companycode: config.companycode ?? null,
            productid: null,
            riderid: null,
            lob: null,
            sublob: null,
            transactioncode: null,
            calcstep: null,
            effectivedate: null,
            prodtype: null,
            iscombine: true,
            isskipdefault: true,
            ratefiltertype: false,
        },
    }

    const response = await apiClient.post(
        API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS,
        payload
    )
    return response?.data?.response?.fieldvaluecoderesponse || []
}

// ============ HELPERS ============
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function findMaster(items: IFieldMasterItem[], code: string): any[] {
    const lower = code.toLowerCase()
    return (
        items.find((m) => m.mastertypecode?.toLowerCase() === lower)
            ?.validoptions || []
    )
}

function s(v: unknown): string {
    return v != null && v !== '' ? String(v) : ''
}

// ============ TYPE-SPECIFIC MAPPERS ============

// REGCODEApp: regname (display), regcode (value)
function toRegcodeOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'REGCODEApp')
        .filter((o) => s(o.regcode))
        .map((o) => ({
            value: s(o.regcode),
            label: s(o.regname) || s(o.regcode),
        }))
}

// COMPANYMASTER: companyname (display), companycode (value)
function toCompanyOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'COMPANYMASTER')
        .filter((o) => s(o.companycode))
        .map((o) => ({
            value: s(o.companycode),
            label: s(o.companyname) || s(o.companycode),
        }))
}

// LOB: display (display), code (value)
function toLobOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'LOB')
        .filter((o) => s(o.code))
        .map((o) => ({ value: s(o.code), label: s(o.display) || s(o.code) }))
}

// SUBLOB: display (display), code (value)
// meta.lob extracted from metadata JSON — used for LOB→SubLOB cascade filtering
function toSublobOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'SUBLOB')
        .filter((o) => s(o.code))
        .map((o) => {
            let lobMeta = ''
            try {
                const md = o.metadata ? JSON.parse(o.metadata) : {}
                lobMeta = s(md.lob)
            } catch {
                /* ignore parse errors */
            }
            return {
                value: s(o.code),
                label: s(o.display) || s(o.code),
                meta: { lob: lobMeta },
            }
        })
}

// GETALLSCHEMA: schemaname (both display and value)
function toSchemaOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'GETALLSCHEMA')
        .filter((o) => s(o.schemaname))
        .map((o) => ({ value: s(o.schemaname), label: s(o.schemaname) }))
}

// GETPROPOSALID: keywordgroupname (display), keywordgroupid (value)
function toProposalIdOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'GETPROPOSALID')
        .filter((o) => s(o.keywordgroupid))
        .map((o) => ({
            value: s(o.keywordgroupid),
            label: s(o.keywordgroupname) || s(o.keywordgroupid),
        }))
}

// GCMK: keyworddisplay (display), keywordvalue (value)
function toCalcStepOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'GCMK')
        .filter((o) => s(o.keywordvalue))
        .map((o) => ({
            value: s(o.keywordvalue),
            label: s(o.keyworddisplay) || s(o.keywordvalue),
        }))
}

// APIMASTER: apiname (display), apicode (value)
function toApiOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'APIMASTER')
        .filter((o) => s(o.apicode))
        .map((o) => ({
            value: s(o.apicode),
            label: s(o.apiname) || s(o.apicode),
        }))
}

// TRANSACTIONMASTER: "transactionname (transactioncode)" (display), transactioncode (value)
function toTransactionCodeOptions(
    items: IFieldMasterItem[]
): IDropdownOption[] {
    return findMaster(items, 'TRANSACTIONMASTER')
        .filter((o) => s(o.transactioncode))
        .map((o) => {
            const name = s(o.transactionname)
            const code = s(o.transactioncode)
            return { value: code, label: name ? `${name} (${code})` : code }
        })
}

// GROUPMASTER: stepname (display), stepcode (value)
function toStepCodeOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'GROUPMASTER')
        .filter((o) => s(o.stepcode))
        .map((o) => ({
            value: s(o.stepcode),
            label: s(o.stepname) || s(o.stepcode),
        }))
}

// MODULEFORMCODE: "moduleformname (moduleformcode)" (display), moduleformcode (value)
// meta.module = o.module (parent module code) — used for Module→ModuleFormCode cascade
function toModuleFormCodeOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'MODULEFORMCODE')
        .filter((o) => s(o.moduleformcode))
        .map((o) => {
            const code = s(o.moduleformcode)
            const name = s(o.moduleformname)
            const module = s(o.module) || s(o.modulename) || ''
            return {
                value: code,
                label: name ? `${name} (${code})` : code,
                meta: { module },
            }
        })
}

// productmaster: productname (display), productid (value)
// Handles both response shapes (productid-based and productcode-based)
// meta.lob and meta.sublob stored for LOB/SubLOB cascade filtering in the UI
function toProductOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'productmaster')
        .filter((o) => s(o.productid) || s(o.productcode))
        .map((o) => {
            const id = s(o.productid) || s(o.productcode)
            const name = s(o.productname)
            const code = s(o.productcode)
            const label = name
                ? code && code !== id
                    ? `${name} (${code})`
                    : name
                : id
            return {
                value: id,
                label,
                meta: { lob: s(o.lob), sublob: s(o.sublob) },
            }
        })
}

// MODL: display or "modulename (modulecode)" (display), code or modulecode (value)
// Handles both generic {code, display} and entity-specific {modulename, modulecode} shapes
function toModuleOptions(items: IFieldMasterItem[]): IDropdownOption[] {
    return findMaster(items, 'MODL')
        .filter((o) => s(o.code) || s(o.modulecode))
        .map((o) => {
            const value = s(o.code) || s(o.modulecode)
            const display = s(o.display)
            const modulename = s(o.modulename)
            const modulecode = s(o.modulecode)
            const label =
                display ||
                (modulename
                    ? `${modulename}${modulecode ? ` (${modulecode})` : ''}`
                    : value)
            return { value, label }
        })
}

// ============ HOOK ============
export function useDBExportFieldMasters(): IDBExportDropdownOptions {
    const { data = [], isLoading } = useQuery({
        queryKey: ['dbexport-field-masters'],
        queryFn: fetchDBExportFieldMasters,
        staleTime: 30 * 60 * 1000,
    })

    const regcodeOptions = useMemo(() => toRegcodeOptions(data), [data])
    const companyOptions = useMemo(() => toCompanyOptions(data), [data])
    const lobOptions = useMemo(() => toLobOptions(data), [data])
    const sublobOptions = useMemo(() => toSublobOptions(data), [data])
    const schemaNameOptions = useMemo(() => toSchemaOptions(data), [data])
    const proposalIdOptions = useMemo(() => toProposalIdOptions(data), [data])
    const calcStepOptions = useMemo(() => toCalcStepOptions(data), [data])
    const apiOptions = useMemo(() => toApiOptions(data), [data])
    const transactionCodeOptions = useMemo(
        () => toTransactionCodeOptions(data),
        [data]
    )
    const stepCodeOptions = useMemo(() => toStepCodeOptions(data), [data])
    const moduleFormCodeOptions = useMemo(
        () => toModuleFormCodeOptions(data),
        [data]
    )
    const productOptions = useMemo(() => toProductOptions(data), [data])
    const moduleOptions = useMemo(() => toModuleOptions(data), [data])

    const dataOptions = useMemo(
        () => [
            { label: 'DML', value: 'DML' },
            { label: 'DDL', value: 'DDL' },
            { label: 'ALL', value: 'ALL' },
        ],
        []
    )

    return {
        regcodeOptions,
        companyOptions,
        lobOptions,
        sublobOptions,
        schemaNameOptions,
        proposalIdOptions,
        calcStepOptions,
        apiOptions,
        transactionCodeOptions,
        stepCodeOptions,
        moduleFormCodeOptions,
        productOptions,
        moduleOptions,
        dataOptions,
        isLoading,
    }
}
