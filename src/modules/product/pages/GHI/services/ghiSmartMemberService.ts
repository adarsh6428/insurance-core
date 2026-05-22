/**
 * GHI Smart Member Service
 *
 * Pure functions for smart member data upload:
 * - Extract MEMBERDATA keywords from ProductConfig
 * - Parse any-format Excel into raw data
 * - Fuzzy-match columns and values
 * - Transform data to backend format
 * - Validate transformed data
 * - Generate demography from member data
 * - Generate dynamic Excel template from keywords
 */

import { workbookToBlob } from './ghiExcelUtils'
import { validateKeywordValue } from '@/pages/NewBusiness/Shared/utils/validation'
import { GHI_AGE_BANDS } from '../constants/ghi'
import type {
    ProductConfig,
    ProductKeywordValue,
} from '@/services/productConfig/types'
import type { IDemographyRow } from '../types/ghi.types'
import type {
    IMemberDataKeyword,
    IKeywordOption,
    IColumnMapping,
    IValueMapping,
    IFuzzyMatchResult,
    IRawExcelData,
    IMemberMappingConfig,
    TransformedMemberRecord,
    ITransformValidationError,
    ITransformResult,
} from '../types/ghiMemberUpload.types'

// ============================================================================
// 1. Extract MEMBERDATA keywords from ProductConfig
// ============================================================================

/**
 * Extract and enrich MEMBERDATA keywords from product config.
 * For List-type keywords, attaches available options.
 */
export function getMemberDataKeywords(
    config: ProductConfig
): IMemberDataKeyword[] {
    const memberKeywords = config.keywords
        .filter((kw) => kw.parentkeyword === 'MEMBERDATA')
        .sort((a, b) => a.keysequence - b.keysequence)

    return memberKeywords.map((kw) => {
        const isListType =
            kw.keywordtype === 'List' || kw.keywordtype === 'Dropdown'
        const options: IKeywordOption[] = []

        if (isListType) {
            const kwValues: ProductKeywordValue[] =
                config.keywordValues[kw.keyword] || []
            for (const opt of kwValues) {
                options.push({
                    value: opt.keywordvalue,
                    display: opt.keyworddisplay || opt.keywordvalue,
                })
            }
        }

        const grouped = getGroupedOptions(options)

        return {
            keyword: kw.keyword,
            caption: kw.keywordcaption,
            type: kw.keywordtype,
            isMandatory: kw.ismandatory,
            sequence: kw.keysequence,
            options,
            groupedOptions: grouped ?? undefined,
            raw: kw,
        }
    })
}

/**
 * Detect and collapse numbered keyword option variants into base groups.
 * E.g., DEPENDENTCHILD1-6 → DEPENDENTCHILD, SIBLING1-2 → SIBLING.
 * Non-numbered options (SELF, SPOUSE_PARTNER) pass through unchanged.
 *
 * Returns null if options are not groupable (no numbered patterns detected).
 */
export function getGroupedOptions(
    options: IKeywordOption[]
): IKeywordOption[] | null {
    const baseCount = new Map<string, number>()
    for (const opt of options) {
        const match = opt.value.match(/^(.+?)(\d+)$/)
        if (match) {
            const base = match[1]
            baseCount.set(base, (baseCount.get(base) || 0) + 1)
        }
    }

    // Only groupable if at least one base has 2+ numbered variants
    const hasGroupable = [...baseCount.values()].some((c) => c >= 2)
    if (!hasGroupable) return null

    const seen = new Set<string>()
    const grouped: IKeywordOption[] = []

    for (const opt of options) {
        const match = opt.value.match(/^(.+?)(\d+)$/)
        if (match && (baseCount.get(match[1]) || 0) >= 2) {
            // Numbered variant → collapse to base
            const base = match[1]
            if (!seen.has(base)) {
                seen.add(base)
                grouped.push({
                    value: base,
                    display: opt.display.replace(/\s*\d+$/, ''),
                })
            }
        } else {
            // Non-numbered (SELF, SPOUSE_PARTNER) or single-variant → keep as-is
            if (!seen.has(opt.value)) {
                seen.add(opt.value)
                grouped.push(opt)
            }
        }
    }

    return grouped
}

/**
 * Auto-number base relationship values to numbered variants per employee group.
 *
 * REQUIRES EMPLOYEEID column. If not present, returns data unchanged
 * (base values like DEPENDENTCHILD will fail validation).
 *
 * Within each employee group, assigns sequential numbers to base values:
 * DEPENDENTCHILD → DEPENDENTCHILD1, DEPENDENTCHILD2, etc.
 *
 * Non-numbered values (SELF, SPOUSE_PARTNER) pass through unchanged.
 * Overflow (e.g., 7 children but max 6) keeps base value → validation catches it.
 */
export function autoNumberRelationships(
    data: TransformedMemberRecord[],
    relationshipKeyword: string,
    originalOptions: IKeywordOption[]
): { data: TransformedMemberRecord[]; errors: ITransformValidationError[] } {
    if (data.length === 0) return { data, errors: [] }

    // Build base → max number map from original options
    const baseToMax = new Map<string, number>()
    const validValues = new Set(originalOptions.map((o) => o.value))

    for (const opt of originalOptions) {
        const match = opt.value.match(/^(.+?)(\d+)$/)
        if (match) {
            const [, base, numStr] = match
            baseToMax.set(
                base,
                Math.max(baseToMax.get(base) || 0, parseInt(numStr))
            )
        }
    }

    // Nothing to number if no numbered variants exist
    if (baseToMax.size === 0) return { data, errors: [] }

    // EMPLOYEEID required for grouping — produce hard errors per base type if missing
    const hasEmployeeId = data.some(
        (r) => r['EMPLOYEEID'] && String(r['EMPLOYEEID']).trim()
    )
    if (!hasEmployeeId) {
        const seen = new Set<string>()
        const dedupedErrors: ITransformValidationError[] = []
        for (let i = 0; i < data.length; i++) {
            const rel = String(data[i][relationshipKeyword] || '')
            if (baseToMax.has(rel) && !seen.has(rel)) {
                seen.add(rel)
                dedupedErrors.push({
                    rowIndex: -1,
                    keyword: 'EMPLOYEEID',
                    message: `Employee ID column must be mapped to auto-assign numbered variants for ${rel} (e.g., ${rel}1, ${rel}2 per employee)`,
                    severity: 'hard',
                })
            }
        }
        return { data, errors: dedupedErrors }
    }

    // Group by EMPLOYEEID
    const empGroups = new Map<string, number[]>()
    for (let i = 0; i < data.length; i++) {
        const empId = String(
            data[i]['EMPLOYEEID'] || `__UNGROUPED_${i}__`
        ).trim()
        if (!empGroups.has(empId)) empGroups.set(empId, [])
        empGroups.get(empId)!.push(i)
    }

    // Auto-number within each group (two-phase to avoid collisions with pre-numbered values)
    const result = data.map((r) => ({ ...r }))

    for (const [, group] of empGroups) {
        // Phase 1: Collect already-used numbered values in this employee group
        const usedNumbers: Record<string, Set<number>> = {}
        for (const rowIdx of group) {
            const rel = String(result[rowIdx][relationshipKeyword] || '')
            const match = rel.match(/^(.+?)(\d+)$/)
            if (match && validValues.has(rel)) {
                const base = match[1]
                if (!usedNumbers[base]) usedNumbers[base] = new Set()
                usedNumbers[base].add(parseInt(match[2]))
            }
        }

        // Phase 2: Auto-number base values, skipping already-used numbers
        const counters: Record<string, number> = {}
        for (const rowIdx of group) {
            const rel = String(result[rowIdx][relationshipKeyword] || '')

            // Skip already-valid values (SELF, SPOUSE_PARTNER, or already-numbered)
            if (validValues.has(rel)) continue

            // Check if this is a base value that needs numbering
            if (baseToMax.has(rel)) {
                const used = usedNumbers[rel] || new Set()
                const max = baseToMax.get(rel)!
                let nextNum = (counters[rel] || 0) + 1

                // Skip numbers already in use by pre-numbered rows
                while (used.has(nextNum) && nextNum <= max) {
                    nextNum++
                }
                counters[rel] = nextNum

                const numbered = `${rel}${nextNum}`
                if (validValues.has(numbered)) {
                    result[rowIdx][relationshipKeyword] = numbered
                }
                // If exceeded max → keep base value → validation error
            }
        }
    }

    // Detect overflow: rows still holding base values that aren't valid options
    const errors: ITransformValidationError[] = []
    for (let i = 0; i < result.length; i++) {
        const rel = String(result[i][relationshipKeyword] || '')
        if (baseToMax.has(rel) && !validValues.has(rel)) {
            const max = baseToMax.get(rel)!
            const empId = String(result[i]['EMPLOYEEID'] || '').trim()
            const baseDisplay =
                originalOptions
                    .find((o) => o.value.startsWith(rel))
                    ?.display?.replace(/\s*\d+$/, '') || rel
            errors.push({
                rowIndex: i,
                keyword: relationshipKeyword,
                message: `Row ${i + 1}: Employee ${empId} exceeds maximum ${max} ${baseDisplay} entries allowed`,
                severity: 'hard',
            })
        }
    }

    return { data: result, errors }
}

