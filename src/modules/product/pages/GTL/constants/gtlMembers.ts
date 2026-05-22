/**
 * GTL Member Data Keywords & Synonyms
 *
 * Defines the standard member data keywords, column synonyms for fuzzy matching,
 * value synonyms for list fields, and numeric/date keyword classification.
 * Used as a fallback when ProductConfig has no MEMBERDATA keywords.
 */

import type { ProductKeyword } from '@/services/productConfig/types'

import type { IClaimsKeywordOption } from '@/shared/types/ghiClaimsUpload.types'
import type { IMemberDataKeyword } from '@/shared/types/ghiMemberUpload.types'

/** Build IClaimsKeywordOption[] from simple value strings */
function opts(...values: string[]): IClaimsKeywordOption[] {
    return values.map((v) => ({
        value: v,
        display: v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' '),
    }))
}

// ============================================================================
// Member keyword definition type (extends IClaimsDataKeyword with raw metadata)
// ============================================================================

interface IGTLMemberKeywordDef {
    keyword: string
    caption: string
    type: string
    isMandatory: boolean
    sequence: number
    options: IClaimsKeywordOption[]
    minValue?: number
    maxValue?: number
    maxLength?: number
}

// ============================================================================
// GTL Member Data Keywords
// ============================================================================

export const GTL_MEMBER_DATA_KEYWORDS: IGTLMemberKeywordDef[] = [
    // -- Core identifiers (mandatory) --
    {
        keyword: 'EMPLOYEEID',
        caption: 'Employee ID',
        type: 'String',
        isMandatory: true,
        sequence: 1,
        options: [],
    },
    {
        keyword: 'INSUREDNAME',
        caption: 'Insured Name',
        type: 'String',
        isMandatory: true,
        sequence: 2,
        options: [],
    },
    {
        keyword: 'INSUREDDOB',
        caption: 'Date of Birth',
        type: 'Date',
        isMandatory: true,
        sequence: 3,
        options: [],
    },
    {
        keyword: 'AGE',
        caption: 'Age',
        type: 'Integer',
        isMandatory: false,
        sequence: 4,
        options: [],
        minValue: 18,
        maxValue: 70,
    },
    {
        keyword: 'GENDER',
        caption: 'Gender',
        type: 'List',
        isMandatory: true,
        sequence: 5,
        options: opts('MALE', 'FEMALE', 'THIRD_GENDER'),
    },

    // -- Personal --
    {
        keyword: 'MARITALSTATUS',
        caption: 'Marital Status',
        type: 'List',
        isMandatory: false,
        sequence: 6,
        options: opts('SINGLE', 'MARRIED', 'WIDOWED', 'DIVORCED'),
    },

    // -- Financial / coverage --
    {
        keyword: 'SALARY',
        caption: 'Annual Salary',
        type: 'Decimal',
        isMandatory: false,
        sequence: 7,
        options: [],
    },
    {
        keyword: 'SUMASSURED',
        caption: 'Sum Assured',
        type: 'Decimal',
        isMandatory: false,
        sequence: 8,
        options: [],
    },

    // -- Employment --
    {
        keyword: 'DESIGNATION',
        caption: 'Designation',
        type: 'String',
        isMandatory: false,
        sequence: 9,
        options: [],
    },
    {
        keyword: 'DEPARTMENT',
        caption: 'Department',
        type: 'String',
        isMandatory: false,
        sequence: 10,
        options: [],
    },
    {
        keyword: 'LOCATION',
        caption: 'Location',
        type: 'String',
        isMandatory: false,
        sequence: 11,
        options: [],
    },
    {
        keyword: 'OCCUPATIONCLASS',
        caption: 'Occupation Class',
        type: 'List',
        isMandatory: false,
        sequence: 12,
        options: opts('CLASS1', 'CLASS2', 'CLASS3', 'CLASS4'),
    },
    {
        keyword: 'DATEOFJOINING',
        caption: 'Date of Joining',
        type: 'Date',
        isMandatory: false,
        sequence: 13,
        options: [],
    },

    // -- Contact --
    {
        keyword: 'CONTACTNUMBER',
        caption: 'Contact Number',
        type: 'String',
        isMandatory: false,
        sequence: 14,
        options: [],
        maxLength: 15,
    },
    {
        keyword: 'EMAIL',
        caption: 'Email',
        type: 'String',
        isMandatory: false,
        sequence: 15,
        options: [],
        maxLength: 100,
    },

    // -- Nomination --
    {
        keyword: 'NOMINEENAME',
        caption: 'Nominee Name',
        type: 'String',
        isMandatory: false,
        sequence: 16,
        options: [],
    },
    {
        keyword: 'NOMINEEREL',
        caption: 'Nominee Relationship',
        type: 'List',
        isMandatory: false,
        sequence: 17,
        options: opts('SPOUSE', 'CHILD', 'PARENT', 'SIBLING', 'OTHER'),
    },
    {
        keyword: 'NOMINEECONTRIBUTION',
        caption: 'Nominee Share %',
        type: 'Decimal',
        isMandatory: false,
        sequence: 18,
        options: [],
        minValue: 0,
        maxValue: 100,
    },
    {
        keyword: 'NOMINEEDOB',
        caption: 'Nominee Date of Birth',
        type: 'Date',
        isMandatory: false,
        sequence: 19,
        options: [],
    },

    // -- Banking --
    {
        keyword: 'BANKNAME',
        caption: 'Bank Name',
        type: 'String',
        isMandatory: false,
        sequence: 20,
        options: [],
    },
    {
        keyword: 'ACCOUNTNUMBER',
        caption: 'Account Number',
        type: 'String',
        isMandatory: false,
        sequence: 21,
        options: [],
    },
    {
        keyword: 'IFSCCODE',
        caption: 'IFSC Code',
        type: 'String',
        isMandatory: false,
        sequence: 22,
        options: [],
        maxLength: 11,
    },
]

