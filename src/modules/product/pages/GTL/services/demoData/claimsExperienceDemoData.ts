/**
 * GTL Claims Experience Demo Data
 * Generates realistic multi-year claims experience data for demo/testing.
 * Uses Indian names and GTL-specific causes of death.
 */
import type {
    IGTLClaimsExperienceData,
    IGTLClaimsExperienceYear,
    IGTLClaimsExperienceDetail,
    GTLOccupationClass,
} from '../../types/gtl.types'

// =============================================================================
// Constants
// =============================================================================

/** Default summary data by year (descending from 2025) */
const YEARLY_SUMMARY_DEFAULTS: Array<{
    year: number
    lives: number
    sa: number
    premium: number
    claimsPaid: number
    outstanding: number
}> = [
    {
        year: 2020,
        lives: 5800,
        sa: 29_000_000_000,
        premium: 4_200_000,
        claimsPaid: 2_310_000,
        outstanding: 350_000,
    },
    {
        year: 2021,
        lives: 6000,
        sa: 31_000_000_000,
        premium: 4_500_000,
        claimsPaid: 2_520_000,
        outstanding: 280_000,
    },
    {
        year: 2022,
        lives: 6100,
        sa: 33_000_000_000,
        premium: 4_800_000,
        claimsPaid: 2_880_000,
        outstanding: 400_000,
    },
    {
        year: 2023,
        lives: 6225,
        sa: 34_500_000_000,
        premium: 5_000_000,
        claimsPaid: 3_100_000,
        outstanding: 420_000,
    },
    {
        year: 2024,
        lives: 6400,
        sa: 36_000_000_000,
        premium: 5_300_000,
        claimsPaid: 3_180_000,
        outstanding: 300_000,
    },
    {
        year: 2025,
        lives: 6500,
        sa: 38_000_000_000,
        premium: 5_600_000,
        claimsPaid: 3_360_000,
        outstanding: 500_000,
    },
]

/** Indian names for claim records */
const MEMBER_NAMES = [
    'Rajesh Kumar',
    'Sunil Sharma',
    'Pradeep Singh',
    'Arun Patel',
    'Deepak Verma',
    'Manoj Gupta',
    'Vikram Joshi',
    'Ramesh Yadav',
    'Sanjay Mishra',
    'Ashok Reddy',
    'Kiran Nair',
    'Anand Iyer',
    'Prakash Menon',
    'Gopal Mehta',
    'Harish Desai',
    'Mohan Das',
    'Suresh Pandey',
    'Amit Saxena',
    'Ravi Shankar',
    'Dinesh Bhat',
    'Vinod Pillai',
    'Satish Rao',
    'Girish Hegde',
    'Naresh Kulkarni',
    'Pankaj Tiwari',
    'Umesh Chandra',
    'Yogesh Patil',
    'Raghav Sinha',
    'Nitin Malhotra',
    'Tushar Agarwal',
    'Ajay Bhatt',
    'Sandeep Jain',
    'Manish Kapoor',
    'Rohit Chauhan',
    'Sachin Dubey',
    'Vivek Shukla',
    'Kartik Banerjee',
    'Sudhir Ghosh',
    'Alok Mukherjee',
    'Gaurav Sen',
    'Tarun Rathore',
    'Baldev Randhawa',
    'Hari Prasad',
    'Mahesh Choudhury',
] as const

/** Causes of death with weighted distribution */
const CAUSES_WEIGHTED: Array<{ cause: string; weight: number }> = [
    { cause: 'Cardiac Arrest', weight: 30 },
    { cause: 'Road Accident', weight: 15 },
    { cause: 'Cancer', weight: 15 },
    { cause: 'Stroke', weight: 10 },
    { cause: 'Respiratory Failure', weight: 8 },
    { cause: 'Industrial Accident', weight: 7 },
    { cause: 'Drowning', weight: 5 },
    { cause: 'Suicide (Excluded)', weight: 5 },
    { cause: 'Natural Causes', weight: 5 },
]

/** Occupation class distribution (weighted) */
const OCC_CLASS_WEIGHTED: Array<{ cls: GTLOccupationClass; weight: number }> = [
    { cls: 'CLASS1', weight: 50 },
    { cls: 'CLASS2', weight: 25 },
    { cls: 'CLASS3', weight: 15 },
    { cls: 'CLASS4', weight: 10 },
]

/** Status distribution */
const STATUS_WEIGHTED: Array<{
    status: 'PAID' | 'OUTSTANDING' | 'REJECTED'
    weight: number
}> = [
    { status: 'PAID', weight: 70 },
    { status: 'OUTSTANDING', weight: 20 },
    { status: 'REJECTED', weight: 10 },
]

// =============================================================================
// Deterministic Pseudo-Random
// =============================================================================

/**
 * Simple seeded pseudo-random number generator (LCG).
 * Ensures consistent demo data across sessions.
 */
function createSeededRandom(seed: number): () => number {
    let state = seed
    return () => {
        state = (state * 1664525 + 1013904223) & 0x7fffffff
        return state / 0x7fffffff
    }
}

function pickWeighted<T extends { weight: number }>(
    items: T[],
    rand: () => number
): T {
    const totalWeight = items.reduce((sum, item) => sum + item.weight, 0)
    let roll = rand() * totalWeight
    for (const item of items) {
        roll -= item.weight
        if (roll <= 0) return item
    }
    return items[items.length - 1]
}

