/**
 * GTL Policy Document Generation Service
 *
 * Generates Policy Schedule PDFs and Certificate of Insurance (COI) PDFs
 * for Group Term Life policies.
 * Uses dynamic imports for jsPDF and jspdf-autotable to keep the main bundle lean.
 * Mirrors the pattern established by ghiPolicyDocService.ts.
 */
import i18next from 'i18next'
import type { jsPDF } from 'jspdf'

import { formatAmount, formatDate } from '@/utils/formatters'
import { logger } from '@/utils/logger'

import type { IGTLMemberRecord } from '../types/gtl.types'

interface IJsPDFWithAutoTable extends jsPDF {
    autoTable: (options: unknown) => void
    lastAutoTable: { finalY: number }
}

// ============================================================================
// Constants
// ============================================================================

const LOG_TAG = 'GTLPolicyDoc'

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

const GTL_STANDARD_EXCLUSIONS = () => [
    i18next.t('gtl.policyDoc.exclusions.suicideFirstYear', {
        defaultValue:
            'Suicide committed within the first year from the date of commencement of the policy.',
    }),
    i18next.t('gtl.policyDoc.exclusions.selfInflicted', {
        defaultValue: 'Death resulting from intentional self-inflicted injury.',
    }),
    i18next.t('gtl.policyDoc.exclusions.warTerrorism', {
        defaultValue:
            'Death caused by war, invasion, act of foreign enemy, hostilities, civil war, rebellion, terrorism, or warlike operations.',
    }),
    i18next.t('gtl.policyDoc.exclusions.preExisting', {
        defaultValue:
            'Death arising from pre-existing conditions not disclosed at the time of enrolment, unless the member has completed the waiting period.',
    }),
    i18next.t('gtl.policyDoc.exclusions.criminalActivity', {
        defaultValue:
            'Death occurring while the insured is engaged in or as a consequence of any criminal or unlawful activity.',
    }),
    i18next.t('gtl.policyDoc.exclusions.drugAlcohol', {
        defaultValue:
            'Death caused by or contributed to by the use of alcohol, drugs, or narcotics unless prescribed by a registered medical practitioner.',
    }),
    i18next.t('gtl.policyDoc.exclusions.aviationNonCommercial', {
        defaultValue:
            'Death resulting from aviation activities other than as a fare-paying passenger on a commercially licensed aircraft.',
    }),
    i18next.t('gtl.policyDoc.exclusions.hazardousSports', {
        defaultValue:
            'Death arising from participation in hazardous sports or activities unless specifically disclosed and accepted at the time of underwriting.',
    }),
]

const GTL_CLAIM_PROCESS_STEPS = () => [
    i18next.t('gtl.policyDoc.claimProcess.intimation', {
        defaultValue:
            'Death Intimation: The employer or nominee must intimate the insurer within 30 days of the death of the insured member.',
    }),
    i18next.t('gtl.policyDoc.claimProcess.documents', {
        defaultValue:
            'Required Documents: Death certificate (original/attested copy), FIR/post-mortem report (if accidental death), medical records and hospital discharge summary, nominee identity proof (Aadhaar/PAN), employer certificate confirming employment and last drawn salary.',
    }),
    i18next.t('gtl.policyDoc.claimProcess.investigation', {
        defaultValue:
            'Investigation: Claims arising from early deaths (within 2 years), accidental deaths, or high sum assured cases may be subject to investigation by the insurer.',
    }),
    i18next.t('gtl.policyDoc.claimProcess.processing', {
        defaultValue:
            'Processing: The insurer will process the claim within 30 days of receiving complete documentation. Any deficiency in documents will be communicated within 15 days of receipt.',
    }),
    i18next.t('gtl.policyDoc.claimProcess.settlement', {
        defaultValue:
            'Settlement: Upon approval, the death benefit will be paid to the designated nominee(s) as per the share percentage recorded in the policy, via electronic bank transfer.',
    }),
    i18next.t('gtl.policyDoc.claimProcess.multipleNominees', {
        defaultValue:
            'Multiple Nominees: Where multiple nominees are designated, each nominee will receive their respective share of the sum assured as recorded in the nomination form.',
    }),
    i18next.t('gtl.policyDoc.claimProcess.dispute', {
        defaultValue:
            'Dispute Resolution: In case of dispute regarding claim settlement, the nominee may approach the Insurance Ombudsman or the Consumer Forum.',
    }),
]

// ============================================================================
// Types
// ============================================================================

/** Coverage detail for the GTL policy schedule */
export interface IPolicyCoverageDetail {
    coverName: string
    coverCode: string
    sumAssured: number
    premium: number
    ratePerMille?: number
    benefits?: string[]
}

/** Premium breakdown line item */
export interface IPremiumBreakdownItem {
    label: string
    amount: number
}

/** Rider detail for the policy schedule */
interface IRiderDetail {
    riderCode: string
    riderName: string
    sumAssured: number
    premium: number
    ratePerMille?: number
}

/** SA structure info */
interface ISAStructure {
    saType: 'FLAT' | 'GRADED' | 'MULTIPLE'
    flatAmount?: number
    grades?: Array<{
        gradeName: string
        sumAssured: number
        memberCount: number
    }>
    salaryMultiplier?: number
}

/** Occupation class distribution entry */
interface IOccupationClassEntry {
    occupationClass: string
    memberCount: number
    percentage: number
}

/** Options for generating the GTL Policy Schedule PDF */
export interface IPolicySchedulePdfOptions {
    policyNumber: string
    insurerName: string
    policyholderName: string
    policyholderAddress?: string
    policyStartDate: string
    policyEndDate: string
    planName: string
    totalLives: number
    totalPremium: number
    totalSA: number
    saType: 'FLAT' | 'GRADED' | 'MULTIPLE'
    saStructure?: ISAStructure
    occupationMix?: IOccupationClassEntry[]
    freeCoverLimit?: number
    coverages: IPolicyCoverageDetail[]
    riders: IRiderDetail[]
    premiumBreakdown: IPremiumBreakdownItem[]
    members: IGTLMemberRecord[]
    customExclusions?: string[]
}

