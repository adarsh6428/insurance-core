import { Save } from 'lucide-react'
import { useState, useMemo } from 'react'

import { Button } from '@/components/ui'
import { Tabs } from '@/components/ui/Tabs'
import { useTranslation } from '@/context/LanguageContext'
import {
    useProductRiskItemMap,
    useRiskCoverageMappings,
    useRiskCoverages,
} from '@/modules/config/hooks/ProductGenericSetup/useRiskCoverageMapping'
import type {
    ITabProps,
    IRiskCoverageMapping,
    RiskCoverageSubTab,
} from '@/modules/config/types/ProductGenericSetup/types'
import { exportToCsv } from '@/utils/exportUtils'

import { CoverageSubTab } from './sub-tabs/CoverageSubTab'
import { RiskSubTab } from './sub-tabs/RiskSubTab'
import { RiskCoverageMappingSubTab } from './sub-tabs/RiskCoverageMappingSubTab'

export const RiskCoverageTab: React.FC<ITabProps> = ({ onSave: _onSave }) => {
    const { t } = useTranslation()
    const [activeSubTab, setActiveSubTab] =
        useState<RiskCoverageSubTab>('coverage')

    // API calls
    const { data: riskItemsResponse } = useProductRiskItemMap()
    const { data: coverageItemsResponse } = useRiskCoverages()
    const { data: riskCoverageMapping } = useRiskCoverageMappings()
    const riskItems: IRiskCoverageMapping[] = riskItemsResponse || []
    const coverageItems = coverageItemsResponse || []
    const riskCoverageItems = riskCoverageMapping || []

    /* ------------------------------ Sub Tabs ------------------------------ */

    const subTabs = useMemo(
        () => [
            {
                id: 'coverage' as const,
                label: t('config.products.riskCoverage.coverage', 'Coverage'),
            },
            {
                id: 'risk' as const,
                label: t('config.products.riskCoverage.risk', 'Risk'),
            },
            {
                id: 'risk_coverage_mapping' as const,
                label: t(
                    'config.products.riskCoverage.riskCoverageMapping',
                    'Risk & Coverage Mapping'
                ),
            },
        ],
        [t]
    )

    /* ------------------------------ Export ------------------------------ */

    const handleExport = () => {
        switch (activeSubTab) {
            case 'coverage':
                exportToCsv({
                    filename: 'coverage',
                    columns: [
                        {
                            key: 'coveragecode',
                            header: t(
                                'config.products.riskCoverage.coverageCode',
                                'Coverage Code'
                            ),
                        },
                        {
                            key: 'coveragename',
                            header: t(
                                'config.products.riskCoverage.coverageName',
                                'Coverage Name'
                            ),
                        },
                        {
                            key: 'coveragegroup',
                            header: t(
                                'config.products.riskCoverage.coverageGroup',
                                'Coverage Group'
                            ),
                        },
                    ],
                    data: coverageItems,
                })
                break
            case 'risk':
                exportToCsv({
                    filename: 'risk_items',
                    columns: [
                        {
                            key: 'riskitemcode',
                            header: t(
                                'config.products.riskItem.riskitemcode',
                                'Risk Item Code'
                            ),
                        },
                        {
                            key: 'riskitemname',
                            header: t(
                                'config.products.riskItem.riskitemname',
                                'Risk Item Name'
                            ),
                        },
                    ],
                    data: riskItems,
                })
                break
            case 'risk_coverage_mapping':
                exportToCsv({
                    filename: 'risk_coverage_mapping',
                    columns: [
                        {
                            key: 'coveragecode',
                            header: t(
                                'config.products.riskMapping.coverageCode',
                                'Coverage Code'
                            ),
                        },
                        {
                            key: 'coveragename',
                            header: t(
                                'config.products.riskMapping.coverageName',
                                'Coverage Name'
                            ),
                        },
                        {
                            key: 'riskitemcode',
                            header: t(
                                'config.products.riskMapping.riskItemCode',
                                'Risk Item Code'
                            ),
                        },
                        {
                            key: 'riskitemname',
                            header: t(
                                'config.products.riskMapping.riskName',
                                'Risk Name'
                            ),
                        },
                    ],
                    data: riskCoverageItems,
                })
                break
        }
    }

    const handleSave = () => {
        // TODO: implement save
    }

    /* ------------------------------ Render ------------------------------ */

    return (
        <>
            <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                    <div className="overflow-x-auto">
                        <Tabs
                            tabs={subTabs}
                            activeTab={activeSubTab}
                            onChange={(tab) =>
                                setActiveSubTab(tab as RiskCoverageSubTab)
                            }
                            size="sm"
                        />
                    </div>
                </div>

                {activeSubTab === 'coverage' ? (
                    <CoverageSubTab
                        coverageItems={coverageItems}
                        onExport={handleExport}
                    />
                ) : activeSubTab === 'risk' ? (
                    <RiskSubTab
                        riskItems={riskItems}
                        riskCoverageItems={riskCoverageItems}
                        onExport={handleExport}
                    />
                ) : activeSubTab === 'risk_coverage_mapping' ? (
                    <RiskCoverageMappingSubTab
                        riskItems={riskItems}
                        coverageItems={coverageItems}
                        riskCoverageItems={riskCoverageItems}
                        onExport={handleExport}
                    />
                ) : null}

                <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <Button
                        variant="outline"
                        className="w-full sm:w-auto order-2 sm:order-1"
                        size="sm"
                    >
                        {t('config.products.riskCoverage.cancel', 'Cancel')}
                    </Button>
                    <Button
                        onClick={handleSave}
                        icon={<Save />}
                        variant="primary"
                        className="w-full sm:w-auto order-1 sm:order-2"
                        size="sm"
                    >
                        {t(
                            'config.products.riskCoverage.save',
                            'Save Configuration'
                        )}
                    </Button>
                </div>
            </div>
        </>
    )
}
