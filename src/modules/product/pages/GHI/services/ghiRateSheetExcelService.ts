/**
 * GHI Rate Sheet Excel Service
 * Download/upload UW rate sheet data as Excel for bulk rate editing.
 *
 * Excel structure: single sheet "UW Rate Sheet" with columns:
 *   Section | Name | Rate Key | Premium Key | Rate (%) | Premium
 *
 * Key columns use prefixed machine keys that determine how changes
 * are routed back on upload (cover rates, loadings, blending, etc.).
 */
import { PRICING_METHOD_LABELS } from '../constants/ghi'
import type {
    IUWLoadingItem,
    IUWCoverRateGroup,
    IUWMethodPremium,
    IUWBlendingConfig,
    IUWPremiumPipelineStep,
    PricingMethod,
} from '../types/ghiUW.types'
import { logger } from '@/utils/logger'

import { createStyledWorksheet, workbookToBlob } from './ghiExcelUtils'

// =============================================================================
// Constants
// =============================================================================

const SHEET_NAME = 'UW Rate Sheet'
const MAX_UPLOAD_SIZE = 5 * 1024 * 1024 // 5 MB
const READONLY_KEY = 'readonly'

/** Short labels for Excel column display */
const EXCEL_METHOD_LABELS: Record<PricingMethod, string> = {
    PORTFOLIOMETHOD: 'Portfolio',
    BURN: 'Burn',
    FREQUENCY: 'Frequency',
    PERLIFECOST: 'Per Life',
}

const COLUMNS = [
    { key: 'section', header: 'Section', width: 18 },
    { key: 'name', header: 'Name', width: 40 },
    { key: 'rateKey', header: 'Rate Key', width: 45 },
    { key: 'premKey', header: 'Premium Key', width: 45 },
    { key: 'rate', header: 'Rate (%)', width: 16 },
    { key: 'premium', header: 'Premium', width: 18 },
]

// Fill colors (ARGB)
const FILL_SECTION_BLUE = 'FFD6E4F0'
const FILL_SECTION_AMBER = 'FFFFF3CD'
const FILL_SECTION_SLATE = 'FFE2E8F0'
const FILL_SECTION_INDIGO = 'FFE0E7FF'
const FILL_SECTION_VIOLET = 'FFEDE9FE'
const FILL_EDITABLE = 'FFFFF9E6'
const FILL_READONLY = 'FFF5F5F5'

// =============================================================================
// Types
// =============================================================================

interface IRateSheetGenerateInput {
    coverRateGroups: IUWCoverRateGroup[]
    loadings: IUWLoadingItem[]
    methodPremiums: IUWMethodPremium[]
    blending: IUWBlendingConfig
    premiumPipeline: IUWPremiumPipelineStep[]
}

export interface IRateSheetChanges {
    coverRateChanges: Array<{ compositeKey: string; newValue: number }>
    loadingRateChanges: Array<{ rateKey: string; newRate: number }>
    loadingPremiumChanges: Array<{ premKeyword: string; newPremium: number }>
    coverPremiumChanges: Array<{
        coverCode: string
        premKeyword: string
        newPremium: number
    }>
    blendingWeightChanges: Array<{ method: PricingMethod; weight: number }>
    methodPremiumChanges: Array<{ method: PricingMethod; newPremium: number }>
    methodRiskBaseChanges: Array<{ method: PricingMethod; newValue: number }>
}

interface IRateSheetParseContext {
    coverRateGroups: IUWCoverRateGroup[]
    loadings: IUWLoadingItem[]
    blending: IUWBlendingConfig
    methodPremiums?: IUWMethodPremium[]
}

// =============================================================================
// Internal helpers
// =============================================================================

type ExcelSheet = ReturnType<
    InstanceType<typeof import('exceljs').Workbook>['addWorksheet']
>

interface IRowData {
    section: string
    name: string
    rateKey: string
    premKey: string
    rate: number | string | null
    premium: number | string | null
}

function addSectionHeader(
    sheet: ExcelSheet,
    title: string,
    fillColor: string
): void {
    const row = sheet.addRow({
        section: title,
        name: '',
        rateKey: '',
        premKey: '',
        rate: '',
        premium: '',
    })
    row.font = { bold: true }
    row.eachCell((cell) => {
        cell.fill = {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: fillColor },
        }
    })
}

