/**
 * Shared types for Insured Proposal sub-components
 */
import type { RepeaterRecord } from '../../../../Shared/components'

/** Props common to all insured section components */
export interface InsuredSectionProps {
    /** Current insured record values (flat key-value) */
    values: Record<string, string>
    /** Field change handler */
    onChange: (keyword: string, value: string) => void
    /** Fields with validation errors */
    errorFields?: Set<string>
    /** Read-only mode */
    readOnly?: boolean
}

/** Props for sections that contain scoped repeaters (nominee/appointee) */
export interface ScopedRepeaterProps {
    /** Repeater data keyed by repeater keyword */
    repeaters: Record<string, RepeaterRecord[]>
    /** Handler for repeater record changes */
    onRepeaterChange: (keyword: string, records: RepeaterRecord[]) => void
}

/** Props for the nominee section specifically */
export interface NomineeSectionProps extends InsuredSectionProps {
    /** Scoped repeater props for NOMINEEDETAILS */
    nomineeRepeaterProps: ScopedRepeaterProps
    /** Scoped repeater props for APPOINTEEDETAILS (if section exists) */
    appointeeRepeaterProps?: ScopedRepeaterProps
    /** Whether appointee section exists in config */
    hasAppointeeSection: boolean
    /** Appointee section key from config */
    appointeeSectionKey: string | null
    /** Whether any nominee is a minor */
    hasMinorNominee: boolean
    /** All nominee records for share calculation */
    nomineeRecords: RepeaterRecord[]
}
