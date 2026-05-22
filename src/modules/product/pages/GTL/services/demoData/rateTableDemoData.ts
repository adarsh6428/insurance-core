/**
 * GTL Rate Table Demo Data
 * Generates realistic actuarial rate tables for demonstration and testing.
 *
 * Death rates: Multi-dimensional (age x gender x occClass x saBand x benefitOption)
 * Rider rates: ADB/ATPD/ADD by occupation class, CI/CI_EXT/TPD/HCB by age x gender
 */
import type {
    IGTLRateTableSet,
    IGTLRateTableEntry,
    IGTLRiderRateTableEntry,
    GTLOccupationClass,
} from '../../types/gtl.types'

// ============================================================================
// Constants
// ============================================================================

/** Ages for which death rates are generated (every 5 years + 18) */
const DEATH_RATE_AGES = [18, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65] as const

/** Genders */
const GENDERS: Array<'M' | 'F'> = ['M', 'F']

/** Occupation classes */
const OCC_CLASSES: GTLOccupationClass[] = [
    'CLASS0',
    'CLASS1',
    'CLASS2',
    'CLASS3',
    'CLASS4',
    'CLASS5',
]

/** SA bands */
const SA_BANDS: Array<'LOW' | 'HIGH'> = ['LOW', 'HIGH']

/** Benefit options */
const BENEFIT_OPTIONS: Array<'I' | 'II'> = ['I', 'II']

/**
 * Base death rate for 30M/CLASS1/LOW/I = 1.20 per mille.
 * Age multipliers are relative to age 30.
 */
const BASE_DEATH_RATE = 1.2

/** Age multipliers (relative to age 30 = 1.0) */
const AGE_MULTIPLIERS: Record<number, number> = {
    18: 0.45,
    20: 0.5,
    25: 0.7,
    30: 1.0,
    35: 1.35,
    40: 1.85,
    45: 2.5,
    50: 3.4,
    55: 4.6,
    60: 6.3,
    65: 8.5,
}

/** Gender multipliers (relative to Male = 1.0) */
const GENDER_MULTIPLIERS: Record<string, number> = {
    M: 1.0,
    F: 0.85,
}

/** Occupation class multipliers (relative to CLASS1 = 1.0) */
const OCC_CLASS_MULTIPLIERS: Record<GTLOccupationClass, number> = {
    CLASS0: 0.8,
    CLASS1: 1.0,
    CLASS2: 1.3,
    CLASS3: 1.7,
    CLASS4: 2.3,
    CLASS5: 0.9,
}

/** SA band multipliers (relative to LOW = 1.0) */
const SA_BAND_MULTIPLIERS: Record<string, number> = {
    LOW: 1.0,
    HIGH: 0.95, // volume discount
}

/** Benefit option multipliers (relative to Option I = 1.0) */
const BENEFIT_OPTION_MULTIPLIERS: Record<string, number> = {
    I: 1.0,
    II: 1.15,
}

/** Reinsurer rate as fraction of insurer rate */
const REINSURER_RATE_FACTOR = 0.85

// ============================================================================
// Rider Rate Data — OCC_ONLY (ADB, ATPD, ADD)
// ============================================================================

/** ADB rates by occupation class */
const ADB_RATES: Record<GTLOccupationClass, number> = {
    CLASS0: 0.25,
    CLASS1: 0.3,
    CLASS2: 0.45,
    CLASS3: 0.7,
    CLASS4: 1.2,
    CLASS5: 0.28,
}

/** ATPD rates by occupation class */
const ATPD_RATES: Record<GTLOccupationClass, number> = {
    CLASS0: 0.12,
    CLASS1: 0.15,
    CLASS2: 0.22,
    CLASS3: 0.35,
    CLASS4: 0.6,
    CLASS5: 0.14,
}

/** ADD rates by occupation class */
const ADD_RATES: Record<GTLOccupationClass, number> = {
    CLASS0: 0.2,
    CLASS1: 0.25,
    CLASS2: 0.38,
    CLASS3: 0.55,
    CLASS4: 0.95,
    CLASS5: 0.22,
}

// ============================================================================
// Rider Rate Data — AGE_GENDER (CI, CI_EXT, TPD, HCB)
// ============================================================================

/** Ages for AGE_GENDER rider rates */
const AGE_GENDER_AGES = [25, 30, 35, 40, 45, 50, 55, 60, 65] as const

/** CI male rates by age */
const CI_MALE_RATES: Record<number, number> = {
    25: 0.3,
    30: 0.45,
    35: 0.7,
    40: 1.1,
    45: 1.8,
    50: 2.8,
    55: 4.2,
    60: 6.5,
    65: 9.8,
}

/** CI female rate factor */
const CI_FEMALE_FACTOR = 0.9

/** CI_EXT multiplier over CI */
const CI_EXT_MULTIPLIER = 1.3

/** TPD male rates by age */
const TPD_MALE_RATES: Record<number, number> = {
    25: 0.15,
    30: 0.2,
    35: 0.3,
    40: 0.5,
    45: 0.85,
    50: 1.4,
    55: 2.3,
    60: 3.8,
    65: 0, // not provided for 65
}

/** TPD female rate factor */
const TPD_FEMALE_FACTOR = 0.8

/** HCB male rates by age */
const HCB_MALE_RATES: Record<number, number> = {
    25: 0.5,
    30: 0.6,
    35: 0.8,
    40: 1.2,
    45: 1.8,
    50: 2.8,
    55: 4.2,
    60: 6.5,
    65: 0, // not provided for 65
}