/** Nominee entry for the COI PDF */
interface ICOINominee {
    name: string
    relationship: string
    sharePercent: number
}

/** Options for generating a Certificate of Insurance PDF */
export interface ICOIPdfOptions {
    memberName: string
    memberId: string
    employeeId: string
    policyNumber: string
    companyName: string
    planName: string
    sumAssured: number
    policyStartDate: string
    policyEndDate: string
    occupationClass: string
    gender: string
    dateOfBirth: string
    nominees: ICOINominee[]
    coverageSummary: string[]
    insurerName: string
}

/** Internal document context shared across helper functions */
interface IPdfDocContext {
    doc: IJsPDFWithAutoTable
    pageWidth: number
    pageHeight: number
    contentWidth: number
    primaryColor: [number, number, number]
    accentColor: [number, number, number]
    totalPages: number
}

// ============================================================================
// Helper: Page Management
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

function addPageHeader(ctx: IPdfDocContext, title?: string): void {
    const { doc, pageWidth, primaryColor } = ctx

    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
    doc.rect(0, 0, pageWidth, 3, 'F')

    if (title) {
        doc.setFontSize(FONTS.smallSize)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(
            COLORS.textLight[0],
            COLORS.textLight[1],
            COLORS.textLight[2]
        )
        doc.text(title, LAYOUT.margin, 10)
    }
}

function addPageNumbers(ctx: IPdfDocContext, policyNumber: string): void {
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
            i18next.t('gtl.policyDoc.footer.pageOf', {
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
        doc.text(policyNumber, LAYOUT.margin, pageHeight - 8)
        doc.text(
            i18next.t('gtl.policyDoc.footer.confidential', {
                defaultValue: 'CONFIDENTIAL',
            }),
            pageWidth - LAYOUT.margin,
            pageHeight - 8,
            { align: 'right' }
        )
    }
}

// ============================================================================
// Helper: Section Rendering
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

function addKeyValue(
    ctx: IPdfDocContext,
    yPos: number,
    label: string,
    value: string,
    labelWidth: number = 55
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
    doc.text(value, LAYOUT.margin + labelWidth, yPos)

    return yPos + 6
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

// ============================================================================
// Policy Schedule: Page 1 - Company Info & Policy Details
// ============================================================================

function addPolicyHeaderPage(
    ctx: IPdfDocContext,
    options: IPolicySchedulePdfOptions
): number {
    const { doc, pageWidth, primaryColor, accentColor } = ctx

    // Banner
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
    doc.rect(0, 0, pageWidth, 60, 'F')

    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2])
    doc.rect(0, 60, pageWidth, 3, 'F')

    // Title
    doc.setFontSize(24)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2])
    doc.text(
        i18next.t('gtl.policyDoc.title.policySchedule', {
            defaultValue: 'POLICY SCHEDULE',
        }),
        pageWidth / 2,
        25,
        { align: 'center' }
    )

    doc.setFontSize(12)
    doc.setFont('helvetica', 'normal')
    doc.text(
        i18next.t('gtl.policyDoc.title.subtitle', {
            defaultValue: 'Group Term Life Insurance',
        }),
        pageWidth / 2,
        42,
        { align: 'center' }
    )

    doc.setFontSize(FONTS.bodySize)
    doc.text(
        `${i18next.t('gtl.policyDoc.label.policyNo', { defaultValue: 'Policy No' })}: ${options.policyNumber}`,
        pageWidth / 2,
        53,
        { align: 'center' }
    )

    // Company Info section
    let yPos = 75

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.section.companyInfo', {
            defaultValue: 'Company Information',
        })
    )
    yPos += 3

    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.insurer', { defaultValue: 'Insurer' }),
        options.insurerName
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.policyholder', {
            defaultValue: 'Policyholder',
        }),
        options.policyholderName
    )
    if (options.policyholderAddress) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.label.address', {
                defaultValue: 'Address',
            }),
            options.policyholderAddress
        )
    }
    yPos += 5

    // Policy Details section
    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.section.policyDetails', {
            defaultValue: 'Policy Details',
        })
    )
    yPos += 3

    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.policyNumber', {
            defaultValue: 'Policy Number',
        }),
        options.policyNumber
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.policyPeriod', {
            defaultValue: 'Policy Period',
        }),
        `${formatDate(options.policyStartDate)} ${i18next.t('gtl.policyDoc.label.to', { defaultValue: 'to' })} ${formatDate(options.policyEndDate)}`
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.planName', {
            defaultValue: 'Plan Name',
        }),
        options.planName
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.totalLives', {
            defaultValue: 'Total Lives',
        }),
        String(options.totalLives)
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.totalSA', {
            defaultValue: 'Total Sum Assured',
        }),
        formatAmount(options.totalSA)
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.totalPremium', {
            defaultValue: 'Total Premium',
        }),
        formatAmount(options.totalPremium)
    )

    const saTypeLabel =
        options.saType === 'FLAT'
            ? i18next.t('gtl.policyDoc.saType.flat', { defaultValue: 'Flat' })
            : options.saType === 'GRADED'
              ? i18next.t('gtl.policyDoc.saType.graded', {
                    defaultValue: 'Graded',
                })
              : i18next.t('gtl.policyDoc.saType.multiple', {
                    defaultValue: 'Multiple of Salary',
                })
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.saType', {
            defaultValue: 'SA Structure',
        }),
        saTypeLabel
    )

    if (options.freeCoverLimit) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.label.freeCoverLimit', {
                defaultValue: 'Free Cover Limit',
            }),
            formatAmount(options.freeCoverLimit)
        )
    }
    yPos += 5

    // Generated on date
    doc.setFontSize(FONTS.smallSize)
    doc.setFont('helvetica', 'italic')
    doc.setTextColor(
        COLORS.textLight[0],
        COLORS.textLight[1],
        COLORS.textLight[2]
    )
    doc.text(
        `${i18next.t('gtl.policyDoc.label.generatedOn', { defaultValue: 'Generated on' })}: ${formatDate(new Date())}`,
        LAYOUT.margin,
        yPos
    )

    return yPos + 10
}

