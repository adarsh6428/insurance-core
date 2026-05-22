/**
 * GHI Proposal PDF Generation Service
 *
 * Generates professional PDF proposals for Group Health Insurance quotations.
 * Uses dynamic imports for jsPDF and jspdf-autotable to keep the main bundle lean.
 * All monetary values use formatAmount from @/utils/formatters.
 */
import type { jsPDF } from 'jspdf'
import i18next from 'i18next'
import type {
    IGHIPlanVariant,
    IGHIPlanPremiumSummary,
    IDemographyRow,
} from '../types/ghi.types'
import { formatAmount, formatDate } from '@/utils/formatters'
import { logger } from '@/utils/logger'

interface IJsPDFWithAutoTable extends jsPDF {
    autoTable: (options: unknown) => void
    lastAutoTable: { finalY: number }
}

// ============================================================================
// Constants
// ============================================================================

const LOG_TAG = 'GHIProposalPdf'

const COLORS = {
    primary: [13, 71, 161] as [number, number, number], // Deep blue
    primaryLight: [227, 242, 253] as [number, number, number], // Light blue bg
    secondary: [55, 71, 79] as [number, number, number], // Slate
    accent: [0, 137, 123] as [number, number, number], // Teal
    success: [46, 125, 50] as [number, number, number], // Green
    textDark: [33, 33, 33] as [number, number, number], // Near black
    textMedium: [97, 97, 97] as [number, number, number], // Medium gray
    textLight: [158, 158, 158] as [number, number, number], // Light gray
    white: [255, 255, 255] as [number, number, number],
    tableBorder: [224, 224, 224] as [number, number, number],
    tableStripe: [245, 245, 245] as [number, number, number],
    divider: [189, 189, 189] as [number, number, number],
} as const

const FONTS = {
    titleSize: 22,
    headingSize: 14,
    subHeadingSize: 12,
    bodySize: 10,
    smallSize: 8,
    footerSize: 7,
} as const

const LAYOUT = {
    margin: 20,
    footerHeight: 15,
    headerHeight: 12,
} as const

const DEFAULT_TERMS_AND_CONDITIONS = () => [
    i18next.t('ghi.pdf.terms.quotationValidity', {
        defaultValue:
            'This quotation is valid for 30 days from the date of issue.',
    }),
    i18next.t('ghi.pdf.terms.premiumRatesSubject', {
        defaultValue:
            'Premium rates are subject to change based on final member data and underwriting review.',
    }),
    i18next.t('ghi.pdf.terms.coverageSubject', {
        defaultValue:
            'Coverage is subject to the terms, conditions, and exclusions of the master policy.',
    }),
    i18next.t('ghi.pdf.terms.insurerRightToModify', {
        defaultValue:
            'The insurer reserves the right to modify coverage terms based on claims experience.',
    }),
    i18next.t('ghi.pdf.terms.claimsProcess', {
        defaultValue:
            'All claims are subject to the standard claims process and documentation requirements.',
    }),
    i18next.t('ghi.pdf.terms.preExistingDisease', {
        defaultValue:
            'Pre-existing disease coverage is subject to applicable waiting periods as per policy terms.',
    }),
    i18next.t('ghi.pdf.terms.sumInsuredFloater', {
        defaultValue:
            'The sum insured is on a floater basis unless otherwise specified in plan configuration.',
    }),
    i18next.t('ghi.pdf.terms.renewalTerms', {
        defaultValue:
            'Renewal terms will be based on claims experience during the policy period.',
    }),
    i18next.t('ghi.pdf.terms.disputeJurisdiction', {
        defaultValue:
            'Any dispute arising from this policy shall be subject to the jurisdiction of applicable courts.',
    }),
    i18next.t('ghi.pdf.terms.proposalNotContract', {
        defaultValue:
            'This proposal does not constitute a contract of insurance until accepted and premium is received.',
    }),
]

const STANDARD_EXCLUSIONS = () => [
    i18next.t('ghi.pdf.exclusions.war', {
        defaultValue:
            'War, invasion, act of foreign enemy, hostilities, or warlike operations.',
    }),
    i18next.t('ghi.pdf.exclusions.nuclear', {
        defaultValue: 'Nuclear, chemical, or biological contamination.',
    }),
    i18next.t('ghi.pdf.exclusions.selfInflicted', {
        defaultValue: 'Self-inflicted injuries or attempted suicide.',
    }),
    i18next.t('ghi.pdf.exclusions.alcoholDrug', {
        defaultValue: 'Treatment arising from alcohol or drug abuse.',
    }),
    i18next.t('ghi.pdf.exclusions.cosmetic', {
        defaultValue:
            'Cosmetic or aesthetic treatment unless necessitated by injury.',
    }),
    i18next.t('ghi.pdf.exclusions.experimental', {
        defaultValue: 'Experimental or unproven treatments.',
    }),
    i18next.t('ghi.pdf.exclusions.dental', {
        defaultValue: 'Dental treatment unless arising from accidental injury.',
    }),
    i18next.t('ghi.pdf.exclusions.congenital', {
        defaultValue:
            'Congenital conditions and genetic disorders (as per policy terms).',
    }),
    i18next.t('ghi.pdf.exclusions.outsideNetwork', {
        defaultValue:
            'Treatment outside the network of hospitals unless in emergency.',
    }),
    i18next.t('ghi.pdf.exclusions.nonAllopathic', {
        defaultValue:
            'Non-allopathic treatments unless specifically covered under the plan.',
    }),
]

// ============================================================================
// Types
// ============================================================================

/** Sections that can be toggled on/off in the PDF output */
export interface IProposalPdfSections {
    coverPage: boolean
    executiveSummary: boolean
    planDetails: boolean
    planComparison: boolean
    networkServices: boolean
    termsConditions: boolean
    acceptancePage: boolean
}

/** Group/client data for the proposal */
export interface IProposalGroupData {
    clientName: string
    clientAddress?: string
    clientIndustry?: string
    clientContactPerson?: string
    clientContactEmail?: string
    clientContactPhone?: string
    quotationGroupId: string
    quotationRefNo?: string
    effectiveDate?: string
    expiryDate?: string
    policyPeriod?: string
    totalLives?: number
    totalFamilies?: number
    groupSize?: string
}

/** Branding configuration for the PDF */
export interface IProposalBranding {
    companyName: string
    companyLogo?: string
    companyAddress?: string
    companyPhone?: string
    companyEmail?: string
    companyWebsite?: string
    primaryColor?: [number, number, number]
    accentColor?: [number, number, number]
}

