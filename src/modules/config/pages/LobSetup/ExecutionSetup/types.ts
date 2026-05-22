import type React from 'react'

export interface IAccountingRow {
    id: string
    groupCode: string
    condition: string
}

export interface IStatusImpactRow {
    id: string
    table: string
    statusType: string
    toStatus: string
    appliedOn: string
    isNew?: boolean
}

export interface ILockApplicabilityRow {
    id: string
    type: string
    table: string
    column: string
    isNew?: boolean
}

// ============ COMPONENT PROPS ============

export interface ISectionCardProps {
    title: string
    actionLabel: string
    onAction: () => void
    toggleGroup: React.ReactNode
    children?: React.ReactNode
}

export interface IAccountingSectionProps {
    accountingType: string
    onAccountingTypeChange: (value: string) => void
}

export interface IBatchRuleItem {
    id: string
    table: string
    frequency: string
    condition: string
}

export interface IBatchRuleSelectable extends IBatchRuleItem {
    selected: boolean
}

export interface IKeywordItem {
    label: string
    value: string
}

export interface IKeywordGroup {
    name: string
    items: IKeywordItem[]
}

export interface IAddBatchRuleModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (data: {
        frequency: string
        table: string
        condition: string
    }) => void
}

export interface IChooseExistingBatchRuleModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (
        rules: { table: string; frequency: string; condition: string }[]
    ) => void
}

export interface IAddCommRuleModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (data: {
        ruleName: string
        ruleType: string
        frequency: string
        condition: string
        channels: string[]
    }) => void
}

export interface IExecutionSectionProps {
    executionType: string
    onExecutionTypeChange: (value: string) => void
    batchRules: IBatchRuleItem[]
}

export interface IChannelBadge {
    name: string
    status: 'active' | 'pending' | 'inactive'
}

export interface ICommunicationRuleItem {
    id: string
    ruleName: string
    ruleType: string
    condition: string
    channels: IChannelBadge[]
}

export interface ICommunicationRuleSelectable extends ICommunicationRuleItem {
    selected: boolean
}

export interface ICommunicationSectionProps {
    communicationType: string
    onCommunicationTypeChange: (value: string) => void
    communicationRules: ICommunicationRuleItem[]
}

export interface IAttachmentItem {
    id: string
    name: string
    type: 'PDF' | 'JPG' | 'XLSX'
    selected: boolean
}

export interface IEmailContentModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: () => void
    ruleName?: string
}

export interface ISmsContentModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: () => void
    ruleName?: string
    channelName?: string
}

export interface IStatusImpactSectionProps {
    rows: IStatusImpactRow[]
    statusImpactType: string
    onStatusImpactTypeChange: (value: string) => void
    onAddRow: () => void
    onUpdateRow: (
        id: string,
        field: keyof IStatusImpactRow,
        value: string
    ) => void
    onRemoveRow: (id: string) => void
}

export interface ILockApplicabilitySectionProps {
    rows: ILockApplicabilityRow[]
    lockApplicabilityType: string
    onLockApplicabilityTypeChange: (value: string) => void
    onAddRow: () => void
    onUpdateRow: (
        id: string,
        field: keyof ILockApplicabilityRow,
        value: string
    ) => void
    onRemoveRow: (id: string) => void
}

export interface IOtherImpactsSectionProps {
    receiptCheck: string
    onReceiptCheckChange: (value: string) => void
    payoutImpact: string
    onPayoutImpactChange: (value: string) => void
    indirectTax: string
    onIndirectTaxChange: (value: string) => void
    commissionImpact: string
    onCommissionImpactChange: (value: string) => void
    tdsApplicability: string
    onTdsApplicabilityChange: (value: string) => void
}
