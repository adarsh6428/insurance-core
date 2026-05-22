import { useState, useMemo, useCallback } from 'react'

import { Tabs } from '@/components/ui/Tabs'
import { useTranslation } from '@/context/LanguageContext'
import type {
    ITabProps,
    FundSubTab,
} from '@/modules/config/types/ProductGenericSetup/types'

import { usegetMasterKeywordValue } from '../../../hooks/ProductGenericSetup/useGenericInput'
import { useFundMasterData } from '../../../hooks/ProductGenericSetup/useFundMapping'

import { FundMappingSubTab } from './sub-tabs/FundMappingSubTab'
import { FundStrategyCreationSubTab } from './sub-tabs/FundStrategyCreationSubTab'
import { getSelectedConfig } from '@/store/authStore'

export const FundMappingTab: React.FC<ITabProps> = () => {
    const { t } = useTranslation()
    const { companycode } = getSelectedConfig()
    const [activeSubTab, setActiveSubTab] = useState<FundSubTab>(
        'fund_strategy_creation'
    )
    const [activeFundStrategyCode, setActiveFundStrategyCode] =
        useState<string>('')

    /* ============================== API Calls ============================== */

    const { data: fundMasterRaw = [] } = useFundMasterData(true)
    const { data: masterValue = [] } = usegetMasterKeywordValue(
        ['FUNDSTRATEGYID'],
        companycode
    )

    /* ============================== Handlers ============================== */

    const handleNavigateToMapping = useCallback((strategyCode: string) => {
        setActiveFundStrategyCode(strategyCode)
        setActiveSubTab('fund_mapping')
    }, [])

    /* ============================== Sub Tabs ============================== */

    const subTabs = useMemo(
        () => [
            {
                id: 'fund_mapping' as const,
                label: t(
                    'config.products.fundMapping.fundMapping',
                    'Fund Mapping'
                ),
                disabled: !activeFundStrategyCode,
            },
            {
                id: 'fund_strategy_creation' as const,
                label: t(
                    'config.products.fundMapping.fundStrategyCreation',
                    'Fund Strategy Creation'
                ),
            },
        ],
        [t, activeFundStrategyCode]
    )

    /* ============================== Render ============================== */

    return (
        <>
            <div className="flex items-center justify-between">
                <Tabs
                    tabs={subTabs}
                    activeTab={activeSubTab}
                    onChange={(tab) => setActiveSubTab(tab as FundSubTab)}
                    size="sm"
                />
            </div>

            {activeSubTab === 'fund_mapping' ? (
                <FundMappingSubTab
                    fundMasterRaw={fundMasterRaw}
                    activeFundStrategyCode={activeFundStrategyCode}
                />
            ) : (
                <FundStrategyCreationSubTab
                    masterValue={masterValue}
                    fundMasterRaw={fundMasterRaw}
                    onNavigateToMapping={handleNavigateToMapping}
                />
            )}
        </>
    )
}
