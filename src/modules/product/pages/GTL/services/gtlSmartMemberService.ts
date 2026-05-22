/**
 * GTL Smart Member Service
 *
 * Pure functions for smart member data upload (GTL — employee-only, no family hierarchy):
 * - Extract MEMBERDATA keywords from ProductConfig
 * - Parse any-format Excel into raw data
 * - Fuzzy-match columns and values
 * - Transform data to backend format
 * - Validate transformed data (age 18-65, occupation class, nomination shares, appointees)
 * - Generate demography from member data (age band x occupation class)
 * - Generate dynamic Excel template from keywords
 * - SA calculation: MULTIPLESAL => salary x multiplier
 */

import i18next from 'i18next'

import { validateKeywordValue } from '@/pages/NewBusiness/Shared/utils/validation'
import type {
    ProductConfig,
    ProductKeywordValue,
} from '@/services/productConfig/types'
import { logger } from '@/utils/logger'

import {
    GTL_AGE_BANDS,
    GTL_OCCUPATION_CLASSES,
    GTL_SA_TYPES,
} from '../constants/gtl'
import {
    toMemberDataKeywords,
    GTL_MEMBER_COLUMN_SYNONYMS,
    GTL_MEMBER_VALUE_SYNONYMS,
} from '../constants/gtlMembers'
import type { IGTLDemographyRow } from '../types/gtl.types'

