/**
 * GTL Endorsement Upload Service
 * Excel template generation and file parsing for endorsement bulk uploads.
 * Supports MEMBER_ADDITION, MEMBER_DELETION, SALARY_REVISION, and other types.
 */
import { logger } from '@/utils/logger'

import type {
    GTLEndorsementType,
    IGTLMemberRecord,
    IGTLEndorsementUploadResult,
    IGTLEndorsementUploadMember,
} from '../types/gtl.types'

import { createStyledWorksheet, workbookToBlob } from './gtlExcelUtils'

// ============================================================================
// Column Definitions
// ============================================================================

interface IColumnDef {
    key: string
    header: string
    width: number
}

const ADDITION_COLUMNS: IColumnDef[] = [
    { key: 'employeeId', header: 'Employee ID', width: 16 },
    { key: 'name', header: 'Name', width: 24 },
    { key: 'dob', header: 'Date of Birth (YYYY-MM-DD)', width: 22 },
    { key: 'gender', header: 'Gender (MALE/FEMALE)', width: 20 },
    {
        key: 'occupationClass',
        header: 'Occupation Class (CLASS1-CLASS4)',
        width: 28,
    },
    { key: 'designation', header: 'Designation', width: 20 },
    { key: 'salary', header: 'Annual Salary', width: 18 },
    { key: 'sumAssured', header: 'Sum Assured', width: 18 },
    { key: 'nomineeName', header: 'Nominee Name', width: 22 },
    { key: 'nomineeRelationship', header: 'Nominee Relation', width: 20 },
    { key: 'nomineeShare', header: 'Nominee Share %', width: 16 },
]

const DELETION_COLUMNS: IColumnDef[] = [
    { key: 'employeeId', header: 'Employee ID', width: 16 },
    { key: 'name', header: 'Name', width: 24 },
    { key: 'dateOfExit', header: 'Date of Exit (YYYY-MM-DD)', width: 24 },
    { key: 'reason', header: 'Reason', width: 30 },
]

const SALARY_REVISION_COLUMNS: IColumnDef[] = [
    { key: 'employeeId', header: 'Employee ID', width: 16 },
    { key: 'name', header: 'Name', width: 24 },
    { key: 'sumAssured', header: 'Current SA', width: 18 },
    { key: 'newSumAssured', header: 'New SA', width: 18 },
    { key: 'riderSAs', header: 'New Rider SAs (JSON)', width: 24 },
    { key: 'effectiveDate', header: 'Effective Date (YYYY-MM-DD)', width: 26 },
    { key: 'reason', header: 'Reason', width: 28 },
]

function getColumnsForType(type: GTLEndorsementType): IColumnDef[] {
    switch (type) {
        case 'MEMBER_ADDITION':
            return ADDITION_COLUMNS
        case 'MEMBER_DELETION':
            return DELETION_COLUMNS
        case 'SALARY_REVISION':
            return SALARY_REVISION_COLUMNS
        default:
            // NOMINATION_CHANGE, SCHEME_CHANGE, OCCUPATION_RECLASS — use ADDITION as base
            return ADDITION_COLUMNS
    }
}

// ============================================================================
// Template Generation
// ============================================================================

/**
 * Generate a type-specific endorsement Excel template.
 * For MEMBER_DELETION and SALARY_REVISION, pre-fills existing member data when available.
 */
export async function generateEndorsementTemplate(
    type: GTLEndorsementType,
    existingMembers?: IGTLMemberRecord[]
): Promise<Blob> {
    const columns = getColumnsForType(type)
    const { workbook, sheet } = await createStyledWorksheet(
        'Endorsement Template',
        columns
    )

    // Pre-fill rows for deletion / salary revision if existing members provided
    if (existingMembers && existingMembers.length > 0) {
        if (type === 'MEMBER_DELETION') {
            for (const m of existingMembers) {
                sheet.addRow({
                    employeeId: m.employeeId,
                    name: m.insuredName,
                    dateOfExit: '',
                    reason: '',
                })
            }
        } else if (type === 'SALARY_REVISION') {
            for (const m of existingMembers) {
                sheet.addRow({
                    employeeId: m.employeeId,
                    name: m.insuredName,
                    sumAssured: m.sumAssured,
                    newSumAssured: '',
                    riderSAs: '',
                    effectiveDate: '',
                    reason: '',
                })
            }
        }
    }

    return workbookToBlob(workbook)
}