/** Full options for PDF generation */
export interface IProposalPdfOptions {
    groupData: IProposalGroupData
    plans: IGHIPlanVariant[]
    sections: IProposalPdfSections
    branding: IProposalBranding
    preparedBy?: string
    customTerms?: string[]
    customExclusions?: string[]
    networkHospitals?: string[]
    tpaName?: string
}

/** Internal doc context passed between helper functions */
interface IPdfDocContext {
    doc: IJsPDFWithAutoTable
    options: IProposalPdfOptions
    pageWidth: number
    pageHeight: number
    contentWidth: number
    primaryColor: [number, number, number]
    accentColor: [number, number, number]
    totalPages: number
}

// ============================================================================
// Helper: Page Break Check
// ============================================================================

function checkPageBreak(
    ctx: IPdfDocContext,
    yPos: number,
    neededSpace: number
): number {
    if (yPos + neededSpace > ctx.pageHeight - LAYOUT.footerHeight - 10) {
        ctx.doc.addPage()
        ctx.totalPages++
        addPageHeader(ctx)
        return LAYOUT.margin + LAYOUT.headerHeight
    }
    return yPos
}

// ============================================================================
// Helper: Page Header & Footer
// ============================================================================

function addPageHeader(ctx: IPdfDocContext): void {
    const { doc, pageWidth, options } = ctx
    const brandColor = ctx.primaryColor

    // Thin brand bar at top
    doc.setFillColor(brandColor[0], brandColor[1], brandColor[2])
    doc.rect(0, 0, pageWidth, 3, 'F')

    // Company name in header
    doc.setFontSize(FONTS.smallSize)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(
        COLORS.textLight[0],
        COLORS.textLight[1],
        COLORS.textLight[2]
    )
    doc.text(options.branding.companyName, LAYOUT.margin, 10)

    // Quotation ref in header right
    if (options.groupData.quotationRefNo) {
        doc.text(
            `${i18next.t('ghi.pdf.header.ref', { defaultValue: 'Ref' })}: ${options.groupData.quotationRefNo}`,
            pageWidth - LAYOUT.margin,
            10,
            { align: 'right' }
        )
    }
}

function addPageNumbers(ctx: IPdfDocContext): void {
    const { doc, pageWidth, pageHeight } = ctx
    const totalPagesCount = doc.getNumberOfPages()

    for (let i = 1; i <= totalPagesCount; i++) {
        doc.setPage(i)
        doc.setFontSize(FONTS.footerSize)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(
            COLORS.textLight[0],
            COLORS.textLight[1],
            COLORS.textLight[2]
        )

        // Page number center
        doc.text(
            i18next.t('ghi.pdf.footer.pageOf', {
                defaultValue: 'Page {{current}} of {{total}}',
                current: i,
                total: totalPagesCount,
            }),
            pageWidth / 2,
            pageHeight - 8,
            { align: 'center' }
        )

        // Divider line above footer
        doc.setDrawColor(
            COLORS.divider[0],
            COLORS.divider[1],
            COLORS.divider[2]
        )
        doc.setLineWidth(0.3)
        doc.line(
            LAYOUT.margin,
            pageHeight - LAYOUT.footerHeight,
            pageWidth - LAYOUT.margin,
            pageHeight - LAYOUT.footerHeight
        )

        // Confidential note
        doc.setFontSize(6)
        doc.text(
            i18next.t('ghi.pdf.footer.confidential', {
                defaultValue: 'CONFIDENTIAL - For intended recipient only',
            }),
            pageWidth - LAYOUT.margin,
            pageHeight - 8,
            { align: 'right' }
        )
    }
}

// ============================================================================
// Helper: Section Title
// ============================================================================

function addSectionTitle(
    ctx: IPdfDocContext,
    yPos: number,
    title: string
): number {
    yPos = checkPageBreak(ctx, yPos, 20)
    const { doc, contentWidth, primaryColor } = ctx

    // Section title bar
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
    doc.roundedRect(LAYOUT.margin, yPos - 5, contentWidth, 10, 2, 2, 'F')
    doc.setFontSize(FONTS.headingSize)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2])
    doc.text(title, LAYOUT.margin + 5, yPos + 2)

    return yPos + 15
}

function addSubHeading(
    ctx: IPdfDocContext,
    yPos: number,
    title: string
): number {
    yPos = checkPageBreak(ctx, yPos, 12)
    const { doc, primaryColor } = ctx

    doc.setFontSize(FONTS.subHeadingSize)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2])
    doc.text(title, LAYOUT.margin, yPos)

    // Underline
    const textWidth = doc.getTextWidth(title)
    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2])
    doc.setLineWidth(0.5)
    doc.line(LAYOUT.margin, yPos + 1.5, LAYOUT.margin + textWidth, yPos + 1.5)

    return yPos + 8
}

function addBodyText(ctx: IPdfDocContext, yPos: number, text: string): number {
    const { doc, contentWidth } = ctx
    doc.setFontSize(FONTS.bodySize)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(COLORS.textDark[0], COLORS.textDark[1], COLORS.textDark[2])

    const lines = doc.splitTextToSize(text, contentWidth)
    for (const line of lines) {
        yPos = checkPageBreak(ctx, yPos, 6)
        doc.text(line, LAYOUT.margin, yPos)
        yPos += 5
    }
    return yPos + 2
}

function addKeyValue(
    ctx: IPdfDocContext,
    yPos: number,
    label: string,
    value: string
): number {
    yPos = checkPageBreak(ctx, yPos, 6)
    const { doc } = ctx

    doc.setFontSize(FONTS.bodySize)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(
        COLORS.textMedium[0],
        COLORS.textMedium[1],
        COLORS.textMedium[2]
    )
    doc.text(`${label}:`, LAYOUT.margin, yPos)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(COLORS.textDark[0], COLORS.textDark[1], COLORS.textDark[2])
    doc.text(value, LAYOUT.margin + 55, yPos)

    return yPos + 6
}

// ============================================================================
// Section: Cover Page
// ============================================================================

