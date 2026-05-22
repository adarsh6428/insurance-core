/**
 * GHI Policy Document Generation Service
 *
 * Generates Policy Schedule PDFs and Certificate of Insurance (COI) PDFs.
 * Uses dynamic imports for jsPDF and jspdf-autotable to keep the main bundle lean.
 * Follows the same pattern as ghiProposalPdfService.ts.
 */
import type { jsPDF } from 'jspdf'
import i18next from 'i18next'
import type { IMemberRecord } from '../types/ghi.types'
import { formatAmount, formatDate } from '@/utils/formatters'
import { logger } from '@/utils/logger'

interface IJsPDFWithAutoTable extends jsPDF {
    autoTable: (options: unknown) => void
    lastAutoTable: { finalY: number }
}

// ============================================================================
// Constants
// ============================================================================

const LOG_TAG = 'GHIPolicyDoc'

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
    i18next.t('ghi.pdf.exclusions.obesity', {
        defaultValue:
            'Obesity/weight management treatments unless medically required.',
    }),
    i18next.t('ghi.pdf.exclusions.infertility', {
        defaultValue:
            'Infertility treatments unless specified in the policy schedule.',
    }),
]

const CLAIM_PROCESS_STEPS = () => [
    i18next.t('ghi.policyDoc.claimProcess.intimation', {
        defaultValue:
            'Intimation: Notify the insurer/TPA within 24 hours of hospitalization.',
    }),
    i18next.t('ghi.policyDoc.claimProcess.preAuthorization', {
        defaultValue:
            'Pre-authorization: For cashless claims, obtain pre-authorization from the TPA at a network hospital.',
    }),
    i18next.t('ghi.policyDoc.claimProcess.documentation', {
        defaultValue:
            'Documentation: Submit completed claim form, hospital bills, discharge summary, investigation reports, and pharmacy bills.',
    }),
    i18next.t('ghi.policyDoc.claimProcess.processing', {
        defaultValue:
            'Processing: Claims are processed within 30 days of receiving complete documentation.',
    }),
    i18next.t('ghi.policyDoc.claimProcess.settlement', {
        defaultValue:
            'Settlement: Approved claims are settled directly with the hospital (cashless) or reimbursed to the policyholder.',
    }),
    i18next.t('ghi.policyDoc.claimProcess.reimbursementDeadline', {
        defaultValue:
            'Reimbursement claims must be filed within 15 days of discharge from hospital.',
    }),
    i18next.t('ghi.policyDoc.claimProcess.plannedHospitalization', {
        defaultValue:
            'For planned hospitalization, pre-authorization must be obtained at least 3 working days in advance.',
    }),
    i18next.t('ghi.policyDoc.claimProcess.emergencyHospitalization', {
        defaultValue:
            'Emergency hospitalization must be intimated within 24 hours of admission.',
    }),
]

// ============================================================================
// Types
// ============================================================================

/** Coverage detail for the policy schedule */
export interface IPolicyCoverageDetail {
    coverName: string
    coverCode: string
    sumInsured: number
    premium: number
    benefits?: string[]
}

/** Premium breakdown line item */
export interface IPremiumBreakdownItem {
    label: string
    amount: number
}

/** Options for generating the Policy Schedule PDF */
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
    sumInsured: number
    familyDefinition?: string
    coverages: IPolicyCoverageDetail[]
    premiumBreakdown: IPremiumBreakdownItem[]
    members: IMemberRecord[]
    maternityBenefit?: string
    addOns?: string[]
    coPay?: string
    deductible?: string
    customExclusions?: string[]
}

