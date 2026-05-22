// ============================================================================
// STP Rule Detail Types — uses IValidationRuleRaw from shared Validation types
// since STP rules use the same GetAllValidationConfig API endpoint
// ============================================================================

import type { LucideIcon } from 'lucide-react'
import type { IValidationRuleRaw } from '../Validations/ValidationRule.types'

export type ISTPRule = IValidationRuleRaw

// Matches backend validationrulesbygroupdto from VALIDATIONGROUPRULE inforequired
export interface ISTPRuleGroup {
    validationgroupuid: string
    validationgroupcode: string
    validationgroupdescription: string
    scenariofailtype: string
    onerror: string
    rules: ISTPRule[]
}

export interface ISTPRuleSet {
    validationrulesetuid: string
    rulesetcode: string
    description: string
    sublob: string | null
    validationgroup: ISTPRuleGroup[]
}

// ============================================================================
// Component Props
// ============================================================================

export interface STPRuleActiveTableProps {
    activeTab: string
    allRules: ISTPRule[]
    ruleGroups: ISTPRuleGroup[]
    ruleSets: ISTPRuleSet[]
    isLoadingRules: boolean
    isLoadingGroups: boolean
    isLoadingSets: boolean
    onEdit: (rule: ISTPRule) => void
    onDelete: (rule: ISTPRule) => void
    onRulesReorder: (items: ISTPRule[]) => void
    onAddGroupRule?: (group: ISTPRuleGroup) => void
    onEditGroup?: (group: ISTPRuleGroup) => void
    onDeleteGroup?: (group: ISTPRuleGroup) => void
    onAddSetGroup?: (ruleSet: ISTPRuleSet) => void
    onEditSet?: (ruleSet: ISTPRuleSet) => void
    onDeleteSet?: (ruleSet: ISTPRuleSet) => void
}

export interface UseSTPRuleTabsParams {
    allRulesCount: number
    ruleGroupsCount: number
    ruleSetsCount: number
    activeTab: string
    onTabChange: (tab: string) => void
}

export interface STPRuleTableProps {
    data: ISTPRule[]
    isLoading: boolean
    onEdit: (rule: ISTPRule) => void
    onDelete: (rule: ISTPRule) => void
    onReorder?: (items: ISTPRule[]) => void
    emptyMessage?: string
    enableSequenceInput?: boolean
}

export interface STPRuleGroupAccordionProps {
    data: ISTPRuleGroup[]
    isLoading: boolean
    onEdit: (rule: ISTPRule) => void
    onDelete: (rule: ISTPRule) => void
    onAddGroupRule?: (group: ISTPRuleGroup) => void
    onEditGroup?: (group: ISTPRuleGroup) => void
    onDeleteGroup?: (group: ISTPRuleGroup) => void
}

export interface IAddRuleGroupPanelProps {
    isOpen: boolean
    onClose: () => void
    lob: string
    availableRules: ISTPRule[]
    isLoadingRules: boolean
}

export interface IAddRulesStepProps {
    availableRules: ISTPRule[]
    isLoadingRules: boolean
    selectedRuleUids: string[]
    onToggleRule: (uid: string) => void
    onSelectAll: (uids: string[]) => void
}

export interface IRuleSelectRowProps {
    rule: ISTPRule
    isSelected: boolean
    onToggle: () => void
}

export interface IPanelFooterProps {
    currentStep: string
    isSaving: boolean
    selectedCount: number
    onNext: () => void
    onSave: () => void
    onCancel: () => void
}

export interface ISTPRuleGroupAccordionHeaderProps {
    group: ISTPRuleGroup
    onAddRule?: (group: ISTPRuleGroup) => void
    onEditGroup?: (group: ISTPRuleGroup) => void
    onDeleteGroup?: (group: ISTPRuleGroup) => void
}

export interface AddRulesStepProps {
    availableRules: ISTPRule[]
    isLoadingRules: boolean
    selectedRuleUids: string[]
    onToggleRule: (uid: string) => void
    onSelectAll: (uids: string[]) => void
}

export interface IBasicDetailsStepProps {
    form: import('react-hook-form').UseFormReturn<
        import('../../schemas/stpRuleGroup.schema').STPRuleGroupFormData
    >
    panel: {
        failTypeOptions: { value: string; label: string }[]
        onErrorOptions: { value: string; label: string }[]
    }
}

export interface IEditRuleGroupPanelProps {
    isOpen: boolean
    onClose: () => void
    group: ISTPRuleGroup | null
    lob: string
}

// ============================================================================
// Rule Set Accordion Props
// ============================================================================

export interface STPRuleSetAccordionProps {
    data: ISTPRuleSet[]
    isLoading: boolean
    onEdit: (rule: ISTPRule) => void
    onDelete: (rule: ISTPRule) => void
    onAddGroupRule?: (group: ISTPRuleGroup) => void
    onEditGroup?: (group: ISTPRuleGroup) => void
    onDeleteGroup?: (group: ISTPRuleGroup) => void
    onAddSetGroup?: (ruleSet: ISTPRuleSet) => void
    onEditSet?: (ruleSet: ISTPRuleSet) => void
    onDeleteSet?: (ruleSet: ISTPRuleSet) => void
}

