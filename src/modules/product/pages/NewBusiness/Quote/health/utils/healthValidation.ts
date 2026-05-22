/**
 * Health LOB Validation Utilities
 * Mirrors backend ValidationFlowService.cs: CalculateFamilyIdAsync flow
 *
 * Three validations run on step 2 (Insured Details):
 * 1. validateInsuredMemberCount — total + per-category limits
 * 2. validateCrossRelationships — conflicting relationships check
 * 3. validateFamilyId — family combo must exist in FAMILYID keyword values
 */
import type {
    InsuredCategoryConfig,
    ProductKeywordValue,
} from '@/services/productConfig'
import type { RepeaterRecord } from '../../shared/components'

const INSURED_REPEATER = 'INSUREDDETAILS'
const INSURED_CATEGORY_KEYWORD = 'INSUREDCATEGORY'
const INSURED_RELATIONSHIP_KEYWORD = 'INSUREDRELATIONSHIP'

interface ValidationResult {
    valid: boolean
    message?: string
}

// ─── 1. Member Count Validation ─────────────────────────────────────────────

/**
 * Validates total member count (by section) and per-category limits
 * Mirrors backend CalculateAndValidateMembersAsync
 *
 * Section-based totals:
 * - Total_Primary validates sum of categories in 'Primary' section
 * - Total_Secondary validates sum of categories in 'Secondary' section
 * Categories without a section count toward Total_Primary by default.
 */
export function validateInsuredMemberCount(
    records: RepeaterRecord[],
    categories: InsuredCategoryConfig[],
    totalLimits: InsuredCategoryConfig[]
): ValidationResult {
    // Section-based total validation (Total_Primary, Total_Secondary)
    for (const totalRow of totalLimits) {
        if (totalRow.mincount == null || totalRow.maxcount == null) continue

        // Determine which section this total validates
        // Total_Primary → 'Primary', Total_Secondary → 'Secondary'
        const sectionName = totalRow.category.replace('Total_', '')

        // Count records belonging to this section
        // A category belongs to a section based on its `section` field
        const sectionCategories = new Set(
            categories
                .filter((c) => {
                    const catSection = c.section || 'Primary'
                    return (
                        catSection.toLowerCase() === sectionName.toLowerCase()
                    )
                })
                .map((c) => c.category)
        )

        const sectionCount =
            sectionCategories.size > 0
                ? records.filter((r) =>
                      sectionCategories.has(r[INSURED_CATEGORY_KEYWORD])
                  ).length
                : sectionName === 'Primary'
                  ? records.length
                  : 0 // fallback: all records for Primary

        if (
            sectionCount < totalRow.mincount ||
            sectionCount > totalRow.maxcount
        ) {
            return {
                valid: false,
                message: `Total ${sectionName.toLowerCase()} members must be between ${totalRow.mincount} and ${totalRow.maxcount}. Current: ${sectionCount}`,
            }
        }
    }

    // Per-category validation (categories already filtered to real ones with min/max by context)
    for (const cat of categories) {
        if (cat.mincount == null || cat.maxcount == null) continue

        const count = records.filter(
            (r) => r[INSURED_CATEGORY_KEYWORD] === cat.category
        ).length

        if (count < cat.mincount || count > cat.maxcount) {
            return {
                valid: false,
                message: `${cat.category} count must be between ${cat.mincount} and ${cat.maxcount}. Current: ${count}`,
            }
        }
    }

    return { valid: true }
}

// ─── 2. Cross-Relationship Validation ───────────────────────────────────────

/**
 * Validates no conflicting relationships exist among insured members
 * Mirrors backend CheckCrossRelationshipAsync
 *
 * Reads `crossrelationship` (or `NOTALLOWEDCROSSRELATIONSHIP`) from
 * relationship keyword value metadata. If member A has relationship X
 * and X's metadata says crossrelationship = "Y,Z", then no OTHER member
 * can have relationship Y or Z.
 */
