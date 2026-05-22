/**
 * Centralized Entity Type Colors
 * Uses semantic theme colors (primary/secondary) per CLAUDE.md guidelines
 *
 * Dark mode note: Uses solid slate backgrounds instead of opacity variants
 * because slash opacity (e.g., /20) doesn't work with CSS variable colors
 */

export interface EntityColorConfig {
    icon: string
    bg: string
    border: string
}

// ============================================================================
// Payer/Payee Type Colors (CUST, AGNT, REIN, OTHR)
// Used in: SaveReceipt, SaveRefund, SavePayout
// ============================================================================
export const PAYER_TYPE_COLORS: Record<string, EntityColorConfig> = {
    // Customer - Primary theme color
    CUST: {
        icon: 'text-primary-600 dark:text-primary-400',
        bg: 'bg-primary-50 dark:bg-slate-700',
        border: 'border-primary-200 dark:border-primary-700',
    },
    // Agent - Secondary theme color (amber tones)
    AGNT: {
        icon: 'text-secondary-600 dark:text-secondary-400',
        bg: 'bg-secondary-50 dark:bg-slate-700',
        border: 'border-secondary-200 dark:border-secondary-700',
    },
    // Reinsurer - Violet
    REIN: {
        icon: 'text-violet-600 dark:text-violet-400',
        bg: 'bg-violet-50 dark:bg-slate-700',
        border: 'border-violet-200 dark:border-violet-700',
    },
    // Insured/Claimant - Emerald
    INSD: {
        icon: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-slate-700',
        border: 'border-emerald-200 dark:border-emerald-700',
    },
    // Workshop/Garage - Orange
    WKSP: {
        icon: 'text-orange-600 dark:text-orange-400',
        bg: 'bg-orange-50 dark:bg-slate-700',
        border: 'border-orange-200 dark:border-orange-700',
    },
    // Surveyor - Cyan
    SRVY: {
        icon: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-slate-700',
        border: 'border-cyan-200 dark:border-cyan-700',
    },
    // Legal - Indigo
    LEGL: {
        icon: 'text-indigo-600 dark:text-indigo-400',
        bg: 'bg-indigo-50 dark:bg-slate-700',
        border: 'border-indigo-200 dark:border-indigo-700',
    },
    // Professional - Teal
    PROF: {
        icon: 'text-teal-600 dark:text-teal-400',
        bg: 'bg-teal-50 dark:bg-slate-700',
        border: 'border-teal-200 dark:border-teal-700',
    },
    // Investigator - Rose
    INVS: {
        icon: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-slate-700',
        border: 'border-rose-200 dark:border-rose-700',
    },
    // Vendor - Purple
    VEND: {
        icon: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-50 dark:bg-slate-700',
        border: 'border-purple-200 dark:border-purple-700',
    },
    // Beneficiary - Pink
    BENE: {
        icon: 'text-pink-600 dark:text-pink-400',
        bg: 'bg-pink-50 dark:bg-slate-700',
        border: 'border-pink-200 dark:border-pink-700',
    },
    // Appointee - Amber
    APPO: {
        icon: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-slate-700',
        border: 'border-amber-200 dark:border-amber-700',
    },
    // Nominee - Sky
    NOMI: {
        icon: 'text-sky-600 dark:text-sky-400',
        bg: 'bg-sky-50 dark:bg-slate-700',
        border: 'border-sky-200 dark:border-sky-700',
    },
    // Financier - Lime
    FNCO: {
        icon: 'text-lime-600 dark:text-lime-400',
        bg: 'bg-lime-50 dark:bg-slate-700',
        border: 'border-lime-200 dark:border-lime-700',
    },
    // Other - Neutral slate
    OTHR: {
        icon: 'text-slate-600 dark:text-slate-400',
        bg: 'bg-slate-50 dark:bg-slate-700',
        border: 'border-slate-200 dark:border-slate-600',
    },
    // Financier (payout) - Emerald
    FINC: {
        icon: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-slate-700',
        border: 'border-emerald-200 dark:border-emerald-700',
    },
    // Joint Payee - Violet
    JNTP: {
        icon: 'text-violet-600 dark:text-violet-400',
        bg: 'bg-violet-50 dark:bg-slate-700',
        border: 'border-violet-200 dark:border-violet-700',
    },
    // Service Provider - Teal
    SVPR: {
        icon: 'text-teal-600 dark:text-teal-400',
        bg: 'bg-teal-50 dark:bg-slate-700',
        border: 'border-teal-200 dark:border-teal-700',
    },
    // Court - Indigo
    CORT: {
        icon: 'text-indigo-600 dark:text-indigo-400',
        bg: 'bg-indigo-50 dark:bg-slate-700',
        border: 'border-indigo-200 dark:border-indigo-700',
    },
    // Consumer Forum - Orange
    CNFM: {
        icon: 'text-orange-600 dark:text-orange-400',
        bg: 'bg-orange-50 dark:bg-slate-700',
        border: 'border-orange-200 dark:border-orange-700',
    },
    // Claimant - Primary
    CLMNT: {
        icon: 'text-primary-600 dark:text-primary-400',
        bg: 'bg-primary-50 dark:bg-slate-700',
        border: 'border-primary-200 dark:border-primary-700',
    },
    // MACT - Cyan
    MACT: {
        icon: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-slate-700',
        border: 'border-cyan-200 dark:border-cyan-700',
    },
    // Expert Witness - Purple
    EXWT: {
        icon: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-50 dark:bg-slate-700',
        border: 'border-purple-200 dark:border-purple-700',
    },
    // Advocate - Rose
    ADVT: {
        icon: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-slate-700',
        border: 'border-rose-200 dark:border-rose-700',
    },
    // Internal Assessor - Amber
    INAS: {
        icon: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-slate-700',
        border: 'border-amber-200 dark:border-amber-700',
    },
    // Fraud Investigator - Red
    FRDS: {
        icon: 'text-red-600 dark:text-red-400',
        bg: 'bg-red-50 dark:bg-slate-700',
        border: 'border-red-200 dark:border-red-700',
    },
    // Partner - Sky
    PRTN: {
        icon: 'text-sky-600 dark:text-sky-400',
        bg: 'bg-sky-50 dark:bg-slate-700',
        border: 'border-sky-200 dark:border-sky-700',
    },
}