function addCoverPage(ctx: IPdfDocContext, yPos: number): number {
    const { doc, pageWidth, pageHeight, options, primaryColor, accentColor } =
        ctx

    // Full-page gradient-effect background
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
    doc.rect(0, 0, pageWidth, pageHeight * 0.45, 'F')

    // Decorative accent band
    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2])
    doc.rect(0, pageHeight * 0.45, pageWidth, 4, 'F')

    // Company name
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2])
    doc.text(options.branding.companyName.toUpperCase(), pageWidth / 2, 40, {
        align: 'center',
    })

    // Title
    doc.setFontSize(32)
    doc.setFont('helvetica', 'bold')
    doc.text(
        i18next.t('ghi.pdf.cover.title', {
            defaultValue: 'Group Health Insurance',
        }),
        pageWidth / 2,
        70,
        { align: 'center' }
    )

    doc.setFontSize(24)
    doc.text(
        i18next.t('ghi.pdf.cover.subtitle', { defaultValue: 'Proposal' }),
        pageWidth / 2,
        85,
        { align: 'center' }
    )

    // Thin separator
    doc.setDrawColor(COLORS.white[0], COLORS.white[1], COLORS.white[2])
    doc.setLineWidth(0.5)
    doc.line(pageWidth / 2 - 40, 95, pageWidth / 2 + 40, 95)

    // Client name
    doc.setFontSize(18)
    doc.setFont('helvetica', 'normal')
    doc.text(
        i18next.t('ghi.pdf.cover.preparedFor', {
            defaultValue: 'Prepared for',
        }),
        pageWidth / 2,
        108,
        { align: 'center' }
    )

    doc.setFontSize(22)
    doc.setFont('helvetica', 'bold')
    doc.text(options.groupData.clientName, pageWidth / 2, 120, {
        align: 'center',
    })

    // Details section below the banner
    const detailsStartY = pageHeight * 0.45 + 20

    doc.setTextColor(COLORS.textDark[0], COLORS.textDark[1], COLORS.textDark[2])

    const detailItems: [string, string][] = []

    if (options.groupData.quotationRefNo) {
        detailItems.push([
            i18next.t('ghi.pdf.cover.referenceNo', {
                defaultValue: 'Reference No.',
            }),
            options.groupData.quotationRefNo,
        ])
    }
    if (options.groupData.effectiveDate) {
        detailItems.push([
            i18next.t('ghi.pdf.cover.effectiveDate', {
                defaultValue: 'Effective Date',
            }),
            formatDate(options.groupData.effectiveDate),
        ])
    }
    if (options.groupData.policyPeriod) {
        detailItems.push([
            i18next.t('ghi.pdf.cover.policyPeriod', {
                defaultValue: 'Policy Period',
            }),
            options.groupData.policyPeriod,
        ])
    }
    if (options.groupData.totalLives) {
        detailItems.push([
            i18next.t('ghi.pdf.cover.totalLives', {
                defaultValue: 'Total Lives',
            }),
            String(options.groupData.totalLives),
        ])
    }
    if (options.plans.length > 0) {
        detailItems.push([
            i18next.t('ghi.pdf.cover.plansOffered', {
                defaultValue: 'Plans Offered',
            }),
            String(options.plans.length),
        ])
    }

    let detailY = detailsStartY
    const colLeft = pageWidth / 2 - 50

    for (const [label, value] of detailItems) {
        doc.setFontSize(FONTS.bodySize)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(
            COLORS.textMedium[0],
            COLORS.textMedium[1],
            COLORS.textMedium[2]
        )
        doc.text(label, colLeft, detailY)

        doc.setFont('helvetica', 'normal')
        doc.setTextColor(
            COLORS.textDark[0],
            COLORS.textDark[1],
            COLORS.textDark[2]
        )
        doc.text(value, colLeft + 55, detailY)
        detailY += 8
    }

    // Prepared by
    doc.setFontSize(FONTS.smallSize)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(
        COLORS.textLight[0],
        COLORS.textLight[1],
        COLORS.textLight[2]
    )

    const footerY = pageHeight - 30
    if (options.preparedBy) {
        doc.text(
            `${i18next.t('ghi.pdf.cover.preparedBy', { defaultValue: 'Prepared by' })}: ${options.preparedBy}`,
            pageWidth / 2,
            footerY,
            { align: 'center' }
        )
    }
    doc.text(
        `${i18next.t('ghi.pdf.cover.generatedOn', { defaultValue: 'Generated on' })}: ${formatDate(new Date())}`,
        pageWidth / 2,
        footerY + 6,
        { align: 'center' }
    )

    // Confidential
    doc.setFontSize(7)
    doc.setTextColor(
        COLORS.textLight[0],
        COLORS.textLight[1],
        COLORS.textLight[2]
    )
    doc.text(
        i18next.t('ghi.pdf.cover.confidentialNotice', {
            defaultValue:
                'This document is confidential and intended solely for the addressee.',
        }),
        pageWidth / 2,
        pageHeight - 10,
        { align: 'center' }
    )

    return yPos
}

// ============================================================================
// Section: Executive Summary
// ============================================================================

function addExecutiveSummary(ctx: IPdfDocContext, yPos: number): number {
    const { doc, options } = ctx

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.pdf.section.executiveSummary', {
            defaultValue: 'Executive Summary',
        })
    )
    yPos += 3

    // Introduction text
    yPos = addBodyText(
        ctx,
        yPos,
        i18next.t('ghi.pdf.executiveSummary.intro', {
            defaultValue:
                "We are pleased to present this Group Health Insurance proposal for {{clientName}}. This comprehensive plan is designed to provide quality healthcare coverage for your employees and their dependents, ensuring their well-being while supporting your organization's employee benefits strategy.",
            clientName: options.groupData.clientName,
        })
    )
    yPos += 3

    // Group overview
    yPos = addSubHeading(
        ctx,
        yPos,
        i18next.t('ghi.pdf.executiveSummary.groupOverview', {
            defaultValue: 'Group Overview',
        })
    )
    yPos += 2

    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.pdf.label.organization', {
            defaultValue: 'Organization',
        }),
        options.groupData.clientName
    )
    if (options.groupData.clientIndustry) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.industry', { defaultValue: 'Industry' }),
            options.groupData.clientIndustry
        )
    }
    if (options.groupData.clientAddress) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.address', { defaultValue: 'Address' }),
            options.groupData.clientAddress
        )
    }
    if (options.groupData.totalLives) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.totalLives', {
                defaultValue: 'Total Lives',
            }),
            String(options.groupData.totalLives)
        )
    }
    if (options.groupData.totalFamilies) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.totalFamilies', {
                defaultValue: 'Total Families',
            }),
            String(options.groupData.totalFamilies)
        )
    }
    if (options.groupData.effectiveDate) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.effectiveDate', {
                defaultValue: 'Effective Date',
            }),
            formatDate(options.groupData.effectiveDate)
        )
    }
    if (options.groupData.policyPeriod) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.policyPeriod', {
                defaultValue: 'Policy Period',
            }),
            options.groupData.policyPeriod
        )
    }
    yPos += 5

    // Plans summary table
    if (options.plans.length > 0) {
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('ghi.pdf.executiveSummary.plansOverview', {
                defaultValue: 'Plans Overview',
            })
        )
        yPos += 2

        const planTableHead = [
            [
                i18next.t('ghi.pdf.tableHeader.plan', { defaultValue: 'Plan' }),
                i18next.t('ghi.pdf.tableHeader.covers', {
                    defaultValue: 'Covers',
                }),
                i18next.t('ghi.pdf.tableHeader.basePremium', {
                    defaultValue: 'Base Premium',
                }),
                i18next.t('ghi.pdf.tableHeader.netPremium', {
                    defaultValue: 'Net Premium',
                }),
                i18next.t('ghi.pdf.tableHeader.tax', { defaultValue: 'Tax' }),
                i18next.t('ghi.pdf.tableHeader.totalPremium', {
                    defaultValue: 'Total Premium',
                }),
            ],
        ]
        const planTableBody = options.plans.map((plan) => {
            const premium = plan.premiumData
            return [
                plan.planName,
                String(plan.enabledCoversCount),
                premium ? formatAmount(premium.basePremium) : '-',
                premium ? formatAmount(premium.netPremium) : '-',
                premium ? formatAmount(premium.gstAmount) : '-',
                premium ? formatAmount(premium.finalPremium) : '-',
            ]
        })

        doc.autoTable({
            head: planTableHead,
            body: planTableBody,
            startY: yPos,
            margin: { left: LAYOUT.margin, right: LAYOUT.margin },
            theme: 'grid',
            headStyles: {
                fillColor: ctx.primaryColor,
                textColor: COLORS.white,
                fontStyle: 'bold',
                fontSize: FONTS.smallSize,
                halign: 'center',
            },
            bodyStyles: {
                fontSize: FONTS.smallSize,
                textColor: COLORS.textDark,
                halign: 'center',
            },
            alternateRowStyles: {
                fillColor: COLORS.tableStripe,
            },
            columnStyles: {
                0: { halign: 'left', fontStyle: 'bold' },
            },
        })

        yPos = doc.lastAutoTable.finalY + 8
    }

    return yPos
}

