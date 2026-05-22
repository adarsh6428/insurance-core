/**
 * GHI Claims Data Keywords & Synonyms
 *
 * Defines the standard claims data keywords, column synonyms for fuzzy matching,
 * value synonyms for list/flag fields, and numeric keyword classification.
 * Used by the claims upload wizard to map insurer-format Excel data.
 */

// ============================================================================
// Types
// ============================================================================

import type {
    IClaimsDataKeyword,
    IClaimsKeywordOption,
} from '../types/ghiClaimsUpload.types'

/** Build IClaimsKeywordOption[] from simple value strings */
function opts(...values: string[]): IClaimsKeywordOption[] {
    return values.map((v) => ({
        value: v,
        display: v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' '),
    }))
}

const YES_NO_OPTIONS: IClaimsKeywordOption[] = [
    { value: 'Y', display: 'Yes' },
    { value: 'N', display: 'No' },
]

// ============================================================================
// Claims Data Keywords
// ============================================================================

export const CLAIMS_DATA_KEYWORDS: IClaimsDataKeyword[] = [
    // -- Core identifiers (mandatory) --
    {
        keyword: 'CLAIMNO',
        caption: 'Claim Number',
        type: 'String',
        isMandatory: true,
        sequence: 1,
        options: [],
    },
    {
        keyword: 'POLICYNO',
        caption: 'Policy Number',
        type: 'String',
        isMandatory: true,
        sequence: 2,
        options: [],
    },
    {
        keyword: 'EMPLOYEEID',
        caption: 'Employee ID',
        type: 'String',
        isMandatory: true,
        sequence: 3,
        options: [],
    },
    {
        keyword: 'INSUREDNAME',
        caption: 'Insured Name',
        type: 'String',
        isMandatory: true,
        sequence: 4,
        options: [],
    },
    {
        keyword: 'RELATIONSHIP',
        caption: 'Relationship',
        type: 'List',
        isMandatory: false,
        sequence: 5,
        options: opts('SELF', 'SPOUSE', 'CHILD', 'PARENT', 'PARENT_IN_LAW'),
    },

    // -- Demographics --
    {
        keyword: 'AGE',
        caption: 'Age',
        type: 'Integer',
        isMandatory: false,
        sequence: 6,
        options: [],
    },
    {
        keyword: 'GENDER',
        caption: 'Gender',
        type: 'List',
        isMandatory: false,
        sequence: 7,
        options: opts('MALE', 'FEMALE', 'THIRD_GENDER'),
    },
    {
        keyword: 'DEPARTMENT',
        caption: 'Department',
        type: 'String',
        isMandatory: false,
        sequence: 8,
        options: [],
    },
    {
        keyword: 'LOCATION',
        caption: 'Location',
        type: 'String',
        isMandatory: false,
        sequence: 9,
        options: [],
    },

    // -- Amounts --
    {
        keyword: 'CLAIMEDAMOUNT',
        caption: 'Claimed Amount',
        type: 'Decimal',
        isMandatory: false,
        sequence: 10,
        options: [],
    },
    {
        keyword: 'APPROVEDAMOUNT',
        caption: 'Approved Amount',
        type: 'Decimal',
        isMandatory: false,
        sequence: 11,
        options: [],
    },
    {
        keyword: 'PAIDAMOUNT',
        caption: 'Paid Amount',
        type: 'Decimal',
        isMandatory: false,
        sequence: 12,
        options: [],
    },
    {
        keyword: 'OUTSTANDINGAMOUNT',
        caption: 'Outstanding Amount',
        type: 'Decimal',
        isMandatory: false,
        sequence: 13,
        options: [],
    },
    {
        keyword: 'SUMINSURED',
        caption: 'Sum Insured',
        type: 'Decimal',
        isMandatory: false,
        sequence: 14,
        options: [],
    },

    // -- Dates --
    {
        keyword: 'DATEOFADMISSION',
        caption: 'Date of Admission',
        type: 'Date',
        isMandatory: false,
        sequence: 15,
        options: [],
    },
    {
        keyword: 'DATEOFDISCHARGE',
        caption: 'Date of Discharge',
        type: 'Date',
        isMandatory: false,
        sequence: 16,
        options: [],
    },
    {
        keyword: 'CLAIMINTIMATIONDATE',
        caption: 'Claim Intimation Date',
        type: 'Date',
        isMandatory: false,
        sequence: 17,
        options: [],
    },
    {
        keyword: 'CLAIMSETTLEMENTDATE',
        caption: 'Claim Settlement Date',
        type: 'Date',
        isMandatory: false,
        sequence: 18,
        options: [],
    },

    // -- Diagnosis & Hospital --
    {
        keyword: 'DIAGNOSIS',
        caption: 'Diagnosis',
        type: 'String',
        isMandatory: false,
        sequence: 19,
        options: [],
    },
    {
        keyword: 'ICD_CODE',
        caption: 'ICD Code',
        type: 'String',
        isMandatory: false,
        sequence: 20,
        options: [],
    },
    {
        keyword: 'HOSPITALNAME',
        caption: 'Hospital Name',
        type: 'String',
        isMandatory: false,
        sequence: 21,
        options: [],
    },
    {
        keyword: 'HOSPITALCITY',
        caption: 'Hospital City',
        type: 'String',
        isMandatory: false,
        sequence: 22,
        options: [],
    },

    // -- Claim classification --
    {
        keyword: 'CLAIMTYPE',
        caption: 'Claim Type',
        type: 'List',
        isMandatory: false,
        sequence: 23,
        options: opts('CASHLESS', 'REIMBURSEMENT'),
    },
    {
        keyword: 'CLAIMSTATUS',
        caption: 'Claim Status',
        type: 'List',
        isMandatory: false,
        sequence: 24,
        options: opts(
            'PAID',
            'OUTSTANDING',
            'REJECTED',
            'DENIED',
            'INPROCESS',
            'SUBMITTED',
            'UNDER_REVIEW',
            'APPROVED',
            'PARTIALLY_APPROVED'
        ),
    },

    // -- Flags --
    {
        keyword: 'SEVERITYFLAG',
        caption: 'Severity Flag',
        type: 'YesNo',
        isMandatory: false,
        sequence: 25,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'DENIALFLAG',
        caption: 'Denial Flag',
        type: 'YesNo',
        isMandatory: false,
        sequence: 26,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'MATERNITYFLAG',
        caption: 'Maternity Flag',
        type: 'YesNo',
        isMandatory: false,
        sequence: 27,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'ORTHOFLAG',
        caption: 'Orthopaedic Flag',
        type: 'YesNo',
        isMandatory: false,
        sequence: 28,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'PREEXISTINGFLAG',
        caption: 'Pre-Existing Flag',
        type: 'YesNo',
        isMandatory: false,
        sequence: 29,
        options: YES_NO_OPTIONS,
    },

    // -- Other --
    {
        keyword: 'LOSDAYS',
        caption: 'Length of Stay (Days)',
        type: 'Integer',
        isMandatory: false,
        sequence: 30,
        options: [],
    },
    {
        keyword: 'PLANNAME',
        caption: 'Plan Name',
        type: 'String',
        isMandatory: false,
        sequence: 31,
        options: [],
    },
    {
        keyword: 'REMARKS',
        caption: 'Remarks',
        type: 'String',
        isMandatory: false,
        sequence: 32,
        options: [],
    },
    {
        keyword: 'DIAGNOSISCATEGORY',
        caption: 'Diagnosis Category',
        type: 'String',
        isMandatory: false,
        sequence: 33,
        options: [],
    },

    // -- New keywords (Phase 1B) --
    {
        keyword: 'CLAIMYEAR',
        caption: 'Claim Year',
        type: 'Integer',
        isMandatory: false,
        sequence: 34,
        options: [],
    },
    {
        keyword: 'ADMISSIONTYPE',
        caption: 'Admission Type',
        type: 'List',
        isMandatory: false,
        sequence: 35,
        options: opts('EMERGENCY', 'PLANNED', 'DAYCARE'),
    },
    {
        keyword: 'PREAUTHNO',
        caption: 'Pre-Auth Number',
        type: 'String',
        isMandatory: false,
        sequence: 36,
        options: [],
    },
    {
        keyword: 'DISEASECATEGORY',
        caption: 'Disease Category',
        type: 'String',
        isMandatory: false,
        sequence: 63,
        options: [],
    },
    {
        keyword: 'NETWORKFLAG',
        caption: 'Network Flag',
        type: 'List',
        isMandatory: false,
        sequence: 73,
        options: opts('NETWORK', 'NON_NETWORK'),
    },
    {
        keyword: 'TPANAME',
        caption: 'TPA Name',
        type: 'String',
        isMandatory: false,
        sequence: 74,
        options: [],
    },
    {
        keyword: 'PROVIDERCODE',
        caption: 'Provider Code',
        type: 'String',
        isMandatory: false,
        sequence: 75,
        options: [],
    },
    {
        keyword: 'DEATHFLAG',
        caption: 'Death Claim',
        type: 'YesNo',
        isMandatory: false,
        sequence: 86,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'CHRONICFLAG',
        caption: 'Chronic Claim',
        type: 'YesNo',
        isMandatory: false,
        sequence: 87,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'SURGICALFLAG',
        caption: 'Surgical Claim',
        type: 'YesNo',
        isMandatory: false,
        sequence: 88,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'RTAFLAG',
        caption: 'RTA Claim',
        type: 'YesNo',
        isMandatory: false,
        sequence: 89,
        options: YES_NO_OPTIONS,
    },
]

