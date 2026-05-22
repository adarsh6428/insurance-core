/**
 * GTL Member Demo Data
 *
 * Realistic Indian member census data for demo/testing.
 * Generates quote-stage member records with correlated
 * designations, salaries, ages, and nominees.
 */
import type {
    IGTLMemberRecord,
    GTLOccupationClass,
    GTLMemberGender,
    IGTLDesignationMapping,
} from '../../types/gtl.types'

// ============================================================================
// Name pools
// ============================================================================

const MALE_NAMES: string[] = [
    'Rajesh Kumar',
    'Amit Patel',
    'Vikram Singh',
    'Arjun Gupta',
    'Sanjay Verma',
    'Rohit Sharma',
    'Suresh Nair',
    'Manoj Tiwari',
    'Anil Mishra',
    'Deepak Yadav',
    'Ravi Shankar',
    'Prakash Jha',
    'Girish Menon',
    'Harish Chandra',
    'Naveen Reddy',
    'Karthik Subramanian',
    'Ashok Pillai',
    'Vinod Saxena',
    'Ramesh Agarwal',
    'Sunil Kapoor',
    'Alok Srivastava',
    'Pankaj Dubey',
    'Nitin Deshmukh',
    'Gaurav Bhatia',
    'Tarun Malhotra',
    'Arun Prasad',
    'Hemant Kale',
    'Devendra Patil',
    'Rajiv Khanna',
    'Manish Pandey',
]

const FEMALE_NAMES: string[] = [
    'Priya Sharma',
    'Sunita Reddy',
    'Meera Nair',
    'Deepa Iyer',
    'Kavita Joshi',
    'Anita Desai',
    'Rekha Banerjee',
    'Lata Kulkarni',
    'Swati Bhatt',
    'Pooja Sinha',
    'Neha Agarwal',
    'Divya Rajan',
    'Asha Mohan',
    'Ritu Chauhan',
    'Sneha Patil',
    'Geeta Saxena',
    'Pallavi Deshpande',
    'Nandini Rao',
    'Shalini Mehta',
    'Varsha Thakur',
]

const NOMINEE_NAMES_SPOUSE: string[] = [
    'Anjali',
    'Smita',
    'Radhika',
    'Kamala',
    'Sushma',
    'Ramesh',
    'Suresh',
    'Dinesh',
    'Mukesh',
    'Kamlesh',
]

const NOMINEE_NAMES_PARENT: string[] = [
    'Shyam Prasad',
    'Kamla Devi',
    'Ram Narayan',
    'Saroj Bala',
    'Hari Om',
]

const NOMINEE_NAMES_CHILD: string[] = [
    'Aarav',
    'Aditi',
    'Vivaan',
    'Ananya',
    'Ishaan',
    'Saanvi',
    'Reyansh',
    'Diya',
    'Vihaan',
    'Kiara',
]

// ============================================================================
// Designation config
// ============================================================================

interface IDesignationProfile {
    designation: string
    salaryMin: number
    salaryMax: number
    ageMin: number
    ageMax: number
    weight: number // Distribution weight
}

const DESIGNATION_PROFILES: IDesignationProfile[] = [
    {
        designation: 'Director',
        salaryMin: 3500000,
        salaryMax: 5000000,
        ageMin: 45,
        ageMax: 62,
        weight: 2,
    },
    {
        designation: 'VP',
        salaryMin: 2500000,
        salaryMax: 4000000,
        ageMin: 40,
        ageMax: 58,
        weight: 3,
    },
    {
        designation: 'AVP',
        salaryMin: 2000000,
        salaryMax: 3000000,
        ageMin: 35,
        ageMax: 52,
        weight: 4,
    },
    {
        designation: 'Senior Manager',
        salaryMin: 1500000,
        salaryMax: 2500000,
        ageMin: 32,
        ageMax: 48,
        weight: 6,
    },
    {
        designation: 'Manager',
        salaryMin: 1000000,
        salaryMax: 1800000,
        ageMin: 28,
        ageMax: 45,
        weight: 8,
    },
    {
        designation: 'Deputy Manager',
        salaryMin: 800000,
        salaryMax: 1200000,
        ageMin: 26,
        ageMax: 40,
        weight: 7,
    },
    {
        designation: 'Team Lead',
        salaryMin: 600000,
        salaryMax: 1000000,
        ageMin: 25,
        ageMax: 38,
        weight: 6,
    },
    {
        designation: 'Executive',
        salaryMin: 400000,
        salaryMax: 700000,
        ageMin: 23,
        ageMax: 35,
        weight: 8,
    },
    {
        designation: 'Associate',
        salaryMin: 350000,
        salaryMax: 550000,
        ageMin: 22,
        ageMax: 30,
        weight: 4,
    },
    {
        designation: 'Trainee',
        salaryMin: 300000,
        salaryMax: 400000,
        ageMin: 22,
        ageMax: 26,
        weight: 2,
    },
]

// ============================================================================
// Occupation class distribution
// ============================================================================

interface IOccClassWeight {
    occClass: GTLOccupationClass
    weight: number
}

const OCC_CLASS_DISTRIBUTION: IOccClassWeight[] = [
    { occClass: 'CLASS1', weight: 60 },
    { occClass: 'CLASS2', weight: 20 },
    { occClass: 'CLASS3', weight: 10 },
    { occClass: 'CLASS0', weight: 5 },
    { occClass: 'CLASS4', weight: 3 },
    { occClass: 'CLASS5', weight: 2 },
]

// ============================================================================
// Deterministic pseudo-random
// ============================================================================

function seededRandom(seed: number): () => number {
    let s = seed
    return () => {
        s = (s * 16807 + 0) % 2147483647
        return (s - 1) / 2147483646
    }
}

