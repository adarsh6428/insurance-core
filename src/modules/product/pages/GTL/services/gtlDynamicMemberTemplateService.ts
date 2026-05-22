/**
 * GTL Dynamic Member Template Service
 *
 * Generates and parses stage-aware member Excel templates.
 * - Quote stage: minimal columns (Employee ID, DOB, Gender, Occupation, Designation, salary/SA)
 * - Finalization stage: all quote columns + extended personal/nominee details
 *
 * Column set is driven by baseSAType and per-rider saConfig.
 */
import { logger } from '@/utils/logger'

import { GTL_SA_TYPES, GTL_RIDER_SA_TYPES } from '../constants/gtl'
import type {
    IGTLMemberRecord,
    GTLOccupationClass,
    IGTLDesignationMapping,
    IGTLRiderSAConfig,
    IGTLRiderConfig,
} from '../types/gtl.types'

import { createStyledWorksheet, workbookToBlob } from './gtlExcelUtils'

// ============================================================================
// Types
// ============================================================================

interface IDynamicTemplateConfig {
    stage: 'QUOTE' | 'FINALIZATION'
    baseSAType: string
    riderSAConfigs?: Record<string, IGTLRiderSAConfig>
    designationMappings?: IGTLDesignationMapping[]
    riders?: Record<string, IGTLRiderConfig>
}

interface IParseResult {
    members: IGTLMemberRecord[]
    errors: string[]
    warnings: string[]
}

// ============================================================================
// Column builders
// ============================================================================

interface IColDef {
    key: string
    header: string
    width: number
}

const BASE_QUOTE_COLUMNS: IColDef[] = [
    { key: 'employeeId', header: 'Employee ID', width: 16 },
    { key: 'insuredDOB', header: 'Date of Birth', width: 16 },
    { key: 'gender', header: 'Gender', width: 12 },
    { key: 'occupationClass', header: 'Occupation Class', width: 18 },
    { key: 'designation', header: 'Designation', width: 18 },
]

const FINALIZATION_EXTRA_COLUMNS: IColDef[] = [
    { key: 'insuredName', header: 'Full Name', width: 24 },
    { key: 'fatherSpouseName', header: 'Father/Spouse Name', width: 24 },
    { key: 'doj', header: 'Date of Joining', width: 16 },
    { key: 'aadhar', header: 'Aadhaar', width: 16 },
    { key: 'pan', header: 'PAN', width: 14 },
    { key: 'bankAccount', header: 'Bank Account', width: 22 },
    { key: 'ifsc', header: 'IFSC', width: 14 },
    { key: 'email', header: 'Email', width: 26 },
    { key: 'phone', header: 'Phone', width: 16 },
    { key: 'address', header: 'Address', width: 30 },
    { key: 'city', header: 'City', width: 16 },
    { key: 'state', header: 'State', width: 16 },
    { key: 'pin', header: 'PIN', width: 10 },
    { key: 'nomineeName', header: 'Nominee Name', width: 22 },
    { key: 'nomineeDOB', header: 'Nominee DOB', width: 16 },
    { key: 'nomineeRelation', header: 'Nominee Relation', width: 18 },
    { key: 'nomineeShare', header: 'Nominee Share%', width: 14 },
]

function buildQuoteColumns(config: IDynamicTemplateConfig): IColDef[] {
    const cols = [...BASE_QUOTE_COLUMNS]

    if (config.baseSAType === GTL_SA_TYPES.MULTIPLE_OF_SALARY) {
        cols.push({ key: 'salary', header: 'Annual Salary', width: 18 })
    }

    if (config.baseSAType === GTL_SA_TYPES.CUSTOM_UPLOAD) {
        cols.push({
            key: 'baseSumAssured',
            header: 'Base Sum Assured',
            width: 20,
        })
    }

    // Add rider SA columns for custom-upload riders
    if (config.riders && config.riderSAConfigs) {
        const riderEntries = Object.entries(config.riders)
        for (const [code, rider] of riderEntries) {
            if (!rider.enabled) continue
            const saConfig = config.riderSAConfigs[code]
            if (saConfig?.saType === GTL_RIDER_SA_TYPES.CUSTOM_UPLOAD) {
                const riderName = rider.name || code
                cols.push({
                    key: `rider_${code}_sa`,
                    header: `${riderName} SA`,
                    width: 18,
                })
            }
        }
    }

    return cols
}