// ============================================================================
// Excel Parsing
// ============================================================================

/**
 * Parse an endorsement Excel file into validated member records.
 * Returns valid members, invalid rows (with per-row errors), total count, and duplicate IDs.
 */
export async function parseEndorsementExcel(
    file: File,
    type: GTLEndorsementType
): Promise<IGTLEndorsementUploadResult> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const buffer = await file.arrayBuffer()
    await workbook.xlsx.load(buffer)

    const sheet = workbook.getWorksheet(1)
    if (!sheet) {
        return {
            validMembers: [],
            invalidRows: [],
            totalRows: 0,
            duplicateEmployeeIds: [],
        }
    }

    const validMembers: IGTLEndorsementUploadMember[] = []
    const invalidRows: IGTLEndorsementUploadResult['invalidRows'] = []
    let totalRows = 0
    const employeeIdCounts: Record<string, number> = {}

    sheet.eachRow((row, rowIndex) => {
        if (rowIndex === 1) return // Skip header row
        totalRows++

        const rawData: Record<string, unknown> = {}
        const columns = getColumnsForType(type)
        columns.forEach((col, colIdx) => {
            rawData[col.key] = row.getCell(colIdx + 1).value
        })

        const errors: string[] = []
        const member = parseMemberRow(rawData, type, rowIndex, errors)

        // Track employee ID for duplicate detection
        if (member.employeeId) {
            employeeIdCounts[member.employeeId] =
                (employeeIdCounts[member.employeeId] || 0) + 1
        }

        if (errors.length > 0) {
            invalidRows.push({ rowIndex, errors, data: rawData })
        } else {
            validMembers.push(member)
        }
    })

    // Identify duplicate employee IDs
    const duplicateEmployeeIds = Object.entries(employeeIdCounts)
        .filter(([, count]) => count > 1)
        .map(([id]) => id)

    // Mark duplicate rows as invalid
    if (duplicateEmployeeIds.length > 0) {
        const stillValid: IGTLEndorsementUploadMember[] = []
        for (const member of validMembers) {
            if (duplicateEmployeeIds.includes(member.employeeId)) {
                invalidRows.push({
                    rowIndex: -1,
                    errors: [`Duplicate Employee ID: ${member.employeeId}`],
                    data: { employeeId: member.employeeId, name: member.name },
                })
            } else {
                stillValid.push(member)
            }
        }
        return {
            validMembers: stillValid,
            invalidRows,
            totalRows,
            duplicateEmployeeIds,
        }
    }

    return { validMembers, invalidRows, totalRows, duplicateEmployeeIds }
}

// ============================================================================
// Row Parser
// ============================================================================

function parseMemberRow(
    raw: Record<string, unknown>,
    type: GTLEndorsementType,
    rowIndex: number,
    errors: string[]
): IGTLEndorsementUploadMember {
    const str = (key: string): string => {
        const v = raw[key]
        if (v === null || v === undefined) return ''
        return String(v).trim()
    }
    const num = (key: string): number | undefined => {
        const v = raw[key]
        if (v === null || v === undefined || v === '') return undefined
        const n = Number(v)
        return isNaN(n) ? undefined : n
    }

    const employeeId = str('employeeId')
    const name = str('name')

    // Common required validations
    if (!employeeId) {
        errors.push(`Row ${rowIndex}: Employee ID is required`)
    }

    if (type === 'MEMBER_ADDITION') {
        return parseAdditionRow(
            raw,
            employeeId,
            name,
            rowIndex,
            errors,
            str,
            num
        )
    }
    if (type === 'MEMBER_DELETION') {
        return parseDeletionRow(raw, employeeId, name, rowIndex, errors, str)
    }
    if (type === 'SALARY_REVISION') {
        return parseSalaryRevisionRow(
            raw,
            employeeId,
            name,
            rowIndex,
            errors,
            str,
            num
        )
    }

    // Default for other types — use addition parsing
    return parseAdditionRow(raw, employeeId, name, rowIndex, errors, str, num)
}