export function validateCrossRelationships(
    records: RepeaterRecord[],
    relationshipValues: ProductKeywordValue[]
): ValidationResult {
    if (records.length < 2) return { valid: true }

    // Build metadata map: relationship value → set of disallowed cross-relationships
    const crossRelMap = new Map<string, Set<string>>()
    for (const rv of relationshipValues) {
        if (!rv.metadata) continue
        try {
            const meta =
                typeof rv.metadata === 'string'
                    ? JSON.parse(rv.metadata)
                    : rv.metadata
            // Backend uses NOTALLOWEDCROSSRELATIONSHIP constant but DB key is crossrelationship
            const cross =
                meta.crossrelationship || meta.NOTALLOWEDCROSSRELATIONSHIP
            if (cross) {
                crossRelMap.set(
                    rv.keywordvalue.toUpperCase(),
                    new Set(
                        cross
                            .split(',')
                            .map((s: string) => s.trim().toUpperCase())
                    )
                )
            }
        } catch {
            // Invalid metadata — skip
        }
    }

    if (crossRelMap.size === 0) return { valid: true }

    // Collect all relationships present
    const presentRelationships = new Set<string>()
    for (const record of records) {
        const rel = record[INSURED_RELATIONSHIP_KEYWORD]
        if (rel) presentRelationships.add(rel.toUpperCase())
    }

    // Check each member's relationship against others
    for (const record of records) {
        const rel = (record[INSURED_RELATIONSHIP_KEYWORD] || '').toUpperCase()
        if (!rel) continue

        const notAllowed = crossRelMap.get(rel)
        if (!notAllowed) continue

        for (const otherRel of presentRelationships) {
            if (otherRel === rel) continue
            if (notAllowed.has(otherRel)) {
                // Find display names
                const relDisplay =
                    relationshipValues.find(
                        (rv) => rv.keywordvalue.toUpperCase() === rel
                    )?.keyworddisplay || rel
                const otherDisplay =
                    relationshipValues.find(
                        (rv) => rv.keywordvalue.toUpperCase() === otherRel
                    )?.keyworddisplay || otherRel

                return {
                    valid: false,
                    message: `${relDisplay} cannot coexist with ${otherDisplay}`,
                }
            }
        }
    }

    return { valid: true }
}

// ─── 3. Family ID Validation ────────────────────────────────────────────────

/**
 * Builds familyid from insured records and validates against FAMILYID keyword values
 * Mirrors backend validateFamilyIdAsync
 *
 * FamilyId format: {count}{category} sorted alphabetically by category key, joined with "+"
 * Example: 1 Adult + 2 Children → "1A+2C"
 */
export function validateFamilyId(
    records: RepeaterRecord[],
    familyIdValues: ProductKeywordValue[]
): ValidationResult {
    if (records.length === 0) return { valid: true }
    if (familyIdValues.length === 0) return { valid: true } // No FAMILYID configured — skip

    const familyId = buildFamilyId(records)
    if (!familyId) return { valid: true }

    const exists = familyIdValues.some(
        (fv) => fv.keywordvalue.toUpperCase() === familyId.toUpperCase()
    )

    if (!exists) {
        return {
            valid: false,
            message: 'This family combination is not allowed',
        }
    }

    return { valid: true }
}

/**
 * Build familyid string from insured records
 * Groups by INSUREDCATEGORY, counts each, sorts by category key, joins with "+"
 * Example: [{category: 'A'}, {category: 'C'}, {category: 'C'}] → "1A+2C"
 */
export function buildFamilyId(records: RepeaterRecord[]): string {
    const countByCategory = new Map<string, number>()

    for (const record of records) {
        const category = record[INSURED_CATEGORY_KEYWORD]
        if (!category) continue
        countByCategory.set(category, (countByCategory.get(category) || 0) + 1)
    }

    if (countByCategory.size === 0) return ''

    // Sort by category key alphabetically, build "{count}{category}" parts
    return Array.from(countByCategory.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([cat, count]) => `${count}${cat}`)
        .join('+')
}

// ─── Combined Validation ────────────────────────────────────────────────────

interface HealthValidationParams {
    formData: Record<string, unknown>
    categories: InsuredCategoryConfig[]
    totalLimits: InsuredCategoryConfig[]
    relationshipValues: ProductKeywordValue[]
    familyIdValues: ProductKeywordValue[]
}

/**
 * Run all health insured validations in order
 * Returns first failure or { valid: true }
 */
export function validateHealthInsured(
    params: HealthValidationParams
): ValidationResult {
    const {
        formData,
        categories,
        totalLimits,
        relationshipValues,
        familyIdValues,
    } = params

    const repeaters = formData.repeaters as
        | Record<string, RepeaterRecord[]>
        | undefined
    const records = repeaters?.[INSURED_REPEATER] || []

    // Skip validation if no records yet (base field validation handles mandatory checks)
    if (records.length === 0) return { valid: true }

    // 1. Member count
    const countResult = validateInsuredMemberCount(
        records,
        categories,
        totalLimits
    )
    if (!countResult.valid) return countResult

    // 2. Cross-relationships
    const crossResult = validateCrossRelationships(records, relationshipValues)
    if (!crossResult.valid) return crossResult

    // 3. Family ID
    const familyIdResult = validateFamilyId(records, familyIdValues)
    if (!familyIdResult.valid) return familyIdResult

    return { valid: true }
}
