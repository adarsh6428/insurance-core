/**
 * GTL Claims Data Keywords & Synonyms
 *
 * Defines the standard death claims data keywords, column synonyms for fuzzy matching,
 * value synonyms for list/flag fields, and numeric keyword classification.
 * Used by the claims upload wizard to map insurer-format Excel data.
 */

import type {
    IClaimsDataKeyword,
    IClaimsKeywordOption,
} from '@/shared/types/ghiClaimsUpload.types'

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
// GTL Claims Data Keywords
// ============================================================================

export const GTL_CLAIMS_DATA_KEYWORDS: IClaimsDataKeyword[] = [
    // -- Core identifiers (mandatory) --
    {
        keyword: 'CLAIMNO',
        caption: 'Claim Number',
        type: 'String',
        isMandatory: false,
        sequence: 1,
        options: [],
    },
    {
        keyword: 'POLICYNO',
        caption: 'Policy Number',
        type: 'String',
        isMandatory: false,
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
        caption: 'Member Name',
        type: 'String',
        isMandatory: true,
        sequence: 4,
        options: [],
    },

    // -- Demographics --
    {
        keyword: 'AGE',
        caption: 'Age',
        type: 'Integer',
        isMandatory: false,
        sequence: 5,
        options: [],
    },
    {
        keyword: 'GENDER',
        caption: 'Gender',
        type: 'List',
        isMandatory: false,
        sequence: 6,
        options: opts('MALE', 'FEMALE', 'THIRD_GENDER'),
    },
    {
        keyword: 'DESIGNATION',
        caption: 'Designation',
        type: 'String',
        isMandatory: false,
        sequence: 7,
        options: [],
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
    {
        keyword: 'OCCUPATIONCLASS',
        caption: 'Occupation Class',
        type: 'List',
        isMandatory: false,
        sequence: 10,
        options: opts('CLASS1', 'CLASS2', 'CLASS3', 'CLASS4'),
    },

    // -- Death Details --
    {
        keyword: 'DATEOFDEATH',
        caption: 'Date of Death',
        type: 'Date',
        isMandatory: true,
        sequence: 11,
        options: [],
    },
    {
        keyword: 'CAUSEOFDEATH',
        caption: 'Cause of Death',
        type: 'List',
        isMandatory: true,
        sequence: 12,
        options: [
            ...opts('NATURAL', 'ACCIDENTAL', 'SUICIDE', 'OTHER', 'CANCER'),
            { value: 'COVID_19', display: 'Covid-19' },
            { value: 'CARDIAC_ARREST', display: 'Cardiac Arrest' },
            { value: 'RESPIRATORY_FAILURE', display: 'Respiratory Failure' },
        ],
    },
    {
        keyword: 'PLACEOFDEATH',
        caption: 'Place of Death',
        type: 'String',
        isMandatory: false,
        sequence: 13,
        options: [],
    },
    {
        keyword: 'DEATHINDICATOR',
        caption: 'Death Indicator',
        type: 'YesNo',
        isMandatory: false,
        sequence: 14,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'ACCIDENTINDICATOR',
        caption: 'Accident Indicator',
        type: 'YesNo',
        isMandatory: false,
        sequence: 15,
        options: YES_NO_OPTIONS,
    },

    // -- Amounts --
    {
        keyword: 'SUMASSURED',
        caption: 'Sum Assured',
        type: 'Decimal',
        isMandatory: false,
        sequence: 16,
        options: [],
    },
    {
        keyword: 'CLAIMAMOUNT',
        caption: 'Claim Amount',
        type: 'Decimal',
        isMandatory: false,
        sequence: 17,
        options: [],
    },
    {
        keyword: 'SETTLEDAMOUNT',
        caption: 'Settled Amount',
        type: 'Decimal',
        isMandatory: false,
        sequence: 18,
        options: [],
    },
    {
        keyword: 'SALARY',
        caption: 'Salary',
        type: 'Decimal',
        isMandatory: false,
        sequence: 19,
        options: [],
    },

    // -- Dates --
    {
        keyword: 'CLAIMINTIMATIONDATE',
        caption: 'Claim Intimation Date',
        type: 'Date',
        isMandatory: false,
        sequence: 20,
        options: [],
    },
    {
        keyword: 'CLAIMSETTLEMENTDATE',
        caption: 'Claim Settlement Date',
        type: 'Date',
        isMandatory: false,
        sequence: 21,
        options: [],
    },
    {
        keyword: 'DATEOFJOINING',
        caption: 'Date of Joining',
        type: 'Date',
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
        options: opts('DEATH', 'ADB', 'CI', 'ATPD', 'TI'),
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
            'UNDER_REVIEW'
        ),
    },

    // -- Flags --
    {
        keyword: 'INVESTIGATIONFLAG',
        caption: 'Investigation Flag',
        type: 'YesNo',
        isMandatory: false,
        sequence: 25,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'EARLYCLAIMFLAG',
        caption: 'Early Claim (< 2 years)',
        type: 'YesNo',
        isMandatory: false,
        sequence: 26,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'FIRFLAG',
        caption: 'FIR Filed',
        type: 'YesNo',
        isMandatory: false,
        sequence: 27,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'POSTMORTEMFLAG',
        caption: 'Post-Mortem Done',
        type: 'YesNo',
        isMandatory: false,
        sequence: 28,
        options: YES_NO_OPTIONS,
    },
    {
        keyword: 'ABOVEFCLFLAG',
        caption: 'Above FCL',
        type: 'YesNo',
        isMandatory: false,
        sequence: 29,
        options: YES_NO_OPTIONS,
    },

    // -- Other --
    {
        keyword: 'CLAIMYEAR',
        caption: 'Claim Year',
        type: 'Integer',
        isMandatory: false,
        sequence: 30,
        options: [],
    },
    {
        keyword: 'NOMINEENAME',
        caption: 'Nominee/Claimant Name',
        type: 'String',
        isMandatory: false,
        sequence: 31,
        options: [],
    },
    {
        keyword: 'NOMINEERELATIONSHIP',
        caption: 'Nominee Relationship',
        type: 'List',
        isMandatory: false,
        sequence: 32,
        options: opts('SPOUSE', 'CHILD', 'PARENT', 'SIBLING', 'OTHER'),
    },
    {
        keyword: 'REMARKS',
        caption: 'Remarks',
        type: 'String',
        isMandatory: false,
        sequence: 33,
        options: [],
    },
    {
        keyword: 'FIRNO',
        caption: 'FIR Number',
        type: 'String',
        isMandatory: false,
        sequence: 34,
        options: [],
    },
]