import { workbookToBlob } from './gtlExcelUtils'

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
} from '@/shared/types/ghiMemberUpload.types'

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

    // Fallback to hardcoded GTL member keywords when config has none
    if (memberKeywords.length === 0) {
        return toMemberDataKeywords()
    }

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

        return {
            keyword: kw.keyword,
            caption: kw.keywordcaption,
            type: kw.keywordtype,
            isMandatory: kw.ismandatory,
            sequence: kw.keysequence,
            options,
            raw: kw,
        }
    })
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
        throw new Error(
            i18next.t(
                'gtl.memberUpload.errors.noWorksheet',
                'No worksheet found in uploaded file'
            )
        )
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
        throw new Error(
            i18next.t(
                'gtl.memberUpload.errors.noHeaders',
                'No column headers found in the first row'
            )
        )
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

    logger.info(
        `[GTL SmartMember] Parsed ${rows.length} rows with ${headers.length} columns from "${file.name}"`
    )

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
    const headerRowRef = sheet.getRow(1)
    headerRowRef.font = { bold: true }

    for (let colIdx = 0; colIdx < keywords.length; colIdx++) {
        const kw = keywords[colIdx]
        const cell = headerRowRef.getCell(colIdx + 1)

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
                `Range: ${kw.raw.keyminvalue ?? 0} \u2013 ${kw.raw.keymaxvalue ?? 999999}`
            )
        }
        if (kw.raw.maxlength) {
            noteLines.push(`Max length: ${kw.raw.maxlength} chars`)
        }

        cell.note = noteLines.join('\n')
    }

    // Freeze header row
    sheet.views = [{ state: 'frozen' as const, ySplit: 1 }]

    // Sample placeholder row (row 2) -- light italic gray with realistic per-keyword values
    const sampleValues: Record<string, string> = {
        EMPLOYEEID: 'EMP001',
        INSUREDNAME: 'Rajesh Kumar',
        INSUREDDOB: '15/06/1990',
        AGE: '35',
        GENDER: 'MALE',
        MARITALSTATUS: 'MARRIED',
        SALARY: '1200000',
        SUMASSURED: '2500000',
        DESIGNATION: 'Senior Engineer',
        DEPARTMENT: 'Engineering',
        LOCATION: 'Mumbai',
        OCCUPATIONCLASS: 'CLASS1',
        DATEOFJOINING: '01/04/2018',
        CONTACTNUMBER: '9876543210',
        EMAIL: 'rajesh.kumar@company.com',
        NOMINEENAME: 'Priya Kumar',
        NOMINEEREL: 'SPOUSE',
        NOMINEECONTRIBUTION: '100',
        NOMINEEDOB: '22/09/1992',
        BANKNAME: 'State Bank of India',
        ACCOUNTNUMBER: '1234567890',
        IFSCCODE: 'SBIN0001234',
    }

    const sampleRow = sheet.getRow(2)
    for (let colIdx = 0; colIdx < keywords.length; colIdx++) {
        const kw = keywords[colIdx]
        const cell = sampleRow.getCell(colIdx + 1)

        let sample: string
        const mapped = sampleValues[kw.keyword]
        if (mapped) {
            sample = mapped
        } else if (kw.options.length > 0) {
            sample = kw.options[0]?.value || ''
        } else if (kw.type === 'Date') {
            sample = 'DD/MM/YYYY'
        } else if (kw.type === 'Integer') {
            sample = 'e.g. 30'
        } else if (kw.type === 'Decimal') {
            sample = 'e.g. 500000'
        } else {
            sample = ''
        }

        cell.value = sample
        cell.font = { italic: true, color: { argb: SAMPLE_FONT_COLOR } }
    }

    // Data validation (rows 2-1001)
    for (let colIdx = 0; colIdx < keywords.length; colIdx++) {
        const kw = keywords[colIdx]
        const colLetter = getExcelColumnLetter(colIdx + 1)

        if (kw.options.length > 0) {
            // List validation -- dropdown with error message
            const formulae = kw.options.map((o) => o.value)
            if (formulae.length <= 255) {
                for (let row = 2; row <= 1001; row++) {
                    sheet.getCell(`${colLetter}${row}`).dataValidation = {
                        type: 'list',
                        formulae: [`"${formulae.join(',')}"`],
                        showErrorMessage: true,
                        errorTitle: i18next.t(
                            'gtl.memberUpload.validation.invalidValue',
                            'Invalid Value'
                        ),
                        error: i18next.t(
                            'gtl.memberUpload.validation.selectValid',
                            {
                                defaultValue: `Please select a valid ${kw.caption} value`,
                                caption: kw.caption,
                            }
                        ),
                    }
                }
            }
        } else if (kw.type === 'Date') {
            // Date -- set number format and input prompt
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
                    errorTitle: i18next.t(
                        'gtl.memberUpload.validation.invalidNumber',
                        'Invalid Number'
                    ),
                    error: `${kw.caption} must be a whole number between ${min} and ${max}`,
                    showInputMessage: true,
                    promptTitle: kw.caption,
                    prompt: `Enter a whole number (${min}\u2013${max})`,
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
                    errorTitle: i18next.t(
                        'gtl.memberUpload.validation.invalidNumber',
                        'Invalid Number'
                    ),
                    error: `${kw.caption} must be a number between ${min} and ${max}`,
                    showInputMessage: true,
                    promptTitle: kw.caption,
                    prompt: `Enter a number (${min}\u2013${max})`,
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

    // Style reference header -- bold white text on blue fill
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
                `Range: ${kw.raw.keyminvalue ?? 0} \u2013 ${kw.raw.keymaxvalue ?? 999999}`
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
                    : '\u2014',
            notes: notes.length > 0 ? notes.join('; ') : '\u2014',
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

/** Synonym dictionary for GTL member column naming conventions */
const COLUMN_SYNONYMS: Record<string, string[]> = {
    // Employee identification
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
        'member id',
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
    ],
    GENDER: ['gender', 'sex', 'm/f', 'male/female', 'insured gender'],
    DESIGNATION: ['designation', 'position', 'job title', 'title'],
    GRADE: ['grade', 'pay grade', 'level', 'band'],
    DEPARTMENT: ['department', 'dept', 'division', 'unit'],
    LOCATION: [
        'location',
        'city',
        'branch',
        'office location',
        'work location',
    ],

    // Financial / coverage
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
    OCCUPATIONCLASS: [
        'occupation class',
        'occ class',
        'risk class',
        'occupation category',
        'occupation',
        'class',
    ],

    // ID documents
    AADHAR: [
        'aadhar',
        'aadhaar',
        'aadhar number',
        'aadhaar number',
        'uid',
        'aadhar no',
    ],
    PAN: ['pan', 'pan number', 'pan card', 'pan no', 'panno'],
    CONTACTNUMBER: [
        'contact',
        'phone',
        'mobile',
        'contact number',
        'phone number',
        'mobile number',
        'contact no',
    ],

    // Dates
    DATEOFJOINING: [
        'joining date',
        'date of joining',
        'doj',
        'join date',
        'hire date',
        'employment date',
    ],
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

    // Nomination fields
    NOMINEENAME: [
        'nominee name',
        'nominee',
        'nom name',
        'beneficiary name',
        'beneficiary',
    ],
    NOMINEEREL: [
        'nominee relation',
        'nominee relationship',
        'nom relation',
        'nom rel',
        'beneficiary relation',
    ],
    NOMINEEDOB: [
        'nominee dob',
        'nominee date of birth',
        'nom dob',
        'beneficiary dob',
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
    NOMINEECONTACTNUM: [
        'nominee contact',
        'nominee phone',
        'nominee mobile',
        'nom contact',
        'nom phone',
    ],
    NOMINEEEMAIL: ['nominee email', 'nom email', 'beneficiary email'],
    NOMINEEAPPOINTEERELATION: [
        'appointee relation',
        'appointee relationship',
        'appointee rel',
    ],
    APPOINTEENAME: ['appointee name', 'appointee', 'guardian name', 'guardian'],

    // Serial / misc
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
}

/** Common abbreviation patterns */
const ABBREVIATION_MAP: Record<string, string> = {
    dob: 'INSUREDDOB',
    sa: 'SUMASSURED',
    si: 'SUMASSURED',
    doj: 'DATEOFJOINING',
    ctc: 'SALARY',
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

    // Strategy 3: Synonym match (check both inline and fallback synonym dictionaries)
    const synonyms = COLUMN_SYNONYMS[keyword.keyword]
    const fallbackSynonyms = GTL_MEMBER_COLUMN_SYNONYMS[keyword.keyword]
    const allSynonyms = [...(synonyms || []), ...(fallbackSynonyms || [])]
    for (const syn of allSynonyms) {
        if (normalize(syn) === normalizedSource) {
            return {
                targetKeyword: keyword.keyword,
                score: 0.9,
                matchType: 'synonym',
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
    const jaccardScore = 0.5 + jaccard * 0.35 // Scale to 0.5-0.85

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

    // Score all source x target combinations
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

/** Synonym dictionary for GTL value variations */
const VALUE_SYNONYMS: Record<string, Record<string, string>> = {
    GENDER: {
        m: 'MALE',
        f: 'FEMALE',
        male: 'MALE',
        female: 'FEMALE',
        other: 'THIRD_GENDER',
        o: 'THIRD_GENDER',
        third: 'THIRD_GENDER',
        transgender: 'THIRD_GENDER',
        'third gender': 'THIRD_GENDER',
    },
    OCCUPATIONCLASS: {
        'class 1': GTL_OCCUPATION_CLASSES.CLASS_1,
        'class i': GTL_OCCUPATION_CLASSES.CLASS_1,
        i: GTL_OCCUPATION_CLASSES.CLASS_1,
        '1': GTL_OCCUPATION_CLASSES.CLASS_1,
        'white collar': GTL_OCCUPATION_CLASSES.CLASS_1,
        'low risk': GTL_OCCUPATION_CLASSES.CLASS_1,
        'class 2': GTL_OCCUPATION_CLASSES.CLASS_2,
        'class ii': GTL_OCCUPATION_CLASSES.CLASS_2,
        ii: GTL_OCCUPATION_CLASSES.CLASS_2,
        '2': GTL_OCCUPATION_CLASSES.CLASS_2,
        'moderate risk': GTL_OCCUPATION_CLASSES.CLASS_2,
        'class 3': GTL_OCCUPATION_CLASSES.CLASS_3,
        'class iii': GTL_OCCUPATION_CLASSES.CLASS_3,
        iii: GTL_OCCUPATION_CLASSES.CLASS_3,
        '3': GTL_OCCUPATION_CLASSES.CLASS_3,
        'high risk': GTL_OCCUPATION_CLASSES.CLASS_3,
        'class 4': GTL_OCCUPATION_CLASSES.CLASS_4,
        'class iv': GTL_OCCUPATION_CLASSES.CLASS_4,
        iv: GTL_OCCUPATION_CLASSES.CLASS_4,
        '4': GTL_OCCUPATION_CLASSES.CLASS_4,
        hazardous: GTL_OCCUPATION_CLASSES.CLASS_4,
    },
    NOMINEEREL: {
        spouse: 'SPOUSE',
        wife: 'SPOUSE',
        husband: 'SPOUSE',
        son: 'SON',
        daughter: 'DAUGHTER',
        child: 'CHILD',
        father: 'FATHER',
        mother: 'MOTHER',
        parent: 'PARENT',
        brother: 'BROTHER',
        sister: 'SISTER',
        sibling: 'SIBLING',
        other: 'OTHER',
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
    keyword: string
): IValueMapping {
    const mappings: Record<string, string> = {}
    const unmappedValues: string[] = []

    // Build reverse lookup from options
    const valueSet = new Set(keywordOptions.map((o) => o.value))
    const displayToValue = new Map<string, string>()
    for (const opt of keywordOptions) {
        displayToValue.set(normalize(opt.display), opt.value)
        displayToValue.set(normalize(opt.value), opt.value)
    }

    // Get synonym map for this keyword (merge inline + fallback dictionaries)
    const synonyms = {
        ...(GTL_MEMBER_VALUE_SYNONYMS[keyword] || {}),
        ...(VALUE_SYNONYMS[keyword] || {}),
    }

    for (const raw of uniqueValues) {
        if (!raw || !raw.trim()) continue

        const normalizedRaw = normalize(raw)
        let matched = false

        // Strategy 1: Exact keywordvalue match
        if (valueSet.has(raw.trim().toUpperCase())) {
            mappings[raw] = raw.trim().toUpperCase()
            matched = true
        }

        // Strategy 2: Exact keyworddisplay match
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
            for (const opt of keywordOptions) {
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

        // Start with fuzzy-matched values
        const mapping = fuzzyMatchValues(uniqueValues, kw.options, kw.keyword)

        // Overlay saved mappings
        const allValidOptionValues = new Set(kw.options.map((o) => o.value))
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
        return i18next.t('gtl.memberUpload.errors.monthOutOfRange', {
            defaultValue: `month value ${month} is out of range (1-12). Expected DD/MM/YYYY format.`,
            month,
        })
    }
    const maxDay = maxDaysInMonth(month, year)
    if (day < 1 || day > maxDay) {
        return i18next.t('gtl.memberUpload.errors.dayInvalid', {
            defaultValue: `day ${day} is invalid for month ${month}/${year} (max ${maxDay} days)`,
            day,
            month,
            year,
            maxDay,
        })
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
            message: i18next.t(
                'gtl.memberUpload.errors.dateAllZeros',
                'Invalid date: all zeros'
            ),
        }
    }

    // Handle timestamps -- strip time component and use date portion only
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
                    ? i18next.t(
                          'gtl.memberUpload.errors.excelDefaultDate',
                          'Date appears to be Excel default (01/01/1900)'
                      )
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
            message: i18next.t(
                'gtl.memberUpload.errors.twoDigitYear',
                'Two-digit year not supported. Use 4-digit year (DD/MM/YYYY).'
            ),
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
                    message: `"${trimmed}": ${calError}. ${i18next.t('gtl.memberUpload.errors.useDDMMYYYY', 'Did you mean MM/DD/YYYY? Use DD/MM/YYYY format.')}`,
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
                ? i18next.t('gtl.memberUpload.errors.ambiguousDate', {
                      defaultValue: `Ambiguous date "${trimmed}": parsed as DD/MM/YYYY (Indian convention)`,
                      date: trimmed,
                  })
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
        message: i18next.t('gtl.memberUpload.errors.unrecognizedDate', {
            defaultValue: `"${trimmed}" could not be recognized as a date. Expected formats: DD/MM/YYYY, YYYY-MM-DD, or Excel date number.`,
            value: trimmed,
        }),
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

/** Known date-type keywords for GTL members */
const DATE_KEYWORDS = new Set([
    'INSUREDDOB',
    'DATEOFJOINING',
    'RISK_START_DATE',
    'RISK_END_DATE',
    'NOMINEEDOB',
])

/** Known numeric-type keywords for GTL members */
const NUMERIC_KEYWORDS = new Set([
    'SALARY',
    'SUMASSURED',
    'SERIALNO',
    'NOMINEECONTRIBUTION',
])

/** Valid occupation class values */
const VALID_OCCUPATION_CLASSES = new Set([
    GTL_OCCUPATION_CLASSES.CLASS_1,
    GTL_OCCUPATION_CLASSES.CLASS_2,
    GTL_OCCUPATION_CLASSES.CLASS_3,
    GTL_OCCUPATION_CLASSES.CLASS_4,
])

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
 *
 * GTL-specific: computes SA from salary x multiplier when SATYPE=MULTIPLESAL.
 */
export function transformMemberData(
    rawData: IRawExcelData,
    columnMappings: IColumnMapping[],
    valueMappings: IValueMapping[],
    keywords: IMemberDataKeyword[],
    saConfig?: { saType?: string; saMultiplier?: number }
): ITransformResult {
    const keywordMap = new Map(keywords.map((k) => [k.keyword, k]))
    const valueMappingMap = new Map(valueMappings.map((vm) => [vm.keyword, vm]))

    // Build column -> keyword lookup (only mapped columns)
    const colToKeyword = new Map<string, string>()
    for (const cm of columnMappings) {
        if (cm.targetKeyword) {
            colToKeyword.set(cm.sourceColumn, cm.targetKeyword)
        }
    }

    // Build unmapped columns -> _EXTRA_ key lookup (cap at MAX_EXTRA_COLUMNS)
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
                // __SKIP__ sentinel means user chose to skip this value -> empty string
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
                        message: i18next.t(
                            'gtl.memberUpload.errors.invalidDateRow',
                            {
                                defaultValue: `Row ${rowIdx + 1}: ${dateResult.message || `Invalid date "${rawValue}" for ${kw.caption}`}`,
                                row: rowIdx + 1,
                                detail:
                                    dateResult.message ||
                                    `Invalid date "${rawValue}" for ${kw.caption}`,
                            }
                        ),
                        severity: 'hard',
                    })
                } else if (dateResult.isAmbiguous) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: `Row ${rowIdx + 1}: ${dateResult.message || 'Ambiguous date format — assumed DD/MM/YYYY'}`,
                        severity: 'warning',
                    })
                } else if (dateResult.message) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: `Row ${rowIdx + 1}: ${dateResult.message || 'Date format note'}`,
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
                            message: i18next.t(
                                'gtl.memberUpload.errors.futureDob',
                                {
                                    defaultValue: `Row ${rowIdx + 1}: Date of birth cannot be in the future (${dateResult.value})`,
                                    row: rowIdx + 1,
                                    date: dateResult.value,
                                }
                            ),
                            severity: 'hard',
                        })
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
                const parsed = parseFloat(
                    rawValue.replace(/[₹,Rs.INR\s]/gi, '').replace(/,/g, '')
                )
                if (!isNaN(parsed)) {
                    record[targetKeyword] =
                        kw.type === 'Integer' ? Math.round(parsed) : parsed
                } else if (rawValue.trim()) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: i18next.t(
                            'gtl.memberUpload.errors.invalidNumber',
                            {
                                defaultValue: `Row ${rowIdx + 1}: "${rawValue}" is not a valid number for ${kw.caption}`,
                                row: rowIdx + 1,
                                value: rawValue,
                                caption: kw.caption,
                            }
                        ),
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

        // SA calculation: when SATYPE=MULTIPLESAL, SA = salary x multiplier
        if (
            saConfig?.saType === GTL_SA_TYPES.MULTIPLE_OF_SALARY &&
            saConfig.saMultiplier &&
            saConfig.saMultiplier > 0
        ) {
            const salary =
                typeof record['SALARY'] === 'number'
                    ? record['SALARY']
                    : parseFloat(String(record['SALARY'] || '0'))
            if (salary > 0) {
                record['SUMASSURED'] = salary * saConfig.saMultiplier
            }
        }

        data.push(record)
    }

    logger.info(
        `[GTL SmartMember] Transformed ${data.length} records with ${errors.length} errors`
    )

    return { data, errors }
}