// ============================================================================
// 2. Parse any Excel file into raw headers + rows
// ============================================================================

/**
 * Parse any Excel file into raw data (headers + rows).
 * No transformation, no normalization — just raw strings.
 */
export async function parseMemberExcelRaw(file: File): Promise<IRawExcelData> {
    const ExcelJS = await import('exceljs')

    const data = await file.arrayBuffer()
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(data)

    const sheet = workbook.worksheets[0]
    if (!sheet) {
        throw new Error('No worksheet found in uploaded file')
    }

    // Read header row
    const headerRow = sheet.getRow(1)
    const headers: string[] = []
    const colMap: Record<number, string> = {}

    headerRow.eachCell((cell, colNumber) => {
        const value = String(cell.value || '').trim()
        if (value) {
            headers.push(value)
            colMap[colNumber] = value
        }
    })

    if (headers.length === 0) {
        throw new Error('No column headers found in the first row')
    }

    // Read data rows
    const rows: Array<Record<string, string>> = []

    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return // Skip header

        const record: Record<string, string> = {}
        let hasData = false

        for (const [colNum, headerName] of Object.entries(colMap)) {
            const cell = row.getCell(Number(colNum))
            let value = ''

            if (cell.value !== null && cell.value !== undefined) {
                // Handle ExcelJS date objects
                if (cell.value instanceof Date) {
                    const d = cell.value
                    const dd = String(d.getDate()).padStart(2, '0')
                    const mm = String(d.getMonth() + 1).padStart(2, '0')
                    const yyyy = d.getFullYear()
                    value = `${dd}/${mm}/${yyyy}`
                } else if (
                    typeof cell.value === 'object' &&
                    'result' in cell.value
                ) {
                    // Formula cell — use the result
                    value = String(
                        (cell.value as { result: unknown }).result ?? ''
                    )
                } else {
                    value = String(cell.value)
                }
            }

            record[headerName] = value.trim()
            if (value.trim()) hasData = true
        }

        if (hasData) {
            rows.push(record)
        }
    })

    return {
        headers,
        rows,
        fileName: file.name,
        rowCount: rows.length,
    }
}

// ============================================================================
// 3. Generate dynamic Excel template from keywords
// ============================================================================

/**
 * Generate a download-ready Excel template from MEMBERDATA keywords.
 * Columns are driven by ProductConfig, not hardcoded.
 *
 * Includes:
 * - Color-coded headers (blue = mandatory, gray = optional)
 * - Cell notes with type, required status, allowed values, format hints
 * - Type-specific data validation (list, integer, decimal, date format)
 * - Sample placeholder row (row 2) showing expected format
 * - "Field Reference" sheet with all column rules
 */
