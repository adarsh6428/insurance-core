/**
 * GTL Coverage Detail Utilities
 * Maps coverage codes to display info and groups coverages by category.
 *
 * GTL coverages: BASEGTL (base), ADB/ATPD/CI/TI/WOP (riders),
 * SPOUSECOVER/CHILDEDU (add-ons).
 * All functions are pure TS (no React).
 */
import { logger } from '@/utils/logger'

import { GTL_RIDER_CODES, GTL_RIDER_LABELS } from '../../constants/gtl'

// ============================================================================
// Types
// ============================================================================

/** Coverage category for grouping */
export type GTLCoverageCategory = 'base' | 'rider' | 'addon'

/** Display info for a single GTL coverage */
export interface ICoverageDisplayInfo {
    code: string
    name: string
    description: string
    icon: string
    category: GTLCoverageCategory
    isRequired: boolean
}

/** A single coverage item with UI state */
export interface IGTLCoverageItem {
    code: string
    name: string
    enabled: boolean
    category: GTLCoverageCategory
    sumAssured?: number
    ratePerMille?: number
    premium?: number
    linkedToBase: boolean
    values: Record<string, unknown>
}

// ============================================================================
// Coverage Registry
// ============================================================================

/** Complete coverage display info registry */
const COVERAGE_REGISTRY: Record<string, ICoverageDisplayInfo> = {
    [GTL_RIDER_CODES.BASE]: {
        code: GTL_RIDER_CODES.BASE,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.BASE] || 'Base GTL Cover',
        description:
            'Core group term life cover providing death benefit to nominees on the demise of the insured member during the policy term.',
        icon: 'Shield',
        category: 'base',
        isRequired: true,
    },
    [GTL_RIDER_CODES.ADB]: {
        code: GTL_RIDER_CODES.ADB,
        name:
            GTL_RIDER_LABELS[GTL_RIDER_CODES.ADB] || 'Accidental Death Benefit',
        description:
            'Additional sum assured payable if death occurs due to an accident. Typically 100% of base SA.',
        icon: 'AlertTriangle',
        category: 'rider',
        isRequired: false,
    },
    [GTL_RIDER_CODES.ATPD]: {
        code: GTL_RIDER_CODES.ATPD,
        name:
            GTL_RIDER_LABELS[GTL_RIDER_CODES.ATPD] ||
            'Accidental Total & Permanent Disability',
        description:
            'Lump sum payable if the insured member suffers total and permanent disability due to an accident.',
        icon: 'Accessibility',
        category: 'rider',
        isRequired: false,
    },
    [GTL_RIDER_CODES.CI]: {
        code: GTL_RIDER_CODES.CI,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.CI] || 'Critical Illness',
        description:
            'Lump sum benefit on diagnosis of specified critical illnesses such as cancer, heart attack, stroke, or organ failure.',
        icon: 'HeartPulse',
        category: 'rider',
        isRequired: false,
    },
    [GTL_RIDER_CODES.TI]: {
        code: GTL_RIDER_CODES.TI,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.TI] || 'Terminal Illness',
        description:
            'Early payout of a portion of the base SA if the member is diagnosed with a terminal illness with life expectancy under 12 months.',
        icon: 'Clock',
        category: 'rider',
        isRequired: false,
    },
    [GTL_RIDER_CODES.WOP]: {
        code: GTL_RIDER_CODES.WOP,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.WOP] || 'Waiver of Premium',
        description:
            'Future premiums are waived if the insured member becomes totally and permanently disabled.',
        icon: 'BadgePercent',
        category: 'rider',
        isRequired: false,
    },
    [GTL_RIDER_CODES.SPOUSE_COVER]: {
        code: GTL_RIDER_CODES.SPOUSE_COVER,
        name: GTL_RIDER_LABELS[GTL_RIDER_CODES.SPOUSE_COVER] || 'Spouse Cover',
        description:
            "Term life cover extended to the employee's spouse with a separate sum assured.",
        icon: 'Users',
        category: 'addon',
        isRequired: false,
    },
    [GTL_RIDER_CODES.CHILD_EDU]: {
        code: GTL_RIDER_CODES.CHILD_EDU,
        name:
            GTL_RIDER_LABELS[GTL_RIDER_CODES.CHILD_EDU] ||
            'Children Education Benefit',
        description:
            'Annual education benefit for children of the deceased member, typically paid for a fixed number of years.',
        icon: 'GraduationCap',
        category: 'addon',
        isRequired: false,
    },
}