// ============================================================================
// Column Synonyms (fuzzy matching for insurer Excel columns)
// ============================================================================

export const CLAIMS_COLUMN_SYNONYMS: Record<string, string[]> = {
    CLAIMNO: [
        'claim number',
        'claim ref',
        'claim id',
        'claim reference',
        'clm no',
        'claim no',
    ],
    POLICYNO: ['policy number', 'policy ref', 'policy id', 'policy no'],
    EMPLOYEEID: [
        'emp id',
        'emp no',
        'employee number',
        'employee code',
        'emp code',
        'staff id',
        'member id',
    ],
    INSUREDNAME: [
        'name',
        'full name',
        'member name',
        'patient name',
        'insured name',
        'claimant name',
    ],
    RELATIONSHIP: [
        'relation',
        'rel',
        'member type',
        'dependent type',
        'mapped relation',
        'mapped relation l1',
        'member category',
        'deptype',
        'category',
    ],
    AGE: ['age', 'member age', 'patient age', 'age at admission'],
    GENDER: ['gender', 'sex', 'm/f', 'male/female'],
    DEPARTMENT: ['department', 'dept', 'division', 'unit'],
    LOCATION: ['location', 'city', 'branch', 'office location'],

    // -- Amounts --
    CLAIMEDAMOUNT: [
        'claimed amount',
        'claim amount',
        'claim amt',
        'total claimed',
        'insured claim',
        'total claim',
        'gross claim',
        'incurred amount',
        'incurred claim',
        'bill amount',
    ],
    APPROVEDAMOUNT: [
        'approved amount',
        'approved amt',
        'sanctioned amount',
        'admitted amount',
        'eligible amount',
        'admissible amount',
    ],
    PAIDAMOUNT: [
        'paid amount',
        'settled amount',
        'settlement amount',
        'paid amt',
        'paid claim',
        'net paid',
        'disbursed amount',
        'payment amount',
    ],
    OUTSTANDINGAMOUNT: [
        'outstanding amount',
        'os amount',
        'pending amount',
        'outstanding amt',
        'outstanding claim',
        'balance amount',
        'os claim',
    ],
    SUMINSURED: [
        'sum insured',
        'si',
        'si amount',
        'cover amount',
        'sum assured',
        'sa',
        'sum assured amount',
        'cover amt',
    ],

    // -- Dates --
    DATEOFADMISSION: [
        'admission date',
        'date of admission',
        'doa',
        'admitted on',
        'hospitalization date',
    ],
    DATEOFDISCHARGE: [
        'discharge date',
        'date of discharge',
        'dod',
        'discharged on',
        'discharge dt',
        'discharge on',
    ],
    CLAIMINTIMATIONDATE: [
        'intimation date',
        'date of intimation',
        'claim date',
        'filing date',
        'intimation dt',
        'intimated on',
        'intimated date',
        'date of intimation',
    ],
    CLAIMSETTLEMENTDATE: [
        'settlement date',
        'settled date',
        'closure date',
        'paid date',
    ],

    // -- Diagnosis & Hospital --
    DIAGNOSIS: [
        'diagnosis',
        'disease',
        'ailment',
        'condition',
        'diagnosis description',
        'diagnostic info',
        'diagnosis desc',
        'disease name',
        'primary diagnosis desc',
    ],
    ICD_CODE: ['icd code', 'icd', 'disease code', 'icd10 code'],
    HOSPITALNAME: [
        'hospital',
        'hospital name',
        'provider name',
        'network hospital',
        'facility name',
        'provider hospital',
        'hospital provider',
    ],
    HOSPITALCITY: ['hospital city', 'provider city', 'hospital location'],

    // -- Classification --
    CLAIMTYPE: [
        'claim type',
        'type',
        'cashless/reimbursement',
        'mode of claim',
        'cashless reimbursement',
        'payment type',
        'claim mode',
    ],
    CLAIMSTATUS: ['status', 'claim status', 'current status', 'claim state'],

    // -- Flags --
    SEVERITYFLAG: [
        'severity',
        'severity flag',
        'critical',
        'severity flg',
        'critical flag',
    ],
    DENIALFLAG: ['denial', 'denied', 'denial flag', 'denial flg', 'denialflag'],
    MATERNITYFLAG: ['maternity', 'maternity flag', 'maternity flg'],
    ORTHOFLAG: [
        'ortho',
        'orthopaedic',
        'ortho flag',
        'ortho flg',
        'orthopaedic flag',
    ],
    PREEXISTINGFLAG: [
        'pre-existing',
        'ped',
        'pre existing',
        'pre existing flag',
        'ped condition',
        'pre existing condition',
    ],

    // -- Other --
    LOSDAYS: [
        'los',
        'length of stay',
        'days',
        'stay days',
        'no of days',
        'all hours',
        'hospitalization days',
        'days hospitalized',
        'stay duration',
    ],
    PLANNAME: ['plan', 'plan name', 'product name', 'scheme', 'plan type'],
    REMARKS: ['remarks', 'comments', 'notes', 'remark'],
    DIAGNOSISCATEGORY: [
        'diagnosis category',
        'disease category',
        'ailment category',
        'diagnosis group',
    ],

    // -- New keywords --
    CLAIMYEAR: ['claim year', 'year', 'policy year', 'year of claim'],
    ADMISSIONTYPE: [
        'admission type',
        'type of admission',
        'emergency/planned',
        'admission category',
    ],
    PREAUTHNO: [
        'preauth no',
        'pre auth no',
        'pre-auth number',
        'preauth number',
        'authorization no',
        'auth no',
    ],
    DISEASECATEGORY: [
        'disease category',
        'disease group',
        'disease class',
        'ailment group',
    ],
    NETWORKFLAG: [
        'network',
        'network flag',
        'network/non-network',
        'in-network',
        'hospital network',
    ],
    TPANAME: [
        'tpa',
        'tpa name',
        'third party administrator',
        'tpa administrator',
    ],
    PROVIDERCODE: [
        'provider code',
        'hospital code',
        'provider id',
        'hospital id',
        'rohini code',
    ],
    DEATHFLAG: ['death', 'death claim', 'death flag', 'deceased', 'mortality'],
    CHRONICFLAG: [
        'chronic',
        'chronic claim',
        'chronic flag',
        'chronic condition',
    ],
    SURGICALFLAG: [
        'surgical',
        'surgical claim',
        'surgical flag',
        'surgery',
        'operative',
    ],
    RTAFLAG: [
        'rta',
        'rta claim',
        'rta flag',
        'road traffic accident',
        'accident',
    ],
}