// ============================================================================
// Column Synonyms (fuzzy matching for insurer Excel columns)
// ============================================================================

export const GTL_CLAIMS_COLUMN_SYNONYMS: Record<string, string[]> = {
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
        'deceased name',
        'insured name',
        'employee name',
    ],
    AGE: ['age', 'member age', 'age at death'],
    GENDER: ['gender', 'sex', 'm/f', 'male/female'],
    DESIGNATION: ['designation', 'position', 'title', 'job title'],
    DEPARTMENT: ['department', 'dept', 'division', 'unit'],
    LOCATION: [
        'location',
        'city',
        'branch',
        'office location',
        'work location',
    ],
    OCCUPATIONCLASS: [
        'occupation class',
        'occ class',
        'risk class',
        'occupation category',
    ],

    DATEOFDEATH: [
        'date of death',
        'death date',
        'dod',
        'deceased date',
        'date of demise',
    ],
    CAUSEOFDEATH: [
        'cause of death',
        'death cause',
        'cause',
        'reason of death',
        'manner of death',
    ],
    PLACEOFDEATH: ['place of death', 'death place', 'location of death'],

    SUMASSURED: [
        'sum assured',
        'sa',
        'sa amount',
        'cover amount',
        'sum insured',
        'si',
    ],
    CLAIMAMOUNT: ['claim amount', 'claimed amount', 'claim amt', 'total claim'],
    SETTLEDAMOUNT: [
        'settled amount',
        'paid amount',
        'settlement amount',
        'paid amt',
        'disbursed amount',
    ],
    SALARY: ['salary', 'ctc', 'annual salary', 'compensation', 'pay'],

    CLAIMINTIMATIONDATE: [
        'intimation date',
        'claim date',
        'filing date',
        'intimated on',
        'date of claim',
    ],
    CLAIMSETTLEMENTDATE: [
        'settlement date',
        'settled date',
        'closure date',
        'paid date',
    ],
    DATEOFJOINING: [
        'date of joining',
        'doj',
        'joining date',
        'employment date',
        'hire date',
    ],

    CLAIMTYPE: ['claim type', 'type', 'benefit type', 'claim category'],
    CLAIMSTATUS: ['status', 'claim status', 'current status', 'claim state'],

    INVESTIGATIONFLAG: [
        'investigation',
        'investigation flag',
        'under investigation',
        'investigated',
    ],
    EARLYCLAIMFLAG: ['early claim', 'early death', 'early claim flag'],
    FIRFLAG: ['fir', 'fir filed', 'police report', 'fir flag'],
    POSTMORTEMFLAG: [
        'post mortem',
        'postmortem',
        'autopsy',
        'post mortem done',
    ],
    ABOVEFCLFLAG: [
        'above fcl',
        'fcl exceeded',
        'above free cover',
        'excess fcl',
    ],
    DEATHINDICATOR: ['death', 'death indicator', 'death flag', 'mortality'],
    ACCIDENTINDICATOR: [
        'accident',
        'accidental',
        'accident indicator',
        'accident flag',
    ],

    CLAIMYEAR: ['claim year', 'year', 'policy year', 'year of claim'],
    NOMINEENAME: [
        'nominee',
        'nominee name',
        'claimant',
        'claimant name',
        'beneficiary',
    ],
    NOMINEERELATIONSHIP: [
        'nominee relationship',
        'nominee relation',
        'claimant relationship',
        'beneficiary relation',
    ],
    REMARKS: ['remarks', 'comments', 'notes', 'remark'],
    FIRNO: ['fir number', 'fir no', 'police report number', 'fir ref'],
}

