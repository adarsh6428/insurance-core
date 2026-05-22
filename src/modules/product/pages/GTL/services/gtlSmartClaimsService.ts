/**
 * GTL Smart Claims Upload Service
 *
 * Adapter layer over existing smart member upload infrastructure.
 * Reuses parsing, fuzzy matching, and transform functions
 * with GTL death claims-specific keywords, synonyms, and validation rules.
 */

import {
    GTL_CLAIMS_DATA_KEYWORDS,
    GTL_CLAIMS_COLUMN_SYNONYMS,
    GTL_CLAIMS_VALUE_SYNONYMS,
    GTL_CLAIMS_DATE_KEYWORDS,
    GTL_CLAIMS_NUMERIC_KEYWORDS,
} from '../constants/gtlClaims'

import { workbookToBlob } from './gtlExcelUtils'

import type {
    IClaimsDataKeyword,
    IClaimsKeywordOption,
    TransformedClaimsRecord,
    IClaimsUploadSummary,
} from '@/shared/types/ghiClaimsUpload.types'
import type {
    IColumnMapping,
    IValueMapping,
    IFuzzyMatchResult,
    IRawExcelData,
    IMemberMappingConfig,
    ITransformValidationError,
    ITransformResult,
} from '@/shared/types/ghiMemberUpload.types'

// ============================================================================
// 1. Get claims keywords (constant-driven)
// ============================================================================

export function getClaimsDataKeywords(): IClaimsDataKeyword[] {
    return GTL_CLAIMS_DATA_KEYWORDS
}

// ============================================================================
// 2. Parse Excel (shared raw parser)
// ============================================================================

export async function parseClaimsExcelRaw(file: File): Promise<IRawExcelData> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const buffer = await file.arrayBuffer()
    await workbook.xlsx.load(buffer)

    const sheet = workbook.worksheets[0]
    if (!sheet || sheet.rowCount < 2) {
        return { headers: [], rows: [] }
    }

    const headerRow = sheet.getRow(1)
    const headers: string[] = []
    headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        headers[colNumber - 1] = String(
            cell.value || `Column_${colNumber}`
        ).trim()
    })

    const rows: Array<Record<string, string>> = []
    for (let rowNum = 2; rowNum <= sheet.rowCount; rowNum++) {
        const row = sheet.getRow(rowNum)
        if (!row.hasValues) continue

        const record: Record<string, string> = {}
        let hasData = false
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            const header = headers[colNumber - 1]
            if (header) {
                const val = cell.value
                let strVal = ''
                if (val instanceof Date) {
                    strVal = val.toISOString().split('T')[0]
                } else if (typeof val === 'object' && val !== null) {
                    strVal = String((val as { result?: unknown }).result ?? val)
                } else {
                    strVal = String(val ?? '').trim()
                }
                record[header] = strVal
                if (strVal) hasData = true
            }
        })
        if (hasData) rows.push(record)
    }

    return { headers, rows }
}

// ============================================================================
// 3. Generate claims Excel template
// ============================================================================

