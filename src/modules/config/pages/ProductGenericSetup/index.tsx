import { Package } from 'lucide-react'
import { useState, useMemo } from 'react'
import { useLocation } from 'react-router-dom'

import { ListingHeader } from '@/components/ui'
import { Card } from '@/components/ui/Card'
import { Tabs } from '@/components/ui/Tabs'
import { useTranslation } from '@/context/LanguageContext'
import type { ProductSetupTabType } from '@/modules/config/types/ProductGenericSetup/types'
import { getSelectedConfig } from '@/store/authStore'
import { logger } from '@/utils/logger'

import { AddOnManagementTab } from './tabs/AddOnManagement'
import { BasicInformation } from './tabs/BasicInformation'
import { CoverageTypeTab } from './tabs/CoverageType'
import { FundMappingTab } from './tabs/FundMapping'
import { GeographyTab } from './tabs/Geography'
import { InputTab } from './tabs/Input'
import { PTPPTMaster } from './tabs/PTPPTMaster'
import { PolicyTermTab } from './tabs/PolicyTerm'
import { RelationshipTab } from './tabs/Relationship'
import { RiskCoverageTab } from './tabs/RiskCoverageMapping'

/* -------------------------------------------------------------------------- */
/*                          LOB-based Tab Configuration                        */
/* -------------------------------------------------------------------------- */

const COMMON_TABS: { id: ProductSetupTabType; label: string }[] = [
    { id: 'basic', label: 'Basic Information' },
    { id: 'input', label: 'Input' },
    { id: 'risk', label: 'Risk & Coverage' },
]

const LOB_TABS: Record<string, { id: ProductSetupTabType; label: string }[]> = {
    HLTH: [
        { id: 'coverage', label: 'Coverage Type' },
        { id: 'policyterm', label: 'Policy Term' },
        { id: 'relationship', label: 'Relationship' },
        { id: 'geography', label: 'Geography' },
        { id: 'addon', label: 'Rider' },
    ],
    LIFE: [
        { id: 'ptppt', label: 'PT/PPT Master' },
        { id: 'fund', label: 'Fund Mapping' },
        { id: 'addon', label: 'Add-On Management' },
    ],
}

export const ProductGenericSetup: React.FC = () => {
    const { t } = useTranslation()
    const location = useLocation()
    const navState = location.state as { tab?: ProductSetupTabType } | null
    const [activeTab, setActiveTab] = useState<ProductSetupTabType>(
        navState?.tab ?? 'basic'
    )
    const { lob } = getSelectedConfig()

    const tabs = useMemo(() => {
        const lobSpecificTabs = LOB_TABS[lob ?? ''] ?? []
        return [...COMMON_TABS, ...lobSpecificTabs]
    }, [lob])

    const handleSave = (data: unknown) => {
        logger.info('ProductSetup', 'Saving product configuration', data)
    }

    const renderActiveTab = () => {
        switch (activeTab) {
            case 'basic':
                return <BasicInformation onSave={handleSave} />
            case 'input':
                return <InputTab onSave={handleSave} />
            case 'ptppt':
                return <PTPPTMaster onSave={handleSave} />
            case 'fund':
                return <FundMappingTab onSave={handleSave} />
            case 'risk':
                return <RiskCoverageTab onSave={handleSave} />
            case 'addon':
                return <AddOnManagementTab onSave={handleSave} />
            case 'coverage':
                return <CoverageTypeTab onSave={handleSave} />
            case 'policyterm':
                return <PolicyTermTab onSave={handleSave} />
            case 'relationship':
                return <RelationshipTab onSave={handleSave} />
            case 'geography':
                return <GeographyTab onSave={handleSave} />
            default:
                return null
        }
    }

    return (
        <div className="flex flex-col h-[calc(100vh-8rem)] overflow-hidden bg-gray-50 dark:bg-slate-900">
            {/* Fixed Header */}
            <div className="w-full shrink-0 pt-0 pb-0 sm:pb-3">
                <ListingHeader
                    title={t(
                        'config.products.genericSetup',
                        'Product Generic Setup'
                    )}
                    subtitle={t(
                        'config.products.genericSetupSubtitle',
                        'Configure product settings, inputs, and mappings'
                    )}
                    icon={Package}
                    hiddenControls={['search', 'filter', 'sort']}
                />
            </div>

            {/* Fixed Tabs */}
            <div className="w-full shrink-0 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 overflow-x-auto scrollbar-hide">
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={(tab) => setActiveTab(tab as ProductSetupTabType)}
                    variant="default"
                    fullWidth
                    className="px-2 sm:px-4"
                />
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto scrollbar-hide mt-2 sm:mt-3 pb-4">
                <Card className="p-2 sm:p-4" variant="elevated">
                    {renderActiveTab()}
                </Card>
            </div>
        </div>
    )
}
