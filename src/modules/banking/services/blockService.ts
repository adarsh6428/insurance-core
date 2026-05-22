/**
 * Financial Account Block Service
 * Handles blocking and unblocking of amounts for all account types
 * (Cash Deposits, Bank Guarantees, Credit Lines, Receipts)
 */

import { API_ENDPOINTS } from '@/constants/api'
import type { FinancialAccountBlock } from '@/types/financialInstruments.types'
import apiClient from '@/utils/apiClient'

// ===========================
// Request/Response Types
// ===========================

export interface AccountBlockDefinition {
    lob?: string
    sublob?: string
    productid?: number
    policyid?: string
    reference?: Record<string, any> // Custom reference fields
    blockamount: number
    blockpercentage?: number
}

export interface BlockFinancialAccountRequest {
    accounttype: 'ACD' | 'CCD' | 'FCD' | 'CD' | 'BG' | 'CL' | 'RECEIPT'
    accountno: string
    financialaccountlimitno?: string | null
    receiptid?: string
    startdate: string // yyyy-MM-dd format
    enddate?: string
    currencycode?: string
    companycode?: string
    status?: 'BLKD'
    blocks: AccountBlockDefinition[]
    metadata?: Record<string, any>
}

export interface UnblockFinancialAccountRequest {
    financialaccountamountblockno: string
    companycode?: string
}

export interface BlockFilters {
    status?: 'BLKD' | 'RLSD' | 'UTIL'
    lob?: string
    startDate?: string
    endDate?: string
}

// ===========================
// Service Functions
// ===========================

/**
 * Block amount for a financial account
 * @param request Block request data
 * @returns Block response with created block ID
 */
export async function blockFinancialAccountAmount(
    request: BlockFinancialAccountRequest
): Promise<{ data: string }> {
    try {
        const response = await apiClient.post<{ data: string }>(
            API_ENDPOINTS.FINANCIAL_ACCOUNTS.BLOCK_AMOUNT,
            request
        )
        return response.data
    } catch (error) {
        console.error('Error blocking financial account amount:', error)
        throw error
    }
}

/**
 * Unblock/Release a financial account block
 * @param blockNo Financial account amount block number
 * @param companycode Company code
 * @returns Success boolean
 */
export async function unblockFinancialAccountAmount(
    blockNo: string,
    companycode?: string
): Promise<{ data: boolean }> {
    try {
        const request: UnblockFinancialAccountRequest = {
            financialaccountamountblockno: blockNo,
            companycode,
        }
        const response = await apiClient.post<{ data: boolean }>(
            API_ENDPOINTS.FINANCIAL_ACCOUNTS.UNBLOCK_AMOUNT,
            request
        )
        return response.data
    } catch (error) {
        console.error('Error unblocking financial account amount:', error)
        throw error
    }
}

/**
 * Get all blocks for a financial account
 * (Blocks are fetched as part of GetCreditLineInfo/GetReceiptInfo/etc with BLOCK inforequired)
 * This function filters and sorts blocks from the fetched data
 * @param blocks Array of blocks from account info
 * @param filters Optional filters
 * @returns Filtered and sorted blocks
 */
export function filterBlocks(
    blocks: FinancialAccountBlock[] = [],
    filters?: BlockFilters
): FinancialAccountBlock[] {
    let filtered = [...blocks]

    // Apply filters
    if (filters?.status) {
        filtered = filtered.filter((block) => block.status === filters.status)
    }

    if (filters?.lob) {
        filtered = filtered.filter((block) => block.lob === filters.lob)
    }

    if (filters?.startDate) {
        filtered = filtered.filter(
            (block) => new Date(block.startdate) >= new Date(filters.startDate!)
        )
    }

    if (filters?.endDate) {
        filtered = filtered.filter(
            (block) =>
                block.enddate &&
                new Date(block.enddate) <= new Date(filters.endDate!)
        )
    }

    // Sort by startdate descending (newest first)
    return filtered.sort(
        (a, b) =>
            new Date(b.startdate).getTime() - new Date(a.startdate).getTime()
    )
}

/**
 * Calculate total blocked amount (active blocks only)
 * @param blocks Array of blocks
 * @returns Total blocked amount
 */
export function calculateTotalBlockedAmount(
    blocks: FinancialAccountBlock[] = []
): number {
    return blocks
        .filter((block) => block.status === 'BLKD')
        .reduce((sum, block) => sum + (block.blockamount || 0), 0)
}

/**
 * Get block status label for display
 * @param status Block status code
 * @param t Translation function
 * @returns Translated label
 */
export function getBlockStatusLabel(status: string, t: any): string {
    const statusMap: Record<string, string> = {
        BLKD: t('finance.blocks.blockStatuses.BLKD', 'Blocked'),
        RLSD: t('finance.blocks.blockStatuses.RLSD', 'Released'),
        UTIL: t('finance.blocks.blockStatuses.UTIL', 'Utilized'),
    }
    return statusMap[status] || status
}

