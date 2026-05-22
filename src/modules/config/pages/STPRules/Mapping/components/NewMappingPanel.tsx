import { useCallback } from 'react'
import {
    Layers,
    Map,
    Package,
    FolderOpen,
    ArrowLeftRight,
    ChevronRight,
} from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/context/LanguageContext'

import { useNewMappingPanel } from '../../../../hooks/STPRules/useNewMappingPanel'
import type { INewMappingPanelProps } from '../../../../types/STPRules/stpRuleDetail.types'

import { MappingPanelFooter } from './MappingPanelFooter'
import { SubLobStep } from './SubLobStep'
import { ProductsStep } from './ProductsStep'
import { RuleSetStep } from './RuleSetStep'
import { TransactionsStep } from './TransactionsStep'

const STEP_ICONS = {
    'sub-lob': <Layers className="w-4 h-4" />,
    products: <Package className="w-4 h-4" />,
    'rule-set': <FolderOpen className="w-4 h-4" />,
    transactions: <ArrowLeftRight className="w-4 h-4" />,
}

export function NewMappingPanel({
    isOpen,
    onClose,
    lob,
    editingItem,
    templateuid,
    forceEditMode,
}: INewMappingPanelProps) {
    const { t } = useTranslation()
    const panel = useNewMappingPanel(
        isOpen,
        onClose,
        lob,
        editingItem,
        templateuid,
        forceEditMode
    )

    const title = panel.isEditMode
        ? t('config.stp.mapping.editMapping', 'Edit Mapping')
        : t('config.stp.mapping.newMapping', 'New Mapping')

    const isCardMode = panel.viewMode === 'card'

    // ============ CARD MODE: Render step content ============
    const renderStepContent = useCallback(
        (stepId: string) => {
            switch (stepId) {
                case 'sub-lob':
                    return (
                        <SubLobStep
                            lob={lob}
                            options={panel.subLobOptions}
                            selected={panel.selectedSubLob}
                            onSelect={panel.handleSelectSubLob}
                        />
                    )
                case 'products':
                    return (
                        <ProductsStep
                            products={panel.products}
                            isLoading={panel.isLoadingProducts}
                            selectedId={panel.selectedProductId}
                            onSelect={panel.handleSelectProduct}
                        />
                    )
                case 'rule-set':
                    return (
                        <RuleSetStep
                            ruleSets={panel.ruleSets}
                            isLoading={panel.isLoadingRuleSets}
                            selectedUid={panel.selectedRuleSetUid}
                            onSelect={panel.handleSelectRuleSet}
                        />
                    )
                case 'transactions':
                    return (
                        <TransactionsStep
                            transactions={panel.transactions}
                            isLoading={panel.isLoadingTransactions}
                            selectedCodes={panel.selectedTransactionCodes}
                            onToggle={panel.handleToggleTransaction}
                            onSelectAll={panel.handleSelectAllTransactions}
                            summary={panel.summary}
                        />
                    )
                default:
                    return null
            }
        },
        [lob, panel]
    )

    // ============ CARD MODE: Render step footer ============
    const renderStepFooter = useCallback(
        (stepId: string) => {
            const isLast = stepId === 'transactions'
            return (
                <div className="flex justify-end pt-2">
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={
                            isLast ? panel.handleSave : panel.handleNextStep
                        }
                        disabled={!panel.canContinue || panel.isSaving}
                        loading={isLast && panel.isSaving}
                    >
                        {isLast
                            ? t(
                                  'config.stp.mapping.createMapping',
                                  'Create Mapping'
                              )
                            : t('common.continue', 'Continue')}
                        {!isLast ? <ChevronRight className="w-4 h-4" /> : null}
                    </Button>
                </div>
            )
        },
        [
            panel.handleNextStep,
            panel.handleSave,
            panel.canContinue,
            panel.isSaving,
            t,
        ]
    )

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={panel.handleClose}
            title={title}
            subtitle={`${lob} — ${t('config.stp.mapping.wizardFlow', 'Link Sub LOB → Products → Rule Set → Transactions')}`}
            headerIcon={<Map className="w-5 h-5" />}
            size="wide"
            preventBodyScroll
            contentClassName="px-4 sm:px-6 py-5"
            footer={
                !isCardMode ? (
                    <MappingPanelFooter
                        canContinue={panel.canContinue}
                        isLastStep={panel.isLastStep}
                        isSaving={panel.isSaving}
                        onNext={panel.handleNextStep}
                        onSave={panel.handleSave}
                        onCancel={panel.handleClose}
                    />
                ) : null
            }
        >
            {/* Step Indicator */}
            {!isCardMode ? (
                <div className="pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
                    <StepIndicator
                        steps={panel.steps}
                        currentStep={panel.currentStep}
                        visitedSteps={panel.visitedSteps}
                        onStepClick={panel.handleStepClick}
                        stepIcons={STEP_ICONS}
                        variant="bar"
                        compact
                        showViewToggle={panel.isEditMode}
                        viewMode={panel.viewMode}
                        onViewModeChange={panel.setViewMode}
                    />
                </div>
            ) : null}

            {/* Card Mode */}
            {isCardMode ? (
                <StepIndicator
                    steps={panel.steps}
                    currentStep={panel.currentStep}
                    visitedSteps={panel.visitedSteps}
                    onStepClick={panel.handleStepClick}
                    stepIcons={STEP_ICONS}
                    variant="bar"
                    compact
                    showViewToggle={panel.isEditMode}
                    viewMode={panel.viewMode}
                    onViewModeChange={panel.setViewMode}
                    renderStepContent={renderStepContent}
                    renderStepFooter={renderStepFooter}
                />
            ) : null}

            {/* Stepper Mode: Step Content */}
            {!isCardMode && panel.currentStep === 'sub-lob' ? (
                <SubLobStep
                    lob={lob}
                    options={panel.subLobOptions}
                    selected={panel.selectedSubLob}
                    onSelect={panel.handleSelectSubLob}
                />
            ) : null}

            {!isCardMode && panel.currentStep === 'products' ? (
                <ProductsStep
                    products={panel.products}
                    isLoading={panel.isLoadingProducts}
                    selectedId={panel.selectedProductId}
                    onSelect={panel.handleSelectProduct}
                />
            ) : null}

            {!isCardMode && panel.currentStep === 'rule-set' ? (
                <RuleSetStep
                    ruleSets={panel.ruleSets}
                    isLoading={panel.isLoadingRuleSets}
                    selectedUid={panel.selectedRuleSetUid}
                    onSelect={panel.handleSelectRuleSet}
                />
            ) : null}

            {!isCardMode && panel.currentStep === 'transactions' ? (
                <TransactionsStep
                    transactions={panel.transactions}
                    isLoading={panel.isLoadingTransactions}
                    selectedCodes={panel.selectedTransactionCodes}
                    onToggle={panel.handleToggleTransaction}
                    onSelectAll={panel.handleSelectAllTransactions}
                    summary={panel.summary}
                />
            ) : null}
        </SlidePanel>
    )
}