// ============================================================================
// Policy Schedule: SA Structure Page
// ============================================================================

function addSAStructurePage(
    ctx: IPdfDocContext,
    options: IPolicySchedulePdfOptions
): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('gtl.policyDoc.section.saStructure', {
            defaultValue: 'Sum Assured Structure',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.section.saStructure', {
            defaultValue: 'Sum Assured Structure',
        })
    )
    yPos += 3

    const saTypeLabel =
        options.saType === 'FLAT'
            ? i18next.t('gtl.policyDoc.saType.flat', { defaultValue: 'Flat' })
            : options.saType === 'GRADED'
              ? i18next.t('gtl.policyDoc.saType.graded', {
                    defaultValue: 'Graded',
                })
              : i18next.t('gtl.policyDoc.saType.multiple', {
                    defaultValue: 'Multiple of Salary',
                })
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.saType', { defaultValue: 'SA Type' }),
        saTypeLabel
    )
    yPos += 3

    if (options.saStructure) {
        if (options.saType === 'FLAT' && options.saStructure.flatAmount) {
            yPos = addKeyValue(
                ctx,
                yPos,
                i18next.t('gtl.policyDoc.label.flatSA', {
                    defaultValue: 'Flat Sum Assured',
                }),
                formatAmount(options.saStructure.flatAmount)
            )
        } else if (
            options.saType === 'GRADED' &&
            options.saStructure.grades &&
            options.saStructure.grades.length > 0
        ) {
            yPos = addSubHeading(
                ctx,
                yPos,
                i18next.t('gtl.policyDoc.label.gradeDistribution', {
                    defaultValue: 'Grade-wise Distribution',
                })
            )
            yPos += 2

            const gradeHead = [
                [
                    i18next.t('gtl.policyDoc.tableHeader.grade', {
                        defaultValue: 'Grade',
                    }),
                    i18next.t('gtl.policyDoc.tableHeader.sumAssured', {
                        defaultValue: 'Sum Assured',
                    }),
                    i18next.t('gtl.policyDoc.tableHeader.memberCount', {
                        defaultValue: 'Members',
                    }),
                ],
            ]
            const gradeBody = options.saStructure.grades.map((g) => [
                g.gradeName,
                formatAmount(g.sumAssured),
                String(g.memberCount),
            ])

            ctx.doc.autoTable({
                head: gradeHead,
                body: gradeBody,
                startY: yPos,
                margin: { left: LAYOUT.margin, right: LAYOUT.margin },
                theme: 'grid',
                tableWidth: ctx.contentWidth * 0.7,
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
                    0: { halign: 'left' },
                },
                alternateRowStyles: {
                    fillColor: COLORS.tableStripe,
                },
            })

            yPos = ctx.doc.lastAutoTable.finalY + 8
        } else if (
            options.saType === 'MULTIPLE' &&
            options.saStructure.salaryMultiplier
        ) {
            yPos = addKeyValue(
                ctx,
                yPos,
                i18next.t('gtl.policyDoc.label.salaryMultiplier', {
                    defaultValue: 'Salary Multiplier',
                }),
                `${options.saStructure.salaryMultiplier}x`
            )
        }
    }

    // Occupation class distribution
    if (options.occupationMix && options.occupationMix.length > 0) {
        yPos += 5
        yPos = addSectionTitle(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.section.occupationDistribution', {
                defaultValue: 'Occupation Class Distribution',
            })
        )
        yPos += 3

        const occHead = [
            [
                i18next.t('gtl.policyDoc.tableHeader.occupationClass', {
                    defaultValue: 'Occupation Class',
                }),
                i18next.t('gtl.policyDoc.tableHeader.memberCount', {
                    defaultValue: 'Members',
                }),
                i18next.t('gtl.policyDoc.tableHeader.percentage', {
                    defaultValue: 'Percentage',
                }),
            ],
        ]
        const occBody = options.occupationMix.map((o) => [
            o.occupationClass,
            String(o.memberCount),
            `${o.percentage.toFixed(1)}%`,
        ])

        ctx.doc.autoTable({
            head: occHead,
            body: occBody,
            startY: yPos,
            margin: { left: LAYOUT.margin, right: LAYOUT.margin },
            theme: 'grid',
            tableWidth: ctx.contentWidth * 0.6,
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
                0: { halign: 'left' },
            },
            alternateRowStyles: {
                fillColor: COLORS.tableStripe,
            },
        })

        yPos = ctx.doc.lastAutoTable.finalY + 8
    }

    // FCL Details
    if (options.freeCoverLimit) {
        yPos += 3
        yPos = addSectionTitle(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.section.fclDetails', {
                defaultValue: 'Free Cover Limit (FCL) Details',
            })
        )
        yPos += 3

        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.label.freeCoverLimit', {
                defaultValue: 'Free Cover Limit',
            }),
            formatAmount(options.freeCoverLimit)
        )

        const membersAboveFCL = options.members.filter(
            (m) => m.sumAssured > (options.freeCoverLimit ?? 0)
        ).length
        const membersBelowFCL = options.members.length - membersAboveFCL

        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.label.membersBelowFCL', {
                defaultValue: 'Members within FCL',
            }),
            String(membersBelowFCL)
        )
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.label.membersAboveFCL', {
                defaultValue: 'Members exceeding FCL',
            }),
            String(membersAboveFCL)
        )

        if (membersAboveFCL > 0) {
            yPos += 2
            ctx.doc.setFontSize(FONTS.smallSize)
            ctx.doc.setFont('helvetica', 'italic')
            ctx.doc.setTextColor(
                COLORS.textMedium[0],
                COLORS.textMedium[1],
                COLORS.textMedium[2]
            )
            ctx.doc.text(
                i18next.t('gtl.policyDoc.label.fclNote', {
                    defaultValue:
                        'Members exceeding FCL are subject to medical evidence underwriting.',
                }),
                LAYOUT.margin,
                yPos
            )
            yPos += 6
        }
    }

    return yPos
}