/**
 * Get block status color classes for styling
 * @param status Block status code
 * @returns Tailwind CSS color classes
 */
export function getBlockStatusColor(status: string): {
    bg: string
    text: string
    darkBg: string
    darkText: string
} {
    const colorMap: Record<
        string,
        { bg: string; text: string; darkBg: string; darkText: string }
    > = {
        BLKD: {
            bg: 'bg-rose-100',
            text: 'text-rose-700',
            darkBg: 'dark:bg-rose-900/30',
            darkText: 'dark:text-rose-400',
        },
        RLSD: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900/30',
            darkText: 'dark:text-emerald-400',
        },
        UTIL: {
            bg: 'bg-amber-100',
            text: 'text-amber-700',
            darkBg: 'dark:bg-amber-900/30',
            darkText: 'dark:text-amber-400',
        },
    }
    return (
        colorMap[status] || {
            bg: 'bg-slate-100',
            text: 'text-slate-700',
            darkBg: 'dark:bg-slate-800',
            darkText: 'dark:text-slate-300',
        }
    )
}

/**
 * Validate block request before submission
 * @param request Block request data
 * @returns Validation errors or null if valid
 */
export function validateBlockRequest(
    request: BlockFinancialAccountRequest
): Record<string, string> | null {
    const errors: Record<string, string> = {}

    if (!request.accounttype) {
        errors.accounttype = 'Account type is required'
    }

    if (!request.accountno) {
        errors.accountno = 'Account number is required'
    }

    if (!request.startdate) {
        errors.startdate = 'Start date is required'
    }

    if (!request.blocks || request.blocks.length === 0) {
        errors.blocks = 'At least one block definition is required'
    }

    request.blocks?.forEach((block, index) => {
        if (!block.blockamount || block.blockamount <= 0) {
            errors[`blocks.${index}.blockamount`] =
                'Block amount must be greater than 0'
        }
    })

    if (request.enddate && request.startdate) {
        if (new Date(request.enddate) < new Date(request.startdate)) {
            errors.enddate = 'End date must be after start date'
        }
    }

    return Object.keys(errors).length > 0 ? errors : null
}

/**
 * Check if a block can be released
 * @param block Financial account block
 * @returns true if block can be released
 */
export function canReleaseBlock(block: FinancialAccountBlock): boolean {
    return block.status === 'BLKD'
}

/**
 * Get unique LOBs from blocks
 * @param blocks Array of blocks
 * @returns Array of unique LOB values
 */
export function getUniqueLOBs(blocks: FinancialAccountBlock[] = []): string[] {
    const lobs = blocks.map((block) => block.lob).filter(Boolean) as string[]
    return [...new Set(lobs)].sort()
}

// ===========================
// Statistics & Analytics
// ===========================

export interface BlockStats {
    totalBlocked: number
    activeCount: number
    releasedCount: number
    releasedAmount: number
    utilizedCount: number
    utilizedAmount: number
}

/**
 * Calculate comprehensive block statistics
 * @param blocks Array of blocks
 * @returns Block statistics object
 */
export function getBlockStats(
    blocks: FinancialAccountBlock[] = []
): BlockStats {
    const activeBlocks = blocks.filter((b) => b.status === 'BLKD')
    const releasedBlocks = blocks.filter((b) => b.status === 'RLSD')
    const utilizedBlocks = blocks.filter((b) => b.status === 'UTIL')

    return {
        totalBlocked: activeBlocks.reduce(
            (sum, b) => sum + (b.blockamount || 0),
            0
        ),
        activeCount: activeBlocks.length,
        releasedCount: releasedBlocks.length,
        releasedAmount: releasedBlocks.reduce(
            (sum, b) => sum + (b.blockamount || 0),
            0
        ),
        utilizedCount: utilizedBlocks.length,
        utilizedAmount: utilizedBlocks.reduce(
            (sum, b) => sum + (b.blockamount || 0),
            0
        ),
    }
}

/**
 * Get blocks expiring within specified days
 * @param blocks Array of blocks
 * @param days Number of days to look ahead
 * @returns Array of blocks expiring soon
 */
export function getBlocksExpiringSoon(
    blocks: FinancialAccountBlock[] = [],
    days: number = 7
): FinancialAccountBlock[] {
    const now = new Date().getTime()
    const threshold = now + days * 24 * 60 * 60 * 1000

    return blocks.filter((block) => {
        if (block.status !== 'BLKD' || !block.enddate) return false
        const endTime = new Date(block.enddate).getTime()
        return endTime >= now && endTime <= threshold
    })
}

// ===========================
// Export Functions
// ===========================

/**
 * Format date for export
 */
function formatDateForExport(dateStr?: string): string {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return ''
    return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

/**
 * Format currency for export
 */
function formatCurrencyForExport(amount?: number): string {
    if (amount === undefined || amount === null) return ''
    return amount.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
    })
}