/** Mapping of category to the coverage codes that belong to it */
const CATEGORY_CODE_MAP: Record<GTLCoverageCategory, string[]> = {
    base: [GTL_RIDER_CODES.BASE],
    rider: [
        GTL_RIDER_CODES.ADB,
        GTL_RIDER_CODES.ATPD,
        GTL_RIDER_CODES.CI,
        GTL_RIDER_CODES.TI,
        GTL_RIDER_CODES.WOP,
    ],
    addon: [GTL_RIDER_CODES.SPOUSE_COVER, GTL_RIDER_CODES.CHILD_EDU],
}

/** Category display labels */
const CATEGORY_LABELS: Record<GTLCoverageCategory, string> = {
    base: 'Base Cover',
    rider: 'Riders',
    addon: 'Add-ons',
}

// ============================================================================
// Public Functions
// ============================================================================

/**
 * Get display info for a coverage code.
 * Returns a fallback entry for unknown codes.
 */
export function getCoverageDisplayInfo(
    coverCode: string
): ICoverageDisplayInfo {
    const info = COVERAGE_REGISTRY[coverCode]
    if (info) return info

    logger.warn('GTLCoverageDetail', `Unknown GTL coverage code: ${coverCode}`)
    return {
        code: coverCode,
        name: coverCode,
        description: `Coverage: ${coverCode}`,
        icon: 'FileQuestion',
        category: 'rider',
        isRequired: false,
    }
}

/**
 * Group coverage items by category (base, rider, addon).
 * Items within each group maintain their original order.
 */
export function groupCoveragesByCategory(
    covers: IGTLCoverageItem[]
): Record<GTLCoverageCategory, IGTLCoverageItem[]> {
    const grouped: Record<GTLCoverageCategory, IGTLCoverageItem[]> = {
        base: [],
        rider: [],
        addon: [],
    }

    for (const cover of covers) {
        const category = getCategoryForCode(cover.code)
        grouped[category].push({ ...cover, category })
    }

    return grouped
}

/**
 * Get default coverage items for a new GTL plan.
 * BASEGTL is enabled by default; all riders/add-ons are disabled.
 */
export function getDefaultCoverages(): IGTLCoverageItem[] {
    const coverages: IGTLCoverageItem[] = []

    for (const [code, info] of Object.entries(COVERAGE_REGISTRY)) {
        coverages.push({
            code,
            name: info.name,
            enabled: info.isRequired,
            category: info.category,
            linkedToBase: isLinkedToBase(code),
            values: {},
        })
    }

    return coverages
}

/**
 * Get the human-readable description for a coverage code.
 */
export function getCoverageDescription(coverCode: string): string {
    return COVERAGE_REGISTRY[coverCode]?.description || `Coverage: ${coverCode}`
}

/**
 * Get the display label for a coverage category.
 */
export function getCategoryLabel(category: GTLCoverageCategory): string {
    return CATEGORY_LABELS[category] || category
}

/**
 * Check if a coverage code is the base cover.
 */
export function isBaseCoverage(coverCode: string): boolean {
    return coverCode === GTL_RIDER_CODES.BASE
}

/**
 * Get all known coverage codes in display order (base first, then riders, then add-ons).
 */
export function getAllCoverageCodes(): string[] {
    return [
        ...CATEGORY_CODE_MAP.base,
        ...CATEGORY_CODE_MAP.rider,
        ...CATEGORY_CODE_MAP.addon,
    ]
}

// ============================================================================
// Internal Helpers
// ============================================================================

/** Determine category for a coverage code */
function getCategoryForCode(code: string): GTLCoverageCategory {
    if (CATEGORY_CODE_MAP.base.includes(code)) return 'base'
    if (CATEGORY_CODE_MAP.addon.includes(code)) return 'addon'
    return 'rider'
}

/** Riders linked to base SA use the same SA for premium calculation */
function isLinkedToBase(code: string): boolean {
    const linkedCodes: string[] = [
        GTL_RIDER_CODES.ADB,
        GTL_RIDER_CODES.ATPD,
        GTL_RIDER_CODES.TI,
        GTL_RIDER_CODES.WOP,
    ]
    return linkedCodes.includes(code)
}
