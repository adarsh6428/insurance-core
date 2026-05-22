import { Loader2, Shield } from 'lucide-react'

import { Button } from '@/components/ui'
import { DraggableTable } from '@/components/ui/DraggableTable'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'

import { useAddNewRuleForm } from '../../../hooks/Validation/useAddNewRuleForm'
import { useRecommendedRulesPanel } from '../../../hooks/Validation/useRecommendedRulesPanel'
import type {
    IFlatRecommendedRule,
    IRecommendedRulesPanelProps,
} from '../../../types'

import { AddNewRulePopup } from './AddNewRulePopup'

export function RecommendedRulesPanel({
    isOpen,
    onClose,
    productId,
    version,
    riderId,
    groupName,
    activeTab,
    ruleSetupLabel,
    onRuleCreated,
}: IRecommendedRulesPanelProps) {
    const { t } = useTranslation()

    const {
        flatRules,
        columns,
        isLoading,
        selectedCount,
        saveMutation,
        isAddNewRuleOpen,
        setIsAddNewRuleOpen,
        handleAddSelected,
        handleClose,
        handleSkipTemplates,
        handleInitiateSetup,
    } = useRecommendedRulesPanel(
        productId,
        version,
        isOpen,
        onClose,
        onRuleCreated,
        riderId,
        activeTab,
        groupName
    )

    const addRuleForm = useAddNewRuleForm(
        isAddNewRuleOpen,
        () => setIsAddNewRuleOpen(false),
        handleInitiateSetup
    )

    return (
        <>
            <SlidePanel
                isOpen={isOpen}
                onClose={handleClose}
                title={ruleSetupLabel}
                subtitle={t(
                    'config.validations.ruleSetup.subtitle',
                    'Select standard rules to add to your product'
                )}
                headerIcon={<Shield className="w-5 h-5" />}
                size="full"
                className="w-screen md:w-[80vw]"
                contentClassName="p-0"
                footer={
                    <div className="flex items-center justify-between w-full">
                        <Button variant="ghost" size="sm" onClick={handleClose}>
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <div className="flex items-center gap-3">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleSkipTemplates}
                            >
                                {t(
                                    'config.validations.ruleSetup.skipTemplates',
                                    'Skip Templates'
                                )}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleAddSelected}
                                disabled={
                                    selectedCount === 0 ||
                                    saveMutation.isPending
                                }
                                icon={
                                    saveMutation.isPending ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : undefined
                                }
                            >
                                {t(
                                    'config.validations.ruleSetup.selectAndProceed',
                                    'Select & Proceed'
                                )}
                                {selectedCount > 0 ? ` (${selectedCount})` : ''}
                            </Button>
                        </div>
                    </div>
                }
            >
                <div className="p-5 bg-slate-50 dark:bg-slate-950 overflow-hidden">
                    <DraggableTable<IFlatRecommendedRule>
                        data={flatRules}
                        columns={columns}
                        keyExtractor={(item) => item.validationruleuid}
                        loading={isLoading}
                        emptyMessage={t(
                            'config.validations.ruleSetup.noRules',
                            'No recommended rules available'
                        )}
                        emptyIcon={
                            <Shield className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                        }
                        config={{
                            enableDragDrop: false,
                            enableSearch: true,
                            enablePagination: true,
                            enableSort: true,
                        }}
                        searchPlaceholder={t(
                            'config.validations.ruleSetup.searchPlaceholder',
                            'Search rules...'
                        )}
                        pagination={{
                            type: 'arrowpage',
                            pageSize: 10,
                            pageSizeOptions: [10, 20, 50],
                            showPageSize: true,
                        }}
                        stickyHeader
                    />
                </div>
            </SlidePanel>
            <AddNewRulePopup
                isOpen={isAddNewRuleOpen}
                onClose={addRuleForm.handleClose}
                form={addRuleForm.form}
                onSubmit={addRuleForm.handleSubmit}
                ruleSetupLabel={ruleSetupLabel}
                settingTypeOptions={addRuleForm.settingTypeOptions}
                keywordSelectOptions={addRuleForm.keywordSelectOptions}
                comparerOptions={addRuleForm.comparerOptions}
                showSaveAsTemplate={!!productId || riderId != null}
            />
        </>
    )
}
