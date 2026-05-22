/**
 * GTL Smart Endorsement Service
 *
 * Endorsement-specific keywords and thin wrappers over smart member service
 * for the 4-step smart upload flow for MEMBER_ADDITION endorsements.
 */
import type { ProductKeyword } from '@/services/productConfig/types'

import type { IGTLEndorsementUploadMember } from '../types/gtl.types'

import { buildDemoEndorsementMembers } from './demoData/endorsementDemoData'
import {
    parseMemberExcelRaw,
    fuzzyMatchColumns,
    autoDetectValueMappings,
    transformMemberData,
    validateTransformedMembers,
} from './gtlSmartMemberService'

import type {
    IMemberDataKeyword,
    IKeywordOption,
    IColumnMapping,
    IValueMapping,
    IRawExcelData,
    TransformedMemberRecord,
    ITransformValidationError,
} from '@/shared/types/ghiMemberUpload.types'

// ============================================================================
// Re-exports (wrappers over smart member service)
// ============================================================================

export {
    parseMemberExcelRaw,
    fuzzyMatchColumns,
    autoDetectValueMappings,
    transformMemberData,
    validateTransformedMembers,
}
export type {
    IColumnMapping,
    IValueMapping,
    IRawExcelData,
    TransformedMemberRecord,
    ITransformValidationError,
}

// ============================================================================
// Keyword Definitions
// ============================================================================

function makeRawKeyword(
    keyword: string,
    caption: string,
    seq: number,
    mandatory: boolean
): ProductKeyword {
    return {
        keyword,
        keywordcaption: caption,
        keywordtype: 'INPUT',
        keysequence: seq,
        ismandatory: mandatory,
        keywordsection: 'ENDORSEMENTDATA',
    }
}

function makeKeyword(
    keyword: string,
    caption: string,
    type: string,
    seq: number,
    mandatory: boolean,
    options: IKeywordOption[] = []
): IMemberDataKeyword {
    return {
        keyword,
        caption,
        type,
        isMandatory: mandatory,
        sequence: seq,
        options,
        raw: makeRawKeyword(keyword, caption, seq, mandatory),
    }
}

/** Keyword definitions for MEMBER_ADDITION endorsement upload (11 fields) */
export const ENDORSEMENT_ADDITION_KEYWORDS: IMemberDataKeyword[] = [
    makeKeyword('EMPLOYEEID', 'Employee ID', 'String', 1, true),
    makeKeyword('INSUREDNAME', 'Name', 'String', 2, true),
    makeKeyword('INSUREDDOB', 'Date of Birth (YYYY-MM-DD)', 'Date', 3, true),
    makeKeyword('GENDER', 'Gender', 'List', 4, true, [
        { value: 'MALE', display: 'Male' },
        { value: 'FEMALE', display: 'Female' },
        { value: 'THIRD_GENDER', display: 'Third Gender' },
    ]),
    makeKeyword('OCCUPATIONCLASS', 'Occupation Class', 'List', 5, true, [
        { value: 'CLASS1', display: 'Class 1' },
        { value: 'CLASS2', display: 'Class 2' },
        { value: 'CLASS3', display: 'Class 3' },
        { value: 'CLASS4', display: 'Class 4' },
    ]),
    makeKeyword('DESIGNATION', 'Designation', 'String', 6, false),
    makeKeyword('SALARY', 'Annual Salary', 'Decimal', 7, false),
    makeKeyword('SUMASSURED', 'Sum Assured', 'Decimal', 8, false),
    makeKeyword('NOMINEENAME', 'Nominee Name', 'String', 9, false),
    makeKeyword('NOMINEEREL', 'Nominee Relation', 'List', 10, false, [
        { value: 'SPOUSE', display: 'Spouse' },
        { value: 'CHILD', display: 'Child' },
        { value: 'PARENT', display: 'Parent' },
        { value: 'SIBLING', display: 'Sibling' },
        { value: 'OTHER', display: 'Other' },
    ]),
    makeKeyword('NOMINEECONTRIBUTION', 'Nominee Share %', 'Decimal', 11, false),
]