// ============================================================================
// Section: Plan Details
// ============================================================================

function addPlanDetails(ctx: IPdfDocContext, yPos: number): number {
    const { doc, options } = ctx

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.pdf.section.planDetails', {
            defaultValue: 'Plan Details',
        })
    )
    yPos += 3

    for (let i = 0; i < options.plans.length; i++) {
        const plan = options.plans[i]

        if (i > 0) {
            yPos = checkPageBreak(ctx, yPos, 40)
            yPos += 5
        }

        yPos = addSubHeading(ctx, yPos, `${plan.planName}`)
        yPos += 2

        // Plan info
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.status', { defaultValue: 'Status' }),
            plan.status
        )
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.enabledCoverages', {
                defaultValue: 'Enabled Coverages',
            }),
            String(plan.enabledCoversCount)
        )
        if (plan.lastCalculatedAt) {
            yPos = addKeyValue(
                ctx,
                yPos,
                i18next.t('ghi.pdf.label.lastCalculated', {
                    defaultValue: 'Last Calculated',
                }),
                formatDate(plan.lastCalculatedAt)
            )
        }
        yPos += 3

        // Demography table
        const demography = plan.planDemography
        if (demography && demography.length > 0) {
            yPos = checkPageBreak(ctx, yPos, 30)

            doc.setFontSize(FONTS.bodySize)
            doc.setFont('helvetica', 'bold')
            doc.setTextColor(
                COLORS.textDark[0],
                COLORS.textDark[1],
                COLORS.textDark[2]
            )
            doc.text(
                i18next.t('ghi.pdf.label.demography', {
                    defaultValue: 'Demography',
                }),
                LAYOUT.margin,
                yPos
            )
            yPos += 5

            const demoHead = [
                [
                    i18next.t('ghi.pdf.tableHeader.ageBand', {
                        defaultValue: 'Age Band',
                    }),
                    i18next.t('ghi.pdf.tableHeader.sumInsured', {
                        defaultValue: 'Sum Insured',
                    }),
                    i18next.t('ghi.pdf.tableHeader.noOfMembers', {
                        defaultValue: 'No. of Members',
                    }),
                ],
            ]
            const demoBody = demography.map((row: IDemographyRow) => [
                `${row.fromAge} - ${row.toAge}`,
                formatAmount(row.sumInsured),
                String(row.countOfMembers),
            ])

            // Totals row
            const totalMembers = demography.reduce(
                (sum: number, r: IDemographyRow) => sum + r.countOfMembers,
                0
            )
            demoBody.push([
                i18next.t('ghi.pdf.label.total', { defaultValue: 'Total' }),
                '',
                String(totalMembers),
            ])

            doc.autoTable({
                head: demoHead,
                body: demoBody,
                startY: yPos,
                margin: { left: LAYOUT.margin, right: LAYOUT.margin },
                theme: 'grid',
                headStyles: {
                    fillColor: ctx.accentColor,
                    textColor: COLORS.white,
                    fontStyle: 'bold',
                    fontSize: FONTS.smallSize,
                    halign: 'center',
                },
                bodyStyles: {
                    fontSize: FONTS.smallSize,
                    textColor: COLORS.textDark,
                    halign: 'center',
                },
                alternateRowStyles: {
                    fillColor: COLORS.tableStripe,
                },
                didParseCell: (data: {
                    row: { index: number }
                    cell: { styles: { fontStyle: string; fillColor: number[] } }
                }) => {
                    if (data.row.index === demoBody.length - 1) {
                        data.cell.styles.fontStyle = 'bold'
                        data.cell.styles.fillColor = [230, 230, 230]
                    }
                },
            })

            yPos = doc.lastAutoTable.finalY + 8
        }

        // Premium breakdown
        if (plan.premiumData) {
            yPos = addPremiumBreakdown(
                ctx,
                yPos,
                plan.planName,
                plan.premiumData
            )
        }
    }

    return yPos
}

