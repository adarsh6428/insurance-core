/**
 * Config Module Navigation Configuration
 *
 * Navigation structure for the Config module (Product Configuration).
 * Includes: Dashboard, Products, Keywords, Rate Tables, Formulas, Validation Rules
 *
 * NOTE: Access is controlled by backend template (licencemoduleuimap).
 * Translation keys follow module-prefixed pattern: config.nav.*
 */
import {
    Box,
    ClipboardCheck,
    Database,
    FileCode,
    FileText,
    FolderTree,
    Users,
    GitBranch,
    GitMerge,
    Grid3X3,
    HardDrive,
    History,
    LayoutDashboard,
    Layers,
    Lightbulb,
    Map,
    PercentSquare,
    Settings,
    ShieldCheck,
    Link2,
    Settings2,
    TestTube,
    Zap,
    Calculator,
    FileCog,
} from 'lucide-react'

import type { ModuleNavGroup } from '@/types/module.types'

export const configNavGroups: ModuleNavGroup[] = [
    {
        id: 'overview',
        titleKey: 'config.nav.groups.overview',
        icon: LayoutDashboard,
        defaultExpanded: true,
        items: [
            {
                id: 'configDashboard',
                path: '/config',
                translationKey: 'config.nav.dashboard',
                icon: LayoutDashboard,
            },
        ],
    },
    {
        id: 'genericConfig',
        titleKey: 'config.nav.groups.genericConfig',
        icon: Settings2,
        defaultExpanded: true,
        items: [
            {
                id: 'apiConfig',
                path: '/config/api-config',
                translationKey: 'config.nav.apiConfig',
                icon: Link2,
            },
            {
                id: 'docConfig',
                path: '/config/doc-config',
                translationKey: 'config.nav.docConfig',
                icon: FileCog,
            },
        ],
    },
    {
        id: 'configuration',
        titleKey: 'config.nav.groups.configuration',
        icon: Settings,
        defaultExpanded: true,
        items: [
            {
                id: 'lobSetup',
                path: '/config/lob-setup',
                translationKey: 'config.nav.lobSetup',
                icon: Layers,
            },
            {
                id: 'productSetup',
                path: '/config/product-setup',
                translationKey: 'config.nav.productSetup',
                icon: Box,
            },
            {
                id: 'accountingSetup',
                path: '/config/accounting-setup',
                translationKey: 'config.nav.accountingSetup',
                icon: Calculator,
            },
        ],
    },
    {
        id: 'sourceConfig',
        titleKey: 'config.nav.groups.sourceConfig',
        icon: FolderTree,
        defaultExpanded: true,
        items: [
            {
                id: 'partnerConfig',
                path: '/config/partner-config',
                translationKey: 'config.nav.partnerConfig',
                icon: Users,
            },
            {
                id: 'source',
                path: '/config/source',
                translationKey: 'config.nav.source',
                icon: Database,
            },
            {
                id: 'template',
                path: '/config/template',
                translationKey: 'config.nav.template',
                icon: FileCode,
            },
        ],
    },
    {
        id: 'stpRules',
        titleKey: 'STP Rules',
        icon: Zap,
        items: [
            {
                id: 'stpRulesGroupsSets',
                path: '/config/stp-rules/rules',
                translationKey: 'Rules/Groups/Sets',
                icon: GitMerge,
            },
            {
                id: 'Mapping',
                path: '/config/stp-rules/mapping',
                translationKey: 'Mapping',
                icon: Map,
            },
            {
                id: 'Medical Grid',
                path: '/config/stp-rules/medical-grid',
                translationKey: 'Medical Grid',
                icon: Grid3X3,
            },
            {
                id: 'Sources',
                path: '/config/stp-rules/sources',
                translationKey: 'Sources',
                icon: Database,
            },
            {
                id: 'stpTemplate',
                path: '/config/stp-rules/templates',
                translationKey: 'Template',
                icon: FileCode,
            },
        ],
    },
    {
        id: 'workflowSetup',
        titleKey: 'Workflow Setup',
        icon: GitBranch,
        items: [
            {
                id: 'workflowSetupList',
                path: '/config/workflow-setup',
                translationKey: 'Functional Workflow',
                icon: GitBranch,
            },
        ],
    },
    {
        id: 'uw',
        titleKey: 'UW Configuration',
        icon: ClipboardCheck,
        items: [
            {
                id: 'uwRates',
                path: '/config/uw/rates',
                translationKey: 'Rates',
                icon: PercentSquare,
            },
            {
                id: 'uwValidations',
                path: '/config/uw/validations',
                translationKey: 'Validations',
                icon: ShieldCheck,
            },
        ],
    },
    {
        id: 'tools',
        titleKey: 'config.nav.groups.tools',
        icon: TestTube,
        items: [
            {
                id: 'termsAndConditions',
                path: '/config/terms-and-conditions',
                translationKey: 'config.nav.termsAndConditions',
                icon: FileText,
            },
            {
                id: 'suitability',
                path: '/config/suitability',
                translationKey: 'config.nav.suitability',
                icon: Lightbulb,
            },
            {
                id: 'testing',
                path: '/config/testing',
                translationKey: 'config.nav.testing',
                icon: TestTube,
            },
            {
                id: 'versions',
                path: '/config/versions',
                translationKey: 'config.nav.versions',
                icon: History,
            },
        ],
    },
    {
        id: 'admin',
        titleKey: 'config.nav.groups.admin',
        icon: Layers,
        defaultExpanded: true,
        items: [
            {
                id: 'cache',
                path: '/config/cache',
                translationKey: 'config.nav.cache',
                icon: Database,
            },
            {
                id: 'settings',
                path: '/config/settings',
                translationKey: 'config.nav.settings',
                icon: Settings,
            },
            {
                id: 'dbExport',
                path: '/config/admin/db-export',
                translationKey: 'config.nav.dbExport',
                icon: HardDrive,
            },
        ],
    },
]
