import {
    Database,
    Settings2,
    Activity,
    Zap,
    Layers,
    Layout,
    FileText,
    GitBranch,
} from 'lucide-react'
import type { SelectedConfig } from '@/store/authStore'
import type { ConfigSectionProps } from '../../types/LobSetup/ui.types'
import type { BaseSetupConfigParams } from '../../types/LobSetup/lobSetup.types'

export const getBaseSetupConfig = ({
    t,
    navigate,
    selectedConfig,
    setSelectedConfig,
    productContext,
    parentLobId,
    id,
    isProductMode,
}: BaseSetupConfigParams) => {
    const handleNavigation = (
        target: string,
        overrides: Partial<SelectedConfig> & {
            navState?: Record<string, unknown>
        } = {}
    ) => {
        const { navState, ...configOverrides } = overrides
        // Start with current selectedConfig to preserve all fields by default
        const nextConfig = { ...selectedConfig }

        if (productContext) {
            const pType =
                productContext.producttype ||
                (productContext as unknown as { prodtype: string }).prodtype ||
                'PRODUCT'
            const isRider = pType === 'RIDER'
            nextConfig.lob = productContext?.lobcode
            nextConfig.sublob = productContext?.sublobcode || null
            nextConfig.productid = isRider ? null : productContext?.productid
            nextConfig.productname = productContext?.productname
            nextConfig.prodtype = pType
            nextConfig.riderid = isRider ? productContext?.productid : null
        } else if (isProductMode) {
            // Product mode but no state (probably refresh)
            // Update productid from URL if available, but keep others from selectedConfig
            if (id) {
                const isRider = nextConfig.prodtype === 'RIDER'
                const cleanId = id.replace(/^PROD/, '')
                nextConfig.productid = isRider ? null : cleanId
                nextConfig.riderid = isRider ? cleanId : null
            }
        } else {
            // LOB/Sub-LOB mode
            const isAllLob = id === 'ALL'
            nextConfig.lob = isAllLob
                ? null
                : parentLobId || id || nextConfig?.lob
            nextConfig.sublob = isAllLob ? null : parentLobId ? id : null

            // Moving into LOB context usually means we are NOT in a specific product
            nextConfig.productid = null
            nextConfig.productname = null
            nextConfig.prodtype = null
            nextConfig.riderid = null
            nextConfig.transactionname = null
            nextConfig.versionid = null
            nextConfig.ratetype = null
        }

        // Apply shared defaults for this setup flow (skip for ALL lob)
        if (id !== 'ALL') {
            nextConfig.transactioncode = 'ISSU'
            nextConfig.calcstep = 'NBQUOTE'
        }

        // Apply specific overrides (like ratetype: 'MASTER')
        Object.assign(nextConfig, configOverrides)

        setSelectedConfig(nextConfig)
        navigate(target, navState ? { state: navState } : undefined)
    }

    const isAllLob = id === 'ALL'

    const lobConfigData: ConfigSectionProps[] = [
        {
            title: t(
                'config.baseSetup.sections.premiumCore',
                'PREMIUM & CORE MODULES'
            ),
            icon: Database,
            items: [
                {
                    label: t('config.baseSetup.items.baseSetup', 'Base Setup'),
                    icon: Settings2,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.master',
                                'Master'
                            ),
                            onClick: () =>
                                handleNavigation(
                                    '/config/lob-setup/masters?tab=custom',
                                    { ratetype: 'MASTER' }
                                ),
                        },
                        {
                            label: t('config.baseSetup.actions.input', 'Input'),
                            onClick: () => handleNavigation('/config/keywords'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.riskCoverage',
                                'Risk-coverage setup'
                            ),
                            onClick: () =>
                                handleNavigation('/config/risk-coverage'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.calculation',
                                'Calculation'
                            ),
                            onClick: () => handleNavigation('/config/formulas'),
                        },
                        ...(isAllLob
                            ? [
                                  {
                                      label: t(
                                          'config.baseSetup.actions.keywordSet',
                                          'Keyword Set'
                                      ),
                                      onClick: () =>
                                          handleNavigation(
                                              '/config/keyword-sets'
                                          ),
                                  },
                              ]
                            : []),
                    ],
                },
                {
                    label: t(
                        'config.baseSetup.items.rateConfig',
                        'Rate Configuration'
                    ),
                    icon: Activity,
                    actions: [
                        {
                            label: t('config.baseSetup.actions.rate', 'Rate'),
                            onClick: () =>
                                handleNavigation('/config/rate-tables'),
                        },
                    ],
                },
                {
                    label: t(
                        'config.baseSetup.items.genericValidation',
                        'Generic Validation setup'
                    ),
                    icon: Zap,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.generic',
                                'Generic'
                            ),
                            onClick: () =>
                                handleNavigation(
                                    '/config/validation-rules?mode=generic'
                                ),
                        },
                    ],
                },
                {
                    label: t(
                        'config.baseSetup.items.riderRules',
                        'Rider Rules Setup'
                    ),
                    icon: Layers,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.riderSetup',
                                'Rider Setup'
                            ),
                            onClick: () =>
                                handleNavigation(
                                    '/config/validation-rules?mode=rider'
                                ),
                        },
                    ],
                },
            ],
        },
        {
            title: t(
                'config.baseSetup.sections.businessFlows',
                'BUSINESS FLOWS'
            ),
            icon: Layout,
            items: [
                {
                    label: t(
                        'config.baseSetup.items.proposalForm',
                        'Proposal Form'
                    ),
                    icon: FileText,
                    actions: [
                        {
                            label: t('config.baseSetup.actions.setup', 'Setup'),
                            onClick: () =>
                                handleNavigation('/config/mapproposal', {
                                    calcstep: 'PROP',
                                }),
                        },
                    ],
                },
                {
                    label: t('config.baseSetup.items.stpRule', 'STP Rule'),
                    icon: Zap,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.rulesGroupsSets',
                                'Rules/Groups/Sets'
                            ),
                            onClick: () =>
                                handleNavigation('/config/stp-rules/rules'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.mapping',
                                'Mapping'
                            ),
                            onClick: () =>
                                handleNavigation('/config/stp-rules/mapping'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.medicalGrid',
                                'Medical Grid'
                            ),
                            onClick: () =>
                                handleNavigation(
                                    '/config/stp-rules/medical-grid'
                                ),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.sources',
                                'Sources'
                            ),
                            onClick: () =>
                                handleNavigation('/config/stp-rules/sources'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.templates',
                                'Templates'
                            ),
                            onClick: () =>
                                handleNavigation('/config/stp-rules/templates'),
                        },
                    ],
                },
                {
                    label: t(
                        'config.baseSetup.items.calculation',
                        'Calculation'
                    ),
                    icon: Settings2,
                    actions: [
                        {
                            label: t('config.baseSetup.actions.setup', 'Setup'),
                            onClick: () => handleNavigation('/config/formulas'),
                        },
                    ],
                },
            ],
        },
    ]

    const productConfigData: ConfigSectionProps[] = [
        {
            title: t('config.baseSetup.sections.quoteModule', 'QUOTE MODULE'),
            icon: FileText,
            items: [
                {
                    label: t('config.baseSetup.items.baseSetup', 'Base Setup'),
                    icon: Settings2,
                    actions: [
                        {
                            label: t('config.baseSetup.actions.setup', 'Setup'),
                            onClick: () =>
                                handleNavigation('/config/generic-setup'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.masters',
                                'Masters'
                            ),
                            onClick: () =>
                                handleNavigation('/config/rate-tables', {
                                    ratetype: 'MASTER',
                                }),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.coverageRisk',
                                'Coverage and risk item'
                            ),
                            onClick: () =>
                                handleNavigation('/config/generic-setup', {
                                    navState: { tab: 'risk' },
                                }),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.addOn',
                                'Add on Management'
                            ),
                            onClick: () =>
                                handleNavigation('/config/generic-setup', {
                                    navState: { tab: 'addon' },
                                }),
                        },
                    ],
                },
                {
                    label: t(
                        'config.baseSetup.items.premiumSetup',
                        'Premium Setup'
                    ),
                    icon: Activity,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.inputListing',
                                'Input listing'
                            ),
                            onClick: () => handleNavigation('/config/keywords'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.rateTable',
                                'Rate Table'
                            ),
                            onClick: () =>
                                handleNavigation('/config/rate-tables', {
                                    ratetype: 'RATE',
                                }),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.calculation',
                                'Calculation'
                            ),
                            onClick: () => handleNavigation('/config/formulas'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.validation',
                                'Validation'
                            ),
                            onClick: () =>
                                handleNavigation('/config/validation-rules'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.apiMgmt',
                                'API Management'
                            ),
                            onClick: () =>
                                handleNavigation('/config/api-config'),
                        },
                        {
                            label: t(
                                'config.baseSetup.actions.testing',
                                'Testing'
                            ),
                            onClick: () =>
                                handleNavigation(
                                    `/config/products/${id}/base-setup/testing`
                                ),
                        },
                    ],
                },
                {
                    label: t('config.baseSetup.items.documents', 'Documents'),
                    icon: FileText,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.documents',
                                'Documents'
                            ),
                            onClick: () =>
                                handleNavigation('/config/doc-config'),
                        },
                    ],
                },
            ],
        },
        {
            title: t('config.baseSetup.sections.proposalForm', 'PROPOSAL FORM'),
            icon: Layout,
            items: [
                {
                    label: t('config.baseSetup.items.baseForm', 'Base Form'),
                    icon: FileText,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.baseForm',
                                'Base Form'
                            ),
                            onClick: () =>
                                handleNavigation('/config/mapproposal', {
                                    calcstep: 'PROP',
                                }),
                        },
                    ],
                },
                {
                    label: t(
                        'config.baseSetup.items.apiMgmt',
                        'API Management'
                    ),
                    icon: Settings2,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.apiMgmt',
                                'API Management'
                            ),
                            onClick: () =>
                                handleNavigation('/config/api-config'),
                        },
                    ],
                },
                {
                    label: t('config.baseSetup.items.document', 'Document'),
                    icon: FileText,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.document',
                                'Document'
                            ),
                            onClick: () =>
                                handleNavigation('/config/doc-config', {
                                    calcstep: 'PROP',
                                }),
                        },
                    ],
                },
            ],
        },
        {
            title: t('config.baseSetup.sections.stp', 'STP'),
            icon: Zap,
            items: [
                {
                    label: t(
                        'config.baseSetup.items.stpRulesGroupsSets',
                        'Rules/Groups/Sets'
                    ),
                    icon: Zap,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.rulesGroupsSets',
                                'Rules/Groups/Sets'
                            ),
                            onClick: () =>
                                handleNavigation('/config/stp-rules/rules'),
                        },
                    ],
                },
                {
                    label: t('config.baseSetup.items.stpMapping', 'Mapping'),
                    icon: Zap,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.mapping',
                                'Mapping'
                            ),
                            onClick: () =>
                                handleNavigation('/config/stp-rules/mapping'),
                        },
                    ],
                },
                {
                    label: t(
                        'config.baseSetup.items.stpMedicalGrid',
                        'Medical Grid'
                    ),
                    icon: Zap,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.medicalGrid',
                                'Medical Grid'
                            ),
                            onClick: () =>
                                handleNavigation(
                                    '/config/stp-rules/medical-grid'
                                ),
                        },
                    ],
                },
                {
                    label: t('config.baseSetup.items.stpSources', 'Sources'),
                    icon: Zap,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.sources',
                                'Sources'
                            ),
                            onClick: () =>
                                handleNavigation('/config/stp-rules/sources'),
                        },
                    ],
                },
                {
                    label: t(
                        'config.baseSetup.items.stpTemplates',
                        'Templates'
                    ),
                    icon: Zap,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.templates',
                                'Templates'
                            ),
                            onClick: () =>
                                handleNavigation('/config/stp-rules/templates'),
                        },
                    ],
                },
            ],
        },
        {
            title: t('config.baseSetup.sections.workflow', 'WORKFLOW'),
            icon: GitBranch,
            items: [
                {
                    label: t('config.baseSetup.items.workflow', 'Workflow'),
                    icon: GitBranch,
                    actions: [
                        {
                            label: t(
                                'config.baseSetup.actions.workflow',
                                'Workflow'
                            ),
                            onClick: () =>
                                handleNavigation('/config/workflow-setup'),
                        },
                    ],
                },
            ],
        },
    ]

    return { lobConfigData, productConfigData }
}