export async function generateDynamicMemberTemplate(
    keywords: IMemberDataKeyword[]
): Promise<Blob> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()

    const MANDATORY_FILL = 'FFD6E4F0' // Blue for required
    const OPTIONAL_FILL = 'FFE0E0E0' // Light gray for optional
    const SAMPLE_FONT_COLOR = 'FF999999' // Gray for sample row
    const REF_HEADER_FILL = 'FF4472C4' // Bold blue for reference header

    // ==== Members Sheet ====
    const sheet = workbook.addWorksheet('Members')

    sheet.columns = keywords.map((kw) => ({
        header: kw.caption + (kw.isMandatory ? ' *' : ''),
        key: kw.keyword,
        width: Math.max(kw.caption.length + 4, 15),
    }))

    // Style header row with color-coding and cell notes
    const headerRow = sheet.getRow(1)
    headerRow.font = { bold: true }

    for (let colIdx = 0; colIdx < keywords.length; colIdx++) {
        const kw = keywords[colIdx]
        const cell = headerRow.getCell(colIdx + 1)

        // Color-coded fill: blue for mandatory, gray for optional
        cell.fill = {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: kw.isMandatory ? MANDATORY_FILL : OPTIONAL_FILL },
        }

        // Build cell note with field info
        const noteLines: string[] = []
        noteLines.push(`Type: ${kw.type || 'String'}`)
        noteLines.push(`Required: ${kw.isMandatory ? 'Yes' : 'No'}`)

        if (kw.options.length > 0) {
            noteLines.push(
                `Allowed values: ${kw.options.map((o) => o.value).join(', ')}`
            )
        }
        if (kw.type === 'Date') {
            noteLines.push('Format: DD/MM/YYYY')
        }
        if (kw.raw.keyminvalue != null || kw.raw.keymaxvalue != null) {
            noteLines.push(
                `Range: ${kw.raw.keyminvalue ?? 0} – ${kw.raw.keymaxvalue ?? 999999}`
            )
        }
        if (kw.raw.maxlength) {
            noteLines.push(`Max length: ${kw.raw.maxlength} chars`)
        }

        cell.note = noteLines.join('\n')
    }

    // Freeze header row
    sheet.views = [{ state: 'frozen' as const, ySplit: 1 }]

    // Sample placeholder row (row 2) — light italic gray
    const sampleRow = sheet.getRow(2)
    for (let colIdx = 0; colIdx < keywords.length; colIdx++) {
        const kw = keywords[colIdx]
        const cell = sampleRow.getCell(colIdx + 1)

        let sample: string
        if (kw.options.length > 0) {
            sample = kw.options[0]?.value || ''
        } else if (kw.type === 'Date') {
            sample = 'DD/MM/YYYY'
        } else if (kw.type === 'Integer') {
            sample = 'e.g. 30'
        } else if (kw.type === 'Decimal') {
            sample = 'e.g. 500000'
        } else {
            sample = 'e.g. John Doe'
        }

        cell.value = sample
        cell.font = { italic: true, color: { argb: SAMPLE_FONT_COLOR } }
    }

    // Data validation (rows 2–1001)
    for (let colIdx = 0; colIdx < keywords.length; colIdx++) {
        const kw = keywords[colIdx]
        const colLetter = getExcelColumnLetter(colIdx + 1)

        if (kw.options.length > 0) {
            // List validation — dropdown with error message
            const formulae = kw.options.map((o) => o.value)
            if (formulae.length <= 255) {
                for (let row = 2; row <= 1001; row++) {
                    sheet.getCell(`${colLetter}${row}`).dataValidation = {
                        type: 'list',
                        formulae: [`"${formulae.join(',')}"`],
                        showErrorMessage: true,
                        errorTitle: 'Invalid Value',
                        error: `Please select a valid ${kw.caption} value`,
                    }
                }
            }
        } else if (kw.type === 'Date') {
            // Date — set number format and input prompt
            for (let row = 2; row <= 1001; row++) {
                sheet.getCell(`${colLetter}${row}`).numFmt = 'dd/mm/yyyy'
            }
        } else if (kw.type === 'Integer') {
            // Whole number validation with range
            const min = kw.raw.keyminvalue ?? 0
            const max = kw.raw.keymaxvalue ?? 999999
            for (let row = 2; row <= 1001; row++) {
                sheet.getCell(`${colLetter}${row}`).dataValidation = {
                    type: 'whole',
                    operator: 'between',
                    formulae: [min, max],
                    showErrorMessage: true,
                    errorTitle: 'Invalid Number',
                    error: `${kw.caption} must be a whole number between ${min} and ${max}`,
                    showInputMessage: true,
                    promptTitle: kw.caption,
                    prompt: `Enter a whole number (${min}–${max})`,
                }
            }
        } else if (kw.type === 'Decimal') {
            // Decimal validation with range
            const min = kw.raw.keyminvalue ?? 0
            const max = kw.raw.keymaxvalue ?? 999999
            for (let row = 2; row <= 1001; row++) {
                sheet.getCell(`${colLetter}${row}`).dataValidation = {
                    type: 'decimal',
                    operator: 'between',
                    formulae: [min, max],
                    showErrorMessage: true,
                    errorTitle: 'Invalid Number',
                    error: `${kw.caption} must be a number between ${min} and ${max}`,
                    showInputMessage: true,
                    promptTitle: kw.caption,
                    prompt: `Enter a number (${min}–${max})`,
                }
            }
        }
    }

    // ==== Field Reference Sheet ====
    const refSheet = workbook.addWorksheet('Field Reference')

    refSheet.columns = [
        { header: '#', key: 'num', width: 5 },
        { header: 'Column Name', key: 'name', width: 25 },
        { header: 'Type', key: 'type', width: 12 },
        { header: 'Required', key: 'required', width: 10 },
        { header: 'Allowed Values', key: 'allowedValues', width: 40 },
        { header: 'Format / Notes', key: 'notes', width: 35 },
    ]

    // Style reference header — bold white text on blue fill
    const refHeaderRow = refSheet.getRow(1)
    refHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    refHeaderRow.eachCell((cell) => {
        cell.fill = {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: REF_HEADER_FILL },
        }
    })

    // Populate reference rows
    for (let i = 0; i < keywords.length; i++) {
        const kw = keywords[i]
        const notes: string[] = []

        if (kw.type === 'Date') notes.push('DD/MM/YYYY')
        if (kw.options.length > 0) notes.push('Select from dropdown')
        if (kw.raw.maxlength) notes.push(`Max ${kw.raw.maxlength} chars`)
        if (kw.raw.keyminvalue != null || kw.raw.keymaxvalue != null) {
            notes.push(
                `Range: ${kw.raw.keyminvalue ?? 0} – ${kw.raw.keymaxvalue ?? 999999}`
            )
        }

        refSheet.addRow({
            num: i + 1,
            name: kw.caption,
            type: kw.type || 'String',
            required: kw.isMandatory ? 'Yes' : 'No',
            allowedValues:
                kw.options.length > 0
                    ? kw.options.map((o) => o.value).join(', ')
                    : '—',
            notes: notes.length > 0 ? notes.join('; ') : '—',
        })
    }

    return workbookToBlob(workbook)
}

/** Convert column number (1-based) to Excel letter (A, B, ..., Z, AA, AB...) */
function getExcelColumnLetter(colNum: number): string {
    let result = ''
    let num = colNum
    while (num > 0) {
        const mod = (num - 1) % 26
        result = String.fromCharCode(65 + mod) + result
        num = Math.floor((num - 1) / 26)
    }
    return result
}

// ============================================================================
// 4. Fuzzy match columns
// ============================================================================

/** Synonym dictionary for common corporate column naming conventions */
const COLUMN_SYNONYMS: Record<string, string[]> = {
    EMPLOYEEID: [
        'emp no',
        'emp id',
        'employee number',
        'emp code',
        'staff id',
        'employee code',
        'empid',
        'empno',
        'empcode',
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
    ],
    INSUREDGENDER: ['gender', 'sex', 'm/f', 'male/female', 'insured gender'],
    MEMBERDATARELATIONSHIP: [
        'relation',
        'relationship',
        'rel',
        'member type',
        'membertype',
        'insured relationship',
    ],
    MEMBERSI: [
        'sum insured',
        'si',
        'si amount',
        'sum assured',
        'cover amount',
        'suminsured',
        'sumassured',
    ],
    TITLE: ['title', 'salutation', 'mr/mrs', 'prefix'],
    AADHAR: [
        'aadhar',
        'aadhaar',
        'aadhar number',
        'aadhaar number',
        'uid',
        'aadhar no',
    ],
    INSUREDCONTACTNUM: [
        'contact',
        'phone',
        'mobile',
        'contact number',
        'phone number',
        'mobile number',
        'contact no',
    ],
    INSUREDEMAIL: ['email', 'email address', 'email id', 'emailid', 'e-mail'],
    DATEOFJOINING: ['joining date', 'date of joining', 'doj', 'join date'],
    RISK_START_DATE: [
        'risk start',
        'risk start date',
        'start date',
        'inception date',
        'riskstartdate',
    ],
    RISK_END_DATE: [
        'risk end',
        'risk end date',
        'end date',
        'expiry date',
        'riskenddate',
    ],
    SERIALNO: [
        'serial',
        'serial no',
        'serial number',
        'sl no',
        'sr no',
        'sno',
        's.no',
        'sl.no',
    ],
    NOMINEEREL: [
        'nominee relation',
        'nominee relationship',
        'nom relation',
        'nom rel',
    ],
    NOMINEENAME: ['nominee name', 'nominee', 'nom name'],
    NOMINEEDOB: ['nominee dob', 'nominee date of birth', 'nom dob'],
    DATE_MARRIAGE: ['marriage date', 'date of marriage', 'wedding date', 'dom'],
    DESIGNATION: [
        'designation',
        'grade',
        'designation/grade',
        'dept',
        'department',
    ],
    ABHAID: ['abha', 'abha id', 'abhaid', 'ayushman id'],
    FAMILYID: ['family id', 'familyid', 'family no', 'family group'],
    MEMBERID: ['member id', 'memberid', 'member no'],
    ADDRESS: ['address', 'residential address', 'addr'],
    CITY: ['city', 'town'],
    STATE: ['state', 'province'],
    PINCODE: ['pincode', 'pin code', 'zip', 'zip code', 'postal code'],
}

