import { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { UseValidationTabsParams } from '../../types'

export function useValidationTabs({
    productRulesCount,
    riderGroupsCount,
    aggregatorRulesCount,
    ruleTypeGroupsCount,
    activeTab,
    onTabChange,
    isRiderMode,
    isGenericMode,
}: UseValidationTabsParams) {
    const { t } = useTranslation()

    return useMemo(() => {
        const allTabs = [
            {
                id: 'product-rules',
                label: t(
                    'config.validations.tabs.productRules',
                    'Product Rules'
                ),
                count: productRulesCount,
            },
            {
                id: 'individual-riders',
                label: t(
                    'config.validations.tabs.individualRiders',
                    'Individual Riders'
                ),
                count: riderGroupsCount,
            },
            {
                id: 'aggregator-rider-rule',
                label: t(
                    'config.validations.tabs.aggregatorRider',
                    'Aggregator Rider Rule'
                ),
                count: aggregatorRulesCount,
            },
            {
                id: 'validation-rule-group',
                label: t(
                    'config.validations.tabs.groups',
                    'Validation Rule Group'
                ),
                count: ruleTypeGroupsCount,
            },
        ]

        let tabs = allTabs
        if (isRiderMode) {
            tabs = allTabs.filter((tab) => tab.id !== 'product-rules')
        } else if (isGenericMode) {
            tabs = allTabs.filter(
                (tab) =>
                    tab.id === 'product-rules' ||
                    tab.id === 'validation-rule-group'
            )
        }

        return [
            {
                key: 'validation-tabs',
                tabs,
                activeTab,
                onTabChange,
            },
        ]
    }, [
        t,
        productRulesCount,
        riderGroupsCount,
        aggregatorRulesCount,
        ruleTypeGroupsCount,
        activeTab,
        onTabChange,
        isRiderMode,
        isGenericMode,
    ])
}
