import { useMemo } from 'react'
import { Loader2, Plus, Save, Search, Shield } from 'lucide-react'

import {
    Button,
    DeleteConfirmModal,
    Input,
    ListingHeader,
} from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'

import { ValidationRuleEditor } from '../../components/ValidationRuleEditor/ValidationRuleEditor'
import { useValidationRuleList } from '../../hooks/Validation/useValidationRuleList'
import { useValidationTabs } from '../../hooks/Validation/useValidationTabs'

import { AddRuleGroupPopup } from './components/AddRuleGroupPopup'
import { RecommendedRulesPanel } from './components/RecommendedRulesPanel'
import { RuleSetupDetailPanel } from './components/RuleSetupDetailPanel'
import { ValidationActiveTable } from './components/ValidationActiveTable'

const TAB_LABEL_MAP: Record<string, string> = {
    'product-rules': 'Product Rule',
    'individual-riders': 'Individual Rider Rule',
    'aggregator-rider-rule': 'Aggregator Rider Rule',
    'validation-rule-group': 'Validation Rule Group',
}

export default function ValidationRuleList() {
    const { t } = useTranslation()
    const validationRuleListData = useValidationRuleList()

    const ruleSetupLabel = useMemo(() => {
        const label = TAB_LABEL_MAP[validationRuleListData.activeTab] || 'Rule'
        return `${label} Setup`
    }, [validationRuleListData.activeTab])

    const tabGroups = useValidationTabs({
        productRulesCount: validationRuleListData?.productRules?.length,
        riderGroupsCount: validationRuleListData?.riderGroups?.length,
        aggregatorRulesCount: validationRuleListData?.aggregatorRules?.length,
        ruleTypeGroupsCount: validationRuleListData?.ruleTypeGroups?.length,
        activeTab: validationRuleListData?.activeTab,
        onTabChange: validationRuleListData?.handleTabChange,
        isRiderMode: validationRuleListData?.isRiderMode,
        isGenericMode: validationRuleListData?.isGenericMode,
    })

    const deleteDetails = validationRuleListData?.deletingRule ? (
        <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
            {validationRuleListData?.deletingRule?.validationcode}
        </p>
    ) : null

    return (
        <div className="space-y-4">
            <ListingHeader
                title={t('config.validations.title', 'Validations')}
                subtitle={t(
                    'config.validations.subtitle',
                    'Configure business validation rules and dependencies'
                )}
                icon={Shield}
                tabGroups={tabGroups}
            />

            {validationRuleListData.activeTab === 'product-rules' ||
            validationRuleListData.activeTab === 'aggregator-rider-rule' ||
            validationRuleListData.activeTab === 'individual-riders' ? (
                <div className="flex items-center justify-between gap-3">
                    {(validationRuleListData.activeTab === 'product-rules' &&
                        validationRuleListData.productRulesRawCount > 0) ||
                    (validationRuleListData.activeTab ===
                        'aggregator-rider-rule' &&
                        validationRuleListData.aggregatorRulesRawCount > 0) ? (
                        <Input
                            type="text"
                            value={validationRuleListData.searchTerm}
                            onChange={(e) =>
                                validationRuleListData.setSearchTerm(
                                    e.target.value
                                )
                            }
                            placeholder={t(
                                'config.validations.searchPlaceholder',
                                'Search validation rules...'
                            )}
                            leftIcon={<Search />}
                            size="sm"
                            wrapperClassName="flex-1 min-w-[200px] max-w-sm"
                        />
                    ) : (
                        <div className="flex-1" />
                    )}
                    <div className="flex items-center gap-2">
                        {validationRuleListData.activeTab !==
                            'individual-riders' ||
                        validationRuleListData.isRiderMode ||
                        validationRuleListData.isSTPMode ? (
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Plus />}
                                onClick={
                                    validationRuleListData.handleOpenRuleSetup
                                }
                            >
                                {t(
                                    'config.validations.addNewRule.title',
                                    'Add New Rule'
                                )}
                            </Button>
                        ) : null}
                        {validationRuleListData.isSequenceDirty ? (
                            <Button
                                variant="primary"
                                size="sm"
                                icon={
                                    validationRuleListData.isSavingSequence ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Save />
                                    )
                                }
                                onClick={
                                    validationRuleListData.handleSaveSequence
                                }
                                disabled={
                                    validationRuleListData.isSavingSequence
                                }
                            >
                                {t(
                                    'config.validations.saveSequence',
                                    'Save Sequence'
                                )}
                                {!validationRuleListData.isSavingSequence ? (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                ) : null}
                            </Button>
                        ) : null}
                    </div>
                </div>
            ) : null}

            {validationRuleListData.activeTab === 'validation-rule-group' ? (
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Plus />}
                        onClick={validationRuleListData.handleOpenAddRuleGroup}
                    >
                        {t(
                            'config.validations.addRuleGroup.title',
                            'Add New Rule Group'
                        )}
                    </Button>
                </div>
            ) : null}

            <ValidationActiveTable
                activeTab={validationRuleListData.activeTab}
                productRules={validationRuleListData.productRules}
                aggregatorRules={validationRuleListData.aggregatorRules}
                riderGroups={validationRuleListData.riderGroups}
                ruleTypeGroups={validationRuleListData.ruleTypeGroups}
                isLoadingProductRules={
                    validationRuleListData.isLoadingProductRules
                }
                isLoadingRiders={validationRuleListData.isLoadingRiders}
                isLoadingAggregator={validationRuleListData.isLoadingAggregator}
                isLoadingRuleTypes={validationRuleListData.isLoadingRuleTypes}
                onEdit={validationRuleListData.handleEditRawRule}
                onDelete={validationRuleListData.handleDeleteRawRule}
                onProductRulesReorder={
                    validationRuleListData.handleProductRulesReorder
                }
                onAggregatorReorder={
                    validationRuleListData.handleAggregatorReorder
                }
                onRiderReorder={validationRuleListData.handleRiderReorder}
                onGroupReorder={validationRuleListData.handleGroupReorder}
                onAddRiderRule={validationRuleListData.handleAddRiderRule}
                onAddGroupRule={validationRuleListData.handleAddGroupRule}
            />

            {validationRuleListData.isEditorOpen ? (
                <ValidationRuleEditor
                    productId={validationRuleListData.productId}
                    rule={validationRuleListData.editingRule}
                    onClose={validationRuleListData.handleCloseEditor}
                />
            ) : null}
            {/* add new rules sidepanel */}
            <RecommendedRulesPanel
                isOpen={validationRuleListData.isRuleSetupOpen}
                onClose={validationRuleListData.handleCloseRuleSetup}
                productId={validationRuleListData.productId}
                version={validationRuleListData.version}
                riderId={validationRuleListData.ruleSetupRiderId}
                groupName={validationRuleListData.ruleSetupGroupName}
                activeTab={validationRuleListData.activeTab}
                ruleSetupLabel={ruleSetupLabel}
                onRuleCreated={validationRuleListData.handleRuleCreated}
            />
            {/* Rule setup detail panel */}
            <RuleSetupDetailPanel
                isOpen={validationRuleListData.isRuleSetupDetailOpen}
                onClose={validationRuleListData.handleCloseRuleSetupDetail}
                rule={validationRuleListData.setupDetailRule}
                productId={validationRuleListData.productId}
                version={validationRuleListData.version}
                ruleSetupLabel={ruleSetupLabel}
            />
            {/* Add rule group popup */}
            <AddRuleGroupPopup
                isOpen={validationRuleListData.isAddRuleGroupOpen}
                onClose={validationRuleListData.handleCloseAddRuleGroup}
            />
            {/* condirmation modal */}
            <DeleteConfirmModal
                isOpen={!!validationRuleListData.deletingRule}
                onClose={validationRuleListData.handleCloseDelete}
                onConfirm={validationRuleListData.handleConfirmDelete}
                isDeleting={validationRuleListData.isDeleting}
                title={t(
                    'config.validations.deleteTitle',
                    'Delete Validation Rule'
                )}
                message={t(
                    'config.validations.deleteWarning',
                    'Are you sure you want to delete this validation rule? This action cannot be undone.'
                )}
                details={deleteDetails}
            />
        </div>
    )
}