/** Common abbreviation patterns */
const ABBREVIATION_MAP: Record<string, string> = {
    dob: 'INSUREDDOB',
    si: 'MEMBERSI',
    doj: 'DATEOFJOINING',
    dom: 'DATE_MARRIAGE',
    rel: 'MEMBERDATARELATIONSHIP',
}

/**
 * Normalize a string for comparison: lowercase, strip special chars, collapse whitespace.
 */
function normalize(s: string): string {
    return s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
}

/**
 * Tokenize a string into words for Jaccard similarity.
 */
function tokenize(s: string): Set<string> {
    return new Set(normalize(s).split(' ').filter(Boolean))
}

/**
 * Compute Jaccard similarity between two token sets.
 */
function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
    if (a.size === 0 && b.size === 0) return 0
    let intersection = 0
    for (const token of a) {
        if (b.has(token)) intersection++
    }
    const union = a.size + b.size - intersection
    return union === 0 ? 0 : intersection / union
}

/**
 * Score a single source header against a single keyword.
 * Returns the best score across all strategies.
 */
function scoreColumnMatch(
    sourceHeader: string,
    keyword: IMemberDataKeyword
): IFuzzyMatchResult | null {
    const normalizedSource = normalize(sourceHeader)
    const normalizedKeyword = normalize(keyword.keyword)
    const normalizedCaption = normalize(keyword.caption)

    let bestScore = 0
    let bestType: IFuzzyMatchResult['matchType'] = 'exact'

    // Strategy 1: Exact normalized match against keyword name
    if (
        normalizedSource.replace(/\s/g, '') ===
        normalizedKeyword.replace(/\s/g, '')
    ) {
        return {
            targetKeyword: keyword.keyword,
            score: 1.0,
            matchType: 'exact',
        }
    }

    // Strategy 2: Caption match
    if (normalizedSource === normalizedCaption) {
        return {
            targetKeyword: keyword.keyword,
            score: 0.95,
            matchType: 'caption',
        }
    }

    // Strategy 3: Synonym match
    const synonyms = COLUMN_SYNONYMS[keyword.keyword]
    if (synonyms) {
        for (const syn of synonyms) {
            if (normalize(syn) === normalizedSource) {
                return {
                    targetKeyword: keyword.keyword,
                    score: 0.9,
                    matchType: 'synonym',
                }
            }
        }
    }

    // Strategy 4: Abbreviation match
    const abbrevKeyword = ABBREVIATION_MAP[normalizedSource.replace(/\s/g, '')]
    if (abbrevKeyword === keyword.keyword) {
        if (bestScore < 0.75) {
            bestScore = 0.75
            bestType = 'abbreviation'
        }
    }

    // Strategy 5: Token overlap (Jaccard)
    const sourceTokens = tokenize(sourceHeader)
    const captionTokens = tokenize(keyword.caption)
    const jaccard = jaccardSimilarity(sourceTokens, captionTokens)
    const jaccardScore = 0.5 + jaccard * 0.35 // Scale to 0.5–0.85

    if (jaccard > 0.3 && jaccardScore > bestScore) {
        bestScore = jaccardScore
        bestType = 'token'
    }

    // Strategy 6: Keyword token overlap
    const keywordTokens = tokenize(keyword.keyword)
    const keywordJaccard = jaccardSimilarity(sourceTokens, keywordTokens)
    const keywordJaccardScore = 0.5 + keywordJaccard * 0.35

    if (keywordJaccard > 0.3 && keywordJaccardScore > bestScore) {
        bestScore = keywordJaccardScore
        bestType = 'token'
    }

    if (bestScore >= 0.5) {
        return {
            targetKeyword: keyword.keyword,
            score: bestScore,
            matchType: bestType,
        }
    }

    return null
}

/**
 * Auto-detect column mappings via fuzzy matching.
 *
 * Uses a greedy assignment: score all (source, target) pairs, sort by score desc,
 * assign 1:1 ensuring no keyword or column is mapped twice.
 * If a saved mapping is provided, it takes priority for previously-mapped columns.
 */
export function fuzzyMatchColumns(
    headers: string[],
    keywords: IMemberDataKeyword[],
    savedMapping?: IMemberMappingConfig | null
): IColumnMapping[] {
    // Build saved mapping lookup
    const savedMap = new Map<string, string>()
    if (savedMapping) {
        for (const cm of savedMapping.columnMappings) {
            savedMap.set(normalize(cm.sourceColumn), cm.targetKeyword)
        }
    }

    // Score all source × target combinations
    const candidates: Array<{
        sourceIndex: number
        sourceColumn: string
        keyword: string
        score: number
        matchType: IFuzzyMatchResult['matchType']
        isSaved: boolean
    }> = []

    for (let i = 0; i < headers.length; i++) {
        const header = headers[i]
        const normalizedHeader = normalize(header)

        // Check saved mapping first
        const savedKeyword = savedMap.get(normalizedHeader)
        if (savedKeyword && keywords.some((k) => k.keyword === savedKeyword)) {
            candidates.push({
                sourceIndex: i,
                sourceColumn: header,
                keyword: savedKeyword,
                score: 1.0,
                matchType: 'exact',
                isSaved: true,
            })
        }

        // Fuzzy match against all keywords
        for (const kw of keywords) {
            const match = scoreColumnMatch(header, kw)
            if (match) {
                candidates.push({
                    sourceIndex: i,
                    sourceColumn: header,
                    keyword: match.targetKeyword,
                    score: match.score,
                    matchType: match.matchType,
                    isSaved: false,
                })
            }
        }
    }

    // Greedy assignment: sort by score desc, assign 1:1
    candidates.sort((a, b) => {
        // Saved mappings take absolute priority
        if (a.isSaved && !b.isSaved) return -1
        if (!a.isSaved && b.isSaved) return 1
        return b.score - a.score
    })

    const assignedColumns = new Set<number>()
    const assignedKeywords = new Set<string>()
    const mappings: IColumnMapping[] = []

    for (const candidate of candidates) {
        if (assignedColumns.has(candidate.sourceIndex)) continue
        if (assignedKeywords.has(candidate.keyword)) continue

        assignedColumns.add(candidate.sourceIndex)
        assignedKeywords.add(candidate.keyword)

        mappings.push({
            sourceColumn: candidate.sourceColumn,
            sourceIndex: candidate.sourceIndex,
            targetKeyword: candidate.keyword,
            confidence: candidate.score,
            isAutoDetected: !candidate.isSaved,
        })
    }

    // Add unmapped columns
    for (let i = 0; i < headers.length; i++) {
        if (!assignedColumns.has(i)) {
            mappings.push({
                sourceColumn: headers[i],
                sourceIndex: i,
                targetKeyword: '',
                confidence: 0,
                isAutoDetected: true,
            })
        }
    }

    // Sort by source index for stable display
    mappings.sort((a, b) => a.sourceIndex - b.sourceIndex)

    return mappings
}