export async function generateClaimsTemplate(): Promise<Blob> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()

    const MANDATORY_FILL = 'FFD6E4F0'
    const OPTIONAL_FILL = 'FFE0E0E0'
    const SAMPLE_FONT_COLOR = 'FF999999'
    const REF_HEADER_FILL = 'FF4472C4'

    const keywords = GTL_CLAIMS_DATA_KEYWORDS
    const sheet = workbook.addWorksheet('Death Claims Data')

    sheet.columns = keywords.map((kw) => ({
        header: kw.caption + (kw.isMandatory ? ' *' : ''),
        key: kw.keyword,
        width: Math.max(kw.caption.length + 4, 15),
    }))

    const headerRow = sheet.getRow(1)
    headerRow.font = { bold: true }

    for (let colIdx = 0; colIdx < keywords.length; colIdx++) {
        const kw = keywords[colIdx]
        const cell = headerRow.getCell(colIdx + 1)

        cell.fill = {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: kw.isMandatory ? MANDATORY_FILL : OPTIONAL_FILL },
        }

        const noteLines: string[] = []
        noteLines.push(`Type: ${kw.type || 'String'}`)
        noteLines.push(`Required: ${kw.isMandatory ? 'Yes' : 'No'}`)
        if (kw.options.length > 0) {
            noteLines.push(
                `Allowed values: ${kw.options.map((o) => o.value).join(', ')}`
            )
        }
        if (kw.type === 'Date') noteLines.push('Format: DD/MM/YYYY')
        cell.note = noteLines.join('\n')
    }

    sheet.views = [{ state: 'frozen' as const, ySplit: 1 }]

    // Sample row with GTL-specific examples
    const sampleRow = sheet.getRow(2)
    const sampleValues: Record<string, string> = {
        CLAIMNO: 'CLM-GTL-001',
        POLICYNO: 'GTL/2026/001',
        EMPLOYEEID: 'EMP001',
        INSUREDNAME: 'Rajesh Kumar',
        AGE: '45',
        GENDER: 'MALE',
        DESIGNATION: 'Senior Engineer',
        DEPARTMENT: 'Production',
        LOCATION: 'Mumbai',
        OCCUPATIONCLASS: 'CLASS1',
        DATEOFDEATH: '15/01/2026',
        CAUSEOFDEATH: 'NATURAL',
        PLACEOFDEATH: 'Mumbai',
        DEATHINDICATOR: 'Y',
        ACCIDENTINDICATOR: 'N',
        SUMASSURED: '2500000',
        CLAIMAMOUNT: '2500000',
        SETTLEDAMOUNT: '2500000',
        SALARY: '1200000',
        CLAIMTYPE: 'DEATH',
        CLAIMSTATUS: 'PAID',
        CLAIMINTIMATIONDATE: '20/01/2026',
        CLAIMSETTLEMENTDATE: '15/03/2026',
        DATEOFJOINING: '01/04/2015',
        INVESTIGATIONFLAG: 'N',
        EARLYCLAIMFLAG: 'N',
        FIRFLAG: 'N',
        POSTMORTEMFLAG: 'Y',
        ABOVEFCLFLAG: 'N',
        CLAIMYEAR: '2026',
        NOMINEENAME: 'Priya Kumar',
        NOMINEERELATIONSHIP: 'SPOUSE',
        REMARKS: 'Natural causes, settled',
        FIRNO: '',
    }

    for (let colIdx = 0; colIdx < keywords.length; colIdx++) {
        const kw = keywords[colIdx]
        const cell = sampleRow.getCell(colIdx + 1)
        let sample = sampleValues[kw.keyword]
        if (!sample) {
            if (kw.options.length > 0) sample = kw.options[0]?.value || ''
            else if (kw.type === 'Date') sample = 'DD/MM/YYYY'
            else if (kw.type === 'Integer') sample = 'e.g. 5'
            else if (kw.type === 'Decimal') sample = 'e.g. 50000'
            else sample = ''
        }
        cell.value = sample
        cell.font = { italic: true, color: { argb: SAMPLE_FONT_COLOR } }
    }

    // Data validation for List fields
    for (let colIdx = 0; colIdx < keywords.length; colIdx++) {
        const kw = keywords[colIdx]
        if (kw.options.length > 0 && kw.options.length <= 255) {
            const colLetter = getExcelColumnLetter(colIdx + 1)
            const formulae = kw.options.map((o) => o.value)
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
    }

    // Field Reference sheet
    const refSheet = workbook.addWorksheet('Field Reference')
    refSheet.columns = [
        { header: '#', key: 'num', width: 5 },
        { header: 'Column Name', key: 'name', width: 30 },
        { header: 'Type', key: 'type', width: 12 },
        { header: 'Required', key: 'required', width: 10 },
        { header: 'Allowed Values', key: 'allowedValues', width: 50 },
    ]

    const refHeaderRow = refSheet.getRow(1)
    refHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    refHeaderRow.eachCell((cell) => {
        cell.fill = {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: REF_HEADER_FILL },
        }
    })

    for (let i = 0; i < keywords.length; i++) {
        const kw = keywords[i]
        refSheet.addRow({
            num: i + 1,
            name: kw.caption,
            type: kw.type || 'String',
            required: kw.isMandatory ? 'Yes' : 'No',
            allowedValues:
                kw.options.length > 0
                    ? kw.options.map((o) => o.value).join(', ')
                    : '—',
        })
    }

    return workbookToBlob(workbook)
}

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
// 4. Fuzzy match claims columns
// ============================================================================

function normalize(s: string): string {
    return s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
}

function tokenize(s: string): Set<string> {
    return new Set(normalize(s).split(' ').filter(Boolean))
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
    if (a.size === 0 && b.size === 0) return 0
    let intersection = 0
    for (const token of a) if (b.has(token)) intersection++
    const union = a.size + b.size - intersection
    return union === 0 ? 0 : intersection / union
}