// ============================================================================
// Public API
// ============================================================================

/** Get keyword definitions for MEMBER_ADDITION endorsement upload */
export function getEndorsementAdditionKeywords(): IMemberDataKeyword[] {
    return ENDORSEMENT_ADDITION_KEYWORDS
}

/**
 * Convert transformed member records to IGTLEndorsementUploadMember format.
 * Maps UPPERCASE keyword keys → camelCase member fields.
 */
export function convertTransformedToEndorsementMembers(
    data: TransformedMemberRecord[]
): IGTLEndorsementUploadMember[] {
    return data.map((record) => {
        const dobStr = record['INSUREDDOB']
            ? String(record['INSUREDDOB'])
            : undefined
        let age: number | undefined
        if (dobStr) {
            const birth = new Date(dobStr)
            if (!isNaN(birth.getTime())) {
                const today = new Date()
                age = today.getFullYear() - birth.getFullYear()
                const m = today.getMonth() - birth.getMonth()
                if (m < 0 || (m === 0 && today.getDate() < birth.getDate()))
                    age--
            }
        }

        return {
            employeeId: String(record['EMPLOYEEID'] || ''),
            name: String(record['INSUREDNAME'] || ''),
            dob: dobStr,
            age: record['AGE'] ? Number(record['AGE']) : age,
            gender: record['GENDER'] ? String(record['GENDER']) : undefined,
            occupationClass: record['OCCUPATIONCLASS']
                ? String(record['OCCUPATIONCLASS'])
                : undefined,
            designation: record['DESIGNATION']
                ? String(record['DESIGNATION'])
                : undefined,
            salary:
                record['SALARY'] !== undefined && record['SALARY'] !== ''
                    ? Number(record['SALARY'])
                    : undefined,
            sumAssured:
                record['SUMASSURED'] !== undefined &&
                record['SUMASSURED'] !== ''
                    ? Number(record['SUMASSURED'])
                    : undefined,
            nomineeName: record['NOMINEENAME']
                ? String(record['NOMINEENAME'])
                : undefined,
            nomineeRelationship: record['NOMINEEREL']
                ? String(record['NOMINEEREL'])
                : undefined,
            nomineeShare:
                record['NOMINEECONTRIBUTION'] !== undefined &&
                record['NOMINEECONTRIBUTION'] !== ''
                    ? Number(record['NOMINEECONTRIBUTION'])
                    : undefined,
        }
    })
}

/**
 * Build demo transformed data for MEMBER_ADDITION endorsement upload.
 * Converts demo members to TransformedMemberRecord[] with UPPERCASE keyword keys.
 * Used in demo mode to skip the upload/mapping steps and go directly to preview.
 */
export function buildDemoTransformedEndorsementData(): TransformedMemberRecord[] {
    const demoMembers = buildDemoEndorsementMembers('MEMBER_ADDITION').slice(
        0,
        10
    )

    return demoMembers.map((m): TransformedMemberRecord => {
        const record: TransformedMemberRecord = {
            EMPLOYEEID: m.employeeId,
            INSUREDNAME: m.name,
        }

        if (m.dob) record['INSUREDDOB'] = m.dob
        if (m.age !== undefined) record['AGE'] = m.age
        if (m.gender) record['GENDER'] = m.gender
        if (m.occupationClass) record['OCCUPATIONCLASS'] = m.occupationClass
        if (m.designation) record['DESIGNATION'] = m.designation
        if (m.salary !== undefined) record['SALARY'] = m.salary
        if (m.sumAssured !== undefined) record['SUMASSURED'] = m.sumAssured
        if (m.nomineeName) record['NOMINEENAME'] = m.nomineeName
        if (m.nomineeRelationship) record['NOMINEEREL'] = m.nomineeRelationship
        if (m.nomineeShare !== undefined)
            record['NOMINEECONTRIBUTION'] = m.nomineeShare

        return record
    })
}