// ============================================================================
// 5. Fuzzy match values (for List-type fields)
// ============================================================================

/** Synonym dictionary for common value variations */
const VALUE_SYNONYMS: Record<string, Record<string, string>> = {
    INSUREDGENDER: {
        m: 'MALE',
        f: 'FEMALE',
        male: 'MALE',
        female: 'FEMALE',
        other: 'THIRD_GENDER',
        o: 'THIRD_GENDER',
        third: 'THIRD_GENDER',
        transgender: 'THIRD_GENDER',
    },
    MEMBERDATARELATIONSHIP: {
        // Self / Employee
        self: 'SELF',
        employee: 'SELF',
        emp: 'SELF',
        proposer: 'SELF',
        primary: 'SELF',
        insured: 'SELF',
        member: 'SELF',
        // Spouse
        spouse: 'SPOUSE_PARTNER',
        wife: 'SPOUSE_PARTNER',
        husband: 'SPOUSE_PARTNER',
        partner: 'SPOUSE_PARTNER',
        // Children
        child: 'DEPENDENTCHILD',
        son: 'DEPENDENTCHILD',
        daughter: 'DEPENDENTCHILD',
        kid: 'DEPENDENTCHILD',
        'dependent child': 'DEPENDENTCHILD',
        // Parents
        parent: 'DEPENDENTPARENT',
        father: 'DEPENDENTPARENT',
        mother: 'DEPENDENTPARENT',
        dad: 'DEPENDENTPARENT',
        mom: 'DEPENDENTPARENT',
        'dependent parent': 'DEPENDENTPARENT',
        // Parents-in-law
        'father in law': 'DEPENDENTPARENT_IN_LAW',
        fatherinlaw: 'DEPENDENTPARENT_IN_LAW',
        'mother in law': 'DEPENDENTPARENT_IN_LAW',
        motherinlaw: 'DEPENDENTPARENT_IN_LAW',
        'parent in law': 'DEPENDENTPARENT_IN_LAW',
        parentinlaw: 'DEPENDENTPARENT_IN_LAW',
        fil: 'DEPENDENTPARENT_IN_LAW',
        mil: 'DEPENDENTPARENT_IN_LAW',
        'in law': 'DEPENDENTPARENT_IN_LAW',
        inlaw: 'DEPENDENTPARENT_IN_LAW',
        // Siblings
        sibling: 'SIBLING',
        brother: 'SIBLING',
        sister: 'SIBLING',
        bro: 'SIBLING',
        sis: 'SIBLING',
        // Other dependents
        other: 'OTHERDEPENDENTMEMBER',
        'other dependent': 'OTHERDEPENDENTMEMBER',
        'other dependent member': 'OTHERDEPENDENTMEMBER',
    },
    TITLE: {
        mr: 'MR',
        'mr.': 'MR',
        mrs: 'MRS',
        'mrs.': 'MRS',
        ms: 'MS',
        'ms.': 'MS',
        miss: 'MS',
        dr: 'DR',
        'dr.': 'DR',
    },
    NOMINEEREL: {
        spouse: 'SPOUSE',
        wife: 'SPOUSE',
        husband: 'SPOUSE',
        son: 'SON',
        daughter: 'DAUGHTER',
        father: 'FATHER',
        mother: 'MOTHER',
        brother: 'BROTHER',
        sister: 'SISTER',
        parent: 'FATHER',
    },
}

/**
 * Auto-detect value mappings for a List-type keyword.
 *
 * For each unique source value found in the data, tries to match it
 * to one of the keyword's allowed option values.
 */
export function fuzzyMatchValues(
    uniqueValues: string[],
    keywordOptions: IKeywordOption[],
    keyword: string,
    groupedOptions?: IKeywordOption[]
): IValueMapping {
    const mappings: Record<string, string> = {}
    const unmappedValues: string[] = []

    // Use grouped options for matching (Strategies 1-4) when available
    const matchOptions = groupedOptions || keywordOptions

    // Build reverse lookup from MATCH options (grouped or original)
    const valueSet = new Set(matchOptions.map((o) => o.value))
    const displayToValue = new Map<string, string>()
    for (const opt of matchOptions) {
        displayToValue.set(normalize(opt.display), opt.value)
        displayToValue.set(normalize(opt.value), opt.value)
    }

    // Also build lookup from ORIGINAL options — for pre-numbered pass-through
    const originalValueSet = groupedOptions
        ? new Set(keywordOptions.map((o) => o.value))
        : null
    const originalDisplayToValue = groupedOptions
        ? new Map(
              keywordOptions.map(
                  (o) => [normalize(o.display), o.value] as const
              )
          )
        : null

    // Get synonym map for this keyword
    const synonyms = VALUE_SYNONYMS[keyword] || {}

    for (const raw of uniqueValues) {
        if (!raw || !raw.trim()) continue

        const normalizedRaw = normalize(raw)
        let matched = false

        // Strategy 0: Pre-numbered pass-through
        // If raw value already matches an ORIGINAL numbered option (exact or display match),
        // map directly. E.g., "DEPENDENTCHILD1" → DEPENDENTCHILD1
        if (originalValueSet) {
            const upper = raw.trim().toUpperCase()
            if (originalValueSet.has(upper)) {
                mappings[raw] = upper
                matched = true
            }
            if (!matched && originalDisplayToValue) {
                const displayMatch = originalDisplayToValue.get(normalizedRaw)
                if (displayMatch) {
                    mappings[raw] = displayMatch
                    matched = true
                }
            }
        }

        // Strategy 1: Exact keywordvalue match (against match options)
        if (!matched && valueSet.has(raw.trim().toUpperCase())) {
            mappings[raw] = raw.trim().toUpperCase()
            matched = true
        }

        // Strategy 2: Exact keyworddisplay match (against match options)
        if (!matched) {
            const displayMatch = displayToValue.get(normalizedRaw)
            if (displayMatch) {
                mappings[raw] = displayMatch
                matched = true
            }
        }

        // Strategy 3: Synonym dictionary
        if (!matched) {
            const synonymMatch = synonyms[normalizedRaw]
            if (synonymMatch && valueSet.has(synonymMatch)) {
                mappings[raw] = synonymMatch
                matched = true
            }
        }

        // Strategy 4: Normalized contains (min length 3 to avoid greedy false positives)
        if (!matched && normalizedRaw.length >= 3) {
            for (const opt of matchOptions) {
                const normalizedOpt = normalize(opt.value)
                const normalizedDisplay = normalize(opt.display)
                if (
                    (normalizedOpt.length >= 3 &&
                        (normalizedRaw.includes(normalizedOpt) ||
                            normalizedOpt.includes(normalizedRaw))) ||
                    (normalizedDisplay.length >= 3 &&
                        (normalizedRaw.includes(normalizedDisplay) ||
                            normalizedDisplay.includes(normalizedRaw)))
                ) {
                    mappings[raw] = opt.value
                    matched = true
                    break
                }
            }
        }

        if (!matched) {
            unmappedValues.push(raw)
        }
    }

    return { keyword, mappings, unmappedValues }
}