// =============================================================================
// Date Helpers
// =============================================================================

function formatDate(date: Date): string {
    return date.toISOString().split('T')[0]
}

function addDays(date: Date, days: number): Date {
    const result = new Date(date)
    result.setDate(result.getDate() + days)
    return result
}

// =============================================================================
// Main Builder
// =============================================================================

/**
 * Build demo claims experience data with realistic Indian GTL claims.
 * @param years Number of years of data (default 6)
 */
export function buildDemoClaimsExperience(
    years?: number
): IGTLClaimsExperienceData {
    const yearCount = years ?? 6
    const rand = createSeededRandom(42_731)

    // Build summary
    const summaryByYear = buildSummaryByYear(yearCount)

    // Build detail claims (aim for ~7-8 claims per year)
    const details = buildDetailClaims(summaryByYear, rand)

    return {
        summaryByYear,
        details,
        uploadedAt: new Date().toISOString(),
    }
}

// =============================================================================
// Summary Builder
// =============================================================================

function buildSummaryByYear(yearCount: number): IGTLClaimsExperienceYear[] {
    // Use default data for up to 6 years, extrapolate if more requested
    const defaults = YEARLY_SUMMARY_DEFAULTS.slice(0, yearCount)

    // If requesting more than defaults, extrapolate backwards
    if (yearCount > defaults.length) {
        const earliest = defaults[0]
        for (let i = defaults.length; i < yearCount; i++) {
            const yearOffset = i - defaults.length + 1
            defaults.unshift({
                year: earliest.year - yearOffset,
                lives: Math.round(earliest.lives * (1 - 0.03 * yearOffset)),
                sa: Math.round(earliest.sa * (1 - 0.05 * yearOffset)),
                premium: Math.round(earliest.premium * (1 - 0.04 * yearOffset)),
                claimsPaid: Math.round(
                    earliest.claimsPaid * (1 - 0.04 * yearOffset)
                ),
                outstanding: Math.round(
                    earliest.outstanding * (1 - 0.03 * yearOffset)
                ),
            })
        }
    }

    return defaults.map((d) => {
        const incurredClaims = d.claimsPaid + d.outstanding
        const icr = d.premium > 0 ? (incurredClaims / d.premium) * 100 : 0

        return {
            policyYear: d.year,
            totalLives: d.lives,
            totalSA: d.sa,
            premiumPaid: d.premium,
            claimsPaid: d.claimsPaid,
            outstandingClaims: d.outstanding,
            incurredClaims,
            icr: Math.round(icr * 100) / 100,
        }
    })
}

// =============================================================================
// Detail Claims Builder
// =============================================================================

function buildDetailClaims(
    summaryYears: IGTLClaimsExperienceYear[],
    rand: () => number
): IGTLClaimsExperienceDetail[] {
    const details: IGTLClaimsExperienceDetail[] = []
    let claimSeq = 1

    for (const yearSummary of summaryYears) {
        // Generate 6-9 claims per year
        const claimCount = 6 + Math.floor(rand() * 4)

        for (let i = 0; i < claimCount; i++) {
            const nameIndex = (claimSeq - 1) % MEMBER_NAMES.length
            const memberName = MEMBER_NAMES[nameIndex]
            const age = 28 + Math.floor(rand() * 35) // 28-62
            const gender: 'M' | 'F' = rand() > 0.25 ? 'M' : 'F'
            const cause = pickWeighted(CAUSES_WEIGHTED, rand).cause
            const occClass = pickWeighted(OCC_CLASS_WEIGHTED, rand).cls
            const status = pickWeighted(STATUS_WEIGHTED, rand).status

            // Claim amount: 500K to 1.5 Cr (150,000,00)
            const claimAmount =
                Math.round((500_000 + rand() * 14_500_000) / 10_000) * 10_000

            // Date of death: random within the policy year
            const deathMonth = 1 + Math.floor(rand() * 12)
            const deathDay = 1 + Math.floor(rand() * 28)
            const deathDate = new Date(
                yearSummary.policyYear,
                deathMonth - 1,
                deathDay
            )

            // Intimation: 1-15 days after death
            const intimationDays = 1 + Math.floor(rand() * 15)
            const intimationDate = addDays(deathDate, intimationDays)

            // Settlement: 30-120 days after intimation (for PAID claims only)
            let dateOfSettlement: string | undefined
            if (status === 'PAID') {
                const settlementDays = 30 + Math.floor(rand() * 91)
                dateOfSettlement = formatDate(
                    addDays(intimationDate, settlementDays)
                )
            }

            const claimId = `CLM-${yearSummary.policyYear}-${String(claimSeq).padStart(4, '0')}`

            details.push({
                claimId,
                policyYear: yearSummary.policyYear,
                memberAge: age,
                gender,
                occupationClass: occClass,
                causeOfDeath: cause,
                dateOfDeath: formatDate(deathDate),
                dateOfIntimation: formatDate(intimationDate),
                ...(dateOfSettlement ? { dateOfSettlement } : {}),
                claimAmount,
                status,
            })

            // Unused in output but generated for realism (member name → claim ID mapping)
            void memberName

            claimSeq++
        }
    }

    return details
}