function addPremiumBreakdown(
    ctx: IPdfDocContext,
    yPos: number,
    planName: string,
    premium: IGHIPlanPremiumSummary
): number {
    const { doc } = ctx

    yPos = checkPageBreak(ctx, yPos, 40)

    doc.setFontSize(FONTS.bodySize)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(COLORS.textDark[0], COLORS.textDark[1], COLORS.textDark[2])
    doc.text(
        `${i18next.t('ghi.pdf.label.premiumBreakdown', { defaultValue: 'Premium Breakdown' })} - ${planName}`,
        LAYOUT.margin,
        yPos
    )
    yPos += 5

    // Coverage premiums
    const premiumHead = [
        [
            i18next.t('ghi.pdf.tableHeader.coverage', {
                defaultValue: 'Coverage',
            }),
            i18next.t('ghi.pdf.tableHeader.premium', {
                defaultValue: 'Premium',
            }),
        ],
    ]
    const premiumBody: string[][] = []

    for (const cp of premium.coveragePremiums) {
        premiumBody.push([
            cp.coverageName || cp.coverageCode,
            formatAmount(cp.premium),
        ])
    }

    premiumBody.push([
        i18next.t('ghi.pdf.label.basePremium', {
            defaultValue: 'Base Premium',
        }),
        formatAmount(premium.basePremium),
    ])
    premiumBody.push([
        i18next.t('ghi.pdf.label.netPremium', { defaultValue: 'Net Premium' }),
        formatAmount(premium.netPremium),
    ])
    premiumBody.push([
        i18next.t('ghi.pdf.label.gstTax', { defaultValue: 'GST / Tax' }),
        formatAmount(premium.gstAmount),
    ])
    premiumBody.push([
        i18next.t('ghi.pdf.label.totalPremium', {
            defaultValue: 'Total Premium',
        }),
        formatAmount(premium.finalPremium),
    ])

    doc.autoTable({
        head: premiumHead,
        body: premiumBody,
        startY: yPos,
        margin: { left: LAYOUT.margin, right: LAYOUT.margin },
        theme: 'grid',
        tableWidth: ctx.contentWidth * 0.6,
        headStyles: {
            fillColor: ctx.primaryColor,
            textColor: COLORS.white,
            fontStyle: 'bold',
            fontSize: FONTS.smallSize,
        },
        bodyStyles: {
            fontSize: FONTS.smallSize,
            textColor: COLORS.textDark,
        },
        columnStyles: {
            0: { halign: 'left' },
            1: { halign: 'right' },
        },
        alternateRowStyles: {
            fillColor: COLORS.tableStripe,
        },
        didParseCell: (data: {
            row: { index: number }
            cell: {
                styles: {
                    fontStyle: string
                    fillColor: number[]
                    textColor: number[]
                }
            }
        }) => {
            const totalRowsCount = premiumBody.length
            // Highlight last row (total premium)
            if (data.row.index === totalRowsCount - 1) {
                data.cell.styles.fontStyle = 'bold'
                data.cell.styles.fillColor = [227, 242, 253]
                data.cell.styles.textColor = [13, 71, 161]
            }
            // Bold the subtotal rows
            if (data.row.index >= totalRowsCount - 4) {
                data.cell.styles.fontStyle = 'bold'
            }
        },
    })

    yPos = doc.lastAutoTable.finalY + 10
    return yPos
}

// ============================================================================
// Section: Plan Comparison
// ============================================================================

function addPlanComparison(ctx: IPdfDocContext, yPos: number): number {
    const { doc, options } = ctx
    const plans = options.plans

    if (plans.length < 2) {
        return yPos
    }

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.pdf.section.planComparison', {
            defaultValue: 'Plan Comparison',
        })
    )
    yPos += 3

    yPos = addBodyText(
        ctx,
        yPos,
        i18next.t('ghi.pdf.planComparison.description', {
            defaultValue:
                'The following table provides a side-by-side comparison of all plans offered, allowing you to evaluate the coverage and cost-effectiveness of each option.',
        })
    )
    yPos += 3

    // Build comparison table
    const planNames = plans.map((p) => p.planName)
    const compHead = [
        [
            i18next.t('ghi.pdf.tableHeader.feature', {
                defaultValue: 'Feature',
            }),
            ...planNames,
        ],
    ]

    const compBody: string[][] = []

    // Coverages count
    compBody.push([
        i18next.t('ghi.pdf.label.enabledCoverages', {
            defaultValue: 'Enabled Coverages',
        }),
        ...plans.map((p) => String(p.enabledCoversCount)),
    ])

    // Status
    compBody.push([
        i18next.t('ghi.pdf.label.status', { defaultValue: 'Status' }),
        ...plans.map((p) => p.status),
    ])

    // Premium rows (if available)
    const hasAnyPremium = plans.some((p) => p.premiumData)
    if (hasAnyPremium) {
        compBody.push([
            i18next.t('ghi.pdf.label.basePremium', {
                defaultValue: 'Base Premium',
            }),
            ...plans.map((p) =>
                p.premiumData ? formatAmount(p.premiumData.basePremium) : '-'
            ),
        ])
        compBody.push([
            i18next.t('ghi.pdf.label.netPremium', {
                defaultValue: 'Net Premium',
            }),
            ...plans.map((p) =>
                p.premiumData ? formatAmount(p.premiumData.netPremium) : '-'
            ),
        ])
        compBody.push([
            i18next.t('ghi.pdf.label.gstTax', { defaultValue: 'GST / Tax' }),
            ...plans.map((p) =>
                p.premiumData ? formatAmount(p.premiumData.gstAmount) : '-'
            ),
        ])
        compBody.push([
            i18next.t('ghi.pdf.label.totalPremium', {
                defaultValue: 'Total Premium',
            }),
            ...plans.map((p) =>
                p.premiumData ? formatAmount(p.premiumData.finalPremium) : '-'
            ),
        ])

        // Per-coverage comparison
        const allCoverageCodes = new Set<string>()
        for (const plan of plans) {
            if (plan.premiumData?.coveragePremiums) {
                for (const cp of plan.premiumData.coveragePremiums) {
                    allCoverageCodes.add(cp.coverageCode)
                }
            }
        }

        if (allCoverageCodes.size > 0) {
            // Separator row
            compBody.push([
                `--- ${i18next.t('ghi.pdf.label.coveragePremiums', { defaultValue: 'Coverage Premiums' })} ---`,
                ...plans.map(() => ''),
            ])

            for (const code of allCoverageCodes) {
                const coverageName =
                    plans
                        .flatMap((p) => p.premiumData?.coveragePremiums ?? [])
                        .find((cp) => cp.coverageCode === code)?.coverageName ??
                    code

                compBody.push([
                    coverageName,
                    ...plans.map((p) => {
                        const cp = p.premiumData?.coveragePremiums.find(
                            (c) => c.coverageCode === code
                        )
                        return cp ? formatAmount(cp.premium) : '-'
                    }),
                ])
            }
        }
    }

    doc.autoTable({
        head: compHead,
        body: compBody,
        startY: yPos,
        margin: { left: LAYOUT.margin, right: LAYOUT.margin },
        theme: 'grid',
        headStyles: {
            fillColor: ctx.primaryColor,
            textColor: COLORS.white,
            fontStyle: 'bold',
            fontSize: FONTS.smallSize,
            halign: 'center',
        },
        bodyStyles: {
            fontSize: FONTS.smallSize,
            textColor: COLORS.textDark,
            halign: 'center',
        },
        columnStyles: {
            0: { halign: 'left', fontStyle: 'bold', cellWidth: 45 },
        },
        alternateRowStyles: {
            fillColor: COLORS.tableStripe,
        },
        didParseCell: (data: {
            row: { index: number }
            cell: {
                styles: {
                    fontStyle: string
                    fillColor: number[]
                    textColor: number[]
                }
            }
        }) => {
            // Highlight total premium row
            const totalPremiumLabel = i18next.t('ghi.pdf.label.totalPremium', {
                defaultValue: 'Total Premium',
            })
            const totalRowIndex = compBody.findIndex(
                (row) => row[0] === totalPremiumLabel
            )
            if (data.row.index === totalRowIndex) {
                data.cell.styles.fontStyle = 'bold'
                data.cell.styles.fillColor = [227, 242, 253]
                data.cell.styles.textColor = [13, 71, 161]
            }
            // Style separator row
            const separatorIndex = compBody.findIndex((row) =>
                row[0].startsWith('---')
            )
            if (data.row.index === separatorIndex) {
                data.cell.styles.fillColor = [240, 240, 240]
                data.cell.styles.fontStyle = 'bold'
            }
        },
    })

    yPos = doc.lastAutoTable.finalY + 10
    return yPos
}