/**
 * Auto-detect value mappings for all List-type mapped keywords.
 * Scans unique values from raw data for each mapped List field.
 */
export function autoDetectValueMappings(
    rawData: IRawExcelData,
    columnMappings: IColumnMapping[],
    keywords: IMemberDataKeyword[],
    savedMapping?: IMemberMappingConfig | null
): IValueMapping[] {
    const keywordMap = new Map(keywords.map((k) => [k.keyword, k]))
    const valueMappings: IValueMapping[] = []

    // Build saved value mapping lookup
    const savedValueMap = new Map<string, Record<string, string>>()
    if (savedMapping) {
        for (const vm of savedMapping.valueMappings) {
            savedValueMap.set(vm.keyword, vm.mappings)
        }
    }

    for (const cm of columnMappings) {
        if (!cm.targetKeyword) continue

        const kw = keywordMap.get(cm.targetKeyword)
        if (!kw || kw.options.length === 0) continue

        // Collect unique values from this column
        const uniqueValues = [
            ...new Set(
                rawData.rows
                    .map((row) => row[cm.sourceColumn]?.trim())
                    .filter(Boolean)
            ),
        ]

        if (uniqueValues.length === 0) continue

        // Use grouped options for fuzzy matching when available
        const matchOpts = kw.groupedOptions || kw.options

        // Start with fuzzy-matched values (pass grouped options for base-group matching)
        const mapping = fuzzyMatchValues(
            uniqueValues,
            kw.options,
            kw.keyword,
            kw.groupedOptions
        )

        // Overlay saved mappings — check against BOTH grouped AND original options
        // (backward compat: old saved mappings may target numbered values like DEPENDENTCHILD1)
        const allValidOptionValues = new Set([
            ...matchOpts.map((o) => o.value),
            ...kw.options.map((o) => o.value),
        ])
        const saved = savedValueMap.get(kw.keyword)
        if (saved) {
            for (const [sourceVal, targetVal] of Object.entries(saved)) {
                if (
                    uniqueValues.includes(sourceVal) &&
                    allValidOptionValues.has(targetVal)
                ) {
                    mapping.mappings[sourceVal] = targetVal
                    mapping.unmappedValues = mapping.unmappedValues.filter(
                        (v) => v !== sourceVal
                    )
                }
            }
        }

        valueMappings.push(mapping)
    }

    return valueMappings
}

// ============================================================================
// 6. Transform member data
// ============================================================================

/** Result from enhanced date parsing */
export interface IDateParseResult {
    value: string
    isValid: boolean
    isAmbiguous: boolean
    message?: string
}

/** Days in each month (non-leap year) */
const DAYS_IN_MONTH = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function maxDaysInMonth(month: number, year: number): number {
    if (month === 2 && isLeapYear(year)) return 29
    return DAYS_IN_MONTH[month] || 31
}

/**
 * Validate a calendar date (day/month/year).
 * Returns null if valid, or an error message string.
 */
function validateCalendarDate(
    day: number,
    month: number,
    year: number
): string | null {
    if (month < 1 || month > 12) {
        return `month value ${month} is out of range (1-12). Expected DD/MM/YYYY format.`
    }
    const maxDay = maxDaysInMonth(month, year)
    if (day < 1 || day > maxDay) {
        return `day ${day} is invalid for month ${month}/${year} (max ${maxDay} days)`
    }
    return null
}

/**
 * Enhanced date parser with validation, ambiguity detection, and clear error messages.
 * Handles: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, Excel serial dates, timestamps.
 * Assumes DD/MM/YYYY (Indian convention) for ambiguous dates.
 */
export function parseDateToISOEnhanced(value: string): IDateParseResult {
    if (!value || !value.trim())
        return { value: '', isValid: true, isAmbiguous: false }

    let trimmed = value.trim()

    // Treat N/A, NA, n/a etc. as empty
    if (/^n\/?a$/i.test(trimmed))
        return { value: '', isValid: true, isAmbiguous: false }

    // Reject all-zeros
    if (/^0+[/\-.]0+[/\-.]0+$/.test(trimmed)) {
        return {
            value: trimmed,
            isValid: false,
            isAmbiguous: false,
            message: 'Invalid date: all zeros',
        }
    }

    // Handle timestamps — strip time component and use date portion only
    const timestampMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})\s+\d{1,2}:\d{2}/)
    if (timestampMatch) {
        trimmed = timestampMatch[1]
    }

    // Check if it's an Excel serial date number
    const num = Number(trimmed)
    if (!isNaN(num) && num > 1000 && num < 100000) {
        const excelEpoch = new Date(1899, 11, 30)
        const date = new Date(excelEpoch.getTime() + num * 86400000)
        if (!isNaN(date.getTime())) {
            const isoStr = formatDateISO(date)
            const isExcelDefault = isoStr === '1900-01-01'
            return {
                value: isoStr,
                isValid: true,
                isAmbiguous: false,
                message: isExcelDefault
                    ? 'Date appears to be Excel default (01/01/1900)'
                    : undefined,
            }
        }
    }

    // Reject two-digit year (e.g., "25/03/90")
    const twoDigitYear = trimmed.match(
        /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2})$/
    )
    if (twoDigitYear) {
        return {
            value: trimmed,
            isValid: false,
            isAmbiguous: false,
            message:
                'Two-digit year not supported. Use 4-digit year (DD/MM/YYYY).',
        }
    }

    // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
    const ddmmyyyy = trimmed.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/)
    if (ddmmyyyy) {
        const part1 = parseInt(ddmmyyyy[1], 10)
        const part2 = parseInt(ddmmyyyy[2], 10)
        const year = parseInt(ddmmyyyy[3], 10)

        // Parse as DD/MM/YYYY (Indian convention)
        const day = part1
        const month = part2

        const calError = validateCalendarDate(day, month, year)
        if (calError) {
            // If DD/MM fails, check if MM/DD would work (to give a better error message)
            const reverseError = validateCalendarDate(part2, part1, year)
            if (!reverseError && part1 >= 1 && part1 <= 12) {
                return {
                    value: trimmed,
                    isValid: false,
                    isAmbiguous: false,
                    message: `"${trimmed}": ${calError}. Did you mean MM/DD/YYYY? Use DD/MM/YYYY format.`,
                }
            }
            return {
                value: trimmed,
                isValid: false,
                isAmbiguous: false,
                message: `"${trimmed}": ${calError}`,
            }
        }

        // Detect ambiguity: both parts <= 12 means DD/MM and MM/DD are both possible
        const isAmbiguous = part1 <= 12 && part2 <= 12 && part1 !== part2

        return {
            value: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
            isValid: true,
            isAmbiguous,
            message: isAmbiguous
                ? `Ambiguous date "${trimmed}": parsed as DD/MM/YYYY (Indian convention)`
                : undefined,
        }
    }

    // YYYY-MM-DD (already ISO)
    const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (iso) {
        const year = parseInt(iso[1], 10)
        const month = parseInt(iso[2], 10)
        const day = parseInt(iso[3], 10)
        const calError = validateCalendarDate(day, month, year)
        if (calError) {
            return {
                value: trimmed,
                isValid: false,
                isAmbiguous: false,
                message: `"${trimmed}": ${calError}`,
            }
        }
        return { value: trimmed, isValid: true, isAmbiguous: false }
    }

    return {
        value: trimmed,
        isValid: false,
        isAmbiguous: false,
        message: `"${trimmed}" could not be recognized as a date. Expected formats: DD/MM/YYYY, YYYY-MM-DD, or Excel date number.`,
    }
}

