/**
 * GTL Proposal PDF Generation Service
 *
 * Generates professional PDF proposals for Group Term Life Insurance quotations.
 * Uses dynamic imports for jsPDF and jspdf-autotable to keep the main bundle lean.
 * All monetary values use formatAmount from @/utils/formatters.
 *
 * Adapted from GHI proposal PDF service -- key differences:
 * - Sum Assured (SA) instead of Sum Insured (SI)
 * - No family/dependent structure (employees only)
 * - No hospital network / maternity sections
 * - Includes occupation class distribution, FCL, rate per mille pricing
 * - GTL-specific riders: ADB, ATPD, CI, TI, WOP, Spouse Cover, Child Education
 * - Life insurance terms & conditions (suicide clause, war exclusion, assignment)
 */
import i18next from 'i18next'
import type { jsPDF } from 'jspdf'

import { formatAmount, formatDate } from '@/utils/formatters'
import { logger } from '@/utils/logger'

import type {
    IGTLPlanVariant,
    IGTLPlanPremiumSummary,
    IGTLDemographyRow,
} from '../types/gtl.types'

interface IJsPDFWithAutoTable extends jsPDF {
    autoTable: (options: unknown) => void
    lastAutoTable: { finalY: number }
}

// ============================================================================
// Constants
// ============================================================================

const LOG_TAG = 'GTLProposalPdf'

const COLORS = {
    primary: [13, 71, 161] as [number, number, number],
    primaryLight: [227, 242, 253] as [number, number, number],
    secondary: [55, 71, 79] as [number, number, number],
    accent: [0, 137, 123] as [number, number, number],
    success: [46, 125, 50] as [number, number, number],
    textDark: [33, 33, 33] as [number, number, number],
    textMedium: [97, 97, 97] as [number, number, number],
    textLight: [158, 158, 158] as [number, number, number],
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
    i18next.t('gtl.pdf.terms.quotationValidity', {
        defaultValue:
            'This quotation is valid for 30 days from the date of issue.',
    }),
    i18next.t('gtl.pdf.terms.premiumRatesSubject', {
        defaultValue:
            'Premium rates are subject to change based on final member data and underwriting review.',
    }),
    i18next.t('gtl.pdf.terms.coverageSubject', {
        defaultValue:
            'Coverage is subject to the terms, conditions, and exclusions of the master policy.',
    }),
    i18next.t('gtl.pdf.terms.insurerRightToModify', {
        defaultValue:
            'The insurer reserves the right to modify coverage terms based on claims experience and mortality data.',
    }),
    i18next.t('gtl.pdf.terms.claimsProcess', {
        defaultValue:
            'All death benefit claims are subject to the standard claims investigation and documentation requirements.',
    }),
    i18next.t('gtl.pdf.terms.freeCoverLimit', {
        defaultValue:
            'Members with Sum Assured exceeding the Free Cover Limit (FCL) are subject to medical underwriting and evidence of insurability.',
    }),
    i18next.t('gtl.pdf.terms.suicideClause', {
        defaultValue:
            'No death benefit shall be payable if the insured member commits suicide within the first 12 months from the date of commencement of risk.',
    }),
    i18next.t('gtl.pdf.terms.nominationRequirement', {
        defaultValue:
            'Valid nomination details must be provided for all insured members. Nominee share percentages must total 100%.',
    }),
    i18next.t('gtl.pdf.terms.assignmentClause', {
        defaultValue:
            'Assignment of the policy benefit is permitted as per the provisions of the Insurance Act, subject to prior written consent of the insurer.',
    }),
    i18next.t('gtl.pdf.terms.renewalTerms', {
        defaultValue:
            'Renewal terms will be based on claims experience and mortality rates during the policy period.',
    }),
    i18next.t('gtl.pdf.terms.disputeJurisdiction', {
        defaultValue:
            'Any dispute arising from this policy shall be subject to the jurisdiction of applicable courts.',
    }),
    i18next.t('gtl.pdf.terms.proposalNotContract', {
        defaultValue:
            'This proposal does not constitute a contract of insurance until accepted and premium is received.',
    }),
]