export interface IRuleSetHeaderProps {
    ruleSet: ISTPRuleSet
    onAddGroup?: (ruleSet: ISTPRuleSet) => void
    onEdit?: (ruleSet: ISTPRuleSet) => void
    onDelete?: (ruleSet: ISTPRuleSet) => void
}

export interface IRuleSetGroupsContentProps {
    groups: ISTPRuleGroup[]
    onEdit: (rule: ISTPRule) => void
    onDelete: (rule: ISTPRule) => void
    onAddGroupRule?: (group: ISTPRuleGroup) => void
    onEditGroup?: (group: ISTPRuleGroup) => void
    onDeleteGroup?: (group: ISTPRuleGroup) => void
}

export interface IRuleSetGroupHeaderProps {
    group: ISTPRuleGroup
    onAddRule?: (group: ISTPRuleGroup) => void
    onEditGroup?: (group: ISTPRuleGroup) => void
    onDeleteGroup?: (group: ISTPRuleGroup) => void
}

// ============================================================================
// Add Rule Set Panel Props
// ============================================================================

export interface IAddRuleSetPanelProps {
    isOpen: boolean
    onClose: () => void
    lob: string
    availableGroups: ISTPRuleGroup[]
    isLoadingGroups: boolean
    editingRuleSet?: ISTPRuleSet | null
    mode?: 'add' | 'edit' | 'add-group'
}

export interface IRuleSetBasicDetailsStepProps {
    form: import('react-hook-form').UseFormReturn<
        import('../../schemas/stpRuleSet.schema').STPRuleSetFormData
    >
    panel: {
        subLobOptions: { value: string; label: string }[]
        ruleSetTypeOptions: { value: string; label: string }[]
    }
}

export interface IAddGroupsStepProps {
    availableGroups: ISTPRuleGroup[]
    isLoadingGroups: boolean
    selectedGroupUids: string[]
    onToggleGroup: (uid: string) => void
    onSelectAll: (uids: string[]) => void
}

export interface IRuleSetPanelFooterProps {
    currentStep: string
    isSaving: boolean
    selectedCount: number
    mode: 'add' | 'edit' | 'add-group'
    onNext: () => void
    onSave: () => void
    onCancel: () => void
}

export interface STPRulesGroupsSetsProps {
    title?: string
    subtitle?: string
    icon?: LucideIcon
    basePath?: string
}

// ============================================================================
// STP Mapping Types
// ============================================================================

export interface ISTPMappingProductMapping {
    validationrulesetproductmappinguid: string
    fkvalidationrulesetuid: string
    fromversionid: number | null
    toversionid: number | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    productname: string | null
    templateuid: string | null
    executionseq: number | null
    productid: number | null
    riderid: number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    ratetype: string | null
    editableby: string | null
    effectivedate: string | null
    versionid: number | null
    riderversionid: number | null
    fieldsToMatch: string | null
    service: string | null
    apiname: string | null
    modelname: string | null
    propertycontext: string | null
    keyword: string | null
    prodtype: string | null
    companycode: string | null
    ignoreNullKeys: string | null
    formulasetcode: string | null
}

export interface ISTPMappingRuleSet {
    validationrulesetuid: string
    rulesetcode: string
    description: string
    rulesettype: string | null
    metadata: string | null
    productmappings: ISTPMappingProductMapping[]
}

export interface IMappingProductOption {
    productid: number
    productname: string
    productcode: string
}

export interface IRawProduct {
    productid: number
    productname: string
    shortform?: string | null
    prodtype: string
    lob: string
    sublob: string
}

export interface IRawTransactionMaster {
    transactioncode: string
    transactionname: string
    lob?: string | null
    sublob?: string | null
}

export interface INewMappingPanelProps {
    isOpen: boolean
    onClose: () => void
    lob: string
    editingItem?: ISTPMappingRuleSet | null
    templateuid?: string | null
    forceEditMode?: boolean
}

export interface IMappingPanelFooterProps {
    canContinue: boolean
    isLastStep: boolean
    isSaving?: boolean
    onNext: () => void
    onSave: () => void
    onCancel: () => void
}

export interface IMappingTransactionOption {
    transactioncode: string
    transactionname: string
}

export interface IMappingSummary {
    subLobLabel: string
    productNames: string[]
    ruleSetName: string
    transactionNames: string[]
}

export interface ISubLobStepProps {
    lob: string
    options: { value: string; label: string }[]
    selected: string | null
    onSelect: (value: string) => void
}

export interface IProductsStepProps {
    products: IMappingProductOption[]
    isLoading: boolean
    selectedId: number | null
    onSelect: (id: number) => void
}

export interface IRuleSetStepProps {
    ruleSets: ISTPRuleSet[]
    isLoading: boolean
    selectedUid: string | null
    onSelect: (uid: string) => void
}

export interface ITransactionsStepProps {
    transactions: IMappingTransactionOption[]
    isLoading: boolean
    selectedCodes: string[]
    onToggle: (code: string) => void
    onSelectAll: (codes: string[]) => void
    summary: IMappingSummary
}
