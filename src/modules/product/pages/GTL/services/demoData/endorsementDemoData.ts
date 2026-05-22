/**
 * GTL Endorsement Demo Data
 * Realistic Indian demo data for endorsement bulk upload testing.
 * Provides pre-built member lists for each endorsement type.
 */
import type {
    GTLEndorsementType,
    IGTLEndorsementUploadMember,
} from '../../types/gtl.types'

// ============================================================================
// Demo Member Pools
// ============================================================================

const ADDITION_MEMBERS: IGTLEndorsementUploadMember[] = [
    {
        employeeId: 'EMP501',
        name: 'Rahul Mehta',
        dob: '1994-06-15',
        age: 31,
        gender: 'MALE',
        occupationClass: 'CLASS1',
        designation: 'Senior Manager',
        salary: 1800000,
        sumAssured: 5400000,
        nomineeName: 'Anjali Mehta',
        nomineeRelationship: 'SPOUSE',
        nomineeShare: 100,
    },
    {
        employeeId: 'EMP502',
        name: 'Neha Krishnan',
        dob: '1998-11-22',
        age: 27,
        gender: 'FEMALE',
        occupationClass: 'CLASS1',
        designation: 'Team Lead',
        salary: 900000,
        sumAssured: 2700000,
        nomineeName: 'Suresh Krishnan',
        nomineeRelationship: 'PARENT',
        nomineeShare: 100,
    },
    {
        employeeId: 'EMP503',
        name: 'Arjun Desai',
        dob: '1986-03-08',
        age: 39,
        gender: 'MALE',
        occupationClass: 'CLASS2',
        designation: 'AVP',
        salary: 2400000,
        sumAssured: 7200000,
        nomineeName: 'Priya Desai',
        nomineeRelationship: 'SPOUSE',
        nomineeShare: 100,
    },
    {
        employeeId: 'EMP504',
        name: 'Kavitha Nair',
        dob: '1991-09-12',
        age: 34,
        gender: 'FEMALE',
        occupationClass: 'CLASS1',
        designation: 'Manager',
        salary: 1200000,
        sumAssured: 3600000,
        nomineeName: 'Rajesh Nair',
        nomineeRelationship: 'SPOUSE',
        nomineeShare: 100,
    },
    {
        employeeId: 'EMP505',
        name: 'Suresh Pandey',
        dob: '2001-01-25',
        age: 25,
        gender: 'MALE',
        occupationClass: 'CLASS1',
        designation: 'Executive',
        salary: 600000,
        sumAssured: 1800000,
        nomineeName: 'Kamla Devi Pandey',
        nomineeRelationship: 'PARENT',
        nomineeShare: 100,
    },
]

const DELETION_MEMBERS: IGTLEndorsementUploadMember[] = [
    {
        employeeId: 'EMP112',
        name: 'Amit Sharma',
        dateOfExit: '2026-03-15',
        reason: 'Resignation',
    },
    {
        employeeId: 'EMP078',
        name: 'Rajendra Patil',
        dateOfExit: '2026-02-28',
        reason: 'Retirement',
    },
    {
        employeeId: 'EMP203',
        name: 'Vikram Joshi',
        dateOfExit: '2026-03-01',
        reason: 'Termination',
    },
]

const SALARY_REVISION_MEMBERS: IGTLEndorsementUploadMember[] = [
    {
        employeeId: 'EMP045',
        name: 'Priya Patel',
        sumAssured: 4500000,
        newSumAssured: 5400000,
        effectiveDate: '2026-04-01',
        reason: 'Annual Increment',
    },
    {
        employeeId: 'EMP091',
        name: 'Deepak Yadav',
        sumAssured: 2500000,
        newSumAssured: 3500000,
        effectiveDate: '2026-04-01',
        reason: 'Promotion',
    },
    {
        employeeId: 'EMP156',
        name: 'Meera Iyer',
        sumAssured: 3000000,
        newSumAssured: 3600000,
        effectiveDate: '2026-04-01',
        reason: 'Annual Increment',
    },
    {
        employeeId: 'EMP210',
        name: 'Harish Chandra',
        sumAssured: 1500000,
        newSumAssured: 2000000,
        effectiveDate: '2026-04-01',
        reason: 'Promotion',
    },
]

// ============================================================================
// Public API
// ============================================================================

/**
 * Build demo endorsement members for the specified type.
 * Used in demo mode to auto-populate the bulk upload preview.
 */
export function buildDemoEndorsementMembers(
    type: GTLEndorsementType
): IGTLEndorsementUploadMember[] {
    switch (type) {
        case 'MEMBER_ADDITION':
            return ADDITION_MEMBERS.map((m) => ({ ...m }))
        case 'MEMBER_DELETION':
            return DELETION_MEMBERS.map((m) => ({ ...m }))
        case 'SALARY_REVISION':
            return SALARY_REVISION_MEMBERS.map((m) => ({ ...m }))
        default:
            // NOMINATION_CHANGE, SCHEME_CHANGE, OCCUPATION_RECLASS — use addition as fallback
            return ADDITION_MEMBERS.map((m) => ({ ...m }))
    }
}
