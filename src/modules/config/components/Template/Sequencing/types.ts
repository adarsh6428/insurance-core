import type { Node, Edge } from '@xyflow/react'
import type { SelectValue } from '@/components/ui/form-inputs/Select'

import type { IWorkflowCondition } from '../../../types/Template/template.types'

/** Data attached to each step node */
export interface IStepNodeData {
    label: string
    isApplicable: boolean
    conditionCount?: number
    [key: string]: unknown
}

/** Data attached to each condition edge */
export interface IConditionEdgeData {
    label?: string
    isDisabled?: boolean
    conditionCount?: number
    [key: string]: unknown
}

/** Typed node for the sequencing flow */
export type StepNodeType = Node<IStepNodeData, 'step'>

/** Typed edge for the sequencing flow */
export type ConditionEdgeType = Edge<IConditionEdgeData>

/** Context passed when opening the condition modal */
export interface IConditionModalContext {
    type: 'node' | 'edge'
    id: string
    label: string
    existingConditions?: IWorkflowCondition[]
}

/** Handle exposed by SequencingFlow via ref */
export interface ISequencingFlowHandle {
    reset: () => void
    save: () => Promise<void>
}

/** Props for SequencingFlow component */
export interface ISequencingFlowProps {
    templateId: string
    companycode: string
    showStepsPanel?: boolean
}

/** Step item used in the StepsPanel */
export interface IStepPanelItem {
    id: number
    templateid: string
    journeystep: string
    sequencenumber: number
    companycode: string
    description: string
    isapplicable: boolean
    dependencies: string | null
}

/** Props for StepsPanel component */
export interface IStepsPanelProps {
    steps: IStepPanelItem[]
    onToggleApplicable: (journeystep: string, checked: boolean) => void
    onDependenciesChange: (journeystep: string, deps: string[]) => void
    onSave?: () => void
    isSaving?: boolean
}

/** A single condition row */
export interface IConditionRow {
    id: string
    logic: 'AND' | 'OR'
    key: string
    operator: string
    value: string
}

/** Validation errors for a single condition row */
export interface IConditionRowErrors {
    key?: string
    operator?: string
    value?: string
}

/** Props for a single ConditionRow sub-component inside ConditionBuilder */
export interface IConditionRowProps {
    row: IConditionRow
    isFirst: boolean
    keyOptions: { value: SelectValue; label: string }[]
    isLoadingKeys?: boolean
    errors?: IConditionRowErrors
    onChange: (field: keyof IConditionRow, value: string) => void
    onRemove: () => void
}

/** Props for ConditionBuilder component */
export interface IConditionBuilderProps {
    rows: IConditionRow[]
    isExpression: boolean
    expressionText: string
    keyOptions: { value: SelectValue; label: string }[]
    isLoadingKeys?: boolean
    rowErrors?: Record<string, IConditionRowErrors>
    expressionError?: string
    hasExistingConditions?: boolean
    onRowChange: (id: string, field: keyof IConditionRow, value: string) => void
    onAddRow: () => void
    onRemoveRow: (id: string) => void
    onExpressionToggle: (checked: boolean) => void
    onExpressionTextChange: (value: string) => void
    onSave: () => void
    isSaving?: boolean
}

/** Props for ConditionModal component */
export interface IConditionModalProps {
    isOpen: boolean
    onClose: () => void
    context: IConditionModalContext | null
    companycode: string
    templateId: string
    refetch?: () => void
}