// Alias for consistency across different naming conventions
export const PAYEE_TYPE_COLORS = PAYER_TYPE_COLORS

// ============================================================================
// Account Type Colors (ACD, CCD, FCD, BG, CL, RCPT)
// Used in: SaveRefund (source selection), Account detail pages
// ============================================================================
export const ACCOUNT_TYPE_COLORS: Record<string, EntityColorConfig> = {
    // Receipt - Primary
    RCPT: {
        icon: 'text-primary-600 dark:text-primary-400',
        bg: 'bg-primary-50 dark:bg-slate-700',
        border: 'border-primary-200 dark:border-primary-700',
    },
    // Agent Cash Deposit - Secondary (amber)
    ACD: {
        icon: 'text-secondary-600 dark:text-secondary-400',
        bg: 'bg-secondary-50 dark:bg-slate-700',
        border: 'border-secondary-200 dark:border-secondary-700',
    },
    // Customer Cash Deposit - Cyan
    CCD: {
        icon: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-slate-700',
        border: 'border-cyan-200 dark:border-cyan-700',
    },
    // Financier Cash Deposit - Emerald
    FCD: {
        icon: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-slate-700',
        border: 'border-emerald-200 dark:border-emerald-700',
    },
    // Bank Guarantee - Violet
    BG: {
        icon: 'text-violet-600 dark:text-violet-400',
        bg: 'bg-violet-50 dark:bg-slate-700',
        border: 'border-violet-200 dark:border-violet-700',
    },
    // Credit Line - Purple
    CL: {
        icon: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-50 dark:bg-slate-700',
        border: 'border-purple-200 dark:border-purple-700',
    },
}

// Alias for refund source colors
export const REFUND_SOURCE_COLORS = ACCOUNT_TYPE_COLORS

// ============================================================================
// Receipt Source Type Colors (DIRECT, IM, ONLINE, etc.)
// Used in: SaveReceipt, PaymentStep
// ============================================================================
export const SOURCE_TYPE_COLORS: Record<string, EntityColorConfig> = {
    DIRECT: {
        icon: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-slate-700',
        border: 'border-emerald-200 dark:border-emerald-700',
    },
    IM: {
        icon: 'text-secondary-600 dark:text-secondary-400',
        bg: 'bg-secondary-50 dark:bg-slate-700',
        border: 'border-secondary-200 dark:border-secondary-700',
    },
    ONLINE: {
        icon: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-slate-700',
        border: 'border-cyan-200 dark:border-cyan-700',
    },
    BANK: {
        icon: 'text-indigo-600 dark:text-indigo-400',
        bg: 'bg-indigo-50 dark:bg-slate-700',
        border: 'border-indigo-200 dark:border-indigo-700',
    },
    DIGITAL: {
        icon: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-slate-700',
        border: 'border-cyan-200 dark:border-cyan-700',
    },
    OTHR: {
        icon: 'text-slate-600 dark:text-slate-400',
        bg: 'bg-slate-50 dark:bg-slate-700',
        border: 'border-slate-200 dark:border-slate-600',
    },
}