/**
 * Export blocks to Excel format
 * @param blocks Array of blocks to export
 * @param t Translation function
 */
export async function exportBlocksToExcel(
    blocks: FinancialAccountBlock[],
    t: (key: string, defaultValue?: string) => string
): Promise<void> {
    const headers = [
        t('finance.blocks.blockId', 'Block ID'),
        t('finance.blocks.blockDate', 'Start Date'),
        t('finance.blocks.endDate', 'End Date'),
        t('common.amount', 'Amount'),
        t('finance.blocks.percentage', 'Percentage'),
        t('common.status', 'Status'),
        t('finance.limits.lob', 'LOB'),
        t('finance.limits.sublob', 'Sub-LOB'),
        t('finance.blocks.productId', 'Product ID'),
        t('finance.blocks.policyId', 'Policy ID'),
        t('finance.blocks.reason', 'Reason'),
    ]

    // Build rows
    const rows = blocks.map((block) => [
        block.financialaccountamountblockno || '',
        formatDateForExport(block.startdate),
        formatDateForExport(block.enddate),
        formatCurrencyForExport(block.blockamount),
        block.blockpercentage ? `${block.blockpercentage}%` : '',
        getBlockStatusLabel(block.status, t),
        block.lob || '',
        block.sublob || '',
        block.productid?.toString() || '',
        block.policyid || '',
        block.reason || block.remarks || '',
    ])

    // Build Excel XML
    const escapeXml = (str: string) =>
        str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;')

    const headerCells = headers
        .map(
            (h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`
        )
        .join('')
    const headerRow = `<Row ss:StyleID="header">${headerCells}</Row>`

    const dataRows = rows
        .map((row) => {
            const cells = row
                .map(
                    (val) =>
                        `<Cell><Data ss:Type="String">${escapeXml(val)}</Data></Cell>`
                )
                .join('')
            return `<Row>${cells}</Row>`
        })
        .join('\n      ')

    const columnDefs = headers.map(() => `<Column ss:Width="100"/>`).join('')

    const excelXml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Font ss:FontName="Calibri" ss:Size="11"/>
    </Style>
    <Style ss:ID="header">
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1"/>
      <Interior ss:Color="#4472C4" ss:Pattern="Solid"/>
      <Font ss:Color="#FFFFFF"/>
      <Alignment ss:Horizontal="Center"/>
    </Style>
  </Styles>
  <Worksheet ss:Name="Blocked Amounts">
    <Table>
      ${columnDefs}
      ${headerRow}
      ${dataRows}
    </Table>
  </Worksheet>
</Workbook>`

    // Download file
    const timestamp = new Date().toISOString().slice(0, 10)
    const filename = `blocked_amounts_${timestamp}.xls`
    const blob = new Blob([excelXml], { type: 'application/vnd.ms-excel' })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()

    setTimeout(() => {
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }, 100)
}

/**
 * Export blocks to CSV format
 * @param blocks Array of blocks to export
 * @param t Translation function
 */
export async function exportBlocksToCsv(
    blocks: FinancialAccountBlock[],
    t: (key: string, defaultValue?: string) => string
): Promise<void> {
    const headers = [
        t('finance.blocks.blockId', 'Block ID'),
        t('finance.blocks.blockDate', 'Start Date'),
        t('finance.blocks.endDate', 'End Date'),
        t('common.amount', 'Amount'),
        t('finance.blocks.percentage', 'Percentage'),
        t('common.status', 'Status'),
        t('finance.limits.lob', 'LOB'),
        t('finance.limits.sublob', 'Sub-LOB'),
        t('finance.blocks.productId', 'Product ID'),
        t('finance.blocks.policyId', 'Policy ID'),
        t('finance.blocks.reason', 'Reason'),
    ]

    // Escape CSV value
    const escapeCsv = (val: string) => {
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
            return `"${val.replace(/"/g, '""')}"`
        }
        return val
    }

    // Build rows
    const rows = blocks.map((block) => [
        block.financialaccountamountblockno || '',
        formatDateForExport(block.startdate),
        formatDateForExport(block.enddate),
        block.blockamount?.toString() || '',
        block.blockpercentage?.toString() || '',
        getBlockStatusLabel(block.status, t),
        block.lob || '',
        block.sublob || '',
        block.productid?.toString() || '',
        block.policyid || '',
        block.reason || block.remarks || '',
    ])

    // Build CSV content
    const csvContent = [
        headers.map(escapeCsv).join(','),
        ...rows.map((row) => row.map(escapeCsv).join(',')),
    ].join('\r\n')

    // Download file
    const timestamp = new Date().toISOString().slice(0, 10)
    const filename = `blocked_amounts_${timestamp}.csv`
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()

    setTimeout(() => {
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }, 100)
}