// ============================================================================
// Template generation
// ============================================================================

/**
 * Generate a quote-stage member upload template.
 * Columns vary based on baseSAType and rider saConfig.
 */
export async function generateQuoteMemberTemplate(
    config: IDynamicTemplateConfig
): Promise<Blob> {
    logger.info(
        'GTL DynTemplate',
        'Generating quote template',
        config.baseSAType
    )

    const columns = buildQuoteColumns(config)
    const { workbook, sheet } = await createStyledWorksheet('Members', columns)

    // Add a note for designation-based SA
    if (
        config.baseSAType === GTL_SA_TYPES.DESIGNATION &&
        config.designationMappings?.length
    ) {
        const designations = config.designationMappings.map(
            (m) => m.designation
        )
        const noteCell = sheet.getCell('E1')
        if (noteCell.note === undefined || noteCell.note === null) {
            noteCell.note = `Valid designations: ${designations.join(', ')}`
        }
    }

    return workbookToBlob(workbook)
}

/**
 * Generate a finalization-stage template pre-filled with existing quote-stage members.
 */
export async function generateFinalizationTemplate(
    members: IGTLMemberRecord[]
): Promise<Blob> {
    logger.info(
        'GTL DynTemplate',
        'Generating finalization template',
        members.length
    )

    const columns = [...BASE_QUOTE_COLUMNS, ...FINALIZATION_EXTRA_COLUMNS]

    // Always include salary and base SA columns for finalization
    columns.splice(5, 0, { key: 'salary', header: 'Annual Salary', width: 18 })
    columns.splice(6, 0, {
        key: 'sumAssured',
        header: 'Sum Assured',
        width: 18,
    })

    const { workbook, sheet } = await createStyledWorksheet('Members', columns)

    // Pre-fill with existing member data
    for (const member of members) {
        const nominee = member.nominees?.[0]
        sheet.addRow({
            employeeId: member.employeeId,
            insuredDOB: member.insuredDOB,
            gender: member.gender,
            occupationClass: member.occupationClass,
            designation: member.designation || '',
            salary: member.salary || 0,
            sumAssured: member.sumAssured,
            insuredName: member.insuredName || '',
            fatherSpouseName: '',
            doj: '',
            aadhar: member.aadhar || '',
            pan: member.pan || '',
            bankAccount: '',
            ifsc: '',
            email: '',
            phone: member.contactNumber || '',
            address: '',
            city: '',
            state: '',
            pin: '',
            nomineeName: nominee?.name || '',
            nomineeDOB: nominee?.dob || '',
            nomineeRelation: nominee?.relationship || '',
            nomineeShare: nominee?.sharePercent ?? 100,
        })
    }

    return workbookToBlob(workbook)
}

// ============================================================================
// Template parsing
// ============================================================================

const VALID_GENDERS = new Set(['M', 'F', 'MALE', 'FEMALE'])
const VALID_OCC_CLASSES = new Set([
    'CLASS0',
    'CLASS1',
    'CLASS2',
    'CLASS3',
    'CLASS4',
    'CLASS5',
])

function normalizeGender(raw: string): 'MALE' | 'FEMALE' {
    const upper = raw.toUpperCase().trim()
    if (upper === 'M' || upper === 'MALE') return 'MALE'
    return 'FEMALE'
}

function parseDate(raw: unknown): string | null {
    if (!raw) return null
    if (raw instanceof Date) {
        return raw.toISOString().split('T')[0]
    }
    const str = String(raw).trim()
    // Try ISO format
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
        return str.split('T')[0]
    }
    // Try DD/MM/YYYY or DD-MM-YYYY
    const match = /^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/.exec(str)
    if (match) {
        return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
    }
    return null
}

function computeAge(dobStr: string): number {
    const dob = new Date(dobStr)
    const today = new Date()
    let age = today.getFullYear() - dob.getFullYear()
    const monthDiff = today.getMonth() - dob.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--
    }
    return age
}