// ============================================================================
// Policy Schedule: Coverage & Riders Page
// ============================================================================

function addCoverageAndRidersPage(
    ctx: IPdfDocContext,
    options: IPolicySchedulePdfOptions
): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('gtl.policyDoc.section.coverageRiders', {
            defaultValue: 'Coverage & Riders',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.section.coverageRiders', {
            defaultValue: 'Coverage & Riders',
        })
    )
    yPos += 3

    // Base coverages table
    if (options.coverages.length > 0) {
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.label.baseCoverage', {
                defaultValue: 'Base GTL Coverage',
            })
        )
        yPos += 2

        const coverHead = [
            [
                i18next.t('gtl.policyDoc.tableHeader.coverage', {
                    defaultValue: 'Coverage',
                }),
                i18next.t('gtl.policyDoc.tableHeader.sumAssured', {
                    defaultValue: 'Sum Assured',
                }),
                i18next.t('gtl.policyDoc.tableHeader.ratePerMille', {
                    defaultValue: 'Rate per Mille',
                }),
                i18next.t('gtl.policyDoc.tableHeader.premium', {
                    defaultValue: 'Premium',
                }),
            ],
        ]
        const coverBody = options.coverages.map((c) => [
            c.coverName,
            formatAmount(c.sumAssured),
            c.ratePerMille !== undefined ? c.ratePerMille.toFixed(4) : '-',
            formatAmount(c.premium),
        ])

        ctx.doc.autoTable({
            head: coverHead,
            body: coverBody,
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
                0: { halign: 'left' },
            },
            alternateRowStyles: {
                fillColor: COLORS.tableStripe,
            },
        })

        yPos = ctx.doc.lastAutoTable.finalY + 8
    }

    // Riders table
    if (options.riders.length > 0) {
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.label.riders', {
                defaultValue: 'Riders & Add-on Benefits',
            })
        )
        yPos += 2

        const riderHead = [
            [
                i18next.t('gtl.policyDoc.tableHeader.rider', {
                    defaultValue: 'Rider',
                }),
                i18next.t('gtl.policyDoc.tableHeader.riderCode', {
                    defaultValue: 'Code',
                }),
                i18next.t('gtl.policyDoc.tableHeader.sumAssured', {
                    defaultValue: 'Sum Assured',
                }),
                i18next.t('gtl.policyDoc.tableHeader.ratePerMille', {
                    defaultValue: 'Rate per Mille',
                }),
                i18next.t('gtl.policyDoc.tableHeader.premium', {
                    defaultValue: 'Premium',
                }),
            ],
        ]
        const riderBody = options.riders.map((r) => [
            r.riderName,
            r.riderCode,
            formatAmount(r.sumAssured),
            r.ratePerMille !== undefined ? r.ratePerMille.toFixed(4) : '-',
            formatAmount(r.premium),
        ])

        ctx.doc.autoTable({
            head: riderHead,
            body: riderBody,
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
            columnStyles: {
                0: { halign: 'left' },
                1: { halign: 'left' },
            },
            alternateRowStyles: {
                fillColor: COLORS.tableStripe,
            },
        })

        yPos = ctx.doc.lastAutoTable.finalY + 8
    }

    // Coverage benefits listing
    const allBenefits = options.coverages.filter(
        (c) => c.benefits && c.benefits.length > 0
    )
    if (allBenefits.length > 0) {
        yPos += 3
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('gtl.policyDoc.label.coverageBenefits', {
                defaultValue: 'Coverage Benefit Details',
            })
        )
        yPos += 2

        for (const cover of allBenefits) {
            yPos = checkPageBreak(ctx, yPos, 15)
            ctx.doc.setFontSize(FONTS.bodySize)
            ctx.doc.setFont('helvetica', 'bold')
            ctx.doc.setTextColor(
                COLORS.textDark[0],
                COLORS.textDark[1],
                COLORS.textDark[2]
            )
            ctx.doc.text(cover.coverName, LAYOUT.margin + 2, yPos)
            yPos += 5

            for (const benefit of cover.benefits!) {
                yPos = checkPageBreak(ctx, yPos, 6)
                ctx.doc.setFontSize(FONTS.smallSize)
                ctx.doc.setFont('helvetica', 'normal')
                ctx.doc.setTextColor(
                    COLORS.textDark[0],
                    COLORS.textDark[1],
                    COLORS.textDark[2]
                )
                ctx.doc.text(`\u2022 ${benefit}`, LAYOUT.margin + 7, yPos)
                yPos += 5
            }
            yPos += 2
        }
    }

    return yPos
}

// ============================================================================
// Policy Schedule: Premium Breakdown Page
// ============================================================================