// ============================================================================
// Payout Source Colors (SUSP, CANC, NGEN, CLAI, COMM, REIN, ACLO)
// Used in: SavePayout
// ============================================================================
export const PAYOUT_SOURCE_COLORS: Record<string, EntityColorConfig> = {
    SUSP: {
        icon: 'text-secondary-600 dark:text-secondary-400',
        bg: 'bg-secondary-50 dark:bg-slate-700',
        border: 'border-secondary-200 dark:border-secondary-700',
    },
    CANC: {
        icon: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-slate-700',
        border: 'border-rose-200 dark:border-rose-700',
    },
    NGEN: {
        icon: 'text-orange-600 dark:text-orange-400',
        bg: 'bg-orange-50 dark:bg-slate-700',
        border: 'border-orange-200 dark:border-orange-700',
    },
    CLAI: {
        icon: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-slate-700',
        border: 'border-emerald-200 dark:border-emerald-700',
    },
    COMM: {
        icon: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-50 dark:bg-slate-700',
        border: 'border-purple-200 dark:border-purple-700',
    },
    REIN: {
        icon: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-slate-700',
        border: 'border-cyan-200 dark:border-cyan-700',
    },
    ACLO: {
        icon: 'text-slate-600 dark:text-slate-400',
        bg: 'bg-slate-50 dark:bg-slate-700',
        border: 'border-slate-200 dark:border-slate-600',
    },
}

// ============================================================================
// Payment Method Colors (NEFT, RTGS, CHEQ, DD, UPI, etc.)
// Used in: SaveRefund, SavePayout
// ============================================================================
export const PAYMENT_METHOD_COLORS: Record<string, EntityColorConfig> = {
    NEFT: {
        icon: 'text-teal-600 dark:text-teal-400',
        bg: 'bg-teal-50 dark:bg-slate-700',
        border: 'border-teal-200 dark:border-teal-700',
    },
    RTGS: {
        icon: 'text-indigo-600 dark:text-indigo-400',
        bg: 'bg-indigo-50 dark:bg-slate-700',
        border: 'border-indigo-200 dark:border-indigo-700',
    },
    CHEQ: {
        icon: 'text-blue-600 dark:text-blue-400',
        bg: 'bg-blue-50 dark:bg-slate-700',
        border: 'border-blue-200 dark:border-blue-700',
    },
    DD: {
        icon: 'text-purple-600 dark:text-purple-400',
        bg: 'bg-purple-50 dark:bg-slate-700',
        border: 'border-purple-200 dark:border-purple-700',
    },
    UPI: {
        icon: 'text-orange-600 dark:text-orange-400',
        bg: 'bg-orange-50 dark:bg-slate-700',
        border: 'border-orange-200 dark:border-orange-700',
    },
    BTS: {
        icon: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-50 dark:bg-slate-700',
        border: 'border-rose-200 dark:border-rose-700',
    },
    IMPS: {
        icon: 'text-cyan-600 dark:text-cyan-400',
        bg: 'bg-cyan-50 dark:bg-slate-700',
        border: 'border-cyan-200 dark:border-cyan-700',
    },
    DIRD: {
        icon: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-slate-700',
        border: 'border-amber-200 dark:border-amber-700',
    },
    SWFT: {
        icon: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-slate-700',
        border: 'border-emerald-200 dark:border-emerald-700',
    },
    CHDP: {
        icon: 'text-green-600 dark:text-green-400',
        bg: 'bg-green-50 dark:bg-slate-700',
        border: 'border-green-200 dark:border-green-700',
    },
    RECEIPT: {
        icon: 'text-sky-600 dark:text-sky-400',
        bg: 'bg-sky-50 dark:bg-slate-700',
        border: 'border-sky-200 dark:border-sky-700',
    },
}

// ============================================================================
// Helper function to get colors with fallback
// ============================================================================
export const getEntityColors = (
    colorMap: Record<string, EntityColorConfig>,
    key: string,
    fallbackKey = 'OTHR'
): EntityColorConfig => {
    return (
        colorMap[key] ||
        colorMap[fallbackKey] || {
            icon: 'text-slate-600 dark:text-slate-400',
            bg: 'bg-slate-50 dark:bg-slate-700',
            border: 'border-slate-200 dark:border-slate-600',
        }
    )
}