function parseAdditionRow(
    _raw: Record<string, unknown>,
    employeeId: string,
    name: string,
    rowIndex: number,
    errors: string[],
    str: (key: string) => string,
    num: (key: string) => number | undefined
): IGTLEndorsementUploadMember {
    if (!name) {
        errors.push(`Row ${rowIndex}: Name is required for member additions`)
    }

    const dob = str('dob')
    const gender = str('gender').toUpperCase()
    const occupationClass = str('occupationClass').toUpperCase()
    const designation = str('designation')
    const salary = num('salary')
    const sumAssured = num('sumAssured')
    const nomineeName = str('nomineeName')
    const nomineeRelationship = str('nomineeRelationship')
    const nomineeShare = num('nomineeShare')

    // Age calculation from DOB
    let age: number | undefined
    if (dob) {
        const birthDate = new Date(dob)
        if (!isNaN(birthDate.getTime())) {
            const today = new Date()
            age = today.getFullYear() - birthDate.getFullYear()
            const monthDiff = today.getMonth() - birthDate.getMonth()
            if (
                monthDiff < 0 ||
                (monthDiff === 0 && today.getDate() < birthDate.getDate())
            ) {
                age--
            }
        }
    }

    // Validate age range (18-65)
    if (age !== undefined) {
        if (age < 18) {
            errors.push(
                `Row ${rowIndex}: Age ${age} is below minimum entry age of 18`
            )
        }
        if (age > 65) {
            errors.push(
                `Row ${rowIndex}: Age ${age} exceeds maximum entry age of 65`
            )
        }
    }

    // Validate nominee share totals 100 for additions
    if (nomineeShare !== undefined && nomineeShare !== 100) {
        errors.push(
            `Row ${rowIndex}: Nominee share must be 100% (found ${nomineeShare}%)`
        )
    }

    // Validate gender value
    if (gender && !['MALE', 'FEMALE', 'THIRD_GENDER'].includes(gender)) {
        errors.push(`Row ${rowIndex}: Invalid gender value "${gender}"`)
    }

    // Validate occupation class
    if (
        occupationClass &&
        !['CLASS1', 'CLASS2', 'CLASS3', 'CLASS4'].includes(occupationClass)
    ) {
        errors.push(
            `Row ${rowIndex}: Invalid occupation class "${occupationClass}"`
        )
    }

    return {
        employeeId,
        name,
        dob: dob || undefined,
        age,
        gender: gender || undefined,
        occupationClass: occupationClass || undefined,
        designation: designation || undefined,
        salary,
        sumAssured,
        nomineeName: nomineeName || undefined,
        nomineeRelationship: nomineeRelationship || undefined,
        nomineeShare,
    }
}

function parseDeletionRow(
    _raw: Record<string, unknown>,
    employeeId: string,
    name: string,
    rowIndex: number,
    errors: string[],
    str: (key: string) => string
): IGTLEndorsementUploadMember {
    if (!name) {
        errors.push(`Row ${rowIndex}: Name is required`)
    }

    const dateOfExit = str('dateOfExit')
    const reason = str('reason')

    if (!dateOfExit) {
        errors.push(
            `Row ${rowIndex}: Date of Exit is required for member deletions`
        )
    }

    return {
        employeeId,
        name,
        dateOfExit: dateOfExit || undefined,
        reason: reason || undefined,
    }
}