/**
 * Parse a date string to YYYY-MM-DD format (simple wrapper for backward compat).
 * Uses enhanced parser internally but returns just the string value.
 */
function parseDateToISO(value: string): string {
    const result = parseDateToISOEnhanced(value)
    return result.value
}

function formatDateISO(date: Date): string {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

/**
 * Calculate age from a date string (YYYY-MM-DD or DD/MM/YYYY).
 */
function calculateAge(dobStr: string): number {
    if (!dobStr) return 0
    const isoDate = parseDateToISO(dobStr)
    const parts = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!parts) return 0

    const dob = new Date(
        parseInt(parts[1]),
        parseInt(parts[2]) - 1,
        parseInt(parts[3])
    )
    if (isNaN(dob.getTime())) return 0

    const today = new Date()
    let age = today.getFullYear() - dob.getFullYear()
    const monthDiff = today.getMonth() - dob.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--
    }
    return Math.max(0, age)
}

/** Known date-type keywords */
const DATE_KEYWORDS = new Set([
    'INSUREDDOB',
    'DATEOFJOINING',
    'RISK_START_DATE',
    'RISK_END_DATE',
    'NOMINEEDOB',
    'DATE_MARRIAGE',
])

/** Known numeric-type keywords */
const NUMERIC_KEYWORDS = new Set(['MEMBERSI', 'SERIALNO'])

/** Max number of unmapped columns to preserve as _EXTRA_ fields */
const MAX_EXTRA_COLUMNS = 20

/**
 * Sanitize a column header for use as an _EXTRA_ key.
 * Replaces non-alphanumeric chars with underscore, caps at 50 chars.
 */
function sanitizeExtraHeader(header: string, index: number): string {
    if (!header || !header.trim()) return `Column_${index}`
    return (
        header
            .replace(/[^a-zA-Z0-9_\s]/g, '_')
            .replace(/\s+/g, '_')
            .replace(/_+/g, '_')
            .replace(/^_|_$/g, '')
            .slice(0, 50) || `Column_${index}`
    )
}

/**
 * Transform raw Excel data using column + value mappings.
 * Outputs records with UPPERCASE keyword keys, suitable for the backend API.
 * Unmapped columns are preserved as _EXTRA_<headerName> fields (up to 20).
 */
export function transformMemberData(
    rawData: IRawExcelData,
    columnMappings: IColumnMapping[],
    valueMappings: IValueMapping[],
    keywords: IMemberDataKeyword[]
): ITransformResult {
    const keywordMap = new Map(keywords.map((k) => [k.keyword, k]))
    const valueMappingMap = new Map(valueMappings.map((vm) => [vm.keyword, vm]))

    // Build column → keyword lookup (only mapped columns)
    const colToKeyword = new Map<string, string>()
    for (const cm of columnMappings) {
        if (cm.targetKeyword) {
            colToKeyword.set(cm.sourceColumn, cm.targetKeyword)
        }
    }

    // Build unmapped columns → _EXTRA_ key lookup (cap at MAX_EXTRA_COLUMNS)
    const unmappedCols: Array<{ sourceColumn: string; extraKey: string }> = []
    const usedExtraKeys = new Set<string>()
    for (const cm of columnMappings) {
        if (!cm.targetKeyword && unmappedCols.length < MAX_EXTRA_COLUMNS) {
            let key = `_EXTRA_${sanitizeExtraHeader(cm.sourceColumn, cm.sourceIndex)}`
            // Deduplicate
            if (usedExtraKeys.has(key)) {
                let suffix = 2
                while (usedExtraKeys.has(`${key}_${suffix}`)) suffix++
                key = `${key}_${suffix}`
            }
            usedExtraKeys.add(key)
            unmappedCols.push({ sourceColumn: cm.sourceColumn, extraKey: key })
        }
    }

    const data: TransformedMemberRecord[] = []
    const errors: ITransformValidationError[] = []
    const hasSerialNo = [...colToKeyword.values()].includes('SERIALNO')

    for (let rowIdx = 0; rowIdx < rawData.rows.length; rowIdx++) {
        const rawRow = rawData.rows[rowIdx]
        const record: TransformedMemberRecord = {}

        for (const [sourceCol, targetKeyword] of colToKeyword) {
            const rawValue = rawRow[sourceCol] ?? ''
            const kw = keywordMap.get(targetKeyword)

            if (!kw) {
                record[targetKeyword] = rawValue
                continue
            }

            // Apply value mapping for List-type fields
            const vm = valueMappingMap.get(targetKeyword)
            if (vm && rawValue && vm.mappings[rawValue] !== undefined) {
                const mappedValue = vm.mappings[rawValue]
                // __SKIP__ sentinel means user chose to skip this value → empty string
                record[targetKeyword] =
                    mappedValue === '__SKIP__' ? '' : mappedValue
                continue
            }

            // Parse dates with enhanced validation
            if (DATE_KEYWORDS.has(targetKeyword) || kw.type === 'Date') {
                const dateResult = parseDateToISOEnhanced(rawValue)
                record[targetKeyword] = dateResult.value

                if (!dateResult.isValid && rawValue.trim()) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: `Row ${rowIdx + 1}: ${dateResult.message || `Invalid date "${rawValue}" for ${kw.caption}`}`,
                        severity: 'hard',
                    })
                } else if (dateResult.isAmbiguous) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: `Row ${rowIdx + 1}: ${dateResult.message}`,
                        severity: 'warning',
                    })
                } else if (dateResult.message) {
                    // Non-blocking info message (e.g., Excel default date)
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: `Row ${rowIdx + 1}: ${dateResult.message}`,
                        severity: 'warning',
                    })
                }

                // DOB-specific: reject future dates
                if (
                    targetKeyword === 'INSUREDDOB' &&
                    dateResult.isValid &&
                    dateResult.value
                ) {
                    const today = new Date()
                    const todayISO = formatDateISO(today)
                    if (dateResult.value > todayISO) {
                        errors.push({
                            rowIndex: rowIdx,
                            keyword: targetKeyword,
                            message: `Row ${rowIdx + 1}: Date of birth cannot be in the future (${dateResult.value})`,
                            severity: 'hard',
                        })
                    } else {
                        // Check unusually old age
                        const age = calculateAge(dateResult.value)
                        if (age > 120) {
                            errors.push({
                                rowIndex: rowIdx,
                                keyword: targetKeyword,
                                message: `Row ${rowIdx + 1}: Calculated age (${age}) seems unusually high`,
                                severity: 'warning',
                            })
                        }
                    }
                }
                continue
            }

            // Parse numbers (strip currency symbols and commas)
            if (
                NUMERIC_KEYWORDS.has(targetKeyword) ||
                kw.type === 'Integer' ||
                kw.type === 'Decimal'
            ) {
                const num = parseFloat(
                    rawValue.replace(/[₹,Rs.INR\s]/gi, '').replace(/,/g, '')
                )
                if (!isNaN(num)) {
                    record[targetKeyword] =
                        kw.type === 'Integer' ? Math.round(num) : num
                } else if (rawValue.trim()) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: `Row ${rowIdx + 1}: "${rawValue}" is not a valid number for ${kw.caption}`,
                        severity: 'warning',
                    })
                    record[targetKeyword] = rawValue
                } else {
                    record[targetKeyword] = ''
                }
                continue
            }

            // Default: string value
            record[targetKeyword] = rawValue
        }

        // Store unmapped columns as _EXTRA_ fields (truncate values at 500 chars)
        for (const { sourceColumn, extraKey } of unmappedCols) {
            const rawValue = rawRow[sourceColumn] ?? ''
            if (rawValue) {
                record[extraKey] =
                    rawValue.length > 500 ? rawValue.slice(0, 500) : rawValue
            }
        }

        // Auto-compute SERIALNO if not mapped
        if (!hasSerialNo) {
            record['SERIALNO'] = rowIdx + 1
        }

        // Auto-compute age from INSUREDDOB
        if (record['INSUREDDOB'] && typeof record['INSUREDDOB'] === 'string') {
            const age = calculateAge(record['INSUREDDOB'] as string)
            if (age > 0 && !record['AGE']) {
                record['AGE'] = age
            }
        }

        data.push(record)
    }

    return { data, errors }
}

