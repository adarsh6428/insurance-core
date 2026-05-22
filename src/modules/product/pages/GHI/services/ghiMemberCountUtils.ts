/**
 * ghiMemberCountUtils — Computes FAMILYCONFIG count keywords from uploaded member data.
 *
 * Maps MEMBERDATARELATIONSHIP values to FAMILYCONFIG count keywords using
 * prefix-based matching. Used by MemberUploadDrawer to auto-populate
 * NO_EMPLOYEES, NO_SPOUSE, NO_CHILDREN, NO_PARENTS, etc. after upload.
 */
import type { TransformedMemberRecord } from '../types/ghiMemberUpload.types'

/** Relationship prefix → FAMILYCONFIG count keyword mapping */
const RELATIONSHIP_COUNT_MAP: Array<{ prefixes: string[]; keyword: string }> = [
    { prefixes: ['SELF'], keyword: 'NO_EMPLOYEES' },
    { prefixes: ['SPOUSE'], keyword: 'NO_SPOUSE' },
    { prefixes: ['DEPENDENTCHILD', 'SON', 'DAUGHTER'], keyword: 'NO_CHILDREN' },
    {
        prefixes: [
            'DEPENDENTPARENT',
            'FATHER',
            'MOTHER',
            'FATHERINLAW',
            'MOTHERINLAW',
        ],
        keyword: 'NO_PARENTS',
    },
    { prefixes: ['SIBLING', 'BROTHER', 'SISTER'], keyword: 'NO_SIBLINGS' },
    { prefixes: ['OTHERDEPENDENTMEMBER'], keyword: 'NO_OTHER_DEP' },
]

/** All count keywords that can be auto-populated */
export const MEMBER_COUNT_KEYWORDS = new Set([
    'NO_EMPLOYEES',
    'NO_SPOUSE',
    'NO_CHILDREN',
    'NO_PARENTS',
    'NO_SIBLINGS',
    'NO_OTHER_DEP',
    'TOTAL_DEP',
])

/**
 * Compute FAMILYCONFIG member counts from transformed member data.
 *
 * Reads MEMBERDATARELATIONSHIP from each record, matches against known
 * prefixes (case-insensitive, startsWith), and returns a count map.
 *
 * TOTAL_DEP = sum of all counts except NO_EMPLOYEES.
 */
export function computeMemberCounts(
    members: TransformedMemberRecord[]
): Record<string, string> {
    const counts: Record<string, number> = {}

    // Initialize all counts to 0
    for (const entry of RELATIONSHIP_COUNT_MAP) {
        counts[entry.keyword] = 0
    }

    // Count members by relationship
    for (const member of members) {
        const relationship = String(member['MEMBERDATARELATIONSHIP'] || '')
            .toUpperCase()
            .trim()
        if (!relationship) continue

        let matched = false
        for (const entry of RELATIONSHIP_COUNT_MAP) {
            for (const prefix of entry.prefixes) {
                if (relationship.startsWith(prefix)) {
                    counts[entry.keyword]++
                    matched = true
                    break
                }
            }
            if (matched) break
        }
    }

    // Compute TOTAL_DEP = sum of all except NO_EMPLOYEES
    const totalDep =
        (counts['NO_SPOUSE'] || 0) +
        (counts['NO_CHILDREN'] || 0) +
        (counts['NO_PARENTS'] || 0) +
        (counts['NO_SIBLINGS'] || 0) +
        (counts['NO_OTHER_DEP'] || 0)

    // Return as string values (form data is string-keyed)
    const result: Record<string, string> = {}
    for (const [key, val] of Object.entries(counts)) {
        result[key] = String(val)
    }
    result['TOTAL_DEP'] = String(totalDep)

    return result
}