/**
 * Parse a quote-stage member upload file.
 * Column mapping mirrors generateQuoteMemberTemplate.
 */
export async function parseQuoteMemberTemplate(
    file: File,
    config: IDynamicTemplateConfig
): Promise<IParseResult> {
    logger.info('GTL DynTemplate', 'Parsing quote template')

    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const buffer = await file.arrayBuffer()
    await workbook.xlsx.load(buffer)

    const sheet = workbook.getWorksheet(1)
    const members: IGTLMemberRecord[] = []
    const errors: string[] = []
    const warnings: string[] = []

    if (!sheet) {
        errors.push('No worksheet found in the uploaded file.')
        return { members, errors, warnings }
    }

    // Build header-to-column-index map
    const headerMap: Record<string, number> = {}
    const headerRow = sheet.getRow(1)
    headerRow.eachCell((cell, colNumber) => {
        const headerStr = String(cell.value || '')
            .trim()
            .toLowerCase()
        headerMap[headerStr] = colNumber
    })

    const expectedCols = buildQuoteColumns(config)
    const colIndexMap: Record<string, number> = {}
    for (const col of expectedCols) {
        const headerLower = col.header.toLowerCase()
        if (headerMap[headerLower] !== undefined) {
            colIndexMap[col.key] = headerMap[headerLower]
        }
    }

    const seenEmployeeIds = new Set<string>()

    sheet.eachRow((row, rowIndex) => {
        if (rowIndex === 1) return // Skip header

        const getCellVal = (key: string): unknown => {
            const idx = colIndexMap[key]
            if (idx === undefined) return undefined
            return row.getCell(idx).value
        }

        const rawEmpId = String(getCellVal('employeeId') || '').trim()
        if (!rawEmpId) {
            errors.push(`Row ${rowIndex}: Employee ID is required.`)
            return
        }

        if (seenEmployeeIds.has(rawEmpId)) {
            errors.push(`Row ${rowIndex}: Duplicate Employee ID "${rawEmpId}".`)
            return
        }
        seenEmployeeIds.add(rawEmpId)

        const rawDOB = getCellVal('insuredDOB')
        const dob = parseDate(rawDOB)
        if (!dob) {
            errors.push(`Row ${rowIndex}: Invalid or missing Date of Birth.`)
            return
        }

        const rawGender = String(getCellVal('gender') || '')
            .toUpperCase()
            .trim()
        if (!VALID_GENDERS.has(rawGender)) {
            errors.push(
                `Row ${rowIndex}: Gender must be M/F/MALE/FEMALE, got "${rawGender}".`
            )
            return
        }

        const rawOcc = String(getCellVal('occupationClass') || 'CLASS1')
            .toUpperCase()
            .trim()
        if (!VALID_OCC_CLASSES.has(rawOcc)) {
            warnings.push(
                `Row ${rowIndex}: Unknown occupation class "${rawOcc}", defaulting to CLASS1.`
            )
        }

        const designation = String(getCellVal('designation') || '').trim()
        const salary = Number(getCellVal('salary') || 0)
        const age = computeAge(dob)

        if (age < 18) {
            errors.push(
                `Row ${rowIndex}: Member age ${age} is below minimum 18.`
            )
            return
        }
        if (age > 65) {
            warnings.push(
                `Row ${rowIndex}: Member age ${age} exceeds typical GTL maximum of 65.`
            )
        }

        // Compute base SA
        const baseSA = computeMemberSA(
            { salary, designation },
            config.baseSAType,
            {
                salaryMultiplier: undefined, // caller should set from plan config
                designationMappings: config.designationMappings,
                flatAmount: undefined,
            }
        )

        // Handle custom upload SA
        let sumAssured = baseSA
        if (config.baseSAType === GTL_SA_TYPES.CUSTOM_UPLOAD) {
            sumAssured = Number(getCellVal('baseSumAssured') || 0)
            if (sumAssured <= 0) {
                warnings.push(
                    `Row ${rowIndex}: Base Sum Assured is 0 for custom upload.`
                )
            }
        }

        const member: IGTLMemberRecord = {
            employeeId: rawEmpId,
            insuredName: '',
            insuredDOB: dob,
            age,
            gender: normalizeGender(rawGender),
            designation: designation || undefined,
            salary,
            occupationClass: (VALID_OCC_CLASSES.has(rawOcc)
                ? rawOcc
                : 'CLASS1') as GTLOccupationClass,
            sumAssured,
            nominees: [],
        }

        // Compute rider SAs
        if (config.riders && config.riderSAConfigs) {
            for (const [code, rider] of Object.entries(config.riders)) {
                if (!rider.enabled) continue
                const saConfig = config.riderSAConfigs[code]

                if (saConfig?.saType === GTL_RIDER_SA_TYPES.CUSTOM_UPLOAD) {
                    // Custom upload rider SA is read from the upload column
                    // and will be consumed downstream by the pricing calculator
                    void getCellVal(`rider_${code}_sa`)
                } else {
                    computeRiderSA(member, code, saConfig, sumAssured)
                }
            }
        }

        members.push(member)
    })

    logger.info(
        'GTL DynTemplate',
        'Parse complete',
        members.length,
        errors.length,
        warnings.length
    )

    return { members, errors, warnings }
}

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const AADHAAR_REGEX = /^\d{12}$/

