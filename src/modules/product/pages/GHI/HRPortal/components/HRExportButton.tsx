/**
 * HRExportButton Component
 *
 * Dropdown button with two options: Export PDF, Export Excel.
 * PDF uses dynamic jsPDF import; Excel uses exportToExcel from exportUtils.
 */
import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { exportToExcel } from '@/utils/exportUtils'
import type { ExportColumn } from '@/utils/exportUtils'
import { formatAmount, formatDate } from '@/utils/formatters'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import type { ITransformedClaimsRecord } from '../../services/ghiClaimsAnalyticsService'

// ============================================================================
// Types
// ============================================================================

interface IHRExportButtonProps {
    claimsData: ITransformedClaimsRecord[]
    groupName?: string
}

// ============================================================================
// Excel columns
// ============================================================================

const EXCEL_COLUMNS: ExportColumn<ITransformedClaimsRecord>[] = [
    { key: 'claimId', header: 'Claim ID', width: 12 },
    { key: 'memberName', header: 'Member Name', width: 20 },
    { key: 'employeeId', header: 'Employee ID', width: 14 },
    { key: 'department', header: 'Department', width: 16 },
    { key: 'location', header: 'Location', width: 14 },
    { key: 'claimType', header: 'Claim Type', width: 14 },
    { key: 'status', header: 'Status', width: 16 },
    { key: 'diagnosis', header: 'Diagnosis', width: 24 },
    { key: 'hospitalName', header: 'Hospital', width: 22 },
    { key: 'admissionDate', header: 'Admission Date', width: 14 },
    { key: 'dischargeDate', header: 'Discharge Date', width: 14 },
    {
        key: 'claimedAmount',
        header: 'Claimed Amount',
        width: 16,
        format: (v) => formatAmount(v as number),
    },
    {
        key: 'approvedAmount',
        header: 'Approved Amount',
        width: 16,
        format: (v) => formatAmount(v as number),
    },
    {
        key: 'settledAmount',
        header: 'Settled Amount',
        width: 16,
        format: (v) => formatAmount(v as number),
    },
    {
        key: 'sumInsured',
        header: 'Sum Insured',
        width: 14,
        format: (v) => formatAmount(v as number),
    },
    {
        key: 'turnaroundDays',
        header: 'TAT (Days)',
        width: 12,
        format: (v) => (v != null ? String(v) : '-'),
    },
]

// ============================================================================
// Component
// ============================================================================

export const HRExportButton: React.FC<IHRExportButtonProps> = ({
    claimsData,
    groupName,
}) => {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const [isExporting, setIsExporting] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    // Close dropdown on outside click
    useEffect(() => {
        if (!isOpen) return
        const handleClickOutside = (e: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen])

    const filePrefix = groupName ? `HR_Analytics_${groupName}` : 'HR_Analytics'

    const handleExportExcel = useCallback(async () => {
        setIsExporting(true)
        try {
            await exportToExcel({
                filename: filePrefix,
                sheetName: 'Claims Data',
                columns: EXCEL_COLUMNS,
                data: claimsData,
            })
            toast.success(
                t(
                    'ghi.hrAnalytics.excelExported',
                    'Excel exported successfully'
                )
            )
            setIsOpen(false)
            logger.info('HRExportButton', 'Excel export completed', {
                rows: claimsData.length,
            })
        } catch (err) {
            logger.error('HRExportButton', 'Excel export failed', err)
            toast.error(
                t('ghi.hrAnalytics.exportError', 'Failed to export data')
            )
        } finally {
            setIsExporting(false)
        }
    }, [claimsData, filePrefix, t])

    const handleExportPdf = useCallback(async () => {
        setIsExporting(true)
        try {
            const { default: jsPDF } = await import('jspdf')
            await import('jspdf-autotable')

            const doc = new jsPDF({ orientation: 'landscape' })
            doc.setFontSize(16)
            doc.text(
                `${t('ghi.hrAnalytics.reportTitle', 'HR Analytics Report')}${groupName ? ` - ${groupName}` : ''}`,
                14,
                20
            )
            doc.setFontSize(10)
            doc.text(
                `${t('ghi.hrAnalytics.generated', 'Generated')}: ${formatDate(new Date())}`,
                14,
                28
            )
            doc.text(
                `${t('ghi.hrAnalytics.totalClaims', 'Total Claims')}: ${claimsData.length}`,
                14,
                34
            )

            const tableHeaders = [
                'Claim ID',
                'Member',
                'Dept',
                'Type',
                'Status',
                'Diagnosis',
                'Claimed',
                'Approved',
                'Settled',
            ]
            const tableBody = claimsData.map((c) => [
                c.claimId,
                c.memberName,
                c.department || '-',
                c.claimType,
                c.status,
                c.diagnosis.length > 25
                    ? `${c.diagnosis.slice(0, 23)}...`
                    : c.diagnosis,
                formatAmount(c.claimedAmount),
                formatAmount(c.approvedAmount),
                formatAmount(c.settledAmount),
            ])

            ;(
                doc as unknown as {
                    autoTable: (opts: Record<string, unknown>) => void
                }
            ).autoTable({
                head: [tableHeaders],
                body: tableBody,
                startY: 40,
                styles: { fontSize: 8 },
                headStyles: { fillColor: [59, 130, 246] },
            })

            doc.save(
                `${filePrefix}_${new Date().toISOString().slice(0, 10)}.pdf`
            )
            toast.success(
                t('ghi.hrAnalytics.pdfExported', 'PDF exported successfully')
            )
            setIsOpen(false)
            logger.info('HRExportButton', 'PDF export completed', {
                rows: claimsData.length,
            })
        } catch (err) {
            logger.error('HRExportButton', 'PDF export failed', err)
            toast.error(
                t('ghi.hrAnalytics.exportError', 'Failed to export data')
            )
        } finally {
            setIsExporting(false)
        }
    }, [claimsData, filePrefix, groupName, t])

    return (
        <div className="relative" ref={dropdownRef}>
            <Button
                variant="outline"
                size="sm"
                icon={
                    isExporting ? (
                        <Loader2 className="animate-spin" />
                    ) : (
                        <Download />
                    )
                }
                onClick={() => setIsOpen((prev) => !prev)}
                disabled={isExporting || claimsData.length === 0}
            >
                {isExporting
                    ? t('ghi.hrAnalytics.exporting', 'Exporting...')
                    : t('ghi.hrAnalytics.export', 'Export')}
            </Button>

            {isOpen && (
                <div
                    className={
                        'absolute right-0 top-full z-50 mt-2 w-48 rounded-xl ' +
                        'border border-slate-200 bg-white py-1 shadow-lg ' +
                        'dark:border-slate-700 dark:bg-slate-800 ' +
                        'animate-in fade-in slide-in-from-top-2 duration-200'
                    }
                >
                    <button
                        type="button"
                        onClick={handleExportPdf}
                        disabled={isExporting}
                        className={
                            'flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 ' +
                            'transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                        }
                    >
                        <FileText className="h-4 w-4" />
                        {t('ghi.hrAnalytics.exportPdf', 'Export PDF')}
                    </button>
                    <button
                        type="button"
                        onClick={handleExportExcel}
                        disabled={isExporting}
                        className={
                            'flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 ' +
                            'transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                        }
                    >
                        <FileSpreadsheet className="h-4 w-4" />
                        {t('ghi.hrAnalytics.exportExcel', 'Export Excel')}
                    </button>
                </div>
            )}
        </div>
    )
}
