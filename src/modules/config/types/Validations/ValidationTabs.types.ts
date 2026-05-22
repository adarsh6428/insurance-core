export interface UseValidationTabsParams {
    productRulesCount: number
    riderGroupsCount: number
    aggregatorRulesCount: number
    ruleTypeGroupsCount: number
    activeTab: string
    onTabChange: (tab: string) => void
    isRiderMode?: boolean
    isGenericMode?: boolean
}
