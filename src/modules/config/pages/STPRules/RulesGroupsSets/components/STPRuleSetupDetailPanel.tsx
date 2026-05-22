import { useState, useCallback, useMemo } from 'react'
import { Loader2, Pencil, Settings } from 'lucide-react'
import { FormProvider } from 'react-hook-form'
import { Badge, Button, SlidePanel, Tabs, TabPanel } from '@/components/ui'
import { IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/utils/apiClient'

import { useSTPRuleSetupDetailPanel } from '../../../../hooks/STPRules/useSTPRuleSetupDetailPanel'
import { useAddSTPRuleForm } from '../../../../hooks/STPRules/useAddSTPRuleForm'
import { useUpdateRuleDetails } from '../../../../hooks/Validation/useValidationRules'
import type { IRuleSetupDetailPanelProps } from '../../../../types'
import { AddNewRulePopup } from '../../../Validations/components/AddNewRulePopup'
import { ErrorsApplicabilityTab } from '../../../Validations/components/RuleSetupDetail/ErrorsApplicabilityTab'
import { RuleSetupTab } from '../../../Validations/components/RuleSetupDetail/RuleSetupTab'

export function STPRuleSetupDetailPanel({
    isOpen,
    onClose,
    rule,
    productId,
    version,
    ruleSetupLabel,
}: IRuleSetupDetailPanelProps) {
    const { t } = useTranslation()

    const {
        formMethods,
        activeTab,
        setActiveTab,
        tabs,
        ruleInfo,
        multipleParameters,
        comparerType,
        selectValue,
        maximumValue,
        keywordOptions,
        hasAdditionalConditions,
        additionalCondition,
        hasInterval,
        interval,
        applicabilityFormula,
        applicableFrom,
        applicableUpto,
        state,
        errorMessage,
        errorCode,
        additionalResponseKeys,
        multipleParametersOptions,
        onErrorOptions,
        versionOptions,
        countryOptions,
        ruleTypeOptions,
        isCustomComparer,
        customRule,
        interimRules,
        interimDataTypeOptions,
        customRuleRef,
        insertCustomRuleOperator,
        addInterimRow,
        removeInterimRow,
        updateInterimRow,
        handleSaveCustomExpressions,
        keywordLookups,
        categorizedData,
        additionalConditionRef,
        insertOperator,
        applicabilityFormulaRef,
        insertApplicabilityOperator,
        handleSaveRuleSetup,
        handleSaveErrorDetails,
        handleClose,
        handleMultipleParametersChange,
        handleAdditionalConditionsToggle,
        handleIntervalToggle,
        handleNextStep,
        setValue,
        isSaving,
        isFormDirty,
        isCustomExpressionsDirty,
        varianceSectionProps,
        rateTableColumns,
        rateTableRows,
        handleSaveRateTable,
        hasRateTableData,
        isLoadingDetail,
    } = useSTPRuleSetupDetailPanel(rule, productId, version, isOpen, onClose)

    // Edit rule popup
    const [isEditRuleOpen, setIsEditRuleOpen] = useState(false)
    const config = getSelectedConfig()
    const editRuleForm = useAddSTPRuleForm(
        config.lob || '',
        isEditRuleOpen,
        () => setIsEditRuleOpen(false)
    )

    const editRuleDefaults = useMemo(() => {
        if (!ruleInfo) return null
        const settingType = ruleInfo.settingType?.toLowerCase()
        return {
            ruleCode: ruleInfo.code ?? '',
            ruleSettingType:
                settingType === 'custom'
                    ? ('custom' as const)
                    : settingType === 'output'
                      ? ('output' as const)
                      : settingType === 'expression'
                        ? ('expression' as const)
                        : ('input' as const),
            keyword: ruleInfo.keyword ?? '',
            keywordCaption: ruleInfo.keywordCaption ?? '',
            comparer: ruleInfo.comparer ?? '',
            version: '',
            saveAsTemplate: false,
        }
    }, [ruleInfo])

    const updateRuleMutation = useUpdateRuleDetails()

    const handleOpenEditRule = useCallback(() => {
        setIsEditRuleOpen(true)
        requestAnimationFrame(() => {
            if (editRuleDefaults) {
                editRuleForm.form.reset(editRuleDefaults)
            }
        })
    }, [editRuleDefaults, editRuleForm.form])

    const handleSaveEditRule = useCallback(async () => {
        const data = editRuleForm.form.getValues()
        if (!rule?.validationruleuid) return
        await updateRuleMutation.mutateAsync({
            validationruleuid: rule.validationruleuid,
            validationcode: data.ruleCode,
            validationkeyword: data.keyword,
            validationkeywordcaption: data.keywordCaption,
            validationkeywordtype:
                data.ruleSettingType === 'input' ||
                data.ruleSettingType === 'output'
                    ? 'SINGLE'
                    : 'CUSTOM',
            validationkeywordinputoutputtype: data.ruleSettingType,
            comparer: data.comparer,
        })
        setIsEditRuleOpen(false)
    }, [editRuleForm.form, rule?.validationruleuid, updateRuleMutation])

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={handleClose}
            title={
                ruleSetupLabel ||
                t('config.validations.ruleSetupDetail.title', 'Rule Setup')
            }
            headerIcon={<Settings className="w-5 h-5" />}
            size="full"
            className="w-screen md:w-[90vw]"
            footer={
                <div className="flex items-center justify-end gap-3 w-full">
                    <Button variant="ghost" size="sm" onClick={handleClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    {activeTab === 'rule-setup' ? (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleNextStep}
                        >
                            {t(
                                'config.validations.ruleSetupDetail.nextStep',
                                'Next'
                            )}
                        </Button>
                    ) : null}
                </div>
            }
        >
            {/* Header badges */}
            {ruleInfo ? (
                <div className="px-5 pt-3 pb-1 flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {ruleInfo.keywordCaption}
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">
                        |
                    </span>
                    <Badge variant="info" size="xs">
                        {ruleInfo.settingType}
                    </Badge>
                    <span className="text-slate-300 dark:text-slate-600">
                        |
                    </span>
                    <Badge variant="info" size="xs">
                        {ruleInfo.comparer}
                    </Badge>
                    <span className="text-slate-300 dark:text-slate-600">
                        |
                    </span>
                    <Badge variant="info" size="xs">
                        {ruleInfo.keyword}
                    </Badge>
                    <IconButton
                        icon={<Pencil className="w-3.5 h-3.5" />}
                        variant="ghost"
                        size="xs"
                        aria-label={t('common.edit', 'Edit')}
                        onClick={handleOpenEditRule}
                        className="ml-1 text-slate-400 hover:text-primary-600"
                    />
                </div>
            ) : null}

            {/* Edit Rule Popup */}
            <AddNewRulePopup
                isOpen={isEditRuleOpen}
                onClose={() => setIsEditRuleOpen(false)}
                form={editRuleForm.form}
                onSubmit={handleSaveEditRule}
                isSaving={updateRuleMutation.isPending}
                ruleSetupLabel={t('config.stp.editRule', 'Edit Rule')}
                settingTypeOptions={editRuleForm.settingTypeOptions}
                keywordSelectOptions={editRuleForm.keywordSelectOptions}
                comparerOptions={editRuleForm.comparerOptions}
                versionOptions={editRuleForm.versionOptions}
            />

            {/* Tabs */}
            <div className="px-5 pt-2">
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    variant="underline"
                    size="sm"
                />
            </div>

            {/* Tab Content */}
            <FormProvider {...formMethods}>
                <div className="px-5 py-4">
                    {isLoadingDetail ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                            <span className="ml-2 text-sm text-slate-500">
                                {t('common.loading', 'Loading...')}
                            </span>
                        </div>
                    ) : (
                        <>
                            <TabPanel tabId="rule-setup" activeTab={activeTab}>
                                <RuleSetupTab
                                    multipleParameters={multipleParameters}
                                    multipleParametersOptions={
                                        multipleParametersOptions
                                    }
                                    handleMultipleParametersChange={
                                        handleMultipleParametersChange
                                    }
                                    handleSaveRuleSetup={handleSaveRuleSetup}
                                    isSaving={isSaving}
                                    comparerType={comparerType}
                                    selectValue={selectValue}
                                    maximumValue={maximumValue}
                                    keywordOptions={keywordOptions}
                                    hasAdditionalConditions={
                                        hasAdditionalConditions
                                    }
                                    handleAdditionalConditionsToggle={
                                        handleAdditionalConditionsToggle
                                    }
                                    additionalCondition={additionalCondition}
                                    additionalConditionRef={
                                        additionalConditionRef
                                    }
                                    insertOperator={insertOperator}
                                    hasInterval={hasInterval}
                                    handleIntervalToggle={handleIntervalToggle}
                                    interval={interval}
                                    keywordLookups={keywordLookups}
                                    categorizedData={categorizedData}
                                    setValue={setValue}
                                    isCustomComparer={isCustomComparer}
                                    customRule={customRule}
                                    customRuleRef={customRuleRef}
                                    insertCustomRuleOperator={
                                        insertCustomRuleOperator
                                    }
                                    interimRules={interimRules}
                                    interimDataTypeOptions={
                                        interimDataTypeOptions
                                    }
                                    addInterimRow={addInterimRow}
                                    removeInterimRow={removeInterimRow}
                                    updateInterimRow={updateInterimRow}
                                    varianceSectionProps={varianceSectionProps}
                                    rateTableColumns={rateTableColumns}
                                    rateTableRows={rateTableRows}
                                    handleSaveRateTable={handleSaveRateTable}
                                    hasRateTableData={hasRateTableData}
                                    handleSaveCustomExpressions={
                                        handleSaveCustomExpressions
                                    }
                                    isFormDirty={isFormDirty}
                                    isCustomExpressionsDirty={
                                        isCustomExpressionsDirty
                                    }
                                />
                            </TabPanel>

                            <TabPanel tabId="errors" activeTab={activeTab}>
                                <ErrorsApplicabilityTab
                                    handleSaveErrorDetails={
                                        handleSaveErrorDetails
                                    }
                                    isSaving={isSaving}
                                    isFormDirty={isFormDirty}
                                    applicabilityFormula={applicabilityFormula}
                                    applicabilityFormulaRef={
                                        applicabilityFormulaRef
                                    }
                                    insertApplicabilityOperator={
                                        insertApplicabilityOperator
                                    }
                                    keywordLookups={keywordLookups}
                                    categorizedData={categorizedData}
                                    applicableFrom={applicableFrom}
                                    applicableUpto={applicableUpto}
                                    state={state}
                                    errorMessage={errorMessage}
                                    errorCode={errorCode}
                                    additionalResponseKeys={
                                        additionalResponseKeys
                                    }
                                    versionOptions={versionOptions}
                                    countryOptions={countryOptions}
                                    ruleTypeOptions={ruleTypeOptions}
                                    onErrorOptions={onErrorOptions}
                                    setValue={setValue}
                                />
                            </TabPanel>
                        </>
                    )}
                </div>
            </FormProvider>
        </SlidePanel>
    )
}