function pickWeighted<T extends { weight: number }>(
    items: T[],
    rand: number
): T {
    const totalWeight = items.reduce((sum, item) => sum + item.weight, 0)
    let threshold = rand * totalWeight
    for (const item of items) {
        threshold -= item.weight
        if (threshold <= 0) return item
    }
    return items[items.length - 1]
}

function randInt(min: number, max: number, rand: number): number {
    return Math.floor(min + rand * (max - min + 1))
}

function roundToThousand(n: number): number {
    return Math.round(n / 1000) * 1000
}

// ============================================================================
// Member builder
// ============================================================================

/**
 * Build realistic demo member data.
 * @param count Number of members to generate (default 50)
 */
export function buildDemoMemberData(count: number = 50): IGTLMemberRecord[] {
    const random = seededRandom(42)
    const members: IGTLMemberRecord[] = []

    // Pre-compute gender split (~60% M, 40% F)
    const genderRatios: GTLMemberGender[] = []
    for (let i = 0; i < count; i++) {
        genderRatios.push(random() < 0.6 ? 'MALE' : 'FEMALE')
    }

    let maleIdx = 0
    let femaleIdx = 0

    for (let i = 0; i < count; i++) {
        const gender = genderRatios[i]
        const r1 = random()
        const r2 = random()
        const r3 = random()
        const r4 = random()
        const r5 = random()
        const r6 = random()

        // Pick designation (weighted)
        const desigProfile = pickWeighted(DESIGNATION_PROFILES, r1)

        // Pick name
        let insuredName: string
        if (gender === 'MALE') {
            insuredName = MALE_NAMES[maleIdx % MALE_NAMES.length]
            maleIdx++
        } else {
            insuredName = FEMALE_NAMES[femaleIdx % FEMALE_NAMES.length]
            femaleIdx++
        }

        // Age (correlated with designation)
        const age = randInt(desigProfile.ageMin, desigProfile.ageMax, r2)

        // Salary (correlated with designation)
        const salary = roundToThousand(
            desigProfile.salaryMin +
                r3 * (desigProfile.salaryMax - desigProfile.salaryMin)
        )

        // SA (1x to 3x salary, rounded)
        const saMultiplier = 1 + r4 * 2
        const sumAssured = roundToThousand(salary * saMultiplier)

        // Occupation class (weighted)
        const occEntry = pickWeighted(OCC_CLASS_DISTRIBUTION, r5)

        // DOB from age (random month/day)
        const currentYear = 2026
        const birthYear = currentYear - age
        const birthMonth = randInt(1, 12, r6)
        const birthDay = randInt(1, 28, random()) // Safe day range
        const insuredDOB = `${birthYear}-${String(birthMonth).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`

        // Employee ID
        const employeeId = `EMP${String(i + 1).padStart(3, '0')}`

        // Nominee
        const nomineeRand = random()
        let nomineeRelation: string
        let nomineeName: string
        let nomineeDOBStr: string

        if (nomineeRand < 0.55) {
            nomineeRelation = 'SPOUSE'
            const nIdx = i % NOMINEE_NAMES_SPOUSE.length
            nomineeName = NOMINEE_NAMES_SPOUSE[nIdx]
            const nAge = age + randInt(-5, 5, random())
            const nYear = currentYear - Math.max(18, nAge)
            nomineeDOBStr = `${nYear}-${String(randInt(1, 12, random())).padStart(2, '0')}-${String(randInt(1, 28, random())).padStart(2, '0')}`
        } else if (nomineeRand < 0.8) {
            nomineeRelation = 'PARENT'
            const nIdx = i % NOMINEE_NAMES_PARENT.length
            nomineeName = NOMINEE_NAMES_PARENT[nIdx]
            const parentAge = age + randInt(22, 30, random())
            const nYear = currentYear - parentAge
            nomineeDOBStr = `${nYear}-${String(randInt(1, 12, random())).padStart(2, '0')}-${String(randInt(1, 28, random())).padStart(2, '0')}`
        } else {
            nomineeRelation = 'CHILD'
            const nIdx = i % NOMINEE_NAMES_CHILD.length
            nomineeName = NOMINEE_NAMES_CHILD[nIdx]
            const childAge = randInt(1, 18, random())
            const nYear = currentYear - childAge
            nomineeDOBStr = `${nYear}-${String(randInt(1, 12, random())).padStart(2, '0')}-${String(randInt(1, 28, random())).padStart(2, '0')}`
        }

        members.push({
            employeeId,
            insuredName,
            insuredDOB,
            age,
            gender,
            designation: desigProfile.designation,
            salary,
            occupationClass: occEntry.occClass,
            sumAssured,
            nominees: [
                {
                    name: nomineeName,
                    dob: nomineeDOBStr,
                    relationship: nomineeRelation,
                    sharePercent: 100,
                },
            ],
        })
    }

    return members
}

// ============================================================================
// Designation mappings
// ============================================================================

/**
 * Build standard designation-to-SA mappings for demo/testing.
 */
export function buildDemoDesignationMappings(): IGTLDesignationMapping[] {
    return [
        { designation: 'Director', sumAssured: 10000000 },
        { designation: 'VP', sumAssured: 5000000 },
        { designation: 'AVP', sumAssured: 3500000 },
        { designation: 'Senior Manager', sumAssured: 2500000 },
        { designation: 'Manager', sumAssured: 1500000 },
        { designation: 'Deputy Manager', sumAssured: 1000000 },
        { designation: 'Team Lead', sumAssured: 750000 },
        { designation: 'Executive', sumAssured: 500000 },
    ]
}