// ============================================================================
// Value Synonyms (for List/YesNo fields — maps source values to standard)
// ============================================================================

export const CLAIMS_VALUE_SYNONYMS: Record<string, Record<string, string>> = {
    CLAIMTYPE: {
        cashless: 'CASHLESS',
        reimbursement: 'REIMBURSEMENT',
        reimb: 'REIMBURSEMENT',
        cl: 'CASHLESS',
        rm: 'REIMBURSEMENT',
        'c/l': 'CASHLESS',
    },
    CLAIMSTATUS: {
        paid: 'PAID',
        settled: 'PAID',
        closed: 'PAID',
        outstanding: 'OUTSTANDING',
        pending: 'OUTSTANDING',
        'o/s': 'OUTSTANDING',
        os: 'OUTSTANDING',
        rejected: 'REJECTED',
        denied: 'DENIED',
        repudiated: 'DENIED',
        'in process': 'INPROCESS',
        'in progress': 'INPROCESS',
        inprocess: 'INPROCESS',
        submitted: 'SUBMITTED',
        'under review': 'UNDER_REVIEW',
        approved: 'APPROVED',
        'partially approved': 'PARTIALLY_APPROVED',
    },
    RELATIONSHIP: {
        self: 'SELF',
        employee: 'SELF',
        emp: 'SELF',
        spouse: 'SPOUSE',
        wife: 'SPOUSE',
        husband: 'SPOUSE',
        child: 'CHILD',
        son: 'CHILD',
        daughter: 'CHILD',
        parent: 'PARENT',
        father: 'PARENT',
        mother: 'PARENT',
        'father-in-law': 'PARENT_IN_LAW',
        'mother-in-law': 'PARENT_IN_LAW',
    },
    GENDER: {
        m: 'MALE',
        f: 'FEMALE',
        male: 'MALE',
        female: 'FEMALE',
        other: 'THIRD_GENDER',
        o: 'THIRD_GENDER',
    },
    ADMISSIONTYPE: {
        emergency: 'EMERGENCY',
        planned: 'PLANNED',
        elective: 'PLANNED',
        daycare: 'DAYCARE',
        'day care': 'DAYCARE',
    },
    NETWORKFLAG: {
        network: 'NETWORK',
        'non-network': 'NON_NETWORK',
        'non network': 'NON_NETWORK',
        y: 'NETWORK',
        n: 'NON_NETWORK',
        yes: 'NETWORK',
        no: 'NON_NETWORK',
    },
    // -- YesNo flag patterns (same pattern for all flag fields) --
    SEVERITYFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    DENIALFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    MATERNITYFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    ORTHOFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    PREEXISTINGFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    DEATHFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    CHRONICFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    SURGICALFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    RTAFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
}

// ============================================================================
// Numeric Keywords (for parsing numeric values during transform)
// ============================================================================

export const CLAIMS_NUMERIC_KEYWORDS = new Set([
    'AGE',
    'CLAIMEDAMOUNT',
    'APPROVEDAMOUNT',
    'PAIDAMOUNT',
    'OUTSTANDINGAMOUNT',
    'SUMINSURED',
    'LOSDAYS',
    'CLAIMYEAR',
])

// ============================================================================
// Date Keywords (for parsing date values during transform)
// ============================================================================

export const CLAIMS_DATE_KEYWORDS = new Set([
    'DATEOFADMISSION',
    'DATEOFDISCHARGE',
    'CLAIMINTIMATIONDATE',
    'CLAIMSETTLEMENTDATE',
])
