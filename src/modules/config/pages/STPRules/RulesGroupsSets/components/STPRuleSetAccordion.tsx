import { useTranslation } from '@/context/LanguageContext'

import { RuleGroupAccordion } from '../../../../components/RuleGroupAccordion'
import type {
    ISTPRuleSet,
    STPRuleSetAccordionProps,
} from '../../../../types/STPRules/stpRuleDetail.types'

import { STPRuleSetGroupsContent } from './STPRuleSetGroupsContent'
import { STPRuleSetHeader } from './STPRuleSetHeader'

export function STPRuleSetAccordion({
    data,
    isLoading,
    onEdit,
    onDelete,
    onAddGroupRule,
    onEditGroup,
    onDeleteGroup,
    onAddSetGroup,
    onEditSet,
    onDeleteSet,
}: STPRuleSetAccordionProps) {
    const { t } = useTranslation()

    return (
        <RuleGroupAccordion<ISTPRuleSet>
            data={data}
            isLoading={isLoading}
            keyExtractor={(s) => s.validationrulesetuid || s.rulesetcode}
            emptyMessageKey="config.stp.noRuleSets"
            emptyMessageDefault={t(
                'config.stp.noRuleSets',
                'No rule sets found'
            )}
            renderHeader={(ruleSet) => (
                <STPRuleSetHeader
                    ruleSet={ruleSet}
                    onAddGroup={onAddSetGroup}
                    onEdit={onEditSet}
                    onDelete={onDeleteSet}
                />
            )}
            renderContent={(ruleSet) => (
                <STPRuleSetGroupsContent
                    groups={ruleSet.validationgroup}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onAddGroupRule={onAddGroupRule}
                    onEditGroup={onEditGroup}
                    onDeleteGroup={onDeleteGroup}
                />
            )}
        />
    )
}
