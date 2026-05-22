/**
 * gtlMemberCountUtils — Computes member count keywords from uploaded GTL member data.
 *
 * Maps occupation class and employment status to count keywords.
 * Used by MemberUploadDrawer to auto-populate TOTALEMPLOYEES, occupation class
 * distribution, and SA totals after upload.
 */
import type { IGTLMemberRecord } from '../types/gtl.types'

/** Occupation class → count keyword mapping */
const OCCUPATION_COUNT_MAP: Array<{ classes: string[]; keyword: string }> = [
    { classes: ['CLASS1'], keyword: 'NO_CLASS1' },
    { classes: ['CLASS2'], keyword: 'NO_CLASS2' },
    { classes: ['CLASS3'], keyword: 'NO_CLASS3' },
    { classes: ['CLASS4'], keyword: 'NO_CLASS4' },
]

/** All count keywords that can be auto-populated */
export const MEMBER_COUNT_KEYWORDS = new Set([
    'TOTALEMPLOYEES',
    'NO_CLASS1',
    'NO_CLASS2',
    'NO_CLASS3',
    'NO_CLASS4',
    'TOTAL_SA',
    'AVG_SA',
    'AVG_AGE',
    'AVG_SALARY',
])

/**
 * Compute GTL member counts from member data.
 *
 * Reads occupation class from each record, computes class distribution,
 * and returns aggregate statistics.
 */
export function computeMemberCounts(
    members: IGTLMemberRecord[]
): Record<string, string> {
    const counts: Record<string, number> = {}

    // Initialize all counts to 0
    for (const entry of OCCUPATION_COUNT_MAP) {
        counts[entry.keyword] = 0
    }

    let totalSA = 0
    let totalAge = 0
    let totalSalary = 0
    let salaryCount = 0

    // Count members by occupation class and accumulate totals
    for (const member of members) {
        const occClass = String(member.occupationClass || '')
            .toUpperCase()
            .trim()
        if (occClass) {
            for (const entry of OCCUPATION_COUNT_MAP) {
                if (entry.classes.includes(occClass)) {
                    counts[entry.keyword]++
                    break
                }
            }
        }

        totalSA += member.sumAssured || 0
        totalAge += member.age || 0
        if (member.salary > 0) {
            totalSalary += member.salary
            salaryCount++
        }
    }

    const totalEmployees = members.length
    const avgAge =
        totalEmployees > 0
            ? Math.round((totalAge / totalEmployees) * 10) / 10
            : 0
    const avgSA = totalEmployees > 0 ? Math.round(totalSA / totalEmployees) : 0
    const avgSalary =
        salaryCount > 0 ? Math.round(totalSalary / salaryCount) : 0

    // Return as string values (form data is string-keyed)
    const result: Record<string, string> = {}
    for (const [key, val] of Object.entries(counts)) {
        result[key] = String(val)
    }
    result['TOTALEMPLOYEES'] = String(totalEmployees)
    result['TOTAL_SA'] = String(totalSA)
    result['AVG_SA'] = String(avgSA)
    result['AVG_AGE'] = String(avgAge)
    result['AVG_SALARY'] = String(avgSalary)

    return result
}