// ============================================================================
// Section: Network & Services
// ============================================================================

function addNetworkServices(ctx: IPdfDocContext, yPos: number): number {
    const { doc, options, contentWidth } = ctx

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.pdf.section.networkServices', {
            defaultValue: 'Network & Services',
        })
    )
    yPos += 3

    // TPA information
    if (options.tpaName) {
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('ghi.pdf.networkServices.tpa', {
                defaultValue: 'Third Party Administrator (TPA)',
            })
        )
        yPos += 2
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.tpa', { defaultValue: 'TPA' }),
            options.tpaName
        )
        yPos += 3
    }

    // Services description
    yPos = addSubHeading(
        ctx,
        yPos,
        i18next.t('ghi.pdf.networkServices.cashlessClaims', {
            defaultValue: 'Cashless Claims Process',
        })
    )
    yPos += 2
    yPos = addBodyText(
        ctx,
        yPos,
        i18next.t('ghi.pdf.networkServices.cashlessDescription', {
            defaultValue:
                'Members can avail cashless treatment at network hospitals. The process involves pre-authorization, treatment, and direct settlement between the hospital and insurer. For reimbursement claims, members can submit claims within 30 days of discharge.',
        })
    )
    yPos += 3

    // Key services
    yPos = addSubHeading(
        ctx,
        yPos,
        i18next.t('ghi.pdf.networkServices.keyServices', {
            defaultValue: 'Key Services Included',
        })
    )
    yPos += 2

    const services = [
        i18next.t('ghi.pdf.networkServices.service.helpline', {
            defaultValue: '24/7 Customer support helpline for claim assistance',
        }),
        i18next.t('ghi.pdf.networkServices.service.cashless', {
            defaultValue: 'Cashless treatment at empanelled network hospitals',
        }),
        i18next.t('ghi.pdf.networkServices.service.reimbursement', {
            defaultValue:
                'Reimbursement claims processing with digital submission',
        }),
        i18next.t('ghi.pdf.networkServices.service.healthCheckup', {
            defaultValue: 'Health check-up facility (as per policy terms)',
        }),
        i18next.t('ghi.pdf.networkServices.service.relationshipManager', {
            defaultValue:
                'Dedicated relationship manager for group administration',
        }),
        i18next.t('ghi.pdf.networkServices.service.onlinePortal', {
            defaultValue:
                'Online portal for member enrollment and policy management',
        }),
        i18next.t('ghi.pdf.networkServices.service.eCards', {
            defaultValue: 'E-cards for all insured members',
        }),
        i18next.t('ghi.pdf.networkServices.service.wellness', {
            defaultValue: 'Wellness programs and preventive health initiatives',
        }),
    ]

    for (const service of services) {
        yPos = checkPageBreak(ctx, yPos, 6)
        doc.setFontSize(FONTS.bodySize)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(
            COLORS.textDark[0],
            COLORS.textDark[1],
            COLORS.textDark[2]
        )
        doc.text('\u2022', LAYOUT.margin + 2, yPos)
        const lines = doc.splitTextToSize(service, contentWidth - 10)
        for (const line of lines) {
            doc.text(line, LAYOUT.margin + 8, yPos)
            yPos += 5
        }
    }

    yPos += 3

    // Network hospitals
    if (options.networkHospitals && options.networkHospitals.length > 0) {
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('ghi.pdf.networkServices.networkHospitals', {
                defaultValue: 'Network Hospitals (Sample)',
            })
        )
        yPos += 2

        const hospitalHead = [
            [
                '#',
                i18next.t('ghi.pdf.tableHeader.hospitalName', {
                    defaultValue: 'Hospital Name',
                }),
            ],
        ]
        const hospitalBody = options.networkHospitals
            .slice(0, 20)
            .map((name, idx) => [String(idx + 1), name])

        doc.autoTable({
            head: hospitalHead,
            body: hospitalBody,
            startY: yPos,
            margin: { left: LAYOUT.margin, right: LAYOUT.margin },
            theme: 'grid',
            tableWidth: contentWidth * 0.6,
            headStyles: {
                fillColor: ctx.accentColor,
                textColor: COLORS.white,
                fontStyle: 'bold',
                fontSize: FONTS.smallSize,
            },
            bodyStyles: {
                fontSize: FONTS.smallSize,
                textColor: COLORS.textDark,
            },
            columnStyles: {
                0: { halign: 'center', cellWidth: 15 },
                1: { halign: 'left' },
            },
        })

        yPos = doc.lastAutoTable.finalY + 5

        if (options.networkHospitals.length > 20) {
            doc.setFontSize(FONTS.smallSize)
            doc.setFont('helvetica', 'italic')
            doc.setTextColor(
                COLORS.textLight[0],
                COLORS.textLight[1],
                COLORS.textLight[2]
            )
            doc.text(
                i18next.t('ghi.pdf.networkServices.moreHospitals', {
                    defaultValue:
                        '... and {{count}} more hospitals in the network.',
                    count: options.networkHospitals.length - 20,
                }),
                LAYOUT.margin,
                yPos
            )
            yPos += 6
        }
    }

    return yPos + 5
}

// ============================================================================
// Section: Terms & Conditions
// ============================================================================

