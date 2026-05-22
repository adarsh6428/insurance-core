export interface ICustomProvisionProps {
    templateId: string
    companycode: string
}

export interface IKycOptionRow {
    key: string
    allowed: boolean
    minAttempts: string
    editable: boolean
}

export interface IDocumentRow {
    key: string
    label: string
    ocrAllowed: boolean
    minAttempts: string
}

export interface ICustomProvisionState {
    // KYC
    kycOptions: IKycOptionRow[]
    isKycNsdlRequired: boolean
    isPartnerKycEnabled: boolean
    journeyBehaviorNonPkyc: string
    // Landing Page
    isCallIconAllowed: boolean
    isShareIconAllowed: boolean
    showAgentProfileCode: boolean
    isKnowledgeBotAllowed: boolean
    isHomePageLinkAllowed: boolean
    chooseAllowedNavOptions: string[]
    isEmailIdNonMandatory: boolean
    // Payment and Mandate
    paymentOptionsAllowed: string
    oneMonthPremiumMonthlyMode: boolean
    autoPayMandatory: boolean
    renewalModesAllowed: string
    isPaylaterAllowed: boolean
    // Other Details
    spIccrAuthMode: string
    customerAuthMode: string
    enableUwFirstAssisted: boolean
    enableUwFirstNonAssisted: boolean
    enableIsnpCommission: boolean
    allowBackdating: boolean
    reverseLeadCreation: boolean
    passIdentifierCarequote: string
    showVmerEligibilityPopup: boolean
    documents: IDocumentRow[]
    // Marketing Assist
    isMarketingAssistAllowed: boolean
}
