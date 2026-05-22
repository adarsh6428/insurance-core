/**
 * Shared Components — NewBusiness Wizard Infrastructure
 * Used by both Quote and Proposal wizards across all LOBs.
 */

export { DynamicField, DynamicFieldGroup } from './DynamicField'
export { DynamicRepeater, REPEATER_COLOR_SCHEMES } from './DynamicRepeater'
export type {
    RepeaterRecord,
    RepeaterItem,
    RepeaterColorScheme,
} from './DynamicRepeater'
export { Section, StepHeader, YesNoToggle } from './Section'
export type { SectionTheme } from './Section'
export { DocumentsStep, validateRequiredDocuments } from './DocumentsStep'
export type { QuoteDocuments, DocumentConfig } from './DocumentsStep'
export { PaymentStep } from './PaymentStep'
export type { PaymentDetails } from './PaymentStep'
export { PolicyIssuedStep } from './PolicyIssuedStep'
export { TermsStep } from './TermsStep'
export type { TermsStepProps } from './TermsStep'

// Wizard layout components
export { WizardHeader } from './WizardHeader'
export { WizardFooter } from './WizardFooter'
export { StepProgressBar } from './StepProgressBar'
export type { StepDefinition, StepCategory } from './StepProgressBar'

// Review components
export {
    ReviewSection,
    ReviewItem,
    ReviewGrid,
    DeclarationCheckbox,
    InsuranceDeclaration,
} from './ReviewComponents'
export { CollapsibleReviewSection } from './CollapsibleReviewSection'
export type { ReviewSectionVariant } from './CollapsibleReviewSection'
export { BaseReviewStep } from './BaseReviewStep'
export type { ReviewStepConfig, BaseReviewStepProps } from './BaseReviewStep'
export { StepEditModal } from './StepEditModal'
export type { StepEditModalProps } from './StepEditModal'

// Workflow actions
export {
    QuoteActionsModal,
    determineWorkflowStatus,
    isWorkflowComplete,
    isWorkflowRejected,
} from './QuoteActionsModal'
export type {
    QuoteAction,
    SubmitQuoteResponse,
    WorkflowResponse,
    AllowedAction,
    WorkflowFinalStatus,
    WorkflowActionResponse,
} from './QuoteActionsModal'

// Dynamic Section Renderer (for fully dynamic steps)
export { DynamicSectionRenderer } from './DynamicSectionRenderer'
export type { RenderFieldProps } from './DynamicSectionRenderer'

// Premium and Coverage display components
export { PremiumBreakdown } from './PremiumBreakdown'
export { PremiumDisplay } from './PremiumDisplay'
export type { PremiumDisplayProps } from './PremiumDisplay'
export { CoverageSummaryCard } from './CoverageSummaryCard'
export type {
    CoverageSummaryCardProps,
    SummaryMetric,
} from './CoverageSummaryCard'

// Common UI components (themed with dark mode support)
export {
    LoadingSpinner,
    SummaryBox,
    EmptyState,
    SectionDescription,
    DataRow,
    DataGrid,
    Divider,
} from './CommonUI'

// Document section renderer (ProductConfig-driven document uploads)
export { DocumentSectionRenderer } from './DocumentSectionRenderer'

// Config loading spinner for wizard steps
export { ConfigLoadingSpinner } from './ConfigLoadingSpinner'

// CKYC Verification Section (shared across Health, Motor, and other LOBs)
export {
    CKYCVerificationSection,
    KYC_STATUS_KEYWORD,
    MANUAL_KYC_STATUS_KEYWORD,
} from './CKYCVerificationSection'
export type { KycMode, CKYCVerificationResult } from './CKYCVerificationSection'

// Base History Step (shared across LOBs)
export { BaseHistoryStep } from './BaseHistoryStep'
export type {
    BaseHistoryStepProps,
    HistorySectionConfig,
} from './BaseHistoryStep'

// Sticky premium bar (Elevate-style UI)
export { StickyPremiumBar } from './StickyPremiumBar'
export type { StickyPremiumBarProps } from './StickyPremiumBar'

// Quote summary drawer (floating summary panel)
export { QuoteSummaryDrawer } from './QuoteSummaryDrawer'
export type { QuoteSummaryDrawerProps } from './QuoteSummaryDrawer'