/** HCB female rate factor */
const HCB_FEMALE_FACTOR = 0.95

// ============================================================================
// Death Rate Generation
// ============================================================================

/** Round to 3 decimal places */
function round3(value: number): number {
    return Math.round(value * 1000) / 1000
}

/**
 * Generate death rate entries for all dimension combinations.
 */
function generateDeathRates(): IGTLRateTableEntry[] {
    const entries: IGTLRateTableEntry[] = []

    for (const age of DEATH_RATE_AGES) {
        const ageMult = AGE_MULTIPLIERS[age] ?? 1.0

        for (const gender of GENDERS) {
            const genderMult = GENDER_MULTIPLIERS[gender]

            for (const occClass of OCC_CLASSES) {
                const occMult = OCC_CLASS_MULTIPLIERS[occClass]

                for (const saBand of SA_BANDS) {
                    const saMult = SA_BAND_MULTIPLIERS[saBand]

                    for (const benefitOption of BENEFIT_OPTIONS) {
                        const benefitMult =
                            BENEFIT_OPTION_MULTIPLIERS[benefitOption]

                        const insurerRate = round3(
                            BASE_DEATH_RATE *
                                ageMult *
                                genderMult *
                                occMult *
                                saMult *
                                benefitMult
                        )
                        const reinsurerRate = round3(
                            insurerRate * REINSURER_RATE_FACTOR
                        )

                        entries.push({
                            age,
                            gender,
                            occupationClass: occClass,
                            saBand,
                            benefitOption,
                            insurerRate,
                            reinsurerRate,
                        })
                    }
                }
            }
        }
    }

    return entries
}

// ============================================================================
// Rider Rate Generation
// ============================================================================

/**
 * Generate OCC_ONLY rider rate entries for a given rider code and rate map.
 */
function generateOccOnlyRiderRates(
    riderCode: string,
    ratesByOccClass: Record<GTLOccupationClass, number>
): IGTLRiderRateTableEntry[] {
    const entries: IGTLRiderRateTableEntry[] = []

    for (const occClass of OCC_CLASSES) {
        entries.push({
            riderCode,
            lookupType: 'OCC_ONLY',
            occupationClass: occClass,
            rate: ratesByOccClass[occClass],
        })
    }

    return entries
}

/**
 * Generate AGE_GENDER rider rate entries for a given rider code.
 */
function generateAgeGenderRiderRates(
    riderCode: string,
    maleRates: Record<number, number>,
    femaleFactor: number,
    ages: readonly number[]
): IGTLRiderRateTableEntry[] {
    const entries: IGTLRiderRateTableEntry[] = []

    for (const age of ages) {
        const maleRate = maleRates[age]
        if (maleRate == null || maleRate <= 0) continue

        // Male entry
        entries.push({
            riderCode,
            lookupType: 'AGE_GENDER',
            age,
            gender: 'M',
            rate: round3(maleRate),
        })

        // Female entry
        entries.push({
            riderCode,
            lookupType: 'AGE_GENDER',
            age,
            gender: 'F',
            rate: round3(maleRate * femaleFactor),
        })
    }

    return entries
}

/**
 * Generate all rider rate entries.
 */
function generateRiderRates(): IGTLRiderRateTableEntry[] {
    const entries: IGTLRiderRateTableEntry[] = []

    // OCC_ONLY riders
    entries.push(...generateOccOnlyRiderRates('ADB', ADB_RATES))
    entries.push(...generateOccOnlyRiderRates('ATPD', ATPD_RATES))
    entries.push(...generateOccOnlyRiderRates('ADD', ADD_RATES))

    // AGE_GENDER riders
    entries.push(
        ...generateAgeGenderRiderRates(
            'CI',
            CI_MALE_RATES,
            CI_FEMALE_FACTOR,
            AGE_GENDER_AGES
        )
    )

    // CI_EXT = CI rates * 1.3
    const ciExtMaleRates: Record<number, number> = {}
    for (const age of AGE_GENDER_AGES) {
        const ciRate = CI_MALE_RATES[age]
        if (ciRate != null && ciRate > 0) {
            ciExtMaleRates[age] = round3(ciRate * CI_EXT_MULTIPLIER)
        }
    }
    entries.push(
        ...generateAgeGenderRiderRates(
            'CI_EXT',
            ciExtMaleRates,
            CI_FEMALE_FACTOR,
            AGE_GENDER_AGES
        )
    )

    entries.push(
        ...generateAgeGenderRiderRates(
            'TPD',
            TPD_MALE_RATES,
            TPD_FEMALE_FACTOR,
            AGE_GENDER_AGES
        )
    )
    entries.push(
        ...generateAgeGenderRiderRates(
            'HCB',
            HCB_MALE_RATES,
            HCB_FEMALE_FACTOR,
            AGE_GENDER_AGES
        )
    )

    return entries
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Build a complete demo rate table set with realistic actuarial rates.
 *
 * Death rates: 11 ages x 2 genders x 6 occ classes x 2 SA bands x 2 benefit options = 528 entries
 * Rider rates: 3 OCC_ONLY riders x 6 classes + 4 AGE_GENDER riders x up to 9 ages x 2 genders
 */
export function buildDemoRateTableSet(): IGTLRateTableSet {
    return {
        deathRates: generateDeathRates(),
        riderRates: generateRiderRates(),
        uploadedAt: new Date().toISOString(),
        source: 'DEMO',
    }
}
