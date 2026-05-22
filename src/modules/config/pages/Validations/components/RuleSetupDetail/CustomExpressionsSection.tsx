import { Code2, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { FormSection } from '@/components/ui/form-inputs/FormSection'
import { useTranslation } from '@/context/LanguageContext'

import { FormulaTextarea } from '../../../../components/Formula/FormulaTextarea'
import { InterimKeywordsSection } from './InterimKeywordsSection'
import { ReferencesPanel } from './ReferencesPanel'
import type { CustomExpressionsSectionProps } from '../../../../types'

export function CustomExpressionsSection({
    customRule,
    customRuleRef,
    insertCustomRuleOperator,
    keywordLookups,
    categorizedData,
    interimRules,
    interimDataTypeOptions,
    addInterimRow,
    removeInterimRow,
    updateInterimRow,
    handleSaveCustomExpressions,
    isSaving,
    isCustomExpressionsDirty,
    setValue,
}: CustomExpressionsSectionProps) {
    const { t } = useTranslation()

    return (
        <FormSection
            icon={<Code2 />}
            title={t(
                'config.validations.ruleSetupDetail.customExpressions',
                'Custom Expressions'
            )}
            subtitle={t(
                'config.validations.ruleSetupDetail.customExpressionsDesc',
                'Define custom rule logic and interim keywords'
            )}
            theme="violet"
            action={
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSaveCustomExpressions}
                    disabled={isSaving || !isCustomExpressionsDirty}
                >
                    {isSaving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                    ) : null}
                    {t(
                        'config.validations.ruleSetupDetail.saveCustomExpressions',
                        'Save Custom Expressions'
                    )}
                </Button>
            }
        >
            {/* Two-column: References (left) | Editor + Interim (right) */}
            <div className="flex flex-col lg:flex-row gap-4">
                <ReferencesPanel categorizedData={categorizedData} />

                {/* Right: Custom Rule Editor + Interim Keywords */}
                <div className="flex-1 min-w-0 space-y-4">
                    <FormField
                        label={t(
                            'config.validations.ruleSetupDetail.customRule',
                            'Custom Rule'
                        )}
                        size="sm"
                    >
                        <FormulaTextarea
                            value={customRule}
                            onChange={(val) => setValue('customRule', val)}
                            editorRef={customRuleRef}
                            onInsertOperator={insertCustomRuleOperator}
                            lookups={keywordLookups}
                            categorizedData={categorizedData}
                            functionSets={[]}
                            hideOperators
                        />
                    </FormField>
                    {/* Interim Keywords Section */}
                    <InterimKeywordsSection
                        interimRules={interimRules}
                        interimDataTypeOptions={interimDataTypeOptions}
                        addInterimRow={addInterimRow}
                        removeInterimRow={removeInterimRow}
                        updateInterimRow={updateInterimRow}
                    />
                </div>
            </div>
        </FormSection>
    )
}