// ============================================================================
// 7. Validate transformed member data
// ============================================================================

/**
 * Client-side validation of transformed member records.
 * Checks mandatory fields, date formats, numeric ranges, and List-type option validity.
 */
export function validateTransformedMembers(
    data: TransformedMemberRecord[],
    keywords: IMemberDataKeyword[]
): ITransformValidationError[] {
    const errors: ITransformValidationError[] = []
    const listKeywords = new Map(
        keywords
            .filter((k) => k.options.length > 0)
            .map((k) => [k.keyword, new Set(k.options.map((o) => o.value))])
    )

    for (let rowIdx = 0; rowIdx < data.length; rowIdx++) {
        const record = data[rowIdx]

        // Keyword constraint validation (mandatory + regex + length + range + special patterns)
        for (const kw of keywords) {
            const val = record[kw.keyword]
            const result = validateKeywordValue(kw.raw, val)
            if (!result.isValid) {
                errors.push({
                    rowIndex: rowIdx,
                    keyword: kw.keyword,
                    message: `Row ${rowIdx + 1}: ${result.message}`,
                    severity: 'hard',
                })
            }
        }

        // Check List-type values are valid
        for (const [keyword, validSet] of listKeywords) {
            const val = record[keyword]
            if (val && typeof val === 'string' && !validSet.has(val)) {
                errors.push({
                    rowIndex: rowIdx,
                    keyword,
                    message: `Row ${rowIdx + 1}: "${val}" is not a valid option for ${keywords.find((k) => k.keyword === keyword)?.caption || keyword}`,
                    severity: 'hard',
                })
            }
        }

        // Check date fields are valid ISO format
        for (const dateKw of DATE_KEYWORDS) {
            const val = record[dateKw]
            if (val && typeof val === 'string' && val.trim()) {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: dateKw,
                        message: `Row ${rowIdx + 1}: "${val}" is not a valid date format (expected YYYY-MM-DD)`,
                        severity: 'hard',
                    })
                }
            }
        }
    }

    return errors
}

// ============================================================================
// 8. Generate demography from member data
// ============================================================================

/**
 * Generate demography rows (age-band × SI grid) from transformed member data.
 * Groups members by age band and sum insured, counts members per bucket.
 */
export function generateDemographyFromMembers(
    members: TransformedMemberRecord[],
    ageBands?: ReadonlyArray<{ fromAge: number; toAge: number }>
): IDemographyRow[] {
    const bands = ageBands || GHI_AGE_BANDS

    // Group by (ageBand, SI) → count
    const buckets = new Map<
        string,
        { fromAge: number; toAge: number; sumInsured: number; count: number }
    >()

    for (const member of members) {
        const dob = member['INSUREDDOB'] as string
        const si =
            typeof member['MEMBERSI'] === 'number'
                ? member['MEMBERSI']
                : parseFloat(String(member['MEMBERSI'] || '0'))
        const age = member['AGE']
            ? typeof member['AGE'] === 'number'
                ? member['AGE']
                : parseInt(String(member['AGE']), 10)
            : calculateAge(dob || '')

        if (si <= 0) continue

        // Find matching age band
        const band = bands.find((b) => age >= b.fromAge && age <= b.toAge)
        if (!band) continue

        const key = `${band.fromAge}-${band.toAge}-${si}`
        const existing = buckets.get(key)
        if (existing) {
            existing.count++
        } else {
            buckets.set(key, {
                fromAge: band.fromAge,
                toAge: band.toAge,
                sumInsured: si,
                count: 1,
            })
        }
    }

    // Convert to DemographyRow[]
    const rows: IDemographyRow[] = []
    for (const bucket of buckets.values()) {
        rows.push({
            fromAge: bucket.fromAge,
            toAge: bucket.toAge,
            sumInsured: bucket.sumInsured,
            countOfMembers: bucket.count,
        })
    }

    // Sort by fromAge, then SI
    rows.sort((a, b) => a.fromAge - b.fromAge || a.sumInsured - b.sumInsured)

    return rows
}

// ============================================================================
// Utility: Get unique values for a column from raw data
// ============================================================================

/**
 * Extract unique non-empty values for a given source column.
 */
export function getUniqueColumnValues(
    rawData: IRawExcelData,
    sourceColumn: string,
    limit = 50
): string[] {
    const seen = new Set<string>()
    const result: string[] = []

    for (const row of rawData.rows) {
        const val = row[sourceColumn]?.trim()
        if (val && !seen.has(val)) {
            seen.add(val)
            result.push(val)
            if (result.length >= limit) break
        }
    }

    return result
}

/**
 * Get sample values for a column (first N distinct values for display).
 */
export function getSampleValues(
    rawData: IRawExcelData,
    sourceColumn: string,
    count = 3
): string[] {
    return getUniqueColumnValues(rawData, sourceColumn, count)
}