function addPremiumBreakdownPage(
    ctx: IPdfDocContext,
    options: IPolicySchedulePdfOptions
): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('gtl.policyDoc.section.premiumBreakdown', {
            defaultValue: 'Premium Breakdown',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.section.premiumBreakdown', {
            defaultValue: 'Premium Breakdown',
        })
    )
    yPos += 3

    // Rate per mille info
    yPos = addSubHeading(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.label.pricingBasis', {
            defaultValue: 'Pricing Basis',
        })
    )
    yPos += 2

    ctx.doc.setFontSize(FONTS.bodySize)
    ctx.doc.setFont('helvetica', 'normal')
    ctx.doc.setTextColor(
        COLORS.textDark[0],
        COLORS.textDark[1],
        COLORS.textDark[2]
    )
    const pricingNote = i18next.t('gtl.policyDoc.label.ratePerMilleNote', {
        defaultValue:
            'Premium is calculated on a rate per mille basis: Premium = (Sum Assured x Rate) / 1000',
    })
    const pricingLines = ctx.doc.splitTextToSize(
        pricingNote,
        ctx.contentWidth - 5
    )
    for (const line of pricingLines) {
        ctx.doc.text(line, LAYOUT.margin, yPos)
        yPos += 5
    }
    yPos += 5

    // Premium breakdown table
    const premHead = [
        [
            i18next.t('gtl.policyDoc.tableHeader.description', {
                defaultValue: 'Description',
            }),
            i18next.t('gtl.policyDoc.tableHeader.amount', {
                defaultValue: 'Amount',
            }),
        ],
    ]
    const premBody = options.premiumBreakdown.map((item) => [
        item.label,
        formatAmount(item.amount),
    ])

    // Add total row
    premBody.push([
        i18next.t('gtl.policyDoc.label.totalPremiumPayable', {
            defaultValue: 'Total Premium Payable',
        }),
        formatAmount(options.totalPremium),
    ])

    const totalRowIndex = premBody.length - 1

    ctx.doc.autoTable({
        head: premHead,
        body: premBody,
        startY: yPos,
        margin: { left: LAYOUT.margin, right: LAYOUT.margin },
        theme: 'grid',
        tableWidth: ctx.contentWidth * 0.7,
        headStyles: {
            fillColor: ctx.primaryColor,
            textColor: COLORS.white,
            fontStyle: 'bold',
            fontSize: FONTS.smallSize,
        },
        bodyStyles: {
            fontSize: FONTS.bodySize,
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
            if (data.row.index === totalRowIndex) {
                data.cell.styles.fontStyle = 'bold'
                data.cell.styles.fillColor = [227, 242, 253]
                data.cell.styles.textColor = [13, 71, 161]
            }
        },
    })

    yPos = ctx.doc.lastAutoTable.finalY + 10

    return yPos
}

// ============================================================================
// Policy Schedule: Member Schedule Summary
// ============================================================================

function addMemberSchedulePages(
    ctx: IPdfDocContext,
    members: IGTLMemberRecord[]
): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('gtl.policyDoc.section.memberSchedule', {
            defaultValue: 'Member Schedule Summary',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.section.memberSchedule', {
            defaultValue: 'Member Schedule Summary',
        })
    )
    yPos += 3

    const memberHead = [
        [
            i18next.t('gtl.policyDoc.tableHeader.sNo', {
                defaultValue: 'S.No',
            }),
            i18next.t('gtl.policyDoc.tableHeader.empId', {
                defaultValue: 'Emp ID',
            }),
            i18next.t('gtl.policyDoc.tableHeader.name', {
                defaultValue: 'Name',
            }),
            i18next.t('gtl.policyDoc.tableHeader.dob', { defaultValue: 'DOB' }),
            i18next.t('gtl.policyDoc.tableHeader.gender', {
                defaultValue: 'Gender',
            }),
            i18next.t('gtl.policyDoc.tableHeader.occupationClass', {
                defaultValue: 'Occ. Class',
            }),
            i18next.t('gtl.policyDoc.tableHeader.sumAssured', {
                defaultValue: 'Sum Assured',
            }),
        ],
    ]
    const memberBody = members.map((m, idx) => [
        String(idx + 1),
        m.employeeId,
        m.insuredName,
        formatDate(m.insuredDOB),
        m.gender,
        m.occupationClass,
        formatAmount(m.sumAssured),
    ])

    ctx.doc.autoTable({
        head: memberHead,
        body: memberBody,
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
            fontSize: 7,
            textColor: COLORS.textDark,
            halign: 'center',
        },
        columnStyles: {
            0: { cellWidth: 12, halign: 'center' },
            1: { cellWidth: 22, halign: 'left' },
            2: { halign: 'left' },
            3: { cellWidth: 22 },
            4: { cellWidth: 18 },
            5: { cellWidth: 20 },
            6: { cellWidth: 28, halign: 'right' },
        },
        alternateRowStyles: {
            fillColor: COLORS.tableStripe,
        },
    })

    yPos = ctx.doc.lastAutoTable.finalY + 5

    // Member count summary
    yPos = checkPageBreak(ctx, yPos, 10)
    ctx.doc.setFontSize(FONTS.smallSize)
    ctx.doc.setFont('helvetica', 'italic')
    ctx.doc.setTextColor(
        COLORS.textMedium[0],
        COLORS.textMedium[1],
        COLORS.textMedium[2]
    )
    ctx.doc.text(
        i18next.t('gtl.policyDoc.label.totalMembers', {
            defaultValue: 'Total Members: {{count}}',
            count: members.length,
        }),
        LAYOUT.margin,
        yPos
    )

    return yPos + 8
}

// ============================================================================
// Policy Schedule: Exclusions
// ============================================================================

