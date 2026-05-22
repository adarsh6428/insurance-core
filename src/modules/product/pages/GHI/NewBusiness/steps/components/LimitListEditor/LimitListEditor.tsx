/**
 * LimitListEditor
 * Top-level orchestrator for coverage limit configuration.
 * Renders VARIAB and APPL as multiselect chip selectors, plus limit type
 * as single-select radio chips. Groups driven by applicability selection.
 *
 * Layout:
 * - Variability selector (multiselect chips)
 * - Applicability selector (multiselect chips with ALL mutual exclusivity)
 * - Limit Type (multi-select checkbox chips)
 * - Grid (columns based on variability, groups based on applicability)
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Settings2, Plus } from 'lucide-react'
import type { LimitListEditorProps } from './types'
import { useLimitListState } from './useLimitListState'
import { ApplicabilityGroupCard } from './ApplicabilityGroupCard'
import { CustomParameterManager } from './CustomParameterManager'
import { LimitTypeSelector } from './LimitTypeSelector'
import { LimitValuesGrid } from './LimitValuesGrid'
import { VariabilitySelector } from './VariabilitySelector'
import { ApplicabilitySelector } from './ApplicabilitySelector'

export const LimitListEditor: React.FC<LimitListEditorProps> = ({
    schema,
    value,
    onChange,
    onFormDataChange,
    demography,
    formData,
    readOnly = false,
}) => {
    const { t } = useTranslation()

    const {
        state,
        groupingMode,
        resolvedAxes,
        activeDimensions,
        variationDimensions,
        updateGroupLimitTypes,
        updateLimitValue,
        toggleGroupExpansion,
        copyGroupValues,
        addCustomParameter,
        removeCustomParameter,
        addGroup,
        removeGroup,
        updateGroupNumberOfLives,
        updateGroupAxisValues,
        updateGroupVariabilityDimensions,
        getGroupActiveDimensions,
    } = useLimitListState({ schema, value, onChange, demography, formData })

    // ── Sync selected limit type to formData for field dependency resolution ──
    // When LIMITTYPE = BOTH, field dependencies determine which value columns appear
    // Use ref for onFormDataChange to avoid re-triggering on every parent render
    // (it's an inline arrow function in CoverageConfigStep → new ref each render)
    const onFormDataChangeRef = useRef(onFormDataChange)
    onFormDataChangeRef.current = onFormDataChange

    const formDataLimitType = String(formData[schema.limitTypeKeyword] ?? '')
    const activeLimitTypes = (state.groups[0]?.selectedLimitTypes ?? []).join(
        ','
    )

    useEffect(() => {
        if (!schema.limitTypeKeyword) return
        if (activeLimitTypes && activeLimitTypes !== formDataLimitType) {
            onFormDataChangeRef.current?.(
                schema.limitTypeKeyword,
                activeLimitTypes
            )
        }
    }, [activeLimitTypes, schema.limitTypeKeyword, formDataLimitType])

    // ── Derive current VARIAB and APPL values from formData ──
    const currentVariabValues = useMemo(() => {
        if (!schema.variabilityKeyword) return []
        const raw = String(formData[schema.variabilityKeyword] ?? '')
        return raw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    }, [schema.variabilityKeyword, formData])

    const currentApplValues = useMemo(() => {
        if (!schema.applicabilityKeyword) return []
        const raw = String(formData[schema.applicabilityKeyword] ?? '')
        return raw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    }, [schema.applicabilityKeyword, formData])

    const handleVariabChange = useCallback(
        (values: string[]) => {
            if (!schema.variabilityKeyword || !onFormDataChange) return
            onFormDataChange(schema.variabilityKeyword, values.join(','))
        },
        [schema.variabilityKeyword, onFormDataChange]
    )

    const handleApplChange = useCallback(
        (values: string[]) => {
            if (!schema.applicabilityKeyword || !onFormDataChange) return
            onFormDataChange(schema.applicabilityKeyword, values.join(','))
        },
        [schema.applicabilityKeyword, onFormDataChange]
    )

    // Handlers that curry group ID
    const handleLimitTypesChange = useCallback(
        (groupId: string) => (types: string[]) =>
            updateGroupLimitTypes(groupId, types),
        [updateGroupLimitTypes]
    )

    const handleValueChange = useCallback(
        (groupId: string) =>
            (
                rowId: string,
                fieldKeyword: string,
                val: number | string | null
            ) =>
                updateLimitValue(groupId, rowId, fieldKeyword, val),
        [updateLimitValue]
    )

    const handleCopyFromAbove = useCallback(
        (groupId: string, groupIndex: number) => {
            if (groupIndex > 0) {
                const prevGroup = state.groups[groupIndex - 1]
                copyGroupValues(prevGroup.id, groupId)
            }
        },
        [state.groups, copyGroupValues]
    )

    const showAddGroup = groupingMode !== 'ALL'

    return (
        <div className="space-y-2">
            {/* Section header with Applicability dropdown inline */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                    <Settings2 className="w-4 h-4 text-primary-500 dark:text-primary-400" />
                    <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                        {t('ghi.limits.title', 'Limit Configuration')}
                    </h4>
                </div>
                {/* Applicability dropdown - inline with header */}
                {schema.applicabilityKeyword &&
                    schema.applicabilityOptions.length > 0 && (
                        <ApplicabilitySelector
                            options={schema.applicabilityOptions}
                            selectedValues={currentApplValues}
                            onChange={handleApplChange}
                            label={schema.applicabilityLabel}
                            readOnly={readOnly}
                        />
                    )}
            </div>

            {/* Custom parameters (CUSTOM strategy) */}
            {groupingMode === 'CUSTOM' && (
                <CustomParameterManager
                    parameters={state.customParameters}
                    onAdd={addCustomParameter}
                    onRemove={removeCustomParameter}
                    readOnly={readOnly}
                />
            )}

            {/* FLAT layout when strategy = ALL (single group, no wrapper card) */}
            {groupingMode === 'ALL' && state.groups.length === 1 && (
                <div className="space-y-3">
                    {/* Variability + Limit Type on same row for compact layout */}
                    {(schema.variabilityKeyword &&
                        schema.variationDimensions.length > 0) ||
                    schema.availableLimitTypes.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                            {schema.variabilityKeyword &&
                                schema.variationDimensions.length > 0 && (
                                    <VariabilitySelector
                                        options={schema.variationDimensions.map(
                                            (d) => ({
                                                value: d.keyword,
                                                label: d.label,
                                            })
                                        )}
                                        selectedValues={currentVariabValues}
                                        onChange={handleVariabChange}
                                        label={schema.variabilityLabel}
                                        readOnly={readOnly}
                                    />
                                )}
                            <LimitTypeSelector
                                availableTypes={schema.availableLimitTypes}
                                selectedTypes={
                                    state.groups[0].selectedLimitTypes
                                }
                                onChange={handleLimitTypesChange(
                                    state.groups[0].id
                                )}
                                isMultiSelect={schema.isLimitTypeMultiSelect}
                                readOnly={readOnly}
                            />
                        </div>
                    ) : null}
                    <LimitValuesGrid
                        schema={schema}
                        rows={state.groups[0].ruleRows}
                        selectedLimitTypes={state.groups[0].selectedLimitTypes}
                        onValueChange={handleValueChange(state.groups[0].id)}
                        activeDimensions={activeDimensions}
                        readOnly={readOnly}
                        formData={formData}
                    />
                </div>
            )}

            {/* GROUPED layout when strategy != ALL (or ALL with multiple groups) */}
            {(groupingMode !== 'ALL' || state.groups.length > 1) && (
                <div className="space-y-3">
                    {state.groups.map((group, idx) => (
                        <ApplicabilityGroupCard
                            key={group.id}
                            schema={schema}
                            group={group}
                            groupIndex={idx}
                            totalGroups={state.groups.length}
                            onLimitTypesChange={handleLimitTypesChange(
                                group.id
                            )}
                            onValueChange={handleValueChange(group.id)}
                            onToggleExpansion={() =>
                                toggleGroupExpansion(group.id)
                            }
                            onCopyFromAbove={
                                idx > 0
                                    ? () => handleCopyFromAbove(group.id, idx)
                                    : undefined
                            }
                            onRemove={
                                state.groups.length > 1
                                    ? () => removeGroup(group.id)
                                    : undefined
                            }
                            activeDimensions={getGroupActiveDimensions(group)}
                            showNumberOfLives={groupingMode === 'CUSTOM'}
                            numberOfLives={group.numberOfLives}
                            onNumberOfLivesChange={(val) =>
                                updateGroupNumberOfLives(group.id, val)
                            }
                            resolvedAxes={
                                groupingMode === 'GROUPED'
                                    ? resolvedAxes
                                    : undefined
                            }
                            onAxisValuesChange={(axisKey, values) =>
                                updateGroupAxisValues(group.id, axisKey, values)
                            }
                            variationDimensions={
                                groupingMode === 'GROUPED'
                                    ? variationDimensions
                                    : undefined
                            }
                            onVariabilityChange={(dims) =>
                                updateGroupVariabilityDimensions(group.id, dims)
                            }
                            formData={formData}
                            readOnly={readOnly}
                        />
                    ))}
                </div>
            )}

            {/* Add group button (available for all grouped modes) */}
            {showAddGroup && !readOnly && (
                <button
                    type="button"
                    onClick={addGroup}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-primary-600 dark:text-primary-400 border border-dashed border-primary-300 dark:border-primary-600 rounded-lg hover:bg-primary-50 dark:hover:bg-slate-700 transition-colors w-full justify-center"
                >
                    <Plus className="w-3.5 h-3.5" />
                    {t('ghi.limits.addGroup', 'Add Group')}
                </button>
            )}
        </div>
    )
}
