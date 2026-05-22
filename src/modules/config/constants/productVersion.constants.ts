/**
 * Product Version Constants
 * Static data and defaults for the Add New Version form
 */

// ── Default environment row ───────────────────────────────────────────────────

export const DEFAULT_ENV_ROW = {
    environment: '',
    startfrom: '',
    endby: '',
    status: 'LIVE' as const, // API expects 'LIVE' | 'DISABLED'
}

// ── Default form values ───────────────────────────────────────────────────────

export const ADD_VERSION_FORM_DEFAULTS = {
    versionid: '',
    versionchangetype: '',
    uin: '',
    fromdate: '',
    todate: '',
    versionstatus: 'ACTV',
    environments: [{ ...DEFAULT_ENV_ROW }],
}

// ── Version change type options (for dropdown) ────────────────────────────────

export const VERSION_CHANGE_TYPE_OPTIONS = [
    { value: 'Major', label: 'Major' },
    { value: 'Minor', label: 'Minor' },
]

// ── Version status options (for dropdown) ─────────────────────────────────────

export const VERSION_STATUS_OPTIONS = [
    { value: 'ACTV', label: 'Active' },
    { value: 'INACTV', label: 'Inactive' },
]

// ── Environment status options ────────────────────────────────────────────────

export const ENV_STATUS_OPTIONS = [
    { value: 'LIVE' as const, label: 'Live' },
    { value: 'DISABLED' as const, label: 'Disabled' },
]

// ── Environment endpoints table column headers ────────────────────────────────

export const ENVIRONMENT_TABLE_HEADERS = [
    'Environment',
    'Start From',
    'End By',
    'Status',
    '',
]