function addExclusionsAnnexure(
    ctx: IPdfDocContext,
    exclusions?: string[]
): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('gtl.policyDoc.section.exclusions', {
            defaultValue: 'Standard Exclusions',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.section.exclusionsTitle', {
            defaultValue: 'Standard Exclusions',
        })
    )
    yPos += 3

    const items = exclusions ?? GTL_STANDARD_EXCLUSIONS()

    for (let i = 0; i < items.length; i++) {
        yPos = checkPageBreak(ctx, yPos, 10)
        ctx.doc.setFontSize(FONTS.bodySize)
        ctx.doc.setFont('helvetica', 'normal')
        ctx.doc.setTextColor(
            COLORS.textDark[0],
            COLORS.textDark[1],
            COLORS.textDark[2]
        )

        const numberedText = `${i + 1}. ${items[i]}`
        const lines = ctx.doc.splitTextToSize(
            numberedText,
            ctx.contentWidth - 5
        )
        for (const line of lines) {
            yPos = checkPageBreak(ctx, yPos, 5)
            ctx.doc.text(line, LAYOUT.margin + 2, yPos)
            yPos += 5
        }
        yPos += 1
    }

    return yPos
}

// ============================================================================
// Policy Schedule: Claim Process
// ============================================================================

function addClaimProcessAnnexure(ctx: IPdfDocContext): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('gtl.policyDoc.section.claimProcess', {
            defaultValue: 'Claim Process',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('gtl.policyDoc.section.claimProcessTitle', {
            defaultValue: 'Death Benefit Claim Process',
        })
    )
    yPos += 3

    const claimSteps = GTL_CLAIM_PROCESS_STEPS()
    for (let i = 0; i < claimSteps.length; i++) {
        yPos = checkPageBreak(ctx, yPos, 10)
        ctx.doc.setFontSize(FONTS.bodySize)
        ctx.doc.setFont('helvetica', 'normal')
        ctx.doc.setTextColor(
            COLORS.textDark[0],
            COLORS.textDark[1],
            COLORS.textDark[2]
        )

        const numberedText = `${i + 1}. ${claimSteps[i]}`
        const lines = ctx.doc.splitTextToSize(
            numberedText,
            ctx.contentWidth - 5
        )
        for (const line of lines) {
            yPos = checkPageBreak(ctx, yPos, 5)
            ctx.doc.text(line, LAYOUT.margin + 2, yPos)
            yPos += 5
        }
        yPos += 2
    }

    return yPos
}

// ============================================================================
// Main: generatePolicySchedulePdf
// ============================================================================

/**
 * Generate a full GTL Policy Schedule PDF.
 *
 * Sections: Company Info, Policy Details, SA Structure, Occupation Class Distribution,
 * Coverage & Riders, Premium Breakdown (rate per mille based), FCL Details,
 * Member Schedule Summary, Standard Exclusions, Claim Process.
 *
 * @param options - Policy schedule generation options.
 * @returns A Blob containing the generated PDF.
 */
export async function generatePolicySchedulePdf(
    options: IPolicySchedulePdfOptions
): Promise<Blob> {
    logger.info(LOG_TAG, 'Starting GTL policy schedule PDF generation', {
        policyNumber: options.policyNumber,
        memberCount: options.members.length,
        totalSA: options.totalSA,
        saType: options.saType,
    })

    const timer = logger.time('GTLPolicySchedulePdf:generate')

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

        const ctx: IPdfDocContext = {
            doc,
            pageWidth,
            pageHeight,
            contentWidth,
            primaryColor: COLORS.primary,
            accentColor: COLORS.accent,
            totalPages: 1,
        }

        // Page 1: Company Info & Policy Details
        addPolicyHeaderPage(ctx, options)

        // Page 2: SA Structure, Occupation Mix, FCL Details
        addSAStructurePage(ctx, options)

        // Page 3: Coverage & Riders
        addCoverageAndRidersPage(ctx, options)

        // Page 4: Premium Breakdown
        addPremiumBreakdownPage(ctx, options)

        // Page 5+: Member Schedule Summary
        if (options.members.length > 0) {
            addMemberSchedulePages(ctx, options.members)
        }

        // Exclusions
        addExclusionsAnnexure(ctx, options.customExclusions)

        // Claim Process
        addClaimProcessAnnexure(ctx)

        // Page numbers on all pages
        addPageNumbers(ctx, options.policyNumber)

        const blob = doc.output('blob')

        logger.info(LOG_TAG, 'GTL policy schedule PDF generation complete', {
            pages: doc.getNumberOfPages(),
            sizeKB: Math.round(blob.size / 1024),
        })

        timer()
        return blob
    } catch (error) {
        logger.error(
            LOG_TAG,
            'GTL policy schedule PDF generation failed',
            error
        )
        throw error
    }
}

// ============================================================================
// Main: generateCOIPdf
// ============================================================================

/**
 * Generate a Certificate of Insurance PDF for a single GTL member.
 *
 * Sections: Member Details (name, emp ID, DOB, gender, occupation class),
 * Policy Details, Sum Assured, Coverage Benefits (base + active riders),
 * Nominee Details (name, relationship, share %), Claim Process.
 *
 * @param options - COI generation options.
 * @returns A Blob containing the generated PDF.
 */