const STANDARD_EXCLUSIONS = () => [
    i18next.t('gtl.pdf.exclusions.war', {
        defaultValue:
            'War, invasion, act of foreign enemy, hostilities, civil commotion, or warlike operations (whether war be declared or not).',
    }),
    i18next.t('gtl.pdf.exclusions.nuclear', {
        defaultValue:
            'Nuclear, chemical, or biological contamination or radiation.',
    }),
    i18next.t('gtl.pdf.exclusions.suicide', {
        defaultValue:
            'Suicide within the first 12 months from commencement of risk under the policy.',
    }),
    i18next.t('gtl.pdf.exclusions.selfInflicted', {
        defaultValue: 'Death resulting from intentional self-inflicted injury.',
    }),
    i18next.t('gtl.pdf.exclusions.criminalActivity', {
        defaultValue:
            'Death while engaged in or as a result of criminal activity or breach of law.',
    }),
    i18next.t('gtl.pdf.exclusions.alcoholDrug', {
        defaultValue:
            'Death directly attributable to the use of alcohol, drugs, or narcotics unless prescribed by a registered medical practitioner.',
    }),
    i18next.t('gtl.pdf.exclusions.hazardousActivity', {
        defaultValue:
            'Death arising from participation in hazardous activities, adventure sports, or aviation (other than as a fare-paying passenger).',
    }),
    i18next.t('gtl.pdf.exclusions.preExistingUndisclosed', {
        defaultValue:
            'Death caused by pre-existing conditions not disclosed at the time of enrollment, subject to applicable non-contestability provisions.',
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
    totalSA?: number
    groupSize?: string
    occupationMix?: Record<string, number>
    freeCoverLimit?: number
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
    plans: IGTLPlanVariant[]
    sections: IProposalPdfSections
    branding: IProposalBranding
    preparedBy?: string
    customTerms?: string[]
    customExclusions?: string[]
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

    doc.setFillColor(brandColor[0], brandColor[1], brandColor[2])
    doc.rect(0, 0, pageWidth, 3, 'F')

    doc.setFontSize(FONTS.smallSize)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(
        COLORS.textLight[0],
        COLORS.textLight[1],
        COLORS.textLight[2]
    )
    doc.text(options.branding.companyName, LAYOUT.margin, 10)

    if (options.groupData.quotationRefNo) {
        doc.text(
            `${i18next.t('gtl.pdf.header.ref', { defaultValue: 'Ref' })}: ${options.groupData.quotationRefNo}`,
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

        doc.text(
            i18next.t('gtl.pdf.footer.pageOf', {
                defaultValue: 'Page {{current}} of {{total}}',
                current: i,
                total: totalPagesCount,
            }),
            pageWidth / 2,
            pageHeight - 8,
            { align: 'center' }
        )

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

        doc.setFontSize(6)
        doc.text(
            i18next.t('gtl.pdf.footer.confidential', {
                defaultValue: 'CONFIDENTIAL - For intended recipient only',
            }),
            pageWidth - LAYOUT.margin,
            pageHeight - 8,
            { align: 'right' }
        )
    }
}

// ============================================================================
// Helper: Section Title, SubHeading, Body, Key-Value
// ============================================================================

function addSectionTitle(
    ctx: IPdfDocContext,
    yPos: number,
    title: string
): number {
    yPos = checkPageBreak(ctx, yPos, 20)
    const { doc, contentWidth, primaryColor } = ctx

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

    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
    doc.rect(0, 0, pageWidth, pageHeight * 0.45, 'F')

    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2])
    doc.rect(0, pageHeight * 0.45, pageWidth, 4, 'F')

    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2])
    doc.text(options.branding.companyName.toUpperCase(), pageWidth / 2, 40, {
        align: 'center',
    })

    doc.setFontSize(32)
    doc.setFont('helvetica', 'bold')
    doc.text(
        i18next.t('gtl.pdf.cover.title', {
            defaultValue: 'Group Term Life Insurance',
        }),
        pageWidth / 2,
        70,
        { align: 'center' }
    )

    doc.setFontSize(24)
    doc.text(
        i18next.t('gtl.pdf.cover.subtitle', { defaultValue: 'Proposal' }),
        pageWidth / 2,
        85,
        { align: 'center' }
    )

    doc.setDrawColor(COLORS.white[0], COLORS.white[1], COLORS.white[2])
    doc.setLineWidth(0.5)
    doc.line(pageWidth / 2 - 40, 95, pageWidth / 2 + 40, 95)

    doc.setFontSize(18)
    doc.setFont('helvetica', 'normal')
    doc.text(
        i18next.t('gtl.pdf.cover.preparedFor', {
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

    // Details below banner
    const detailsStartY = pageHeight * 0.45 + 20
    doc.setTextColor(COLORS.textDark[0], COLORS.textDark[1], COLORS.textDark[2])

    const detailItems: [string, string][] = []
    if (options.groupData.quotationRefNo) {
        detailItems.push([
            i18next.t('gtl.pdf.cover.referenceNo', {
                defaultValue: 'Reference No.',
            }),
            options.groupData.quotationRefNo,
        ])
    }
    if (options.groupData.effectiveDate) {
        detailItems.push([
            i18next.t('gtl.pdf.cover.effectiveDate', {
                defaultValue: 'Effective Date',
            }),
            formatDate(options.groupData.effectiveDate),
        ])
    }
    if (options.groupData.policyPeriod) {
        detailItems.push([
            i18next.t('gtl.pdf.cover.policyPeriod', {
                defaultValue: 'Policy Period',
            }),
            options.groupData.policyPeriod,
        ])
    }
    if (options.groupData.totalLives) {
        detailItems.push([
            i18next.t('gtl.pdf.cover.totalLives', {
                defaultValue: 'Total Lives',
            }),
            String(options.groupData.totalLives),
        ])
    }
    if (options.groupData.totalSA) {
        detailItems.push([
            i18next.t('gtl.pdf.cover.totalSA', {
                defaultValue: 'Total Sum Assured',
            }),
            formatAmount(options.groupData.totalSA),
        ])
    }
    if (options.plans.length > 0) {
        detailItems.push([
            i18next.t('gtl.pdf.cover.plansOffered', {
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

    // Footer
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
            `${i18next.t('gtl.pdf.cover.preparedBy', { defaultValue: 'Prepared by' })}: ${options.preparedBy}`,
            pageWidth / 2,
            footerY,
            { align: 'center' }
        )
    }
    doc.text(
        `${i18next.t('gtl.pdf.cover.generatedOn', { defaultValue: 'Generated on' })}: ${formatDate(new Date())}`,
        pageWidth / 2,
        footerY + 6,
        { align: 'center' }
    )

    doc.setFontSize(7)
    doc.setTextColor(
        COLORS.textLight[0],
        COLORS.textLight[1],
        COLORS.textLight[2]
    )
    doc.text(
        i18next.t('gtl.pdf.cover.confidentialNotice', {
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
        i18next.t('gtl.pdf.section.executiveSummary', {
            defaultValue: 'Executive Summary',
        })
    )
    yPos += 3

    yPos = addBodyText(
        ctx,
        yPos,
        i18next.t('gtl.pdf.executiveSummary.intro', {
            defaultValue:
                "We are pleased to present this Group Term Life Insurance proposal for {{clientName}}. This plan is designed to provide comprehensive death benefit coverage for your employees, ensuring financial security for their families while supporting your organization's employee benefits strategy.",
            clientName: options.groupData.clientName,
        })
    )
    yPos += 3

    // Group overview
    yPos = addSubHeading(
        ctx,
        yPos,
        i18next.t('gtl.pdf.executiveSummary.groupOverview', {
            defaultValue: 'Group Overview',
        })
    )
    yPos += 2

    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.pdf.label.organization', {
            defaultValue: 'Organization',
        }),
        options.groupData.clientName
    )
    if (options.groupData.clientIndustry) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.pdf.label.industry', { defaultValue: 'Industry' }),
            options.groupData.clientIndustry
        )
    }
    if (options.groupData.clientAddress) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.pdf.label.address', { defaultValue: 'Address' }),
            options.groupData.clientAddress
        )
    }
    if (options.groupData.totalLives) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.pdf.label.totalLives', {
                defaultValue: 'Total Lives',
            }),
            String(options.groupData.totalLives)
        )
    }
    if (options.groupData.totalSA) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.pdf.label.totalSA', {
                defaultValue: 'Total Sum Assured',
            }),
            formatAmount(options.groupData.totalSA)
        )
    }
    if (options.groupData.freeCoverLimit) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.pdf.label.fcl', {
                defaultValue: 'Free Cover Limit (FCL)',
            }),
            formatAmount(options.groupData.freeCoverLimit)
        )
    }
    if (options.groupData.effectiveDate) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.pdf.label.effectiveDate', {
                defaultValue: 'Effective Date',
            }),
            formatDate(options.groupData.effectiveDate)
        )
    }
    if (options.groupData.policyPeriod) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.pdf.label.policyPeriod', {
                defaultValue: 'Policy Period',
            }),
            options.groupData.policyPeriod
        )
    }
    yPos += 5

    // Occupation mix table
    if (
        options.groupData.occupationMix &&
        Object.keys(options.groupData.occupationMix).length > 0
    ) {
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('gtl.pdf.executiveSummary.occupationMix', {
                defaultValue: 'Occupation Class Distribution',
            })
        )
        yPos += 2

        const occHead = [
            [
                i18next.t('gtl.pdf.tableHeader.occupationClass', {
                    defaultValue: 'Occupation Class',
                }),
                i18next.t('gtl.pdf.tableHeader.memberCount', {
                    defaultValue: 'Members',
                }),
            ],
        ]
        const occBody = Object.entries(options.groupData.occupationMix).map(
            ([cls, count]) => [cls, String(count)]
        )

        doc.autoTable({
            head: occHead,
            body: occBody,
            startY: yPos,
            margin: { left: LAYOUT.margin, right: LAYOUT.margin },
            theme: 'grid',
            tableWidth: ctx.contentWidth * 0.5,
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
            alternateRowStyles: { fillColor: COLORS.tableStripe },
        })
        yPos = doc.lastAutoTable.finalY + 8
    }

    // Plans overview table
    if (options.plans.length > 0) {
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('gtl.pdf.executiveSummary.plansOverview', {
                defaultValue: 'Plans Overview',
            })
        )
        yPos += 2

        const planTableHead = [
            [
                i18next.t('gtl.pdf.tableHeader.plan', { defaultValue: 'Plan' }),
                i18next.t('gtl.pdf.tableHeader.riders', {
                    defaultValue: 'Riders',
                }),
                i18next.t('gtl.pdf.tableHeader.basePremium', {
                    defaultValue: 'Base Premium',
                }),
                i18next.t('gtl.pdf.tableHeader.riderPremium', {
                    defaultValue: 'Rider Premium',
                }),
                i18next.t('gtl.pdf.tableHeader.netPremium', {
                    defaultValue: 'Net Premium',
                }),
                i18next.t('gtl.pdf.tableHeader.tax', { defaultValue: 'Tax' }),
                i18next.t('gtl.pdf.tableHeader.totalPremium', {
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
                premium ? formatAmount(premium.totalRiderPremium) : '-',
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
            alternateRowStyles: { fillColor: COLORS.tableStripe },
            columnStyles: { 0: { halign: 'left', fontStyle: 'bold' } },
        })
        yPos = doc.lastAutoTable.finalY + 8
    }

    return yPos
}