function parseSalaryRevisionRow(
    _raw: Record<string, unknown>,
    employeeId: string,
    name: string,
    rowIndex: number,
    errors: string[],
    str: (key: string) => string,
    num: (key: string) => number | undefined
): IGTLEndorsementUploadMember {
    if (!name) {
        errors.push(`Row ${rowIndex}: Name is required`)
    }

    const sumAssured = num('sumAssured')
    const newSumAssured = num('newSumAssured')
    const effectiveDate = str('effectiveDate')
    const reason = str('reason')
    const riderSAsStr = str('riderSAs')

    if (newSumAssured === undefined || newSumAssured <= 0) {
        errors.push(`Row ${rowIndex}: New SA is required for salary revision`)
    }

    if (!effectiveDate) {
        errors.push(
            `Row ${rowIndex}: Effective Date is required for salary revision`
        )
    }

    // Parse rider SAs if provided as JSON
    let riderSAs: Record<string, number> | undefined
    if (riderSAsStr) {
        try {
            const parsed: unknown = JSON.parse(riderSAsStr)
            if (
                parsed &&
                typeof parsed === 'object' &&
                !Array.isArray(parsed)
            ) {
                riderSAs = parsed as Record<string, number>
            }
        } catch {
            errors.push(`Row ${rowIndex}: Invalid Rider SAs JSON format`)
        }
    }

    return {
        employeeId,
        name,
        sumAssured,
        newSumAssured,
        riderSAs,
        effectiveDate: effectiveDate || undefined,
        reason: reason || undefined,
    }
}

// ============================================================================
// Additional Validation
// ============================================================================

/**
 * Enrich upload results with plan-level validation (age limits, FCL warnings).
 * Returns a new result object with additional error/warning annotations.
 */
export function validateEndorsementUpload(
    result: IGTLEndorsementUploadResult,
    planData?: { maxEntryAge?: number; freeCoverLimit?: number }
): IGTLEndorsementUploadResult {
    if (!planData) return result

    const maxAge = planData.maxEntryAge ?? 65
    const fcl = planData.freeCoverLimit ?? 0

    const enrichedValid: IGTLEndorsementUploadMember[] = []
    const enrichedInvalid = [...result.invalidRows]

    for (const member of result.validMembers) {
        const memberErrors: string[] = []

        // Age vs plan max entry age
        if (member.age !== undefined && member.age > maxAge) {
            memberErrors.push(
                `Age ${member.age} exceeds plan maximum entry age of ${maxAge}`
            )
        }

        // SA vs Free Cover Limit (warning-level, still valid but flagged)
        if (
            fcl > 0 &&
            member.sumAssured !== undefined &&
            member.sumAssured > fcl
        ) {
            memberErrors.push(
                `Sum Assured ${member.sumAssured} exceeds Free Cover Limit ${fcl} - medical evidence required`
            )
        }

        // New SA vs FCL for salary revision
        if (
            fcl > 0 &&
            member.newSumAssured !== undefined &&
            member.newSumAssured > fcl
        ) {
            memberErrors.push(
                `New Sum Assured ${member.newSumAssured} exceeds Free Cover Limit ${fcl} - medical evidence required`
            )
        }

        if (memberErrors.length > 0) {
            // FCL warnings keep the member valid, age limit errors move to invalid
            const hasHardError = member.age !== undefined && member.age > maxAge
            if (hasHardError) {
                enrichedInvalid.push({
                    rowIndex: -1,
                    errors: memberErrors,
                    data: { employeeId: member.employeeId, name: member.name },
                })
            } else {
                // FCL is a warning — member stays valid
                enrichedValid.push(member)
                logger.info(
                    'EndorsementUpload',
                    `FCL warning for ${member.employeeId}: ${memberErrors.join('; ')}`
                )
            }
        } else {
            enrichedValid.push(member)
        }
    }

    return {
        validMembers: enrichedValid,
        invalidRows: enrichedInvalid,
        totalRows: result.totalRows,
        duplicateEmployeeIds: result.duplicateEmployeeIds,
    }
}