// ============================================================================
// 7. Validate transformed member data
// ============================================================================

/** GTL minimum member age */
const GTL_MIN_AGE = 18
/** GTL maximum member age */
const GTL_MAX_AGE = 65

/**
 * Client-side validation of transformed member records.
 * GTL-specific checks:
 * - Mandatory fields, date formats, numeric ranges, List-type option validity
 * - Age validation: 18-65
 * - Valid occupation class (CLASS1-CLASS4)
 * - Nomination share sums to 100% per employee
 * - Appointee required for minor nominees (age < 18)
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

    // Track nomination shares per employee for summing
    const employeeNominationShares = new Map<
        string,
        { total: number; rows: number[] }
    >()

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
                    message: `Row ${rowIdx + 1}: ${result.message || `${kw.caption} validation failed`}`,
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
                    message: i18next.t(
                        'gtl.memberUpload.errors.invalidOption',
                        {
                            defaultValue: `Row ${rowIdx + 1}: "${val}" is not a valid option for ${keywords.find((k) => k.keyword === keyword)?.caption || keyword}`,
                            row: rowIdx + 1,
                            value: val,
                            caption:
                                keywords.find((k) => k.keyword === keyword)
                                    ?.caption || keyword,
                        }
                    ),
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
                        message: i18next.t(
                            'gtl.memberUpload.errors.invalidDateFormat',
                            {
                                defaultValue: `Row ${rowIdx + 1}: "${val}" is not a valid date format (expected YYYY-MM-DD)`,
                                row: rowIdx + 1,
                                value: val,
                            }
                        ),
                        severity: 'hard',
                    })
                }
            }
        }

        // --- GTL-specific validations ---

        // Age validation: 18-65
        const age =
            typeof record['AGE'] === 'number'
                ? record['AGE']
                : parseInt(String(record['AGE'] || '0'), 10)
        if (age > 0) {
            if (age < GTL_MIN_AGE) {
                errors.push({
                    rowIndex: rowIdx,
                    keyword: 'AGE',
                    message: i18next.t('gtl.memberUpload.errors.ageTooYoung', {
                        defaultValue: `Row ${rowIdx + 1}: Member age (${age}) is below minimum age of ${GTL_MIN_AGE}`,
                        row: rowIdx + 1,
                        age,
                        minAge: GTL_MIN_AGE,
                    }),
                    severity: 'hard',
                })
            } else if (age > GTL_MAX_AGE) {
                errors.push({
                    rowIndex: rowIdx,
                    keyword: 'AGE',
                    message: i18next.t('gtl.memberUpload.errors.ageTooOld', {
                        defaultValue: `Row ${rowIdx + 1}: Member age (${age}) exceeds maximum age of ${GTL_MAX_AGE}`,
                        row: rowIdx + 1,
                        age,
                        maxAge: GTL_MAX_AGE,
                    }),
                    severity: 'hard',
                })
            }
        }

        // Occupation class validation
        const occClass = record['OCCUPATIONCLASS']
        if (occClass && typeof occClass === 'string' && occClass.trim()) {
            if (!VALID_OCCUPATION_CLASSES.has(occClass)) {
                errors.push({
                    rowIndex: rowIdx,
                    keyword: 'OCCUPATIONCLASS',
                    message: i18next.t(
                        'gtl.memberUpload.errors.invalidOccupationClass',
                        {
                            defaultValue: `Row ${rowIdx + 1}: "${occClass}" is not a valid occupation class (allowed: CLASS1, CLASS2, CLASS3, CLASS4)`,
                            row: rowIdx + 1,
                            value: occClass,
                        }
                    ),
                    severity: 'hard',
                })
            }
        }

        // Track nomination shares per employee
        const empId = String(record['EMPLOYEEID'] || `__ROW_${rowIdx}__`).trim()
        const nominationShare =
            typeof record['NOMINEECONTRIBUTION'] === 'number'
                ? record['NOMINEECONTRIBUTION']
                : parseFloat(String(record['NOMINEECONTRIBUTION'] || '0'))
        if (nominationShare > 0) {
            const existing = employeeNominationShares.get(empId)
            if (existing) {
                existing.total += nominationShare
                existing.rows.push(rowIdx)
            } else {
                employeeNominationShares.set(empId, {
                    total: nominationShare,
                    rows: [rowIdx],
                })
            }
        }

        // Appointee required for minor nominees
        if (
            record['NOMINEEDOB'] &&
            typeof record['NOMINEEDOB'] === 'string' &&
            record['NOMINEEDOB'].trim()
        ) {
            const nomineeAge = calculateAge(record['NOMINEEDOB'] as string)
            if (nomineeAge > 0 && nomineeAge < 18) {
                const appointeeName = String(
                    record['APPOINTEENAME'] || ''
                ).trim()
                if (!appointeeName) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: 'APPOINTEENAME',
                        message: i18next.t(
                            'gtl.memberUpload.errors.appointeeRequired',
                            {
                                defaultValue: `Row ${rowIdx + 1}: Appointee name is required for minor nominee (age ${nomineeAge})`,
                                row: rowIdx + 1,
                                nomineeAge,
                            }
                        ),
                        severity: 'hard',
                    })
                }
                const appointeeRel = String(
                    record['NOMINEEAPPOINTEERELATION'] || ''
                ).trim()
                if (!appointeeRel) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: 'NOMINEEAPPOINTEERELATION',
                        message: i18next.t(
                            'gtl.memberUpload.errors.appointeeRelRequired',
                            {
                                defaultValue: `Row ${rowIdx + 1}: Appointee relationship is required for minor nominee (age ${nomineeAge})`,
                                row: rowIdx + 1,
                                nomineeAge,
                            }
                        ),
                        severity: 'hard',
                    })
                }
            }
        }
    }

    // Validate nomination shares sum to 100% per employee
    for (const [empId, shareInfo] of employeeNominationShares) {
        if (shareInfo.total > 0 && Math.abs(shareInfo.total - 100) > 0.01) {
            const displayEmpId = empId.startsWith('__ROW_')
                ? `Row ${shareInfo.rows[0] + 1}`
                : empId
            errors.push({
                rowIndex: shareInfo.rows[0],
                keyword: 'NOMINEECONTRIBUTION',
                message: i18next.t(
                    'gtl.memberUpload.errors.nominationShareNot100',
                    {
                        defaultValue: `Employee ${displayEmpId}: Nomination shares total ${shareInfo.total}% (must equal 100%)`,
                        empId: displayEmpId,
                        total: shareInfo.total,
                    }
                ),
                severity: 'hard',
            })
        }
    }

    return errors
}

// ============================================================================
// 8. Generate demography from member data (age band x occupation class)
// ============================================================================

/**
 * Generate demography rows (age-band x occupation class grid) from transformed member data.
 * GTL groups members by age band AND occupation class (not by relationship like GHI).
 */