// ============================================================================
// Value Synonyms (for List/YesNo fields)
// ============================================================================

export const GTL_CLAIMS_VALUE_SYNONYMS: Record<
    string,
    Record<string, string>
> = {
    CLAIMTYPE: {
        death: 'DEATH',
        adb: 'ADB',
        'accidental death': 'ADB',
        ci: 'CI',
        'critical illness': 'CI',
        atpd: 'ATPD',
        'total permanent disability': 'ATPD',
        tpd: 'ATPD',
        ti: 'TI',
        'terminal illness': 'TI',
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
        'under review': 'UNDER_REVIEW',
        'in process': 'UNDER_REVIEW',
        'in progress': 'UNDER_REVIEW',
    },
    CAUSEOFDEATH: {
        natural: 'NATURAL',
        'natural causes': 'NATURAL',
        illness: 'NATURAL',
        disease: 'NATURAL',
        accidental: 'ACCIDENTAL',
        accident: 'ACCIDENTAL',
        'road accident': 'ACCIDENTAL',
        rta: 'ACCIDENTAL',
        suicide: 'SUICIDE',
        'self harm': 'SUICIDE',
        other: 'OTHER',
        unknown: 'OTHER',
        // Covid-19 variants (normalize strips hyphens: "COVID-19" → "covid19")
        covid19: 'COVID_19',
        'covid 19': 'COVID_19',
        covid: 'COVID_19',
        coronavirus: 'COVID_19',
        // Cancer variants
        cancer: 'CANCER',
        carcinoma: 'CANCER',
        malignancy: 'CANCER',
        // Cardiac arrest variants
        'cardiac arrest': 'CARDIAC_ARREST',
        'heart attack': 'CARDIAC_ARREST',
        'myocardial infarction': 'CARDIAC_ARREST',
        // Respiratory failure variants
        'respiratory failure': 'RESPIRATORY_FAILURE',
        pneumonia: 'RESPIRATORY_FAILURE',
        copd: 'RESPIRATORY_FAILURE',
    },
    GENDER: {
        m: 'MALE',
        f: 'FEMALE',
        male: 'MALE',
        female: 'FEMALE',
        other: 'THIRD_GENDER',
        o: 'THIRD_GENDER',
    },
    OCCUPATIONCLASS: {
        'class 1': 'CLASS1',
        'class i': 'CLASS1',
        i: 'CLASS1',
        '1': 'CLASS1',
        'class 2': 'CLASS2',
        'class ii': 'CLASS2',
        ii: 'CLASS2',
        '2': 'CLASS2',
        'class 3': 'CLASS3',
        'class iii': 'CLASS3',
        iii: 'CLASS3',
        '3': 'CLASS3',
        'class 4': 'CLASS4',
        'class iv': 'CLASS4',
        iv: 'CLASS4',
        '4': 'CLASS4',
    },
    NOMINEERELATIONSHIP: {
        spouse: 'SPOUSE',
        wife: 'SPOUSE',
        husband: 'SPOUSE',
        child: 'CHILD',
        son: 'CHILD',
        daughter: 'CHILD',
        parent: 'PARENT',
        father: 'PARENT',
        mother: 'PARENT',
        sibling: 'SIBLING',
        brother: 'SIBLING',
        sister: 'SIBLING',
        other: 'OTHER',
    },
    // YesNo flag patterns
    INVESTIGATIONFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    EARLYCLAIMFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    FIRFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    POSTMORTEMFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    ABOVEFCLFLAG: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    DEATHINDICATOR: {
        y: 'Y',
        yes: 'Y',
        n: 'N',
        no: 'N',
        true: 'Y',
        false: 'N',
        '1': 'Y',
        '0': 'N',
    },
    ACCIDENTINDICATOR: {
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
// Numeric Keywords
// ============================================================================

export const GTL_CLAIMS_NUMERIC_KEYWORDS = new Set([
    'AGE',
    'SUMASSURED',
    'CLAIMAMOUNT',
    'SETTLEDAMOUNT',
    'SALARY',
    'CLAIMYEAR',
])

// ============================================================================
// Date Keywords
// ============================================================================

export const GTL_CLAIMS_DATE_KEYWORDS = new Set([
    'DATEOFDEATH',
    'CLAIMINTIMATIONDATE',
    'CLAIMSETTLEMENTDATE',
    'DATEOFJOINING',
])