/** Options for generating a Certificate of Insurance PDF */
export interface ICOIPdfOptions {
    memberName: string
    memberId: string
    employeeId: string
    policyNumber: string
    companyName: string
    planName: string
    sumInsured: number
    policyStartDate: string
    policyEndDate: string
    relationship: string
    gender: string
    dateOfBirth: string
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
            i18next.t('ghi.pdf.footer.pageOf', {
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
            i18next.t('ghi.pdf.footer.confidentialShort', {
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
// Policy Schedule: Page 1 - Policy Header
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
        i18next.t('ghi.policyDoc.title.policySchedule', {
            defaultValue: 'POLICY SCHEDULE',
        }),
        pageWidth / 2,
        30,
        { align: 'center' }
    )

    doc.setFontSize(12)
    doc.setFont('helvetica', 'normal')
    doc.text(
        i18next.t('ghi.pdf.cover.title', {
            defaultValue: 'Group Health Insurance',
        }),
        pageWidth / 2,
        42,
        { align: 'center' }
    )

    doc.setFontSize(FONTS.bodySize)
    doc.text(
        `${i18next.t('ghi.policyDoc.label.policyNo', { defaultValue: 'Policy No' })}: ${options.policyNumber}`,
        pageWidth / 2,
        53,
        { align: 'center' }
    )

    // Policy details
    let yPos = 75

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.policyDoc.section.policyInformation', {
            defaultValue: 'Policy Information',
        })
    )
    yPos += 3

    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.policyDoc.label.policyNumber', {
            defaultValue: 'Policy Number',
        }),
        options.policyNumber
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.policyDoc.label.insurer', { defaultValue: 'Insurer' }),
        options.insurerName
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.policyDoc.label.policyholder', {
            defaultValue: 'Policyholder',
        }),
        options.policyholderName
    )
    if (options.policyholderAddress) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.pdf.label.address', { defaultValue: 'Address' }),
            options.policyholderAddress
        )
    }
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.pdf.label.policyPeriod', {
            defaultValue: 'Policy Period',
        }),
        `${formatDate(options.policyStartDate)} ${i18next.t('ghi.pdf.label.to', { defaultValue: 'to' })} ${formatDate(options.policyEndDate)}`
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.policyDoc.label.planName', {
            defaultValue: 'Plan Name',
        }),
        options.planName
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.pdf.label.totalLives', { defaultValue: 'Total Lives' }),
        String(options.totalLives)
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.pdf.tableHeader.sumInsured', {
            defaultValue: 'Sum Insured',
        }),
        formatAmount(options.sumInsured)
    )
    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.pdf.label.totalPremium', {
            defaultValue: 'Total Premium',
        }),
        formatAmount(options.totalPremium)
    )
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
        `${i18next.t('ghi.pdf.cover.generatedOn', { defaultValue: 'Generated on' })}: ${formatDate(new Date())}`,
        LAYOUT.margin,
        yPos
    )

    return yPos + 10
}

// ============================================================================
// Policy Schedule: Page 2 - Coverage Details
// ============================================================================