function scoreClaimsColumnMatch(
    sourceHeader: string,
    keyword: IClaimsDataKeyword
): IFuzzyMatchResult | null {
    const normalizedSource = normalize(sourceHeader)
    const normalizedKeyword = normalize(keyword.keyword)
    const normalizedCaption = normalize(keyword.caption)

    let bestScore = 0
    let bestType: IFuzzyMatchResult['matchType'] = 'exact'

    // Exact keyword match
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

    // Caption match
    if (normalizedSource === normalizedCaption) {
        return {
            targetKeyword: keyword.keyword,
            score: 0.95,
            matchType: 'caption',
        }
    }

    // Synonym match
    const synonyms = GTL_CLAIMS_COLUMN_SYNONYMS[keyword.keyword]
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

    // Token overlap (Jaccard)
    const sourceTokens = tokenize(sourceHeader)
    const captionTokens = tokenize(keyword.caption)
    const jaccard = jaccardSimilarity(sourceTokens, captionTokens)
    const jaccardScore = 0.5 + jaccard * 0.35

    if (jaccard > 0.3 && jaccardScore > bestScore) {
        bestScore = jaccardScore
        bestType = 'token'
    }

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
 * Auto-detect column mappings for GTL death claims data via fuzzy matching.
 */
export function fuzzyMatchClaimsColumns(
    headers: string[],
    keywords?: IClaimsDataKeyword[],
    savedMapping?: IMemberMappingConfig | null
): IColumnMapping[] {
    const kws = keywords || GTL_CLAIMS_DATA_KEYWORDS

    const savedMap = new Map<string, string>()
    if (savedMapping) {
        for (const cm of savedMapping.columnMappings) {
            savedMap.set(normalize(cm.sourceColumn), cm.targetKeyword)
        }
    }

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

        const savedKeyword = savedMap.get(normalizedHeader)
        if (savedKeyword && kws.some((k) => k.keyword === savedKeyword)) {
            candidates.push({
                sourceIndex: i,
                sourceColumn: header,
                keyword: savedKeyword,
                score: 1.0,
                matchType: 'exact',
                isSaved: true,
            })
        }

        for (const kw of kws) {
            const match = scoreClaimsColumnMatch(header, kw)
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

    candidates.sort((a, b) => {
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

    mappings.sort((a, b) => a.sourceIndex - b.sourceIndex)
    return mappings
}

// ============================================================================
// 5. Auto-detect claims value mappings
// ============================================================================

function fuzzyMatchClaimsValues(
    uniqueValues: string[],
    keywordOptions: IClaimsKeywordOption[],
    keyword: string
): IValueMapping {
    const mappings: Record<string, string> = {}
    const unmappedValues: string[] = []

    const valueSet = new Set(keywordOptions.map((o) => o.value))
    const displayToValue = new Map<string, string>()
    for (const opt of keywordOptions) {
        displayToValue.set(normalize(opt.display), opt.value)
        displayToValue.set(normalize(opt.value), opt.value)
    }

    const synonyms = GTL_CLAIMS_VALUE_SYNONYMS[keyword] || {}

    for (const raw of uniqueValues) {
        if (!raw || !raw.trim()) continue
        const normalizedRaw = normalize(raw)
        let matched = false

        // Exact value match
        if (valueSet.has(raw.trim().toUpperCase())) {
            mappings[raw] = raw.trim().toUpperCase()
            matched = true
        }

        // Display match
        if (!matched) {
            const displayMatch = displayToValue.get(normalizedRaw)
            if (displayMatch) {
                mappings[raw] = displayMatch
                matched = true
            }
        }

        // Synonym match
        if (!matched) {
            const synonymMatch = synonyms[normalizedRaw]
            if (synonymMatch && valueSet.has(synonymMatch)) {
                mappings[raw] = synonymMatch
                matched = true
            }
        }

        // Contains match (min 3 chars)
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

        if (!matched) unmappedValues.push(raw)
    }

    return { keyword, mappings, unmappedValues }
}

export function autoDetectClaimsValueMappings(
    rawData: IRawExcelData,
    columnMappings: IColumnMapping[],
    keywords?: IClaimsDataKeyword[],
    savedMapping?: IMemberMappingConfig | null
): IValueMapping[] {
    const kws = keywords || GTL_CLAIMS_DATA_KEYWORDS
    const keywordMap = new Map(kws.map((k) => [k.keyword, k]))
    const valueMappings: IValueMapping[] = []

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

        const uniqueValues = [
            ...new Set(
                rawData.rows
                    .map((row) => row[cm.sourceColumn]?.trim())
                    .filter(Boolean)
            ),
        ]
        if (uniqueValues.length === 0) continue

        const mapping = fuzzyMatchClaimsValues(
            uniqueValues,
            kw.options,
            kw.keyword
        )

        // Overlay saved mappings
        const saved = savedValueMap.get(kw.keyword)
        const allValidValues = new Set(kw.options.map((o) => o.value))
        if (saved) {
            for (const [sourceVal, targetVal] of Object.entries(saved)) {
                if (
                    uniqueValues.includes(sourceVal) &&
                    allValidValues.has(targetVal)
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
// 6. Transform claims data
// ============================================================================

const MAX_EXTRA_COLUMNS = 20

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

/** Parse date string to ISO format (YYYY-MM-DD) */
function parseDateToISO(rawValue: string): {
    value: string
    isValid: boolean
    message?: string
    isAmbiguous?: boolean
} {
    if (!rawValue || !rawValue.trim()) return { value: '', isValid: true }

    const v = rawValue.trim()

    // Already ISO
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return { value: v, isValid: true }

    // DD/MM/YYYY or DD-MM-YYYY
    const ddmmyyyy = v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
    if (ddmmyyyy) {
        const day = ddmmyyyy[1].padStart(2, '0')
        const month = ddmmyyyy[2].padStart(2, '0')
        const year = ddmmyyyy[3]
        return { value: `${year}-${month}-${day}`, isValid: true }
    }

    // MM/DD/YYYY (ambiguous)
    const mmddyyyy = v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
    if (mmddyyyy) {
        const part1 = parseInt(mmddyyyy[1])
        const part2 = parseInt(mmddyyyy[2])
        if (part1 > 12) {
            // Must be DD/MM
            return {
                value: `${mmddyyyy[3]}-${String(part2).padStart(2, '0')}-${String(part1).padStart(2, '0')}`,
                isValid: true,
            }
        }
        if (part2 > 12) {
            // Must be MM/DD
            return {
                value: `${mmddyyyy[3]}-${String(part1).padStart(2, '0')}-${String(part2).padStart(2, '0')}`,
                isValid: true,
            }
        }
    }

    // Excel serial number
    const num = parseFloat(v)
    if (!isNaN(num) && num > 10000 && num < 100000) {
        const excelEpoch = new Date(1899, 11, 30)
        const date = new Date(excelEpoch.getTime() + num * 86400000)
        return {
            value: date.toISOString().split('T')[0],
            isValid: true,
            message: 'Converted from Excel serial number',
        }
    }

    // Try native Date parse
    const parsed = new Date(v)
    if (!isNaN(parsed.getTime())) {
        return {
            value: parsed.toISOString().split('T')[0],
            isValid: true,
            isAmbiguous: true,
            message: 'Date format ambiguous - please verify',
        }
    }

    return { value: v, isValid: false, message: `Could not parse date: "${v}"` }
}

/**
 * Transform raw GTL claims Excel data using column + value mappings.
 */
export function transformClaimsData(
    rawData: IRawExcelData,
    columnMappings: IColumnMapping[],
    valueMappings: IValueMapping[],
    keywords?: IClaimsDataKeyword[]
): ITransformResult {
    const kws = keywords || GTL_CLAIMS_DATA_KEYWORDS
    const keywordMap = new Map(kws.map((k) => [k.keyword, k]))
    const valueMappingMap = new Map(valueMappings.map((vm) => [vm.keyword, vm]))

    const colToKeyword = new Map<string, string>()
    for (const cm of columnMappings) {
        if (cm.targetKeyword)
            colToKeyword.set(cm.sourceColumn, cm.targetKeyword)
    }

    // Build _EXTRA_ columns
    const unmappedCols: Array<{ sourceColumn: string; extraKey: string }> = []
    const usedExtraKeys = new Set<string>()
    for (const cm of columnMappings) {
        if (!cm.targetKeyword && unmappedCols.length < MAX_EXTRA_COLUMNS) {
            let key = `_EXTRA_${sanitizeExtraHeader(cm.sourceColumn, cm.sourceIndex)}`
            if (usedExtraKeys.has(key)) {
                let suffix = 2
                while (usedExtraKeys.has(`${key}_${suffix}`)) suffix++
                key = `${key}_${suffix}`
            }
            usedExtraKeys.add(key)
            unmappedCols.push({ sourceColumn: cm.sourceColumn, extraKey: key })
        }
    }

    const data: TransformedClaimsRecord[] = []
    const errors: ITransformValidationError[] = []

    for (let rowIdx = 0; rowIdx < rawData.rows.length; rowIdx++) {
        const rawRow = rawData.rows[rowIdx]
        const record: TransformedClaimsRecord = {}

        for (const [sourceCol, targetKeyword] of colToKeyword) {
            const rawValue = rawRow[sourceCol] ?? ''
            const kw = keywordMap.get(targetKeyword)

            // Apply value mapping
            const vm = valueMappingMap.get(targetKeyword)
            if (vm && rawValue && vm.mappings[rawValue] !== undefined) {
                const mapped = vm.mappings[rawValue]
                record[targetKeyword] = mapped === '__SKIP__' ? '' : mapped
                continue
            }

            // Parse dates
            if (
                GTL_CLAIMS_DATE_KEYWORDS.has(targetKeyword) ||
                kw?.type === 'Date'
            ) {
                const dateResult = parseDateToISO(rawValue)
                record[targetKeyword] = dateResult.value
                if (!dateResult.isValid && rawValue.trim()) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: `Row ${rowIdx + 1}: ${dateResult.message || `Invalid date for ${kw?.caption || targetKeyword}`}`,
                        severity: 'hard',
                    })
                } else if (dateResult.isAmbiguous || dateResult.message) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: `Row ${rowIdx + 1}: ${dateResult.message}`,
                        severity: 'warning',
                    })
                }
                continue
            }

            // Parse numbers
            if (
                GTL_CLAIMS_NUMERIC_KEYWORDS.has(targetKeyword) ||
                kw?.type === 'Integer' ||
                kw?.type === 'Decimal'
            ) {
                const cleaned = rawValue
                    .replace(/[₹,Rs.INR\s]/gi, '')
                    .replace(/,/g, '')
                const num = parseFloat(cleaned)
                if (!isNaN(num)) {
                    record[targetKeyword] =
                        kw?.type === 'Integer' ? Math.round(num) : num
                    if (
                        num < 0 &&
                        [
                            'CLAIMAMOUNT',
                            'SETTLEDAMOUNT',
                            'SUMASSURED',
                            'SALARY',
                        ].includes(targetKeyword)
                    ) {
                        errors.push({
                            rowIndex: rowIdx,
                            keyword: targetKeyword,
                            message: `Row ${rowIdx + 1}: ${kw?.caption || targetKeyword} cannot be negative (${num})`,
                            severity: 'hard',
                        })
                    }
                } else if (rawValue.trim()) {
                    errors.push({
                        rowIndex: rowIdx,
                        keyword: targetKeyword,
                        message: `Row ${rowIdx + 1}: "${rawValue}" is not a valid number for ${kw?.caption || targetKeyword}`,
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

        // Store unmapped columns
        for (const { sourceColumn, extraKey } of unmappedCols) {
            const rawValue = rawRow[sourceColumn] ?? ''
            if (rawValue) {
                record[extraKey] =
                    rawValue.length > 500 ? rawValue.slice(0, 500) : rawValue
            }
        }

        data.push(record)
    }

    return { data, errors }
}

// ============================================================================
// 7. Validate transformed claims data
// ============================================================================

export function validateTransformedClaims(
    data: TransformedClaimsRecord[],
    keywords?: IClaimsDataKeyword[]
): ITransformValidationError[] {
    const kws = keywords || GTL_CLAIMS_DATA_KEYWORDS
    const errors: ITransformValidationError[] = []
    const listKeywords = new Map(
        kws
            .filter((k) => k.options.length > 0)
            .map((k) => [k.keyword, new Set(k.options.map((o) => o.value))])
    )
    const mandatoryKeywords = kws.filter((k) => k.isMandatory)

    // Track duplicate claim numbers
    const claimNoCounts = new Map<string, number>()
    for (const record of data) {
        const no = String(record['CLAIMNO'] || '').trim()
        if (no) claimNoCounts.set(no, (claimNoCounts.get(no) || 0) + 1)
    }

    for (let rowIdx = 0; rowIdx < data.length; rowIdx++) {
        const record = data[rowIdx]

        // Check mandatory fields
        for (const kw of mandatoryKeywords) {
            const val = record[kw.keyword]
            if (val === undefined || val === null || val === '') {
                errors.push({
                    rowIndex: rowIdx,
                    keyword: kw.keyword,
                    message: `Row ${rowIdx + 1}: ${kw.caption} is required`,
                    severity: 'hard',
                })
            }
        }

        // Check List-type values
        for (const [keyword, validSet] of listKeywords) {
            const val = record[keyword]
            if (val && typeof val === 'string' && !validSet.has(val)) {
                errors.push({
                    rowIndex: rowIdx,
                    keyword,
                    message: `Row ${rowIdx + 1}: "${val}" is not a valid option for ${kws.find((k) => k.keyword === keyword)?.caption || keyword}`,
                    severity: 'hard',
                })
            }
        }

        // GTL-specific: date of death must be present and valid for death claims
        const deathDate = record['DATEOFDEATH']
        if (
            deathDate &&
            typeof deathDate === 'string' &&
            deathDate.trim() &&
            !/^\d{4}-\d{2}-\d{2}$/.test(deathDate)
        ) {
            errors.push({
                rowIndex: rowIdx,
                keyword: 'DATEOFDEATH',
                message: `Row ${rowIdx + 1}: "${deathDate}" is not a valid date format`,
                severity: 'hard',
            })
        }

        // Future death date check
        const todayISO = new Date().toISOString().split('T')[0]
        if (
            deathDate &&
            typeof deathDate === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(deathDate) &&
            deathDate > todayISO
        ) {
            errors.push({
                rowIndex: rowIdx,
                keyword: 'DATEOFDEATH',
                message: `Row ${rowIdx + 1}: Date of death is in the future (${deathDate})`,
                severity: 'hard',
            })
        }

        // Claim amount should not exceed sum assured significantly
        const claimAmt =
            typeof record['CLAIMAMOUNT'] === 'number'
                ? record['CLAIMAMOUNT']
                : parseFloat(String(record['CLAIMAMOUNT'] || '0'))
        const sa =
            typeof record['SUMASSURED'] === 'number'
                ? record['SUMASSURED']
                : parseFloat(String(record['SUMASSURED'] || '0'))
        if (!isNaN(claimAmt) && !isNaN(sa) && sa > 0 && claimAmt > sa * 1.1) {
            errors.push({
                rowIndex: rowIdx,
                keyword: 'CLAIMAMOUNT',
                message: `Row ${rowIdx + 1}: Claim amount (${claimAmt}) exceeds sum assured (${sa})`,
                severity: 'warning',
            })
        }

        // Duplicate claim number warning
        const claimNo = String(record['CLAIMNO'] || '').trim()
        if (claimNo && (claimNoCounts.get(claimNo) || 0) > 1) {
            errors.push({
                rowIndex: rowIdx,
                keyword: 'CLAIMNO',
                message: `Row ${rowIdx + 1}: Duplicate Claim Number "${claimNo}"`,
                severity: 'warning',
            })
        }
    }

    return errors
}

// ============================================================================
// 8. Compute claims upload summary
// ============================================================================

export function computeClaimsUploadSummary(
    data: TransformedClaimsRecord[]
): IClaimsUploadSummary {
    const statusBreakdown: Record<string, number> = {}
    const claimTypeBreakdown: Record<string, number> = {}
    let totalClaimedAmount = 0
    let totalPaidAmount = 0

    for (const record of data) {
        const status = String(record['CLAIMSTATUS'] || 'Unknown')
        statusBreakdown[status] = (statusBreakdown[status] || 0) + 1

        const claimType = String(record['CLAIMTYPE'] || 'DEATH')
        claimTypeBreakdown[claimType] = (claimTypeBreakdown[claimType] || 0) + 1

        const claimed =
            typeof record['CLAIMAMOUNT'] === 'number'
                ? record['CLAIMAMOUNT']
                : parseFloat(String(record['CLAIMAMOUNT'] || '0'))
        const settled =
            typeof record['SETTLEDAMOUNT'] === 'number'
                ? record['SETTLEDAMOUNT']
                : parseFloat(String(record['SETTLEDAMOUNT'] || '0'))
        if (!isNaN(claimed)) totalClaimedAmount += claimed
        if (!isNaN(settled)) totalPaidAmount += settled
    }

    return {
        totalClaims: data.length,
        statusBreakdown,
        claimTypeBreakdown,
        totalClaimedAmount,
        totalPaidAmount,
    }
}
