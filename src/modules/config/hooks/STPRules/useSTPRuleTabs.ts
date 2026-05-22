import { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import type { UseSTPRuleTabsParams } from '../../types'

export function useSTPRuleTabs({
    allRulesCount,
    ruleGroupsCount,
    ruleSetsCount,
    activeTab,
    onTabChange,
}: UseSTPRuleTabsParams) {
    const { t } = useTranslation()

    return useMemo(
        () => [
            {
                key: 'stp-rule-tabs',
                tabs: [
                    {
                        id: 'all-rules',
                        label: t('config.stp.tabs.allRules', 'All Rules'),
                        count: allRulesCount,
                    },
                    {
                        id: 'rule-groups',
                        label: t('config.stp.tabs.ruleGroups', 'Rule Groups'),
                        count: ruleGroupsCount,
                    },
                    {
                        id: 'rule-sets',
                        label: t('config.stp.tabs.ruleSets', 'Rule Sets'),
                        count: ruleSetsCount,
                    },
                ],
                activeTab,
                onTabChange,
            },
        ],
        [
            t,
            allRulesCount,
            ruleGroupsCount,
            ruleSetsCount,
            activeTab,
            onTabChange,
        ]
    )
}