function addDataRow(
    sheet: ExcelSheet,
    data: IRowData,
    isReadonly: boolean
): void {
    const row = sheet.addRow(data)
    if (isReadonly) {
        row.eachCell((cell) => {
            cell.fill = {
                type: 'pattern' as const,
                pattern: 'solid' as const,
                fgColor: { argb: FILL_READONLY },
            }
        })
    } else {
        // Highlight editable rate (col 5) and premium (col 6) cells
        const rateCell = row.getCell(5)
        const premCell = row.getCell(6)
        if (data.rate !== null && data.rate !== '') {
            rateCell.fill = {
                type: 'pattern' as const,
                pattern: 'solid' as const,
                fgColor: { argb: FILL_EDITABLE },
            }
        }
        if (data.premium !== null && data.premium !== '') {
            premCell.fill = {
                type: 'pattern' as const,
                pattern: 'solid' as const,
                fgColor: { argb: FILL_EDITABLE },
            }
        }
    }
}

function categorizeLoadings(loadings: IUWLoadingItem[]) {
    const risk = loadings.filter((l) => l.category === 'risk')
    const other = loadings.filter(
        (l) =>
            !l.calcmethod &&
            l.category !== 'cover' &&
            l.category !== 'risk' &&
            l.category !== 'commercial'
    )
    return { risk, other }
}

// =============================================================================
// Download — Generate Excel
// =============================================================================