// ============================================================================
// Column Synonyms (fuzzy matching for insurer Excel columns)
// ============================================================================

export const GTL_MEMBER_COLUMN_SYNONYMS: Record<string, string[]> = {
    EMPLOYEEID: [
        'emp id',
        'emp no',
        'employee number',
        'employee code',
        'staff id',
        'member id',
        'empid',
        'empno',
        'empcode',
        'memberid',
    ],
    INSUREDNAME: [
        'name',
        'full name',
        'member name',
        'employee name',
        'insured name',
        'fullname',
        'membername',
    ],
    INSUREDDOB: [
        'dob',
        'date of birth',
        'birth date',
        'birthdate',
        'insured dob',
        'dateofbirth',
        'insureddob',
    ],
    AGE: ['age', 'member age', 'current age'],
    GENDER: ['gender', 'sex', 'm/f', 'male/female', 'insured gender'],
    MARITALSTATUS: ['marital status', 'marital', 'married/single', 'status'],
    SALARY: [
        'salary',
        'ctc',
        'annual salary',
        'compensation',
        'pay',
        'annual ctc',
        'basic salary',
    ],
    SUMASSURED: [
        'sum assured',
        'sa',
        'sa amount',
        'cover amount',
        'sum insured',
        'si',
        'sumassured',
        'coveramount',
    ],
    DESIGNATION: ['designation', 'position', 'job title', 'title'],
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
        'occupation',
        'class',
    ],
    DATEOFJOINING: [
        'date of joining',
        'doj',
        'joining date',
        'join date',
        'hire date',
        'employment date',
    ],
    CONTACTNUMBER: [
        'contact',
        'phone',
        'mobile',
        'contact number',
        'phone number',
        'mobile number',
        'contact no',
    ],
    EMAIL: ['email', 'email id', 'email address', 'e-mail', 'mail'],
    NOMINEENAME: [
        'nominee name',
        'nominee',
        'nom name',
        'beneficiary name',
        'beneficiary',
    ],
    NOMINEEREL: [
        'nominee relationship',
        'nominee relation',
        'nom relation',
        'nom rel',
        'beneficiary relation',
    ],
    NOMINEECONTRIBUTION: [
        'nominee share',
        'share percent',
        'share %',
        'nomination share',
        'contribution',
        'nominee contribution',
        'share',
    ],
    NOMINEEDOB: [
        'nominee dob',
        'nominee date of birth',
        'nom dob',
        'beneficiary dob',
    ],
    BANKNAME: ['bank name', 'bank', 'bank branch'],
    ACCOUNTNUMBER: [
        'account number',
        'account no',
        'acc no',
        'bank account',
        'a/c no',
    ],
    IFSCCODE: ['ifsc', 'ifsc code', 'ifsc no', 'bank ifsc'],
}

// ============================================================================
// Value Synonyms (for List fields)
// ============================================================================

export const GTL_MEMBER_VALUE_SYNONYMS: Record<
    string,
    Record<string, string>
> = {
    GENDER: {
        m: 'MALE',
        f: 'FEMALE',
        male: 'MALE',
        female: 'FEMALE',
        other: 'THIRD_GENDER',
        o: 'THIRD_GENDER',
        transgender: 'THIRD_GENDER',
    },
    MARITALSTATUS: {
        single: 'SINGLE',
        unmarried: 'SINGLE',
        married: 'MARRIED',
        widowed: 'WIDOWED',
        widow: 'WIDOWED',
        widower: 'WIDOWED',
        divorced: 'DIVORCED',
        separated: 'DIVORCED',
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
    NOMINEEREL: {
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
}

// ============================================================================
// Numeric Keywords
// ============================================================================

export const GTL_MEMBER_NUMERIC_KEYWORDS = new Set([
    'AGE',
    'SALARY',
    'SUMASSURED',
    'NOMINEECONTRIBUTION',
])

// ============================================================================
// Date Keywords
// ============================================================================

export const GTL_MEMBER_DATE_KEYWORDS = new Set([
    'INSUREDDOB',
    'DATEOFJOINING',
    'NOMINEEDOB',
])

// ============================================================================
// Helper: Convert hardcoded keywords to IMemberDataKeyword[]
// ============================================================================

/**
 * Converts the hardcoded GTL_MEMBER_DATA_KEYWORDS array into IMemberDataKeyword[]
 * by wrapping each entry with a mock `raw: ProductKeyword` object.
 * Used as a fallback when ProductConfig has no MEMBERDATA keywords.
 */
export function toMemberDataKeywords(): IMemberDataKeyword[] {
    return GTL_MEMBER_DATA_KEYWORDS.map((kw) => ({
        keyword: kw.keyword,
        caption: kw.caption,
        type: kw.type,
        isMandatory: kw.isMandatory,
        sequence: kw.sequence,
        options: kw.options.map((o) => ({
            value: o.value,
            display: o.display,
        })),
        raw: {
            keyword: kw.keyword,
            keywordcaption: kw.caption,
            keywordtype: kw.type,
            keysequence: kw.sequence,
            ismandatory: kw.isMandatory,
            keywordsection: 'MEMBERDATA',
            keyminvalue: kw.minValue,
            keymaxvalue: kw.maxValue,
            maxlength: kw.maxLength,
        } as ProductKeyword,
    }))
}