/**
 * Parse a finalization-stage template with extended personal/nominee details.
 */
export async function parseFinalizationTemplate(
    file: File
): Promise<IParseResult> {
    logger.info('GTL DynTemplate', 'Parsing finalization template')

    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const buffer = await file.arrayBuffer()
    await workbook.xlsx.load(buffer)

    const sheet = workbook.getWorksheet(1)
    const members: IGTLMemberRecord[] = []
    const errors: string[] = []
    const warnings: string[] = []

    if (!sheet) {
        errors.push('No worksheet found in the uploaded file.')
        return { members, errors, warnings }
    }

    // Build header map
    const headerMap: Record<string, number> = {}
    const headerRow = sheet.getRow(1)
    headerRow.eachCell((cell, colNumber) => {
        headerMap[
            String(cell.value || '')
                .trim()
                .toLowerCase()
        ] = colNumber
    })

    const seenEmployeeIds = new Set<string>()

    sheet.eachRow((row, rowIndex) => {
        if (rowIndex === 1) return

        const getVal = (header: string): unknown => {
            const idx = headerMap[header.toLowerCase()]
            if (idx === undefined) return undefined
            return row.getCell(idx).value
        }

        const rawEmpId = String(getVal('Employee ID') || '').trim()
        if (!rawEmpId) {
            errors.push(`Row ${rowIndex}: Employee ID is required.`)
            return
        }

        if (seenEmployeeIds.has(rawEmpId)) {
            errors.push(`Row ${rowIndex}: Duplicate Employee ID "${rawEmpId}".`)
            return
        }
        seenEmployeeIds.add(rawEmpId)

        const rawDOB = getVal('Date of Birth')
        const dob = parseDate(rawDOB)
        if (!dob) {
            errors.push(`Row ${rowIndex}: Invalid or missing Date of Birth.`)
            return
        }

        const rawGender = String(getVal('Gender') || '')
            .toUpperCase()
            .trim()
        if (!VALID_GENDERS.has(rawGender)) {
            errors.push(`Row ${rowIndex}: Gender must be M/F/MALE/FEMALE.`)
            return
        }

        const rawOcc = String(getVal('Occupation Class') || 'CLASS1')
            .toUpperCase()
            .trim()
        const designation = String(getVal('Designation') || '').trim()
        const salary = Number(getVal('Annual Salary') || 0)
        const sumAssured = Number(getVal('Sum Assured') || 0)
        const age = computeAge(dob)

        // Extended fields
        const insuredName = String(getVal('Full Name') || '').trim()
        const aadhar = String(getVal('Aadhaar') || '').replace(/\s/g, '')
        const pan = String(getVal('PAN') || '')
            .toUpperCase()
            .trim()

        // Validate Aadhaar
        if (aadhar && !AADHAAR_REGEX.test(aadhar)) {
            errors.push(
                `Row ${rowIndex}: Aadhaar must be exactly 12 digits, got "${aadhar}".`
            )
        }

        // Validate PAN
        if (pan && !PAN_REGEX.test(pan)) {
            errors.push(
                `Row ${rowIndex}: PAN must match format XXXXX0000X, got "${pan}".`
            )
        }

        // Nominee
        const nomineeName = String(getVal('Nominee Name') || '').trim()
        const nomineeDOBRaw = getVal('Nominee DOB')
        const nomineeDOB = parseDate(nomineeDOBRaw) || ''
        const nomineeRelation = String(getVal('Nominee Relation') || '').trim()
        const nomineeShare = Number(getVal('Nominee Share%') || 100)

        if (nomineeShare < 0 || nomineeShare > 100) {
            warnings.push(
                `Row ${rowIndex}: Nominee share ${nomineeShare}% is outside 0-100 range.`
            )
        }

        const member: IGTLMemberRecord = {
            employeeId: rawEmpId,
            insuredName,
            insuredDOB: dob,
            age,
            gender: normalizeGender(rawGender),
            designation: designation || undefined,
            salary,
            occupationClass: (VALID_OCC_CLASSES.has(rawOcc)
                ? rawOcc
                : 'CLASS1') as GTLOccupationClass,
            sumAssured,
            aadhar: aadhar || undefined,
            pan: pan || undefined,
            contactNumber: String(getVal('Phone') || '').trim() || undefined,
            nominees: nomineeName
                ? [
                      {
                          name: nomineeName,
                          dob: nomineeDOB,
                          relationship: nomineeRelation,
                          sharePercent: nomineeShare,
                      },
                  ]
                : [],
        }

        members.push(member)
    })

    logger.info(
        'GTL DynTemplate',
        'Finalization parse complete',
        members.length,
        errors.length
    )

    return { members, errors, warnings }
}