function addCoverageDetailsPage(
    ctx: IPdfDocContext,
    options: IPolicySchedulePdfOptions
): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('ghi.policyDoc.section.coverageDetails', {
            defaultValue: 'Coverage Details',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.policyDoc.section.coverageDetails', {
            defaultValue: 'Coverage Details',
        })
    )
    yPos += 3

    yPos = addKeyValue(
        ctx,
        yPos,
        i18next.t('ghi.pdf.tableHeader.sumInsured', {
            defaultValue: 'Sum Insured',
        }),
        formatAmount(options.sumInsured)
    )
    if (options.familyDefinition) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.policyDoc.label.familyDefinition', {
                defaultValue: 'Family Definition',
            }),
            options.familyDefinition
        )
    }
    yPos += 3

    // Coverage table
    if (options.coverages.length > 0) {
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('ghi.policyDoc.label.benefits', {
                defaultValue: 'Benefits',
            })
        )
        yPos += 2

        const coverHead = [
            [
                i18next.t('ghi.pdf.tableHeader.coverage', {
                    defaultValue: 'Coverage',
                }),
                i18next.t('ghi.pdf.tableHeader.sumInsured', {
                    defaultValue: 'Sum Insured',
                }),
                i18next.t('ghi.pdf.tableHeader.premium', {
                    defaultValue: 'Premium',
                }),
            ],
        ]
        const coverBody = options.coverages.map((c) => [
            c.coverName,
            formatAmount(c.sumInsured),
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

    // Maternity
    if (options.maternityBenefit) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.policyDoc.label.maternityBenefit', {
                defaultValue: 'Maternity Benefit',
            }),
            options.maternityBenefit
        )
    }

    // Add-ons
    if (options.addOns && options.addOns.length > 0) {
        yPos += 3
        yPos = addSubHeading(
            ctx,
            yPos,
            i18next.t('ghi.policyDoc.label.addOnCovers', {
                defaultValue: 'Add-on Covers',
            })
        )
        yPos += 2

        for (const addon of options.addOns) {
            yPos = checkPageBreak(ctx, yPos, 6)
            ctx.doc.setFontSize(FONTS.bodySize)
            ctx.doc.setFont('helvetica', 'normal')
            ctx.doc.setTextColor(
                COLORS.textDark[0],
                COLORS.textDark[1],
                COLORS.textDark[2]
            )
            ctx.doc.text(`\u2022 ${addon}`, LAYOUT.margin + 5, yPos)
            yPos += 5
        }
    }

    // Co-pay / Deductible
    yPos += 3
    if (options.coPay) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.policyDoc.label.coPay', { defaultValue: 'Co-pay' }),
            options.coPay
        )
    }
    if (options.deductible) {
        yPos = addKeyValue(
            ctx,
            yPos,
            i18next.t('ghi.policyDoc.label.deductible', {
                defaultValue: 'Deductible',
            }),
            options.deductible
        )
    }

    return yPos
}

// ============================================================================
// Policy Schedule: Page 3 - Premium Breakdown
// ============================================================================

