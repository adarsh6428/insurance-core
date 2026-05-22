import { useEffect, useRef, useState } from 'react'

import { useAuthStore } from '@/store/authStore'
import { toast } from '@/utils/toast'

import {
    saveTemplateCustomConfig,
    useGetTemplateCustomConfig,
} from '../../../services/Template/templateService'
import type {
    IKycDataItem,
    IOcrDocItem,
    ISaveTemplateCustomConfigItem,
    ITemplateCustomConfigItem,
} from '../../../types/Template/template.types'
import type {
    ICustomProvisionState,
    IDocumentRow,
    IKycOptionRow,
} from '../../../types/Template/customProvision.types'

// ─── Defaults ─────────────────────────────────────────────────────────────────

const DEFAULT_DOCUMENTS: IDocumentRow[] = [
    { key: 'Aadhaar', label: 'Aadhaar', ocrAllowed: false, minAttempts: '0' },
    { key: 'Voter ID', label: 'Voter ID', ocrAllowed: false, minAttempts: '0' },
    { key: 'PAN', label: 'PAN', ocrAllowed: false, minAttempts: '0' },
    {
        key: 'Driving Licence',
        label: 'Driving Licence',
        ocrAllowed: false,
        minAttempts: '0',
    },
    { key: 'Passport', label: 'Passport', ocrAllowed: false, minAttempts: '0' },
]

const DEFAULT_KYC_OPTIONS: IKycOptionRow[] = [
    { key: 'EKYC', allowed: false, minAttempts: '', editable: false },
    { key: 'CKYC', allowed: false, minAttempts: '', editable: false },
]