export async function generateRateSheetExcel(
    data: IRateSheetGenerateInput
): Promise<Blob> {
    const {
        coverRateGroups,
        loadings,
        methodPremiums,
        blending,
        premiumPipeline,
    } = data
    const { workbook, sheet } = await createStyledWorksheet(SHEET_NAME, COLUMNS)

    const enabledCovers = coverRateGroups.filter((g) => g.isEnabled)
    const { risk, other } = categorizeLoadings(loadings)

    // ── Cover Rates & Premiums ──
    if (enabledCovers.length > 0) {
        addSectionHeader(sheet, 'Cover Rates & Premiums', FILL_SECTION_BLUE)

        for (const group of enabledCovers) {
            if (group.rateShape === 'scalar') {
                const entry = group.rateEntries[0]
                if (!entry) continue
                addDataRow(
                    sheet,
                    {
                        section: 'Cover Rates',
                        name: group.label,
                        rateKey: entry.compositeKey,
                        premKey: `coverPrem::${group.coverCode}::${group.premiumKeyword}`,
                        rate: parseFloat(
                            (entry.modifiedValue * 100).toFixed(4)
                        ),
                        premium: parseFloat(group.premium.toFixed(2)),
                    },
                    false
                )
            } else {
                // Dimensional — one row per dimension entry (rate editable, premium read-only per dim)
                for (const entry of group.rateEntries) {
                    const dimLabel = Object.values(entry.dimensions).join(', ')
                    addDataRow(
                        sheet,
                        {
                            section: 'Cover Rates',
                            name: `${group.label} — ${dimLabel} [${entry.rateKeyword}]`,
                            rateKey: entry.compositeKey,
                            premKey: '',
                            rate: parseFloat(
                                (entry.modifiedValue * 100).toFixed(4)
                            ),
                            premium: '',
                        },
                        false
                    )
                }
                // Group-level premium row
                addDataRow(
                    sheet,
                    {
                        section: 'Cover Premium',
                        name: `${group.label} (Total Premium)`,
                        rateKey: '',
                        premKey: `coverPrem::${group.coverCode}::${group.premiumKeyword}`,
                        rate: '',
                        premium: parseFloat(group.premium.toFixed(2)),
                    },
                    false
                )
            }
        }
    }

    // ── Risk Loadings ──
    if (risk.length > 0) {
        addSectionHeader(sheet, 'Risk Loadings', FILL_SECTION_AMBER)
        for (const l of risk) {
            addDataRow(
                sheet,
                {
                    section: 'Risk Loadings',
                    name: l.label,
                    rateKey: `loading::${l.rateKey}`,
                    premKey: `loadingPrem::${l.premiumKeyword}`,
                    rate: parseFloat((l.modifiedRate * 100).toFixed(4)),
                    premium: parseFloat(l.modifiedPremium.toFixed(2)),
                },
                false
            )
        }
    }

    // ── Other Loadings ──
    if (other.length > 0) {
        addSectionHeader(sheet, 'Other Loadings', FILL_SECTION_SLATE)
        for (const l of other) {
            addDataRow(
                sheet,
                {
                    section: 'Other Loadings',
                    name: l.label,
                    rateKey: `loading::${l.rateKey}`,
                    premKey: `loadingPrem::${l.premiumKeyword}`,
                    rate: parseFloat((l.modifiedRate * 100).toFixed(4)),
                    premium: parseFloat(l.modifiedPremium.toFixed(2)),
                },
                false
            )
        }
    }

    // ── Blending Weights ──
    if (blending.isBlendingEnabled) {
        addSectionHeader(sheet, 'Blending Weights', FILL_SECTION_VIOLET)
        for (const mp of methodPremiums) {
            const weight = blending.weights[mp.method] ?? 0
            addDataRow(
                sheet,
                {
                    section: 'Blending',
                    name: mp.label,
                    rateKey: `blendWeight::${mp.method}`,
                    premKey: READONLY_KEY,
                    rate: weight,
                    premium: parseFloat(mp.premiumExclGST.toFixed(2)),
                },
                false
            )
        }
    }

    // ── Method Premium (editable risk base + commercial rates/premiums + method premium) ──
    addSectionHeader(sheet, 'Method Premium', FILL_SECTION_INDIGO)

    // Risk base rows per method
    for (const mp of methodPremiums) {
        if (mp.riskBase > 0) {
            addDataRow(
                sheet,
                {
                    section: 'Method Risk Base',
                    name: `${mp.label} — Risk Base`,
                    rateKey: mp.isRiskEditable
                        ? `methodRisk::${mp.method}`
                        : READONLY_KEY,
                    premKey: READONLY_KEY,
                    rate: '',
                    premium: parseFloat(mp.riskBase.toFixed(2)),
                },
                !mp.isRiskEditable
            )
        }
    }

    // Commercial rows grouped by rateKey (4 groups × 4 methods)
    const commercialByRate = new Map<
        string,
        {
            rateKey: string
            label: string
            premiums: Map<PricingMethod, IUWLoadingItem>
        }
    >()
    for (const l of loadings) {
        if (l.category !== 'commercial' || !l.calcmethod) continue
        if (!PRICING_METHOD_LABELS[l.calcmethod as PricingMethod]) continue
        const pm = l.calcmethod as PricingMethod
        let group = commercialByRate.get(l.rateKey)
        if (!group) {
            group = { rateKey: l.rateKey, label: l.label, premiums: new Map() }
            commercialByRate.set(l.rateKey, group)
        }
        if (l.calcmethod === 'PORTFOLIOMETHOD') group.label = l.label
        group.premiums.set(pm, l)
    }

    for (const group of commercialByRate.values()) {
        const anyLoading = group.premiums.values().next().value
        if (!anyLoading) continue
        // Rate row for this commercial group
        addDataRow(
            sheet,
            {
                section: 'Comm Rate',
                name: `${group.label} — Rate`,
                rateKey: `commRate::${group.rateKey}`,
                premKey: READONLY_KEY,
                rate: parseFloat((anyLoading.modifiedRate * 100).toFixed(4)),
                premium: '',
            },
            false
        )
        // Premium per method
        for (const mp of methodPremiums) {
            const item = group.premiums.get(mp.method)
            if (!item) continue
            addDataRow(
                sheet,
                {
                    section: 'Comm Premium',
                    name: `${group.label} — ${EXCEL_METHOD_LABELS[mp.method] ?? mp.method}`,
                    rateKey: READONLY_KEY,
                    premKey: `commPrem::${item.premiumKeyword}`,
                    rate: '',
                    premium: parseFloat(item.modifiedPremium.toFixed(2)),
                },
                false
            )
        }
    }

    // Method premium rows
    for (const mp of methodPremiums) {
        addDataRow(
            sheet,
            {
                section: 'Method Premium',
                name: mp.label,
                rateKey: mp.isEditable
                    ? `methodPrem::${mp.method}`
                    : READONLY_KEY,
                premKey: READONLY_KEY,
                rate: '',
                premium: parseFloat(mp.premiumExclGST.toFixed(2)),
            },
            !mp.isEditable
        )
    }

    // ── Premium Pipeline (read-only) ──
    if (premiumPipeline.length > 0) {
        addSectionHeader(sheet, 'Premium Pipeline', FILL_SECTION_VIOLET)
        for (const step of premiumPipeline) {
            addDataRow(
                sheet,
                {
                    section: 'Premium Pipeline',
                    name: step.label,
                    rateKey: READONLY_KEY,
                    premKey: READONLY_KEY,
                    rate: '',
                    premium: parseFloat(step.amount.toFixed(2)),
                },
                true
            )
        }
    }

    return workbookToBlob(workbook)
}

// =============================================================================
// Upload — Parse Excel
// =============================================================================