export async function generateCOIPdf(options: ICOIPdfOptions): Promise<Blob> {
    logger.info(LOG_TAG, 'Starting GTL COI PDF generation', {
        memberName: options.memberName,
        policyNumber: options.policyNumber,
    })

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

        // Top banner
        doc.setFillColor(
            COLORS.primary[0],
            COLORS.primary[1],
            COLORS.primary[2]
        )
        doc.rect(0, 0, pageWidth, 50, 'F')

        doc.setFillColor(COLORS.accent[0], COLORS.accent[1], COLORS.accent[2])
        doc.rect(0, 50, pageWidth, 3, 'F')

        // Title
        doc.setFontSize(20)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(COLORS.white[0], COLORS.white[1], COLORS.white[2])
        doc.text(
            i18next.t('gtl.policyDoc.title.certificateOfInsurance', {
                defaultValue: 'CERTIFICATE OF INSURANCE',
            }),
            pageWidth / 2,
            25,
            { align: 'center' }
        )

        doc.setFontSize(10)
        doc.setFont('helvetica', 'normal')
        doc.text(options.insurerName, pageWidth / 2, 38, { align: 'center' })

        // Member details section
        let yPos = 65

        doc.setFontSize(FONTS.headingSize)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(
            COLORS.primary[0],
            COLORS.primary[1],
            COLORS.primary[2]
        )
        doc.text(
            i18next.t('gtl.policyDoc.section.memberDetails', {
                defaultValue: 'Member Details',
            }),
            LAYOUT.margin,
            yPos
        )
        yPos += 8

        doc.setDrawColor(
            COLORS.primary[0],
            COLORS.primary[1],
            COLORS.primary[2]
        )
        doc.setLineWidth(0.5)
        doc.line(LAYOUT.margin, yPos - 3, LAYOUT.margin + 40, yPos - 3)
        yPos += 2

        const addField = (label: string, value: string): void => {
            doc.setFontSize(FONTS.bodySize)
            doc.setFont('helvetica', 'bold')
            doc.setTextColor(
                COLORS.textMedium[0],
                COLORS.textMedium[1],
                COLORS.textMedium[2]
            )
            doc.text(`${label}:`, LAYOUT.margin, yPos)
            doc.setFont('helvetica', 'normal')
            doc.setTextColor(
                COLORS.textDark[0],
                COLORS.textDark[1],
                COLORS.textDark[2]
            )
            doc.text(value, LAYOUT.margin + 55, yPos)
            yPos += 7
        }

        addField(
            i18next.t('gtl.policyDoc.label.memberName', {
                defaultValue: 'Member Name',
            }),
            options.memberName
        )
        addField(
            i18next.t('gtl.policyDoc.label.employeeId', {
                defaultValue: 'Employee ID',
            }),
            options.employeeId
        )
        addField(
            i18next.t('gtl.policyDoc.label.memberId', {
                defaultValue: 'Member ID',
            }),
            options.memberId
        )
        addField(
            i18next.t('gtl.policyDoc.label.dateOfBirth', {
                defaultValue: 'Date of Birth',
            }),
            formatDate(options.dateOfBirth)
        )
        addField(
            i18next.t('gtl.policyDoc.label.gender', { defaultValue: 'Gender' }),
            options.gender
        )
        addField(
            i18next.t('gtl.policyDoc.label.occupationClass', {
                defaultValue: 'Occupation Class',
            }),
            options.occupationClass
        )
        yPos += 5

        // Policy details section
        doc.setFontSize(FONTS.headingSize)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(
            COLORS.primary[0],
            COLORS.primary[1],
            COLORS.primary[2]
        )
        doc.text(
            i18next.t('gtl.policyDoc.section.policyDetails', {
                defaultValue: 'Policy Details',
            }),
            LAYOUT.margin,
            yPos
        )
        yPos += 8

        doc.setDrawColor(
            COLORS.primary[0],
            COLORS.primary[1],
            COLORS.primary[2]
        )
        doc.setLineWidth(0.5)
        doc.line(LAYOUT.margin, yPos - 3, LAYOUT.margin + 40, yPos - 3)
        yPos += 2

        addField(
            i18next.t('gtl.policyDoc.label.policyNumber', {
                defaultValue: 'Policy Number',
            }),
            options.policyNumber
        )
        addField(
            i18next.t('gtl.policyDoc.label.companyName', {
                defaultValue: 'Company Name',
            }),
            options.companyName
        )
        addField(
            i18next.t('gtl.policyDoc.label.planName', {
                defaultValue: 'Plan Name',
            }),
            options.planName
        )
        addField(
            i18next.t('gtl.policyDoc.label.sumAssured', {
                defaultValue: 'Sum Assured',
            }),
            formatAmount(options.sumAssured)
        )
        addField(
            i18next.t('gtl.policyDoc.label.validity', {
                defaultValue: 'Validity',
            }),
            `${formatDate(options.policyStartDate)} ${i18next.t('gtl.policyDoc.label.to', { defaultValue: 'to' })} ${formatDate(options.policyEndDate)}`
        )
        yPos += 5

        // Coverage summary
        if (options.coverageSummary.length > 0) {
            doc.setFontSize(FONTS.headingSize)
            doc.setFont('helvetica', 'bold')
            doc.setTextColor(
                COLORS.primary[0],
                COLORS.primary[1],
                COLORS.primary[2]
            )
            doc.text(
                i18next.t('gtl.policyDoc.section.coverageBenefits', {
                    defaultValue: 'Coverage Benefits',
                }),
                LAYOUT.margin,
                yPos
            )
            yPos += 8

            doc.setDrawColor(
                COLORS.primary[0],
                COLORS.primary[1],
                COLORS.primary[2]
            )
            doc.setLineWidth(0.5)
            doc.line(LAYOUT.margin, yPos - 3, LAYOUT.margin + 45, yPos - 3)
            yPos += 2

            for (const item of options.coverageSummary) {
                doc.setFontSize(FONTS.bodySize)
                doc.setFont('helvetica', 'normal')
                doc.setTextColor(
                    COLORS.textDark[0],
                    COLORS.textDark[1],
                    COLORS.textDark[2]
                )
                doc.text(`\u2022 ${item}`, LAYOUT.margin + 5, yPos)
                yPos += 6
            }
        }
        yPos += 5

        // Nominee details section
        if (options.nominees.length > 0) {
            doc.setFontSize(FONTS.headingSize)
            doc.setFont('helvetica', 'bold')
            doc.setTextColor(
                COLORS.primary[0],
                COLORS.primary[1],
                COLORS.primary[2]
            )
            doc.text(
                i18next.t('gtl.policyDoc.section.nomineeDetails', {
                    defaultValue: 'Nominee Details',
                }),
                LAYOUT.margin,
                yPos
            )
            yPos += 8

            doc.setDrawColor(
                COLORS.primary[0],
                COLORS.primary[1],
                COLORS.primary[2]
            )
            doc.setLineWidth(0.5)
            doc.line(LAYOUT.margin, yPos - 3, LAYOUT.margin + 42, yPos - 3)
            yPos += 2

            const nomineeHead = [
                [
                    i18next.t('gtl.policyDoc.tableHeader.nomineeName', {
                        defaultValue: 'Nominee Name',
                    }),
                    i18next.t('gtl.policyDoc.tableHeader.relationship', {
                        defaultValue: 'Relationship',
                    }),
                    i18next.t('gtl.policyDoc.tableHeader.sharePercent', {
                        defaultValue: 'Share (%)',
                    }),
                ],
            ]
            const nomineeBody = options.nominees.map((n) => [
                n.name,
                n.relationship,
                `${n.sharePercent}%`,
            ])

            ;(doc as IJsPDFWithAutoTable).autoTable({
                head: nomineeHead,
                body: nomineeBody,
                startY: yPos,
                margin: { left: LAYOUT.margin, right: LAYOUT.margin },
                theme: 'grid',
                tableWidth: contentWidth * 0.7,
                headStyles: {
                    fillColor: COLORS.primary,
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
                    0: { halign: 'left' },
                    1: { halign: 'left' },
                },
                alternateRowStyles: {
                    fillColor: COLORS.tableStripe,
                },
            })

            yPos = (doc as IJsPDFWithAutoTable).lastAutoTable.finalY + 8
        }

        yPos += 5

        // QR code placeholder
        doc.setDrawColor(
            COLORS.divider[0],
            COLORS.divider[1],
            COLORS.divider[2]
        )
        doc.setLineWidth(0.3)
        doc.setLineDashPattern([2, 2], 0)
        doc.rect(pageWidth - LAYOUT.margin - 35, yPos, 35, 35)
        doc.setLineDashPattern([], 0)

        doc.setFontSize(7)
        doc.setTextColor(
            COLORS.textLight[0],
            COLORS.textLight[1],
            COLORS.textLight[2]
        )
        doc.text(
            i18next.t('gtl.policyDoc.label.qrCode', {
                defaultValue: 'QR Code',
            }),
            pageWidth - LAYOUT.margin - 17.5,
            yPos + 18,
            { align: 'center' }
        )

        // Footer disclaimer
        const disclaimerY = pageHeight - 30
        doc.setFillColor(245, 245, 245)
        doc.roundedRect(
            LAYOUT.margin,
            disclaimerY - 3,
            contentWidth,
            18,
            2,
            2,
            'F'
        )

        doc.setFontSize(7)
        doc.setFont('helvetica', 'italic')
        doc.setTextColor(
            COLORS.textMedium[0],
            COLORS.textMedium[1],
            COLORS.textMedium[2]
        )
        const disclaimerLines = doc.splitTextToSize(
            i18next.t('gtl.policyDoc.coi.disclaimer', {
                defaultValue:
                    'This certificate is issued subject to the terms, conditions, and exclusions of the master policy. This certificate does not modify or expand the coverage provided under the master policy. The death benefit is payable to the designated nominee(s) as per the share percentage recorded. For claims and queries, please contact the insurer.',
            }),
            contentWidth - 10
        )
        let dY = disclaimerY
        for (const line of disclaimerLines) {
            doc.text(line, LAYOUT.margin + 5, dY + 2)
            dY += 4
        }

        // Page footer
        doc.setFontSize(6)
        doc.setTextColor(
            COLORS.textLight[0],
            COLORS.textLight[1],
            COLORS.textLight[2]
        )
        doc.text(
            `${i18next.t('gtl.policyDoc.label.generatedOn', { defaultValue: 'Generated on' })}: ${formatDate(new Date())}`,
            LAYOUT.margin,
            pageHeight - 8
        )
        doc.text(
            i18next.t('gtl.policyDoc.footer.pageOf', {
                defaultValue: 'Page {{current}} of {{total}}',
                current: 1,
                total: 1,
            }),
            pageWidth / 2,
            pageHeight - 8,
            { align: 'center' }
        )

        const blob = doc.output('blob')

        logger.info(LOG_TAG, 'GTL COI PDF generation complete', {
            memberName: options.memberName,
            sizeKB: Math.round(blob.size / 1024),
        })

        return blob
    } catch (error) {
        logger.error(LOG_TAG, 'GTL COI PDF generation failed', error)
        throw error
    }
}

// ============================================================================
// Filename Helpers
// ============================================================================

/**
 * Build a filename for the GTL policy schedule PDF.
 */
export function buildPolicyScheduleFilename(
    companyName: string,
    planName: string
): string {
    const sanitizedCompany = companyName
        .replace(/[^a-zA-Z0-9]/g, '_')
        .replace(/_+/g, '_')
    const sanitizedPlan = planName
        .replace(/[^a-zA-Z0-9]/g, '_')
        .replace(/_+/g, '_')
    const dateStr = new Date().toISOString().slice(0, 10)
    return `GTL_Policy_Schedule_${sanitizedCompany}_${sanitizedPlan}_${dateStr}.pdf`
}

/**
 * Build a filename for a GTL COI PDF.
 */
export function buildCOIFilename(
    memberName: string,
    employeeId: string
): string {
    const sanitizedMember = memberName
        .replace(/[^a-zA-Z0-9]/g, '_')
        .replace(/_+/g, '_')
    const sanitizedEmpId = employeeId
        .replace(/[^a-zA-Z0-9]/g, '_')
        .replace(/_+/g, '_')
    return `GTL_COI_${sanitizedMember}_${sanitizedEmpId}.pdf`
}
