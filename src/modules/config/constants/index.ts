/**
 * Config Module Constants
 * Shared constants for product configuration UI
 */

/**
 * Default page size for product listings
 */
export const PRODUCTS_PAGE_SIZE = 12

/**
 * Default page size for keyword listings
 */
export const KEYWORDS_PAGE_SIZE = 25

/**
 * Empty UUID used as a placeholder / uninitialized identifier
 */
export const EMPTY_UUID = '00000000-0000-0000-0000-000000000000'

/**
 * Static fields to match when fetching template product inputs
 */
export const STATIC_FIELDS_TO_MATCH: string[] = [
    'productid',
    'lob',
    'sublob',
    'transactioncode',
    'calcstep',
]

// ─── Template Content Constants ──────────────────────────────────────────────

/** Default loader code used for fetching/saving loader content */
export const DEFAULT_LOADER_CODE = 'LOADER1'

/** Default app code for save operations */
export const DEFAULT_APP_CODE = 'DEFAULT'

/** Default banner code used for fetching/saving banner content */
export const DEFAULT_BANNER_CODE = 'BANNER1'

/** Accepted image formats for banner upload */
export const BANNER_ACCEPTED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png']

/** Max banner file size in MB */
export const BANNER_MAX_FILE_SIZE_MB = 5

/** Accepted image formats for logo upload */
export const LOGO_ACCEPTED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png']

/** Max logo file size in MB */
export const LOGO_MAX_FILE_SIZE_MB = 5

/** Logo position radio options */
export const LOGO_POSITION_OPTIONS = [
    { value: 'true', label: 'Before main logo' },
    { value: 'false', label: 'After main logo' },
]

/** Theme sub-tab configuration */
export const THEME_SUB_TABS = [
    { id: 'logo', label: 'Logo' },
    { id: 'theme', label: 'Theme' },
]

/** Default page size for section modals */
export const SECTION_MODAL_PAGE_SIZE = 10

// ─── Section Detail Constants ───────────────────────────────────────────────

/** Badge variant mapping for control types in section detail */
export const CONTROL_TYPE_VARIANT: Record<string, string> = {
    Page: 'primary',
    Group: 'info',
    Text: 'secondary',
    Button: 'warning',
    Image: 'success',
    Dropdown: 'premium',
    HiddenField: 'default',
    Radio: 'outline',
    Date: 'warning',
    toast: 'danger',
}

/** Valid badge variant union for control type */
export type ControlTypeVariant =
    | 'primary'
    | 'info'
    | 'secondary'
    | 'warning'
    | 'success'
    | 'premium'
    | 'default'
    | 'outline'
    | 'danger'

/** Get badge variant for a control type */
export const getControlTypeVariant = (
    controlType: string
): ControlTypeVariant =>
    (CONTROL_TYPE_VARIANT[controlType] as ControlTypeVariant) ?? 'outline'

// ─── Variation Page Constants ───────────────────────────────────────────────

/** Variance type options for radio group */
export const VARIANCE_TYPE_OPTIONS: { value: string; label: string }[] = [
    { value: 'Input', label: 'Input' },
    { value: 'Custom', label: 'Custom' },
    { value: 'Output', label: 'Output' },
]

/** Variance requirement options for radio group */
export const VARIANCE_REQUIREMENT_OPTIONS: { value: string; label: string }[] =
    [
        { value: 'Mandatory', label: 'Mandatory' },
        { value: 'Optional', label: 'Optional' },
    ]

/** Default values for a new variance row (excluding id) */
export const DEFAULT_VARIANCE_ROW = {
    type: 'Input' as const,
    keyword: '',
    dataType: '',
    keywordType: '',
    requirement: 'Mandatory' as const,
    comparer: '',
    sourcesubsourcedependencyid: null,
}
