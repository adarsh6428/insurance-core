import type { IKeywordGroup } from './types'

// ============ KEYWORD GROUPS ============

export const KEYWORD_GROUPS: IKeywordGroup[] = [
    {
        name: 'Basic',
        items: [
            { label: '[Customer Name]', value: 'Customer Name' },
            { label: '[Proposal]', value: 'Proposal' },
            { label: '[Customer Name]', value: 'Customer Name 2' },
            { label: '[Proposal Number]', value: 'Proposal Number' },
        ],
    },
    {
        name: 'Proposal',
        items: [
            { label: '[Customer Name]', value: 'P_Customer Name' },
            { label: '[Proposal]', value: 'P_Proposal' },
            { label: '[Customer Name]', value: 'P_Customer Name 2' },
            { label: '[Proposal Number]', value: 'P_Proposal Number' },
        ],
    },
    {
        name: 'Customer Info',
        items: [
            { label: '[Customer Name]', value: 'CI_Customer Name' },
            { label: '[Proposal]', value: 'CI_Proposal' },
        ],
    },
]

// ============ DROPDOWN OPTIONS ============

export const FREQUENCY_OPTIONS = [
    { value: 'Monthly', label: 'Monthly' },
    { value: 'Annually', label: 'Annually' },
    { value: 'Weekly', label: 'Weekly' },
    { value: 'Daily', label: 'Daily' },
]

export const TABLE_OPTIONS = [
    { value: 'Proposal_Table', label: 'Proposal_Table' },
    { value: 'Policy_Master', label: 'Policy_Master' },
    { value: 'Claim_Master', label: 'Claim_Master' },
    { value: 'Policy_Schedule', label: 'Policy_Schedule' },
]

export const ROLE_OPTIONS = [
    { value: 'admin', label: 'Admin' },
    { value: 'underwriter', label: 'Underwriter' },
    { value: 'agent', label: 'Agent' },
    { value: 'customer', label: 'Customer' },
]

// ============ CHANNELS ============

export const CHANNELS = [
    { id: 'email', label: 'Email' },
    { id: 'sms', label: 'SMS' },
    { id: 'whatsapp', label: 'WhatsApp' },
]

// ============ FONT OPTIONS ============

export const FONT_OPTIONS = [
    { value: 'Inter', label: 'Inter' },
    { value: 'Arial', label: 'Arial' },
    { value: 'Georgia', label: 'Georgia' },
    { value: 'Verdana', label: 'Verdana' },
]

// ============ TRIGGER OPTIONS ============

export const TRIGGER_OPTIONS = [
    { label: 'Rule based', value: 'rule-based' },
    { label: 'Event based', value: 'event-based' },
]