function addPremiumBreakdownPage(
    ctx: IPdfDocContext,
    options: IPolicySchedulePdfOptions
): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('ghi.pdf.label.premiumBreakdown', {
            defaultValue: 'Premium Breakdown',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.pdf.label.premiumBreakdown', {
            defaultValue: 'Premium Breakdown',
        })
    )
    yPos += 3

    const premHead = [
        [
            i18next.t('ghi.policyDoc.tableHeader.description', {
                defaultValue: 'Description',
            }),
            i18next.t('ghi.policyDoc.tableHeader.amount', {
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
        i18next.t('ghi.policyDoc.label.totalPremiumPayable', {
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
// Policy Schedule: Page 4+ - Member Schedule
// ============================================================================

function addMemberSchedulePages(
    ctx: IPdfDocContext,
    members: IMemberRecord[]
): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('ghi.policyDoc.section.memberSchedule', {
            defaultValue: 'Member Schedule',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.policyDoc.section.memberSchedule', {
            defaultValue: 'Member Schedule',
        })
    )
    yPos += 3

    const memberHead = [
        [
            i18next.t('ghi.policyDoc.tableHeader.sNo', {
                defaultValue: 'S.No',
            }),
            i18next.t('ghi.policyDoc.tableHeader.empId', {
                defaultValue: 'Emp ID',
            }),
            i18next.t('ghi.policyDoc.tableHeader.name', {
                defaultValue: 'Name',
            }),
            i18next.t('ghi.policyDoc.tableHeader.dob', { defaultValue: 'DOB' }),
            i18next.t('ghi.policyDoc.tableHeader.gender', {
                defaultValue: 'Gender',
            }),
            i18next.t('ghi.policyDoc.tableHeader.relationship', {
                defaultValue: 'Relationship',
            }),
            i18next.t('ghi.pdf.tableHeader.sumInsured', {
                defaultValue: 'Sum Insured',
            }),
        ],
    ]
    const memberBody = members.map((m, idx) => [
        String(idx + 1),
        m.employeeId,
        m.insuredName,
        formatDate(m.insuredDOB),
        m.gender,
        m.insuredRelationship,
        formatAmount(m.sumInsured),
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
            5: { cellWidth: 25 },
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
        i18next.t('ghi.policyDoc.label.totalMembers', {
            defaultValue: 'Total Members: {{count}}',
            count: members.length,
        }),
        LAYOUT.margin,
        yPos
    )

    return yPos + 8
}

// ============================================================================
// Policy Schedule: Annexure A - Exclusions
// ============================================================================

function addExclusionsAnnexure(
    ctx: IPdfDocContext,
    exclusions?: string[]
): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('ghi.policyDoc.section.annexureA', {
            defaultValue: 'Annexure A',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.policyDoc.section.annexureATitle', {
            defaultValue: 'Annexure A: Standard Exclusions',
        })
    )
    yPos += 3

    const items = exclusions ?? STANDARD_EXCLUSIONS()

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
// Policy Schedule: Annexure B - Claim Process
// ============================================================================

function addClaimProcessAnnexure(ctx: IPdfDocContext): number {
    ctx.doc.addPage()
    ctx.totalPages++
    addPageHeader(
        ctx,
        i18next.t('ghi.policyDoc.section.annexureB', {
            defaultValue: 'Annexure B',
        })
    )
    let yPos = LAYOUT.margin + LAYOUT.headerHeight

    yPos = addSectionTitle(
        ctx,
        yPos,
        i18next.t('ghi.policyDoc.section.annexureBTitle', {
            defaultValue: 'Annexure B: Claim Process Overview',
        })
    )
    yPos += 3

    const claimSteps = CLAIM_PROCESS_STEPS()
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
 * Generate a full Policy Schedule PDF.
 *
 * @param options - Policy schedule generation options.
 * @returns A Blob containing the generated PDF.
 */
export async function generatePolicySchedulePdf(
    options: IPolicySchedulePdfOptions
): Promise<Blob> {
    logger.info(LOG_TAG, 'Starting policy schedule PDF generation', {
        policyNumber: options.policyNumber,
        memberCount: options.members.length,
    })

    const timer = logger.time('PolicySchedulePdf:generate')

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

        // Page 1: Policy header
        addPolicyHeaderPage(ctx, options)

        // Page 2: Coverage details
        addCoverageDetailsPage(ctx, options)

        // Page 3: Premium breakdown
        addPremiumBreakdownPage(ctx, options)

        // Page 4+: Member schedule
        if (options.members.length > 0) {
            addMemberSchedulePages(ctx, options.members)
        }

        // Annexure A: Exclusions
        addExclusionsAnnexure(ctx, options.customExclusions)

        // Annexure B: Claim process
        addClaimProcessAnnexure(ctx)

        // Page numbers on all pages
        addPageNumbers(ctx, options.policyNumber)

        const blob = doc.output('blob')

        logger.info(LOG_TAG, 'Policy schedule PDF generation complete', {
            pages: doc.getNumberOfPages(),
            sizeKB: Math.round(blob.size / 1024),
        })

        timer()
        return blob
    } catch (error) {
        logger.error(LOG_TAG, 'Policy schedule PDF generation failed', error)
        throw error
    }
}

// ============================================================================
// Main: generateCOIPdf
// ============================================================================

/**
 * Generate a Certificate of Insurance PDF for a single member.
 *
 * @param options - COI generation options.
 * @returns A Blob containing the generated PDF.
 */
export async function generateCOIPdf(options: ICOIPdfOptions): Promise<Blob> {
    logger.info(LOG_TAG, 'Starting COI PDF generation', {
        memberName: options.memberName,
        policyNumber: options.policyNumber,
    })

    try {
        const jsPDFModule = await import('jspdf')
        const { jsPDF } = jsPDFModule

        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
        })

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
            i18next.t('ghi.policyDoc.title.certificateOfInsurance', {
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
            i18next.t('ghi.policyDoc.section.memberDetails', {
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
            i18next.t('ghi.policyDoc.label.memberName', {
                defaultValue: 'Member Name',
            }),
            options.memberName
        )
        addField(
            i18next.t('ghi.policyDoc.label.memberId', {
                defaultValue: 'Member ID',
            }),
            options.memberId
        )
        addField(
            i18next.t('ghi.policyDoc.label.employeeId', {
                defaultValue: 'Employee ID',
            }),
            options.employeeId
        )
        addField(
            i18next.t('ghi.policyDoc.label.dateOfBirth', {
                defaultValue: 'Date of Birth',
            }),
            formatDate(options.dateOfBirth)
        )
        addField(
            i18next.t('ghi.policyDoc.tableHeader.gender', {
                defaultValue: 'Gender',
            }),
            options.gender
        )
        addField(
            i18next.t('ghi.policyDoc.tableHeader.relationship', {
                defaultValue: 'Relationship',
            }),
            options.relationship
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
            i18next.t('ghi.policyDoc.section.policyDetails', {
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
            i18next.t('ghi.policyDoc.label.policyNumber', {
                defaultValue: 'Policy Number',
            }),
            options.policyNumber
        )
        addField(
            i18next.t('ghi.policyDoc.label.companyName', {
                defaultValue: 'Company Name',
            }),
            options.companyName
        )
        addField(
            i18next.t('ghi.policyDoc.label.planName', {
                defaultValue: 'Plan Name',
            }),
            options.planName
        )
        addField(
            i18next.t('ghi.pdf.tableHeader.sumInsured', {
                defaultValue: 'Sum Insured',
            }),
            formatAmount(options.sumInsured)
        )
        addField(
            i18next.t('ghi.policyDoc.label.validity', {
                defaultValue: 'Validity',
            }),
            `${formatDate(options.policyStartDate)} ${i18next.t('ghi.pdf.label.to', { defaultValue: 'to' })} ${formatDate(options.policyEndDate)}`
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
                i18next.t('ghi.policyDoc.section.keyCoverage', {
                    defaultValue: 'Key Coverage',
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
            doc.line(LAYOUT.margin, yPos - 3, LAYOUT.margin + 35, yPos - 3)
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

        yPos += 10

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
            i18next.t('ghi.policyDoc.label.qrCode', {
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
            i18next.t('ghi.policyDoc.coi.disclaimer', {
                defaultValue:
                    'This certificate is issued subject to the terms, conditions, and exclusions of the master policy. This certificate does not modify or expand the coverage provided under the master policy. For claims and queries, please contact the insurer or TPA.',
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
            `${i18next.t('ghi.pdf.cover.generatedOn', { defaultValue: 'Generated on' })}: ${formatDate(new Date())}`,
            LAYOUT.margin,
            pageHeight - 8
        )
        doc.text(
            i18next.t('ghi.pdf.footer.pageOf', {
                defaultValue: 'Page {{current}} of {{total}}',
                current: 1,
                total: 1,
            }),
            pageWidth / 2,
            pageHeight - 8,
            { align: 'center' }
        )

        const blob = doc.output('blob')

        logger.info(LOG_TAG, 'COI PDF generation complete', {
            memberName: options.memberName,
            sizeKB: Math.round(blob.size / 1024),
        })

        return blob
    } catch (error) {
        logger.error(LOG_TAG, 'COI PDF generation failed', error)
        throw error
    }
}

// ============================================================================
// Filename Helpers
// ============================================================================

/**
 * Build a filename for the policy schedule PDF.
 */
export function buildPolicyScheduleFilename(policyNumber: string): string {
    const sanitized = policyNumber
        .replace(/[^a-zA-Z0-9]/g, '_')
        .replace(/_+/g, '_')
    const dateStr = new Date().toISOString().slice(0, 10)
    return `Policy_Schedule_${sanitized}_${dateStr}.pdf`
}

/**
 * Build a filename for a COI PDF.
 */
export function buildCOIFilename(
    memberName: string,
    policyNumber: string
): string {
    const sanitizedMember = memberName
        .replace(/[^a-zA-Z0-9]/g, '_')
        .replace(/_+/g, '_')
    const sanitizedPolicy = policyNumber
        .replace(/[^a-zA-Z0-9]/g, '_')
        .replace(/_+/g, '_')
    return `COI_${sanitizedMember}_${sanitizedPolicy}.pdf`
}