export async function parseRateSheetExcel(
    file: File,
    context: IRateSheetParseContext
): Promise<IRateSheetChanges> {
    // File size guard
    if (file.size > MAX_UPLOAD_SIZE) {
        throw new Error(
            `File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed is 5 MB.`
        )
    }

    const ExcelJS = await import('exceljs')
    const arrayBuffer = await file.arrayBuffer()
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(arrayBuffer)

    const sheet = workbook.worksheets[0]
    if (!sheet) {
        throw new Error('No worksheet found in uploaded file.')
    }

    // Validate header row
    const headerRow = sheet.getRow(1)
    const headers: string[] = []
    headerRow.eachCell((cell, colNumber) => {
        headers[colNumber] = String(cell.value || '').trim()
    })

    const requiredHeaders = ['Rate Key', 'Premium Key', 'Rate (%)', 'Premium']
    for (const h of requiredHeaders) {
        if (!headers.includes(h)) {
            throw new Error(
                `Missing required column "${h}". Please use a file downloaded from this page.`
            )
        }
    }

    // Find column indices
    const rateKeyCol = headers.indexOf('Rate Key')
    const premKeyCol = headers.indexOf('Premium Key')
    const rateCol = headers.indexOf('Rate (%)')
    const premCol = headers.indexOf('Premium')

    // Build lookup maps for original values (to diff against)
    const originalCoverRates = new Map<string, number>()
    const originalLoadingRates = new Map<string, number>()
    const originalLoadingPremiums = new Map<string, number>()
    const originalCoverPremiums = new Map<string, number>()
    const originalBlendWeights = new Map<PricingMethod, number>()

    for (const group of context.coverRateGroups) {
        if (!group.isEnabled) continue
        for (const entry of group.rateEntries) {
            originalCoverRates.set(entry.compositeKey, entry.modifiedValue)
        }
        const cpKey = `coverPrem::${group.coverCode}::${group.premiumKeyword}`
        originalCoverPremiums.set(cpKey, group.premium)
    }

    for (const l of context.loadings) {
        originalLoadingRates.set(l.rateKey, l.modifiedRate)
        originalLoadingPremiums.set(l.premiumKeyword, l.modifiedPremium)
    }

    if (context.blending.isBlendingEnabled) {
        for (const [method, weight] of Object.entries(
            context.blending.weights
        )) {
            originalBlendWeights.set(method as PricingMethod, weight)
        }
    }

    const originalMethodPremiums = new Map<PricingMethod, number>()
    const originalMethodRiskBases = new Map<PricingMethod, number>()
    if (context.methodPremiums) {
        for (const mp of context.methodPremiums) {
            originalMethodPremiums.set(mp.method, mp.premiumExclGST)
            originalMethodRiskBases.set(mp.method, mp.riskBase)
        }
    }

    // Collect changes
    const changes: IRateSheetChanges = {
        coverRateChanges: [],
        loadingRateChanges: [],
        loadingPremiumChanges: [],
        coverPremiumChanges: [],
        blendingWeightChanges: [],
        methodPremiumChanges: [],
        methodRiskBaseChanges: [],
    }

    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return // skip header

        const rateKeyRaw = String(row.getCell(rateKeyCol).value || '').trim()
        const premKeyRaw = String(row.getCell(premKeyCol).value || '').trim()

        // Skip section headers (empty keys) and readonly rows
        if (
            (!rateKeyRaw && !premKeyRaw) ||
            (rateKeyRaw === READONLY_KEY && premKeyRaw === READONLY_KEY)
        ) {
            return
        }

        const rateVal = parseFloat(String(row.getCell(rateCol).value ?? ''))
        const premVal = parseFloat(String(row.getCell(premCol).value ?? ''))

        // --- Cover rate changes ---
        if (
            rateKeyRaw &&
            rateKeyRaw !== READONLY_KEY &&
            !rateKeyRaw.startsWith('loading::') &&
            !rateKeyRaw.startsWith('blendWeight::') &&
            !rateKeyRaw.startsWith('commRate::') &&
            !rateKeyRaw.startsWith('methodPrem::') &&
            !rateKeyRaw.startsWith('methodRisk::')
        ) {
            // This is a compositeKey for a cover rate
            if (!isNaN(rateVal)) {
                const newValue = rateVal / 100 // convert from percentage
                const original = originalCoverRates.get(rateKeyRaw)
                if (
                    original !== undefined &&
                    Math.abs(newValue - original) > 1e-8
                ) {
                    changes.coverRateChanges.push({
                        compositeKey: rateKeyRaw,
                        newValue,
                    })
                }
            }
        }

        // --- Cover premium changes ---
        if (premKeyRaw && premKeyRaw.startsWith('coverPrem::')) {
            if (!isNaN(premVal)) {
                const original = originalCoverPremiums.get(premKeyRaw)
                if (
                    original !== undefined &&
                    Math.abs(premVal - original) > 0.005
                ) {
                    const parts = premKeyRaw.split('::')
                    const coverCode = parts[1]
                    const premKeyword = parts[2]
                    changes.coverPremiumChanges.push({
                        coverCode,
                        premKeyword,
                        newPremium: premVal,
                    })
                }
            }
        }

        // --- Loading rate changes ---
        if (rateKeyRaw.startsWith('loading::')) {
            const actualRateKey = rateKeyRaw.replace('loading::', '')
            if (!isNaN(rateVal)) {
                const newRate = rateVal / 100
                const original = originalLoadingRates.get(actualRateKey)
                if (
                    original !== undefined &&
                    Math.abs(newRate - original) > 1e-8
                ) {
                    changes.loadingRateChanges.push({
                        rateKey: actualRateKey,
                        newRate,
                    })
                }
            }
        }

        // --- Loading premium changes ---
        if (premKeyRaw.startsWith('loadingPrem::')) {
            const actualPremKeyword = premKeyRaw.replace('loadingPrem::', '')
            if (!isNaN(premVal)) {
                const original = originalLoadingPremiums.get(actualPremKeyword)
                if (
                    original !== undefined &&
                    Math.abs(premVal - original) > 0.005
                ) {
                    changes.loadingPremiumChanges.push({
                        premKeyword: actualPremKeyword,
                        newPremium: premVal,
                    })
                }
            }
        }

        // --- Commercial rate changes (from Method Premium matrix) ---
        if (rateKeyRaw.startsWith('commRate::')) {
            const actualRateKey = rateKeyRaw.replace('commRate::', '')
            if (!isNaN(rateVal)) {
                const newRate = rateVal / 100
                const original = originalLoadingRates.get(actualRateKey)
                if (
                    original !== undefined &&
                    Math.abs(newRate - original) > 1e-8
                ) {
                    changes.loadingRateChanges.push({
                        rateKey: actualRateKey,
                        newRate,
                    })
                }
            }
        }

        // --- Commercial premium changes (from Method Premium matrix) ---
        if (premKeyRaw.startsWith('commPrem::')) {
            const actualPremKeyword = premKeyRaw.replace('commPrem::', '')
            if (!isNaN(premVal)) {
                const original = originalLoadingPremiums.get(actualPremKeyword)
                if (
                    original !== undefined &&
                    Math.abs(premVal - original) > 0.005
                ) {
                    changes.loadingPremiumChanges.push({
                        premKeyword: actualPremKeyword,
                        newPremium: premVal,
                    })
                }
            }
        }

        // --- Blending weight changes ---
        if (rateKeyRaw.startsWith('blendWeight::')) {
            const method = rateKeyRaw.replace(
                'blendWeight::',
                ''
            ) as PricingMethod
            if (!isNaN(rateVal)) {
                const original = originalBlendWeights.get(method)
                if (
                    original !== undefined &&
                    Math.abs(rateVal - original) > 0.01
                ) {
                    changes.blendingWeightChanges.push({
                        method,
                        weight: rateVal,
                    })
                }
            }
        }

        // --- Method premium changes ---
        if (rateKeyRaw.startsWith('methodPrem::')) {
            const method = rateKeyRaw.replace(
                'methodPrem::',
                ''
            ) as PricingMethod
            if (!isNaN(premVal)) {
                const original = originalMethodPremiums.get(method)
                if (
                    original !== undefined &&
                    Math.abs(premVal - original) > 0.005
                ) {
                    changes.methodPremiumChanges.push({
                        method,
                        newPremium: premVal,
                    })
                }
            }
        }

        // --- Method risk base changes ---
        if (rateKeyRaw.startsWith('methodRisk::')) {
            const method = rateKeyRaw.replace(
                'methodRisk::',
                ''
            ) as PricingMethod
            if (!isNaN(premVal)) {
                const original = originalMethodRiskBases.get(method)
                if (
                    original !== undefined &&
                    Math.abs(premVal - original) > 0.005
                ) {
                    changes.methodRiskBaseChanges.push({
                        method,
                        newValue: premVal,
                    })
                }
            }
        }
    })

    const totalChanges =
        changes.coverRateChanges.length +
        changes.loadingRateChanges.length +
        changes.loadingPremiumChanges.length +
        changes.coverPremiumChanges.length +
        changes.blendingWeightChanges.length +
        changes.methodPremiumChanges.length +
        changes.methodRiskBaseChanges.length

    logger.info(
        'RateSheetExcel',
        `Parsed ${totalChanges} change(s) from uploaded file`
    )

    return changes
}