function addTermsConditions(ctx: IPdfDocContext, yPos: number): number {
    const { doc, options, contentWidth } = ctx

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.pdf.section.termsConditions', {
            defaultValue: 'Terms & Conditions',
        })
    )
    yPos += 3

    // Terms
    yPos = addSubHeading(
        ctx,
        yPos,
        i18next.t('ghi.pdf.termsConditions.generalTerms', {
            defaultValue: 'General Terms',
        })
    )
    yPos += 2

    const terms = options.customTerms ?? DEFAULT_TERMS_AND_CONDITIONS()
    for (let i = 0; i < terms.length; i++) {
        yPos = checkPageBreak(ctx, yPos, 8)
        doc.setFontSize(FONTS.bodySize)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(
            COLORS.textDark[0],
            COLORS.textDark[1],
            COLORS.textDark[2]
        )

        const numberedText = `${i + 1}. ${terms[i]}`
        const lines = doc.splitTextToSize(numberedText, contentWidth - 5)
        for (const line of lines) {
            yPos = checkPageBreak(ctx, yPos, 5)
            doc.text(line, LAYOUT.margin + 2, yPos)
            yPos += 5
        }
        yPos += 1
    }

    yPos += 5

    // Exclusions
    yPos = addSubHeading(
        ctx,
        yPos,
        i18next.t('ghi.pdf.termsConditions.standardExclusions', {
            defaultValue: 'Standard Exclusions',
        })
    )
    yPos += 2

    const exclusions = options.customExclusions ?? STANDARD_EXCLUSIONS()
    for (let i = 0; i < exclusions.length; i++) {
        yPos = checkPageBreak(ctx, yPos, 8)
        doc.setFontSize(FONTS.bodySize)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(
            COLORS.textDark[0],
            COLORS.textDark[1],
            COLORS.textDark[2]
        )

        const numberedText = `${i + 1}. ${exclusions[i]}`
        const lines = doc.splitTextToSize(numberedText, contentWidth - 5)
        for (const line of lines) {
            yPos = checkPageBreak(ctx, yPos, 5)
            doc.text(line, LAYOUT.margin + 2, yPos)
            yPos += 5
        }
        yPos += 1
    }

    return yPos + 5
}

// ============================================================================
// Section: Acceptance Page
// ============================================================================

function addAcceptancePage(ctx: IPdfDocContext, yPos: number): number {
    const { doc, options, pageWidth, contentWidth } = ctx

    // Start on a fresh page for acceptance
    doc.addPage()
    ctx.totalPages++
    addPageHeader(ctx)
    yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.pdf.section.proposalAcceptance', {
            defaultValue: 'Proposal Acceptance',
        })
    )
    yPos += 5

    yPos = addBodyText(
        ctx,
        yPos,
        i18next.t('ghi.pdf.acceptance.declaration', {
            defaultValue:
                'I/We, on behalf of {{clientName}}, hereby accept the Group Health Insurance proposal as detailed in this document. I/We confirm that the information provided is accurate and agree to the terms, conditions, and exclusions mentioned herein.',
            clientName: options.groupData.clientName,
        })
    )
    yPos += 5

    // Selected plan field
    yPos = checkPageBreak(ctx, yPos, 15)
    doc.setFontSize(FONTS.bodySize)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(COLORS.textDark[0], COLORS.textDark[1], COLORS.textDark[2])
    doc.text(
        `${i18next.t('ghi.pdf.acceptance.selectedPlan', { defaultValue: 'Selected Plan' })}:`,
        LAYOUT.margin,
        yPos
    )
    doc.setDrawColor(COLORS.divider[0], COLORS.divider[1], COLORS.divider[2])
    doc.setLineWidth(0.3)
    doc.line(
        LAYOUT.margin + 35,
        yPos + 1,
        LAYOUT.margin + contentWidth * 0.6,
        yPos + 1
    )
    yPos += 12

    // Signature blocks
    const sigBlockWidth = contentWidth * 0.4
    const sigBlockGap = contentWidth * 0.2

    // Left: Client
    doc.setFontSize(FONTS.bodySize)
    doc.setFont('helvetica', 'bold')
    doc.text(
        i18next.t('ghi.pdf.acceptance.forTheClient', {
            defaultValue: 'For the Client',
        }),
        LAYOUT.margin,
        yPos
    )
    yPos += 15

    doc.setDrawColor(COLORS.divider[0], COLORS.divider[1], COLORS.divider[2])
    doc.setLineWidth(0.5)
    doc.line(LAYOUT.margin, yPos, LAYOUT.margin + sigBlockWidth, yPos)
    doc.line(
        LAYOUT.margin + sigBlockWidth + sigBlockGap,
        yPos,
        LAYOUT.margin + sigBlockWidth * 2 + sigBlockGap,
        yPos
    )

    yPos += 5
    doc.setFontSize(FONTS.smallSize)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(
        COLORS.textMedium[0],
        COLORS.textMedium[1],
        COLORS.textMedium[2]
    )
    doc.text(
        i18next.t('ghi.pdf.acceptance.authorizedSignatory', {
            defaultValue: 'Authorized Signatory',
        }),
        LAYOUT.margin,
        yPos
    )
    doc.text(
        i18next.t('ghi.pdf.acceptance.companyRepresentative', {
            defaultValue: 'Company Representative',
        }),
        LAYOUT.margin + sigBlockWidth + sigBlockGap,
        yPos
    )

    yPos += 10
    doc.text(
        `${i18next.t('ghi.pdf.acceptance.name', { defaultValue: 'Name' })}: ____________________________`,
        LAYOUT.margin,
        yPos
    )
    doc.text(
        `${i18next.t('ghi.pdf.acceptance.name', { defaultValue: 'Name' })}: ____________________________`,
        LAYOUT.margin + sigBlockWidth + sigBlockGap,
        yPos
    )

    yPos += 8
    doc.text(
        `${i18next.t('ghi.pdf.acceptance.designation', { defaultValue: 'Designation' })}: _____________________`,
        LAYOUT.margin,
        yPos
    )
    doc.text(
        `${i18next.t('ghi.pdf.acceptance.designation', { defaultValue: 'Designation' })}: _____________________`,
        LAYOUT.margin + sigBlockWidth + sigBlockGap,
        yPos
    )

    yPos += 8
    doc.text(
        `${i18next.t('ghi.pdf.acceptance.date', { defaultValue: 'Date' })}: ____________________________`,
        LAYOUT.margin,
        yPos
    )
    doc.text(
        `${i18next.t('ghi.pdf.acceptance.date', { defaultValue: 'Date' })}: ____________________________`,
        LAYOUT.margin + sigBlockWidth + sigBlockGap,
        yPos
    )

    yPos += 15

    // Stamp area
    yPos = checkPageBreak(ctx, yPos, 30)
    doc.setDrawColor(COLORS.divider[0], COLORS.divider[1], COLORS.divider[2])
    doc.setLineWidth(0.3)
    doc.setLineDashPattern([2, 2], 0)
    doc.rect(LAYOUT.margin, yPos, 50, 25)
    doc.rect(pageWidth - LAYOUT.margin - 50, yPos, 50, 25)
    doc.setLineDashPattern([], 0)

    doc.setFontSize(7)
    doc.setTextColor(
        COLORS.textLight[0],
        COLORS.textLight[1],
        COLORS.textLight[2]
    )
    doc.text(
        i18next.t('ghi.pdf.acceptance.clientStamp', {
            defaultValue: 'Client Stamp',
        }),
        LAYOUT.margin + 25,
        yPos + 13,
        { align: 'center' }
    )
    doc.text(
        i18next.t('ghi.pdf.acceptance.companyStamp', {
            defaultValue: 'Company Stamp',
        }),
        pageWidth - LAYOUT.margin - 25,
        yPos + 13,
        { align: 'center' }
    )

    yPos += 35

    // Disclaimer
    yPos = checkPageBreak(ctx, yPos, 20)
    doc.setFillColor(245, 245, 245)
    doc.roundedRect(LAYOUT.margin, yPos - 3, contentWidth, 18, 2, 2, 'F')

    doc.setFontSize(7)
    doc.setFont('helvetica', 'italic')
    doc.setTextColor(
        COLORS.textMedium[0],
        COLORS.textMedium[1],
        COLORS.textMedium[2]
    )
    const disclaimerLines = doc.splitTextToSize(
        i18next.t('ghi.pdf.acceptance.disclaimer', {
            defaultValue:
                'Disclaimer: This proposal is for quotation purposes only and does not constitute a contract of insurance. Coverage is subject to the terms and conditions of the actual policy document. Premium is indicative and may vary based on final underwriting review and member data verification.',
        }),
        contentWidth - 10
    )
    for (const line of disclaimerLines) {
        doc.text(line, LAYOUT.margin + 5, yPos + 2)
        yPos += 4
    }

    return yPos + 10
}

