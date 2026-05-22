/**
 * HRExportButton Component (GTL)
 *
 * Export button with dropdown for Excel and PDF export.
 * Uses exportToExcel from shared exportUtils for Excel export.
 * Uses jsPDF + autoTable for PDF export.
 */
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import React, { useState, useRef, useEffect } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { exportToExcel } from '@/utils/exportUtils'
import type { ExportColumn } from '@/utils/exportUtils'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

// ============================================================================
// Types
// ============================================================================

interface IClaimExportRow {
    claimId: string
    deceasedName: string
    employeeId: string
    department: string
    claimType: string
    status: string
    claimAmount: number
    settledAmount: number
    submittedDate: string
}

interface IHRExportButtonProps {
    label?: string
    claimsData?: IClaimExportRow[]
}

// ============================================================================
// Export Columns
// ============================================================================

const EXPORT_COLUMNS: ExportColumn<IClaimExportRow>[] = [
    { key: 'claimId', header: 'Claim ID', width: 18 },
    { key: 'deceasedName', header: 'Member Name', width: 22 },
    { key: 'employeeId', header: 'Employee ID', width: 15 },
    { key: 'department', header: 'Department', width: 18 },
    { key: 'claimType', header: 'Claim Type', width: 14 },
    { key: 'status', header: 'Status', width: 14 },
    {
        key: 'claimAmount',
        header: 'Claim Amount',
        width: 16,
        format: (val) => {
            const num = Number(val)
            if (isNaN(num) || num === 0) return '0'
            return num >= 100000
                ? `${(num / 100000).toFixed(2)}L`
                : num.toLocaleString('en-IN')
        },
    },
    {
        key: 'settledAmount',
        header: 'Settled Amount',
        width: 16,
        format: (val) => {
            const num = Number(val)
            if (isNaN(num) || num === 0) return '0'
            return num >= 100000
                ? `${(num / 100000).toFixed(2)}L`
                : num.toLocaleString('en-IN')
        },
    },
    { key: 'submittedDate', header: 'Submitted Date', width: 16 },
]

// ============================================================================
// Component
// ============================================================================

export const HRExportButton: React.FC<IHRExportButtonProps> = ({
    label,
    claimsData,
}) => {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const [isExporting, setIsExporting] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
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
    }, [])

    const handleExcelExport = async () => {
        if (!claimsData || claimsData.length === 0) {
            toast.warning(
                t(
                    'gtl.hrPortal.noDataToExport',
                    'No claims data available to export.'
                )
            )
            setIsOpen(false)
            return
        }

        setIsExporting(true)
        try {
            await exportToExcel<IClaimExportRow>({
                filename: 'GTL_Claims_Report',
                sheetName: 'Death Claims',
                columns: EXPORT_COLUMNS,
                data: claimsData,
                includeTimestamp: true,
            })
            toast.success(
                t(
                    'gtl.hrPortal.exportExcelSuccess',
                    'Excel report downloaded successfully.'
                )
            )
        } catch (err) {
            logger.error('HRExportButton', 'Excel export failed', err)
            toast.error(
                t(
                    'gtl.hrPortal.exportFailed',
                    'Export failed. Please try again.'
                )
            )
        } finally {
            setIsExporting(false)
            setIsOpen(false)
        }
    }

    const handlePDFExport = async () => {
        if (!claimsData || claimsData.length === 0) {
            toast.warning(
                t(
                    'gtl.hrPortal.noDataToExport',
                    'No claims data available to export.'
                )
            )
            setIsOpen(false)
            return
        }

        setIsExporting(true)
        try {
            const { default: jsPDF } = await import('jspdf')
            const { default: autoTable } = await import('jspdf-autotable')

            const doc = new jsPDF({ orientation: 'landscape' })

            doc.setFontSize(16)
            doc.text('GTL Death Claims Report', 14, 20)
            doc.setFontSize(10)
            doc.text(
                `Generated: ${new Date().toLocaleDateString('en-IN')}`,
                14,
                28
            )
            doc.text(`Total Claims: ${claimsData.length}`, 14, 34)

            const headers = EXPORT_COLUMNS.map((c) => c.header)
            const body = claimsData.map((row) =>
                EXPORT_COLUMNS.map((col) => {
                    const val = row[col.key as keyof IClaimExportRow]
                    if (col.format) return col.format(val, row)
                    return String(val ?? '')
                })
            )

            autoTable(doc, {
                head: [headers],
                body,
                startY: 40,
                styles: { fontSize: 8 },
                headStyles: { fillColor: [51, 65, 85] },
            })

            doc.save(
                `GTL_Claims_Report_${new Date().toISOString().slice(0, 10)}.pdf`
            )
            toast.success(
                t(
                    'gtl.hrPortal.exportPDFSuccess',
                    'PDF report downloaded successfully.'
                )
            )
        } catch (err) {
            logger.error('HRExportButton', 'PDF export failed', err)
            toast.error(
                t(
                    'gtl.hrPortal.exportFailed',
                    'Export failed. Please try again.'
                )
            )
        } finally {
            setIsExporting(false)
            setIsOpen(false)
        }
    }

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                disabled={isExporting}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
            >
                {isExporting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                    <Download className="h-4 w-4" />
                )}
                {label || t('common.export', 'Export')}
            </button>

            {isOpen && (
                <div className="absolute right-0 top-full z-10 mt-1 w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                    <button
                        type="button"
                        onClick={handleExcelExport}
                        disabled={isExporting}
                        className="flex w-full items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                        <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                        {t('gtl.hrPortal.exportExcel', 'Export as Excel')}
                    </button>
                    <button
                        type="button"
                        onClick={handlePDFExport}
                        disabled={isExporting}
                        className="flex w-full items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                        <FileText className="h-4 w-4 text-rose-500" />
                        {t('gtl.hrPortal.exportPDF', 'Export as PDF')}
                    </button>
                </div>
            )}
        </div>
    )
}