const DEFAULT_STATE: ICustomProvisionState = {
    kycOptions: DEFAULT_KYC_OPTIONS,
    isKycNsdlRequired: false,
    isPartnerKycEnabled: false,
    journeyBehaviorNonPkyc: '',
    isCallIconAllowed: false,
    isShareIconAllowed: false,
    showAgentProfileCode: false,
    isKnowledgeBotAllowed: false,
    isHomePageLinkAllowed: false,
    chooseAllowedNavOptions: [],
    isEmailIdNonMandatory: false,
    paymentOptionsAllowed: '',
    oneMonthPremiumMonthlyMode: false,
    autoPayMandatory: false,
    renewalModesAllowed: '',
    isPaylaterAllowed: false,
    spIccrAuthMode: '',
    customerAuthMode: '',
    enableUwFirstAssisted: false,
    enableUwFirstNonAssisted: false,
    enableIsnpCommission: false,
    allowBackdating: false,
    reverseLeadCreation: false,
    passIdentifierCarequote: '',
    showVmerEligibilityPopup: false,
    documents: DEFAULT_DOCUMENTS,
    isMarketingAssistAllowed: false,
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const toBool = (val: string): boolean => val?.toLowerCase() === 'true'
const fromBool = (val: boolean): string => (val ? 'true' : '')

const parseApiResponse = (
    items: ITemplateCustomConfigItem[]
): ICustomProvisionState => {
    const map: Record<string, string> = {}
    for (const item of items) {
        map[item.journeycustomquescode] = item.journeycustomquesresp ?? ''
    }

    let kycOptions = DEFAULT_KYC_OPTIONS
    try {
        const raw = map['kycdata']
        if (raw) {
            const parsed: IKycDataItem[] = JSON.parse(raw)
            kycOptions = parsed.map((item) => ({
                key: item.type,
                allowed: item.isallowed,
                minAttempts: item.minattempts,
                editable: item.iseditable,
            }))
        }
    } catch {
        toast.error('Failed to parse KYC data')
    }

    let documents = DEFAULT_DOCUMENTS
    try {
        const raw = map['ocrdoclist']
        if (raw) {
            const parsed: IOcrDocItem[] = JSON.parse(raw)
            documents = parsed.map((item) => ({
                key: item.doctype,
                label: item.doctype,
                ocrAllowed: item.isallowed,
                minAttempts: item.minattempts,
            }))
        }
    } catch {
        toast.error('Failed to parse OCR document data')
    }

    return {
        kycOptions,
        isKycNsdlRequired: toBool(map['iskycnsdlrequired']),
        isPartnerKycEnabled: toBool(map['ispkycenabled']),
        journeyBehaviorNonPkyc: map['pkycjourneybehavior'] ?? '',
        isCallIconAllowed: toBool(map['calliconallowed']),
        isShareIconAllowed: toBool(map['shareiconallowed']),
        showAgentProfileCode: toBool(map['agentprofilecode']),
        isKnowledgeBotAllowed: toBool(map['knowledgebotallowed']),
        isHomePageLinkAllowed: toBool(map['homepagelinkallowed']),
        chooseAllowedNavOptions:
            map['navoptionsallowed']?.split(',')?.filter(Boolean) ?? [],
        isEmailIdNonMandatory: toBool(map['emailnonmandatory']),
        paymentOptionsAllowed: map['paymentoptionsallowed'] ?? '',
        oneMonthPremiumMonthlyMode: toBool(map['paymentmandate']),
        autoPayMandatory: toBool(map['autopaymandatory']),
        renewalModesAllowed: map['renewalmodesallowed'] ?? '',
        isPaylaterAllowed: toBool(map['ispaylaterallowed']),
        spIccrAuthMode: map['spiccrauthmode'] ?? '',
        customerAuthMode: map['custauthmode'] ?? '',
        enableUwFirstAssisted: toBool(map['uwfirstassisted']),
        enableUwFirstNonAssisted: toBool(map['uwfirstnonassisted']),
        enableIsnpCommission: toBool(map['enableisnpquest']),
        allowBackdating: toBool(map['isbackdate']),
        reverseLeadCreation: toBool(map['isreverseleadcreationrequired']),
        passIdentifierCarequote: map['carequoteidentifier'] ?? '',
        showVmerEligibilityPopup: toBool(map['vmereligibilitypopup']),
        documents,
        isMarketingAssistAllowed: toBool(map['marketingassistallowed']),
    }
}

/** Build updated journeycustomquesresp for each code from current UI state */
const buildRespMap = (
    provisionState: ICustomProvisionState
): Record<string, string> => ({
    kycdata: JSON.stringify(
        provisionState?.kycOptions?.map((kycOption) => ({
            type: kycOption.key,
            minattempts: kycOption.minAttempts,
            isallowed: kycOption.allowed,
            iseditable: kycOption.editable,
        })) ?? []
    ),
    iskycnsdlrequired: fromBool(provisionState?.isKycNsdlRequired),
    ispkycenabled: fromBool(provisionState?.isPartnerKycEnabled),
    pkycjourneybehavior: provisionState?.journeyBehaviorNonPkyc ?? '',
    calliconallowed: fromBool(provisionState?.isCallIconAllowed),
    shareiconallowed: fromBool(provisionState?.isShareIconAllowed),
    agentprofilecode: fromBool(provisionState?.showAgentProfileCode),
    knowledgebotallowed: fromBool(provisionState?.isKnowledgeBotAllowed),
    homepagelinkallowed: fromBool(provisionState?.isHomePageLinkAllowed),
    navoptionsallowed: provisionState?.chooseAllowedNavOptions?.join(',') ?? '',
    emailnonmandatory: fromBool(provisionState?.isEmailIdNonMandatory),
    paymentoptionsallowed: provisionState?.paymentOptionsAllowed ?? '',
    paymentmandate: fromBool(provisionState?.oneMonthPremiumMonthlyMode),
    autopaymandatory: fromBool(provisionState?.autoPayMandatory),
    renewalmodesallowed: provisionState?.renewalModesAllowed ?? '',
    ispaylaterallowed: fromBool(provisionState?.isPaylaterAllowed),
    spiccrauthmode: provisionState?.spIccrAuthMode ?? '',
    custauthmode: provisionState?.customerAuthMode ?? '',
    uwfirstassisted: fromBool(provisionState?.enableUwFirstAssisted),
    uwfirstnonassisted: fromBool(provisionState?.enableUwFirstNonAssisted),
    enableisnpquest: fromBool(provisionState?.enableIsnpCommission),
    isbackdate: fromBool(provisionState?.allowBackdating),
    isreverseleadcreationrequired: fromBool(
        provisionState?.reverseLeadCreation
    ),
    carequoteidentifier: provisionState?.passIdentifierCarequote ?? '',
    vmereligibilitypopup: fromBool(provisionState?.showVmerEligibilityPopup),
    ocrdoclist: JSON.stringify(
        provisionState?.documents?.map((document) => ({
            doctype: document.key,
            minattempts: document.minAttempts,
            isallowed: document.ocrAllowed,
        })) ?? []
    ),
    marketingassistallowed: fromBool(provisionState?.isMarketingAssistAllowed),
})

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useCustomProvision = (templateId: string, companycode: string) => {
    const { data, isLoading, isError, refetch } = useGetTemplateCustomConfig(
        templateId,
        companycode
    )

    const [state, setState] = useState<ICustomProvisionState>(DEFAULT_STATE)
    const [isSaving, setIsSaving] = useState(false)

    // Keep original API items so we can reuse uid/sequence/regcode on save
    const rawItemsRef = useRef<ITemplateCustomConfigItem[]>([])

    useEffect(() => {
        const items = data?.data?.response
        if (items && items.length > 0) {
            rawItemsRef.current = items
            setState(parseApiResponse(items))
        }
    }, [data])

    const set = <K extends keyof ICustomProvisionState>(
        key: K,
        value: ICustomProvisionState[K]
    ) => setState((prev) => ({ ...prev, [key]: value }))

    const handleSave = async () => {
        const user = useAuthStore.getState().user
        const addedby = user?.email ?? ''
        const respMap = buildRespMap(state)

        const list: ISaveTemplateCustomConfigItem[] = rawItemsRef.current.map(
            (item) => ({
                templatecustomconfiguid: item.templatecustomconfiguid,
                journeycustomquescode: item.journeycustomquescode,
                journeycustomquesresp:
                    respMap[item.journeycustomquescode] ??
                    item.journeycustomquesresp,
                metadata: null,
                sequence: item.sequence,
                fk_templateuid: templateId,
                regcode: item.regcode,
                addedby: item.addedby,
            })
        )

        setIsSaving(true)
        try {
            await saveTemplateCustomConfig({
                fk_templateuid: templateId,
                listsavetemplatecustomconfig: list,
                companycode,
                addedby,
                param: {
                    listsavetemplatecustomconfig: list,
                    addeddate: new Date().toISOString(),
                },
            })
            refetch()
        } finally {
            setIsSaving(false)
        }
    }

    return {
        state,
        set,
        isSaving,
        isLoading,
        isError,
        handleSave,
    }
}
