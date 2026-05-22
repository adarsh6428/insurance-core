// ─── Company-wise field visibility config ────────────────────────────────────
// Add a new entry per companycode to show/hide fields.
// If a companycode is not listed, DEFAULT_CONFIG applies.

export interface ICustomProvisionFieldConfig {
    // KYC
    showKycTable: boolean
    showIsKycNsdlRequired: boolean
    showIsPartnerKycEnabled: boolean
    // Landing Page
    showIsCallIconAllowed: boolean
    showIsShareIconAllowed: boolean
    showShowAgentProfileCode: boolean
    showIsKnowledgeBotAllowed: boolean
    showIsHomePageLinkAllowed: boolean
    showChooseAllowedNavOptions: boolean
    showIsEmailIdNonMandatory: boolean
    // Payment and Mandate
    showPaymentOptionsAllowed: boolean
    showOneMonthPremium: boolean
    showAutoPayMandatory: boolean
    showRenewalModesAllowed: boolean
    showIsPaylaterAllowed: boolean
    // Other Details
    showSpIccrAuthMode: boolean
    showCustomerAuthMode: boolean
    showEnableUwFirstAssisted: boolean
    showEnableUwFirstNonAssisted: boolean
    showEnableIsnpCommission: boolean
    showAllowBackdating: boolean
    showReverseLeadCreation: boolean
    showPassIdentifierCarequote: boolean
    showVmerEligibilityPopup: boolean
    showDocumentTable: boolean
    // Marketing Assist
    showMarketingAssist: boolean
}

const DEFAULT_CONFIG: ICustomProvisionFieldConfig = {
    showKycTable: true,
    showIsKycNsdlRequired: true,
    showIsPartnerKycEnabled: true,
    showIsCallIconAllowed: true,
    showIsShareIconAllowed: true,
    showShowAgentProfileCode: true,
    showIsKnowledgeBotAllowed: true,
    showIsHomePageLinkAllowed: true,
    showChooseAllowedNavOptions: true,
    showIsEmailIdNonMandatory: true,
    showPaymentOptionsAllowed: true,
    showOneMonthPremium: true,
    showAutoPayMandatory: true,
    showRenewalModesAllowed: true,
    showIsPaylaterAllowed: true,
    showSpIccrAuthMode: true,
    showCustomerAuthMode: true,
    showEnableUwFirstAssisted: true,
    showEnableUwFirstNonAssisted: true,
    showEnableIsnpCommission: true,
    showAllowBackdating: true,
    showReverseLeadCreation: true,
    showPassIdentifierCarequote: true,
    showVmerEligibilityPopup: true,
    showDocumentTable: true,
    showMarketingAssist: true,
}

// Per-company overrides — only list the fields that differ from DEFAULT_CONFIG
const COMPANY_OVERRIDES: Record<
    string,
    Partial<ICustomProvisionFieldConfig>
> = {
    balic: {
        showVmerEligibilityPopup: true,
        showDocumentTable: true,
    },
    // Add more company codes here as needed
    // example_company: { showDocumentTable: false, showMarketingAssist: false },
}

export const getFieldConfig = (
    companycode: string
): ICustomProvisionFieldConfig => {
    const override = COMPANY_OVERRIDES[companycode?.toLowerCase()] ?? {}
    return { ...DEFAULT_CONFIG, ...override }
}