export function generateDemographyFromMembers(
    members: TransformedMemberRecord[],
    ageBands?: ReadonlyArray<{ fromAge: number; toAge: number }>
): IGTLDemographyRow[] {
    const bands = ageBands || GTL_AGE_BANDS

    // Group by (ageBand, SA, occupationClass) -> count
    const buckets = new Map<
        string,
        {
            fromAge: number
            toAge: number
            sumAssured: number
            occupationClass: string
            count: number
        }
    >()

    for (const member of members) {
        const dob = member['INSUREDDOB'] as string
        const sa =
            typeof member['SUMASSURED'] === 'number'
                ? member['SUMASSURED']
                : parseFloat(String(member['SUMASSURED'] || '0'))
        const age = member['AGE']
            ? typeof member['AGE'] === 'number'
                ? member['AGE']
                : parseInt(String(member['AGE']), 10)
            : calculateAge(dob || '')
        const occClass = String(member['OCCUPATIONCLASS'] || '').trim()

        if (sa <= 0) continue

        // Find matching age band
        const band = bands.find((b) => age >= b.fromAge && age <= b.toAge)
        if (!band) continue

        const key = `${band.fromAge}-${band.toAge}-${sa}-${occClass || 'NONE'}`
        const existing = buckets.get(key)
        if (existing) {
            existing.count++
        } else {
            buckets.set(key, {
                fromAge: band.fromAge,
                toAge: band.toAge,
                sumAssured: sa,
                occupationClass: occClass,
                count: 1,
            })
        }
    }

    // Convert to IGTLDemographyRow[]
    const rows: IGTLDemographyRow[] = []
    for (const bucket of buckets.values()) {
        rows.push({
            fromAge: bucket.fromAge,
            toAge: bucket.toAge,
            sumAssured: bucket.sumAssured,
            countOfMembers: bucket.count,
            occupationClass: bucket.occupationClass || undefined,
        })
    }

    // Sort by fromAge, then occupation class, then SA
    rows.sort(
        (a, b) =>
            a.fromAge - b.fromAge ||
            (a.occupationClass || '').localeCompare(b.occupationClass || '') ||
            a.sumAssured - b.sumAssured
    )

    logger.info(
        `[GTL SmartMember] Generated ${rows.length} demography rows from ${members.length} members`
    )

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