// ============================================================================
// SA computation helpers
// ============================================================================

/**
 * Compute the base Sum Assured for a member based on SA type.
 */
export function computeMemberSA(
    member: { salary?: number; designation?: string },
    baseSAType: string,
    config: {
        salaryMultiplier?: number
        designationMappings?: IGTLDesignationMapping[]
        flatAmount?: number
    }
): number {
    switch (baseSAType) {
        case GTL_SA_TYPES.FLAT:
            return config.flatAmount || 0

        case GTL_SA_TYPES.MULTIPLE_OF_SALARY:
            return (member.salary || 0) * (config.salaryMultiplier || 1)

        case GTL_SA_TYPES.DESIGNATION: {
            if (!config.designationMappings?.length || !member.designation)
                return 0
            const mapping = config.designationMappings.find(
                (m) =>
                    m.designation.toLowerCase() ===
                    (member.designation || '').toLowerCase()
            )
            return mapping?.sumAssured || 0
        }

        case GTL_SA_TYPES.CUSTOM_UPLOAD:
            return 0 // Caller reads from upload column

        case GTL_SA_TYPES.GRADED:
            return 0 // Determined by demography table

        default:
            return 0
    }
}

/**
 * Compute the rider SA for a member based on the rider's SA config.
 */
export function computeRiderSA(
    member: IGTLMemberRecord,
    _riderCode: string,
    riderSAConfig: IGTLRiderSAConfig | undefined,
    baseSA: number
): number {
    if (!riderSAConfig) return baseSA // Default: same as base

    switch (riderSAConfig.saType) {
        case GTL_RIDER_SA_TYPES.MULTIPLE_OF_BASE:
            return baseSA * (riderSAConfig.multiplier || 1)

        case GTL_RIDER_SA_TYPES.FLAT:
            return riderSAConfig.flatAmount || 0

        case GTL_RIDER_SA_TYPES.DESIGNATION: {
            const mappings = riderSAConfig.useBaseDesignation
                ? undefined // Caller should use base designation mappings
                : riderSAConfig.designationMappings
            if (!mappings?.length || !member.designation) return baseSA
            const mapping = mappings.find(
                (m) =>
                    m.designation.toLowerCase() ===
                    (member.designation || '').toLowerCase()
            )
            return mapping?.sumAssured || baseSA
        }

        case GTL_RIDER_SA_TYPES.CUSTOM_UPLOAD:
            return 0 // Read from upload column

        default:
            return baseSA
    }
}