// ============================================================================
// Main Entry: generateProposalPdf
// ============================================================================

/**
 * Generate a professional GHI Proposal PDF.
 *
 * @param options - Full PDF generation options including group data, plans, section toggles, and branding.
 * @returns A Blob containing the generated PDF.
 */
export async function generateProposalPdf(
    options: IProposalPdfOptions
): Promise<Blob> {
    logger.info(LOG_TAG, 'Starting PDF generation', {
        client: options.groupData.clientName,
        planCount: options.plans.length,
        sections: options.sections,
    })

    const timer = logger.time('ProposalPdf:generate')

    try {
        // Dynamic imports for code splitting
        const jsPDFModule = await import('jspdf')
        const { jsPDF } = jsPDFModule
        await import('jspdf-autotable')

        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
        }) as IJsPDFWithAutoTable

        const pageWidth = doc.internal.pageSize.getWidth()
        const pageHeight = doc.internal.pageSize.getHeight()
        const contentWidth = pageWidth - 2 * LAYOUT.margin

        const primaryColor = options.branding.primaryColor ?? COLORS.primary
        const accentColor = options.branding.accentColor ?? COLORS.accent

        const ctx: IPdfDocContext = {
            doc,
            options,
            pageWidth,
            pageHeight,
            contentWidth,
            primaryColor,
            accentColor,
            totalPages: 1,
        }

        let yPos: number = LAYOUT.margin

        // ---- Cover Page ----
        if (options.sections.coverPage) {
            addCoverPage(ctx, yPos)
        }

        // ---- Executive Summary ----
        if (options.sections.executiveSummary) {
            doc.addPage()
            ctx.totalPages++
            addPageHeader(ctx)
            yPos = LAYOUT.margin + LAYOUT.headerHeight
            yPos = addExecutiveSummary(ctx, yPos)
        }

        // ---- Plan Details ----
        if (options.sections.planDetails) {
            doc.addPage()
            ctx.totalPages++
            addPageHeader(ctx)
            yPos = LAYOUT.margin + LAYOUT.headerHeight
            yPos = addPlanDetails(ctx, yPos)
        }

        // ---- Plan Comparison ----
        if (options.sections.planComparison && options.plans.length >= 2) {
            doc.addPage()
            ctx.totalPages++
            addPageHeader(ctx)
            yPos = LAYOUT.margin + LAYOUT.headerHeight
            yPos = addPlanComparison(ctx, yPos)
        }

        // ---- Network & Services ----
        if (options.sections.networkServices) {
            doc.addPage()
            ctx.totalPages++
            addPageHeader(ctx)
            yPos = LAYOUT.margin + LAYOUT.headerHeight
            yPos = addNetworkServices(ctx, yPos)
        }

        // ---- Terms & Conditions ----
        if (options.sections.termsConditions) {
            doc.addPage()
            ctx.totalPages++
            addPageHeader(ctx)
            yPos = LAYOUT.margin + LAYOUT.headerHeight
            yPos = addTermsConditions(ctx, yPos)
        }

        // ---- Acceptance Page ----
        if (options.sections.acceptancePage) {
            yPos = addAcceptancePage(ctx, yPos)
        }

        // ---- Page Numbers (applied to all pages) ----
        addPageNumbers(ctx)

        // Generate blob
        const blob = doc.output('blob')

        logger.info(LOG_TAG, 'PDF generation complete', {
            pages: doc.getNumberOfPages(),
            sizeKB: Math.round(blob.size / 1024),
        })

        timer()
        return blob
    } catch (error) {
        logger.error(LOG_TAG, 'PDF generation failed', error)
        throw error
    }
}

/**
 * Build a filename for the proposal PDF.
 *
 * @param clientName - The client/group name.
 * @returns A sanitized filename string.
 */
export function buildProposalPdfFilename(clientName: string): string {
    const sanitized = clientName
        .replace(/[^a-zA-Z0-9]/g, '_')
        .replace(/_+/g, '_')
    const dateStr = new Date().toISOString().slice(0, 10)
    return `GHI_Proposal_${sanitized}_${dateStr}.pdf`
}

/**
 * Returns the default section toggles with all sections enabled.
 */
export function getDefaultProposalSections(): IProposalPdfSections {
    return {
        coverPage: true,
        executiveSummary: true,
        planDetails: true,
        planComparison: true,
        networkServices: true,
        termsConditions: true,
        acceptancePage: true,
    }
}
