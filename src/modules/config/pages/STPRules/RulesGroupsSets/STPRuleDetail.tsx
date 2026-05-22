import { Loader2, Plus, Save, Search, Shield } from 'lucide-react'

import {
    Button,
    DeleteConfirmModal,
    Input,
    ListingHeader,
} from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'

import { useAddSTPRuleForm } from '../../../hooks/STPRules/useAddSTPRuleForm'
import { useSTPRuleDetail } from '../../../hooks/STPRules/useSTPRuleDetail'
import { useSTPRuleTabs } from '../../../hooks/STPRules/useSTPRuleTabs'
import { AddNewRulePopup } from '../../Validations/components/AddNewRulePopup'
import { AddRuleGroupPanel } from './components/AddRuleGroupPanel'
import { AddRuleSetPanel } from './components/AddRuleSetPanel/AddRuleSetPanel'
import { AddRulesToGroupPanel } from './components/AddRulesToGroupPanel'
import { EditRuleGroupPanel } from './components/EditRuleGroupPanel'
import { STPRuleActiveTable } from './components/STPRuleActiveTable'
import { STPRuleSetupDetailPanel } from './components/STPRuleSetupDetailPanel'

export function STPRuleDetail() {
    const { t } = useTranslation()
    const detail = useSTPRuleDetail()

    const addRuleForm = useAddSTPRuleForm(
        detail.lobCode,
        detail.isAddRuleOpen,
        detail.handleCloseAddRule,
        detail.handleRuleCreated
    )

    const tabGroups = useSTPRuleTabs({
        allRulesCount: detail.allRules.length,
        ruleGroupsCount: detail.ruleGroups.length,
        ruleSetsCount: detail.ruleSets.length,
        activeTab: detail.activeTab,
        onTabChange: detail.handleTabChange,
    })

    const deleteDetails = detail.deletingRule ? (
        <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
            {detail.deletingRule.validationcode}
        </p>
    ) : null

    return (
        <div className="space-y-4">
            <ListingHeader
                title={detail.lobDisplay}
                subtitle={t(
                    'config.stp.ruleDetailDesc',
                    'Manage rules, groups and sets for this LOB'
                )}
                icon={Shield}
                tabGroups={tabGroups}
            />

            {detail.activeTab === 'all-rules' ? (
                <div className="flex items-center justify-between gap-3">
                    {detail.allRules.length > 0 || detail.searchTerm ? (
                        <Input
                            type="text"
                            value={detail.searchTerm}
                            onChange={(e) =>
                                detail.setSearchTerm(e.target.value)
                            }
                            placeholder={t(
                                'config.stp.searchPlaceholder',
                                'Search rules...'
                            )}
                            leftIcon={<Search />}
                            size="sm"
                            wrapperClassName="flex-1 min-w-[200px] max-w-sm"
                        />
                    ) : (
                        <div className="flex-1" />
                    )}
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<Plus />}
                            onClick={detail.handleAddNewRule}
                        >
                            {t('config.stp.addNewRule', 'Add New Rule')}
                        </Button>
                        {detail.isSequenceDirty ? (
                            <Button
                                variant="primary"
                                size="sm"
                                icon={
                                    detail.isSavingSequence ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Save />
                                    )
                                }
                                onClick={detail.handleSaveSequence}
                                disabled={detail.isSavingSequence}
                            >
                                {t('config.stp.saveSequence', 'Save Sequence')}
                                {!detail.isSavingSequence ? (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                ) : null}
                            </Button>
                        ) : null}
                    </div>
                </div>
            ) : null}

            {detail.activeTab === 'rule-groups' ? (
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Plus />}
                        onClick={detail.handleOpenAddRuleGroup}
                    >
                        {t('config.stp.addRuleGroup', 'Add New Rule Group')}
                    </Button>
                </div>
            ) : null}

            {detail.activeTab === 'rule-sets' ? (
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Plus />}
                        onClick={detail.handleOpenAddRuleSet}
                    >
                        {t('config.stp.addRuleSet', 'Add New Rule Set')}
                    </Button>
                </div>
            ) : null}

            {/* Rule Active Table */}
            <STPRuleActiveTable
                activeTab={detail.activeTab}
                allRules={detail.allRules}
                ruleGroups={detail.ruleGroups}
                ruleSets={detail.ruleSets}
                isLoadingRules={detail.isLoadingRules}
                isLoadingGroups={detail.isLoadingGroups}
                isLoadingSets={detail.isLoadingSets}
                onEdit={detail.handleEdit}
                onDelete={detail.handleDelete}
                onRulesReorder={detail.handleRulesReorder}
                onAddGroupRule={detail.handleAddGroupRule}
                onEditGroup={detail.handleEditGroup}
                onDeleteGroup={detail.handleDeleteGroup}
                onAddSetGroup={detail.handleAddSetGroup}
                onEditSet={detail.handleEditSet}
                onDeleteSet={detail.handleDeleteSet}
            />
            {/* Delete Rule Confirm Modal */}
            <DeleteConfirmModal
                isOpen={!!detail.deletingRule}
                onClose={detail.handleCloseDelete}
                onConfirm={detail.handleConfirmDelete}
                isDeleting={detail.isDeleting}
                title={t('config.stp.deleteTitle', 'Delete Rule')}
                message={t(
                    'config.stp.deleteWarning',
                    'Are you sure you want to delete this rule? This action cannot be undone.'
                )}
                details={deleteDetails}
            />
            {/* Delete Group Confirm Modal */}
            <DeleteConfirmModal
                isOpen={!!detail.deletingGroup}
                onClose={detail.handleCloseDeleteGroup}
                onConfirm={detail.handleConfirmDeleteGroup}
                isDeleting={detail.isDeletingGroup}
                title={t('config.stp.deleteGroupTitle', 'Delete Rule Group')}
                message={t(
                    'config.stp.deleteGroupWarning',
                    'Are you sure you want to delete this rule group? All rules in this group will be unlinked. This action cannot be undone.'
                )}
                details={
                    detail.deletingGroup ? (
                        <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
                            {detail.deletingGroup.validationgroupcode}
                        </p>
                    ) : null
                }
            />
            {/* Delete Rule Set Confirm Modal */}
            <DeleteConfirmModal
                isOpen={!!detail.deletingRuleSet}
                onClose={detail.handleCloseDeleteSet}
                onConfirm={detail.handleConfirmDeleteSet}
                isDeleting={detail.isDeletingSet}
                title={t('config.stp.deleteSetTitle', 'Delete Rule Set')}
                message={t(
                    'config.stp.deleteSetWarning',
                    'Are you sure you want to delete this rule set? All groups in this set will be unlinked. This action cannot be undone.'
                )}
                details={
                    detail.deletingRuleSet ? (
                        <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
                            {detail.deletingRuleSet.description ||
                                detail.deletingRuleSet.rulesetcode}
                        </p>
                    ) : null
                }
            />
            {/* Add New Rule Popup */}
            <AddNewRulePopup
                isOpen={detail.isAddRuleOpen}
                onClose={addRuleForm.handleClose}
                form={addRuleForm.form}
                onSubmit={addRuleForm.handleSubmit}
                isSaving={addRuleForm.isSaving}
                settingTypeOptions={addRuleForm.settingTypeOptions}
                keywordSelectOptions={addRuleForm.keywordSelectOptions}
                comparerOptions={addRuleForm.comparerOptions}
                versionOptions={addRuleForm.versionOptions}
            />
            {/* Add Rule Group Panel */}
            <AddRuleGroupPanel
                isOpen={detail.isAddRuleGroupOpen}
                onClose={detail.handleCloseAddRuleGroup}
                lob={detail.lobCode}
                availableRules={detail.allRules}
                isLoadingRules={detail.isLoadingRules}
            />
            {/* Add Rule Set Panel */}
            <AddRuleSetPanel
                isOpen={detail.isAddRuleSetOpen}
                onClose={detail.handleCloseAddRuleSet}
                lob={detail.lobCode}
                availableGroups={detail.ruleGroups}
                isLoadingGroups={detail.isLoadingGroups}
                editingRuleSet={detail.editingRuleSet}
                mode={detail.ruleSetPanelMode}
            />
            {/* Add Rules to Existing Group Panel */}
            <AddRulesToGroupPanel
                isOpen={!!detail.addRuleGroup}
                onClose={detail.handleCloseAddGroupRule}
                group={detail.addRuleGroup}
                availableRules={detail.allRules}
                isLoadingRules={detail.isLoadingRules}
            />
            {/* Edit Rule Group Panel */}
            <EditRuleGroupPanel
                isOpen={!!detail.editingGroup}
                onClose={detail.handleCloseEditGroup}
                group={detail.editingGroup}
                lob={detail.lobCode}
            />
            {/* Rule Setup Detail Panel */}
            <STPRuleSetupDetailPanel
                isOpen={detail.isRuleSetupDetailOpen}
                onClose={detail.handleCloseRuleSetupDetail}
                rule={detail.setupDetailRule}
                productId={null}
                version={1}
                ruleSetupLabel={t('config.stp.ruleSetup', 'STP Rule Setup')}
            />
        </div>
    )
}