// ============================================================================
// Section: Plan Details (per-plan: coverage, riders, demography, premium)
// ============================================================================

function addPlanDetails(ctx: IPdfDocContext, yPos: number): number {
    const { options } = ctx

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.pdf.section.planDetails', {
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

        yPos = addSubHeading(ctx, yPos, plan.planName)
        yPos += 2

        // Plan info
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.pdf.label.status', { defaultValue: 'Status' }),
            plan.status
        )
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.pdf.label.enabledCovers', {
                defaultValue: 'Enabled Covers (incl. Riders)',
            }),
            String(plan.enabledCoversCount)
        )
        if (plan.saType) {
            yPos = addKeyValue(
                ctx,
                yPos,
                i18next.t('gtl.pdf.label.saType', { defaultValue: 'SA Type' }),
                plan.saType
            )
        }
        if (plan.freeCoverLimit) {
            yPos = addKeyValue(
                ctx,
                yPos,
                i18next.t('gtl.pdf.label.fcl', {
                    defaultValue: 'Free Cover Limit (FCL)',
                }),
                formatAmount(plan.freeCoverLimit)
            )
        }
        if (plan.premiumData?.ratePerMille !== undefined) {
            yPos = addKeyValue(
                ctx,
                yPos,
                i18next.t('gtl.pdf.label.ratePerMille', {
                    defaultValue: 'Rate per Mille',
                }),
                String(plan.premiumData.ratePerMille)
            )
        }
        if (plan.lastCalculatedAt) {
            yPos = addKeyValue(
                ctx,
                yPos,
                i18next.t('gtl.pdf.label.lastCalculated', {
                    defaultValue: 'Last Calculated',
                }),
                formatDate(plan.lastCalculatedAt)
            )
        }
        yPos += 3

        // Rider details table
        yPos = addRiderDetails(ctx, yPos, plan)

        // Demography table
        if (plan.planDemography && plan.planDemography.length > 0) {
            yPos = addDemographyTable(ctx, yPos, plan.planDemography)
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

function addRiderDetails(
    ctx: IPdfDocContext,
    yPos: number,
    plan: IGTLPlanVariant
): number {
    const { doc } = ctx
    const enabledRiders = Object.values(plan.riderConfigs).filter(
        (r) => r.enabled
    )
    if (enabledRiders.length === 0) return yPos

    yPos = checkPageBreak(ctx, yPos, 30)
    doc.setFontSize(FONTS.bodySize)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(COLORS.textDark[0], COLORS.textDark[1], COLORS.textDark[2])
    doc.text(
        i18next.t('gtl.pdf.label.riders', { defaultValue: 'Riders / Add-ons' }),
        LAYOUT.margin,
        yPos
    )
    yPos += 5

    const riderHead = [
        [
            i18next.t('gtl.pdf.tableHeader.riderName', {
                defaultValue: 'Rider',
            }),
            i18next.t('gtl.pdf.tableHeader.sumAssured', {
                defaultValue: 'Sum Assured',
            }),
            i18next.t('gtl.pdf.tableHeader.linkedToBase', {
                defaultValue: 'Linked to Base',
            }),
            i18next.t('gtl.pdf.tableHeader.ratePerMille', {
                defaultValue: 'Rate/Mille',
            }),
        ],
    ]
    const riderBody = enabledRiders.map((rider) => [
        rider.name,
        rider.sumAssured ? formatAmount(rider.sumAssured) : '-',
        rider.linkedToBase
            ? i18next.t('gtl.pdf.label.yes', { defaultValue: 'Yes' })
            : i18next.t('gtl.pdf.label.no', { defaultValue: 'No' }),
        rider.ratePerMille !== undefined ? String(rider.ratePerMille) : '-',
    ])

    doc.autoTable({
        head: riderHead,
        body: riderBody,
        startY: yPos,
        margin: { left: LAYOUT.margin, right: LAYOUT.margin },
        theme: 'grid',
        tableWidth: ctx.contentWidth * 0.75,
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
        columnStyles: { 0: { halign: 'left', fontStyle: 'bold' } },
        alternateRowStyles: { fillColor: COLORS.tableStripe },
    })

    yPos = doc.lastAutoTable.finalY + 8
    return yPos
}

function addDemographyTable(
    ctx: IPdfDocContext,
    yPos: number,
    demography: IGTLDemographyRow[]
): number {
    const { doc } = ctx

    yPos = checkPageBreak(ctx, yPos, 30)
    doc.setFontSize(FONTS.bodySize)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(COLORS.textDark[0], COLORS.textDark[1], COLORS.textDark[2])
    doc.text(
        i18next.t('gtl.pdf.label.demography', { defaultValue: 'Demography' }),
        LAYOUT.margin,
        yPos
    )
    yPos += 5

    const hasOccupation = demography.some((row) => row.occupationClass)
    const demoHeadCols = [
        i18next.t('gtl.pdf.tableHeader.ageBand', { defaultValue: 'Age Band' }),
        i18next.t('gtl.pdf.tableHeader.sumAssured', {
            defaultValue: 'Sum Assured',
        }),
        i18next.t('gtl.pdf.tableHeader.noOfMembers', {
            defaultValue: 'No. of Members',
        }),
    ]
    if (hasOccupation) {
        demoHeadCols.push(
            i18next.t('gtl.pdf.tableHeader.occupationClass', {
                defaultValue: 'Occupation Class',
            })
        )
    }

    const demoBody = demography.map((row: IGTLDemographyRow) => {
        const cols = [
            `${row.fromAge} - ${row.toAge}`,
            formatAmount(row.sumAssured),
            String(row.countOfMembers),
        ]
        if (hasOccupation) cols.push(row.occupationClass ?? '-')
        return cols
    })

    // Totals row
    const totalMembers = demography.reduce(
        (sum: number, r: IGTLDemographyRow) => sum + r.countOfMembers,
        0
    )
    const totalSA = demography.reduce(
        (sum: number, r: IGTLDemographyRow) =>
            sum + r.sumAssured * r.countOfMembers,
        0
    )
    const totalsRow = [
        i18next.t('gtl.pdf.label.total', { defaultValue: 'Total' }),
        formatAmount(totalSA),
        String(totalMembers),
    ]
    if (hasOccupation) totalsRow.push('')
    demoBody.push(totalsRow)

    doc.autoTable({
        head: [demoHeadCols],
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
        alternateRowStyles: { fillColor: COLORS.tableStripe },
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
    return yPos
}

function addPremiumBreakdown(
    ctx: IPdfDocContext,
    yPos: number,
    planName: string,
    premium: IGTLPlanPremiumSummary
): number {
    const { doc } = ctx

    yPos = checkPageBreak(ctx, yPos, 40)
    doc.setFontSize(FONTS.bodySize)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(COLORS.textDark[0], COLORS.textDark[1], COLORS.textDark[2])
    doc.text(
        `${i18next.t('gtl.pdf.label.premiumBreakdown', { defaultValue: 'Premium Breakdown' })} - ${planName}`,
        LAYOUT.margin,
        yPos
    )
    yPos += 5

    const premiumHead = [
        [
            i18next.t('gtl.pdf.tableHeader.component', {
                defaultValue: 'Component',
            }),
            i18next.t('gtl.pdf.tableHeader.premium', {
                defaultValue: 'Premium',
            }),
        ],
    ]
    const premiumBody: string[][] = []

    premiumBody.push([
        i18next.t('gtl.pdf.label.basePremium', {
            defaultValue: 'Base Premium (Death Benefit)',
        }),
        formatAmount(premium.basePremium),
    ])
    for (const rp of premium.riderPremiums) {
        premiumBody.push([
            rp.riderName || rp.riderCode,
            formatAmount(rp.premium),
        ])
    }
    premiumBody.push([
        i18next.t('gtl.pdf.label.totalRiderPremium', {
            defaultValue: 'Total Rider Premium',
        }),
        formatAmount(premium.totalRiderPremium),
    ])
    premiumBody.push([
        i18next.t('gtl.pdf.label.netPremium', { defaultValue: 'Net Premium' }),
        formatAmount(premium.netPremium),
    ])
    premiumBody.push([
        i18next.t('gtl.pdf.label.gstTax', { defaultValue: 'GST / Tax' }),
        formatAmount(premium.gstAmount),
    ])
    premiumBody.push([
        i18next.t('gtl.pdf.label.totalPremium', {
            defaultValue: 'Total Premium',
        }),
        formatAmount(premium.finalPremium),
    ])

    if (premium.ratePerMille !== undefined) {
        premiumBody.push([
            i18next.t('gtl.pdf.label.ratePerMille', {
                defaultValue: 'Rate per Mille',
            }),
            String(premium.ratePerMille),
        ])
    }
    if (premium.totalSA !== undefined) {
        premiumBody.push([
            i18next.t('gtl.pdf.label.totalSA', {
                defaultValue: 'Total Sum Assured',
            }),
            formatAmount(premium.totalSA),
        ])
    }
    if (premium.totalLives !== undefined) {
        premiumBody.push([
            i18next.t('gtl.pdf.label.totalLives', {
                defaultValue: 'Total Lives',
            }),
            String(premium.totalLives),
        ])
    }

    const totalPremiumLabel = i18next.t('gtl.pdf.label.totalPremium', {
        defaultValue: 'Total Premium',
    })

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
        bodyStyles: { fontSize: FONTS.smallSize, textColor: COLORS.textDark },
        columnStyles: { 0: { halign: 'left' }, 1: { halign: 'right' } },
        alternateRowStyles: { fillColor: COLORS.tableStripe },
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
            const totalRowIndex = premiumBody.findIndex(
                (row) => row[0] === totalPremiumLabel
            )
            if (data.row.index === totalRowIndex) {
                data.cell.styles.fontStyle = 'bold'
                data.cell.styles.fillColor = [227, 242, 253]
                data.cell.styles.textColor = [13, 71, 161]
            }
            const netLabel = i18next.t('gtl.pdf.label.netPremium', {
                defaultValue: 'Net Premium',
            })
            const gstLabel = i18next.t('gtl.pdf.label.gstTax', {
                defaultValue: 'GST / Tax',
            })
            const riderTotalLabel = i18next.t(
                'gtl.pdf.label.totalRiderPremium',
                { defaultValue: 'Total Rider Premium' }
            )
            const boldLabels = [
                netLabel,
                gstLabel,
                riderTotalLabel,
                totalPremiumLabel,
            ]
            const rowLabel = premiumBody[data.row.index]?.[0]
            if (rowLabel && boldLabels.includes(rowLabel)) {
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
    if (plans.length < 2) return yPos

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.pdf.section.planComparison', {
            defaultValue: 'Plan Comparison',
        })
    )
    yPos += 3

    yPos = addBodyText(
        ctx,
        yPos,
        i18next.t('gtl.pdf.planComparison.description', {
            defaultValue:
                'The following table provides a side-by-side comparison of all plans offered, allowing you to evaluate the coverage scope, rider benefits, and premium cost-effectiveness of each option.',
        })
    )
    yPos += 3

    const planNames = plans.map((p) => p.planName)
    const compHead = [
        [
            i18next.t('gtl.pdf.tableHeader.feature', {
                defaultValue: 'Feature',
            }),
            ...planNames,
        ],
    ]
    const compBody: string[][] = []

    compBody.push([
        i18next.t('gtl.pdf.label.enabledCovers', {
            defaultValue: 'Enabled Covers (incl. Riders)',
        }),
        ...plans.map((p) => String(p.enabledCoversCount)),
    ])
    compBody.push([
        i18next.t('gtl.pdf.label.saType', { defaultValue: 'SA Type' }),
        ...plans.map((p) => p.saType ?? '-'),
    ])
    compBody.push([
        i18next.t('gtl.pdf.label.fcl', {
            defaultValue: 'Free Cover Limit (FCL)',
        }),
        ...plans.map((p) =>
            p.freeCoverLimit ? formatAmount(p.freeCoverLimit) : '-'
        ),
    ])
    compBody.push([
        i18next.t('gtl.pdf.label.status', { defaultValue: 'Status' }),
        ...plans.map((p) => p.status),
    ])

    const hasAnyPremium = plans.some((p) => p.premiumData)
    if (hasAnyPremium) {
        compBody.push([
            i18next.t('gtl.pdf.label.basePremium', {
                defaultValue: 'Base Premium (Death Benefit)',
            }),
            ...plans.map((p) =>
                p.premiumData ? formatAmount(p.premiumData.basePremium) : '-'
            ),
        ])
        compBody.push([
            i18next.t('gtl.pdf.label.totalRiderPremium', {
                defaultValue: 'Total Rider Premium',
            }),
            ...plans.map((p) =>
                p.premiumData
                    ? formatAmount(p.premiumData.totalRiderPremium)
                    : '-'
            ),
        ])
        compBody.push([
            i18next.t('gtl.pdf.label.netPremium', {
                defaultValue: 'Net Premium',
            }),
            ...plans.map((p) =>
                p.premiumData ? formatAmount(p.premiumData.netPremium) : '-'
            ),
        ])
        compBody.push([
            i18next.t('gtl.pdf.label.gstTax', { defaultValue: 'GST / Tax' }),
            ...plans.map((p) =>
                p.premiumData ? formatAmount(p.premiumData.gstAmount) : '-'
            ),
        ])
        compBody.push([
            i18next.t('gtl.pdf.label.totalPremium', {
                defaultValue: 'Total Premium',
            }),
            ...plans.map((p) =>
                p.premiumData ? formatAmount(p.premiumData.finalPremium) : '-'
            ),
        ])
        compBody.push([
            i18next.t('gtl.pdf.label.ratePerMille', {
                defaultValue: 'Rate per Mille',
            }),
            ...plans.map((p) =>
                p.premiumData?.ratePerMille !== undefined
                    ? String(p.premiumData.ratePerMille)
                    : '-'
            ),
        ])

        // Per-rider comparison
        const allRiderCodes = new Set<string>()
        for (const plan of plans) {
            if (plan.premiumData?.riderPremiums) {
                for (const rp of plan.premiumData.riderPremiums)
                    allRiderCodes.add(rp.riderCode)
            }
        }

        if (allRiderCodes.size > 0) {
            compBody.push([
                `--- ${i18next.t('gtl.pdf.label.riderPremiums', { defaultValue: 'Rider Premiums' })} ---`,
                ...plans.map(() => ''),
            ])
            for (const code of allRiderCodes) {
                const riderName =
                    plans
                        .flatMap((p) => p.premiumData?.riderPremiums ?? [])
                        .find((rp) => rp.riderCode === code)?.riderName ?? code
                compBody.push([
                    riderName,
                    ...plans.map((p) => {
                        const rp = p.premiumData?.riderPremiums.find(
                            (r) => r.riderCode === code
                        )
                        return rp ? formatAmount(rp.premium) : '-'
                    }),
                ])
            }
        }
    }

    const totalPremiumLabel = i18next.t('gtl.pdf.label.totalPremium', {
        defaultValue: 'Total Premium',
    })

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
        alternateRowStyles: { fillColor: COLORS.tableStripe },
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
            const totalRowIndex = compBody.findIndex(
                (row) => row[0] === totalPremiumLabel
            )
            if (data.row.index === totalRowIndex) {
                data.cell.styles.fontStyle = 'bold'
                data.cell.styles.fillColor = [227, 242, 253]
                data.cell.styles.textColor = [13, 71, 161]
            }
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
// Section: Terms & Conditions
// ============================================================================

function addTermsConditions(ctx: IPdfDocContext, yPos: number): number {
    const { doc, options, contentWidth } = ctx

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.pdf.section.termsConditions', {
            defaultValue: 'Terms & Conditions',
        })
    )
    yPos += 3

    // Terms
    yPos = addSubHeading(
        ctx,
        yPos,
        i18next.t('gtl.pdf.termsConditions.generalTerms', {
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
        i18next.t('gtl.pdf.termsConditions.standardExclusions', {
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

    doc.addPage()
    ctx.totalPages++
    addPageHeader(ctx)
    yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.pdf.section.proposalAcceptance', {
            defaultValue: 'Proposal Acceptance',
        })
    )
    yPos += 5

    yPos = addBodyText(
        ctx,
        yPos,
        i18next.t('gtl.pdf.acceptance.declaration', {
            defaultValue:
                'I/We, on behalf of {{clientName}}, hereby accept the Group Term Life Insurance proposal as detailed in this document. I/We confirm that the information provided is accurate and agree to the terms, conditions, and exclusions mentioned herein. I/We understand that coverage is subject to underwriting approval and receipt of premium.',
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
        `${i18next.t('gtl.pdf.acceptance.selectedPlan', { defaultValue: 'Selected Plan' })}:`,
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

    doc.setFontSize(FONTS.bodySize)
    doc.setFont('helvetica', 'bold')
    doc.text(
        i18next.t('gtl.pdf.acceptance.forTheClient', {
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
        i18next.t('gtl.pdf.acceptance.authorizedSignatory', {
            defaultValue: 'Authorized Signatory',
        }),
        LAYOUT.margin,
        yPos
    )
    doc.text(
        i18next.t('gtl.pdf.acceptance.companyRepresentative', {
            defaultValue: 'Company Representative',
        }),
        LAYOUT.margin + sigBlockWidth + sigBlockGap,
        yPos
    )

    yPos += 10
    doc.text(
        `${i18next.t('gtl.pdf.acceptance.name', { defaultValue: 'Name' })}: ____________________________`,
        LAYOUT.margin,
        yPos
    )
    doc.text(
        `${i18next.t('gtl.pdf.acceptance.name', { defaultValue: 'Name' })}: ____________________________`,
        LAYOUT.margin + sigBlockWidth + sigBlockGap,
        yPos
    )

    yPos += 8
    doc.text(
        `${i18next.t('gtl.pdf.acceptance.designation', { defaultValue: 'Designation' })}: _____________________`,
        LAYOUT.margin,
        yPos
    )
    doc.text(
        `${i18next.t('gtl.pdf.acceptance.designation', { defaultValue: 'Designation' })}: _____________________`,
        LAYOUT.margin + sigBlockWidth + sigBlockGap,
        yPos
    )

    yPos += 8
    doc.text(
        `${i18next.t('gtl.pdf.acceptance.date', { defaultValue: 'Date' })}: ____________________________`,
        LAYOUT.margin,
        yPos
    )
    doc.text(
        `${i18next.t('gtl.pdf.acceptance.date', { defaultValue: 'Date' })}: ____________________________`,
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
        i18next.t('gtl.pdf.acceptance.clientStamp', {
            defaultValue: 'Client Stamp',
        }),
        LAYOUT.margin + 25,
        yPos + 13,
        { align: 'center' }
    )
    doc.text(
        i18next.t('gtl.pdf.acceptance.companyStamp', {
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
        i18next.t('gtl.pdf.acceptance.disclaimer', {
            defaultValue:
                'Disclaimer: This proposal is for quotation purposes only and does not constitute a contract of insurance. Coverage is subject to the terms and conditions of the actual policy document. Premium is indicative and may vary based on final underwriting review, member data verification, and medical evidence for members exceeding the Free Cover Limit.',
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
 * Generate a professional GTL Proposal PDF.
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

    const timer = logger.time('GTLProposalPdf:generate')

    try {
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
    return `GTL_Proposal_${sanitized}_${dateStr}.pdf`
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
        termsConditions: true,
        acceptancePage: true,
    }
}
