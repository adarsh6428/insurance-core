/**
 * ResponseSummary
 * Displays a structured summary of the ValidateAndCalculate API response.
 */

import { useMemo } from 'react'
import { clsx } from 'clsx'
import { CheckCircle2, XCircle, AlertTriangle, Info } from 'lucide-react'
import { Badge } from '@/components/ui'
import {
    DraggableTable,
    type IDraggableColumn,
    type IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import type { ValidateAndCalculateResponse } from '../services/testingService'

// ============================================================================
// Types
// ============================================================================

interface ResponseSummaryProps {
    response: ValidateAndCalculateResponse | null
}

// ============================================================================
// Component
// ============================================================================

export function ResponseSummary({ response }: ResponseSummaryProps) {
    const { t } = useTranslation()

    if (!response) {
        return (
            <div className="flex items-center justify-center h-full min-h-50 text-slate-400 dark:text-slate-500 text-sm">
                {t(
                    'config.testing.runToSeeResults',
                    'Run Validate & Calculate to see results'
                )}
            </div>
        )
    }

    const isSuccess = response.statusCode === 200
    const messages = response.message || []
    const errors = messages.filter((m) => m.type === 'ERROR')
    const warnings = messages.filter((m) => m.type === 'WARNING')
    const infos = messages.filter(
        (m) => m.type !== 'ERROR' && m.type !== 'WARNING'
    )

    // Extract premium/result data from response
    const responseData = response.response as Record<string, unknown> | null

    return (
        <div className="space-y-4">
            {/* Status Badge */}
            <div className="flex items-center gap-3">
                {isSuccess ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                    <XCircle className="w-5 h-5 text-red-500" />
                )}
                <Badge variant={isSuccess ? 'success' : 'danger'} size="md">
                    {t('config.testing.status', 'Status: {{code}}', {
                        code: response.statusCode,
                    })}
                </Badge>
            </div>

            {/* Messages */}
            {errors.length > 0 ? (
                <MessageList
                    title={t('config.testing.errors', 'Errors')}
                    messages={errors}
                    icon={<XCircle className="w-4 h-4 text-red-500" />}
                    variant="danger"
                />
            ) : null}

            {warnings.length > 0 ? (
                <MessageList
                    title={t('config.testing.warnings', 'Warnings')}
                    messages={warnings}
                    icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
                    variant="warning"
                />
            ) : null}

            {infos.length > 0 ? (
                <MessageList
                    title={t('config.testing.info', 'Info')}
                    messages={infos}
                    icon={<Info className="w-4 h-4 text-blue-500" />}
                    variant="info"
                />
            ) : null}

            {/* Response Data Summary */}
            {responseData && isSuccess ? (
                <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        {t('config.testing.responseData', 'Response Data')}
                    </h4>
                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                        <div className="max-h-100 overflow-auto">
                            <ResponseDataTable data={responseData} />
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

function MessageList({
    title,
    messages,
    icon,
    variant,
}: {
    title: string
    messages: Array<{ key: string; value: string; type?: string | null }>
    icon: React.ReactNode
    variant: 'danger' | 'warning' | 'info'
}) {
    const bgMap = {
        danger: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800',
        warning:
            'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800',
        info: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800',
    }

    return (
        <div
            className={clsx('border rounded-lg p-3 space-y-2', bgMap[variant])}
        >
            <div className="flex items-center gap-2">
                {icon}
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {title} ({messages.length})
                </span>
            </div>
            <ul className="space-y-1 pl-6">
                {messages.map((msg, idx) => (
                    <li
                        key={idx}
                        className="text-xs text-slate-700 dark:text-slate-300"
                    >
                        <span className="font-medium">{msg.key}:</span>{' '}
                        {msg.value}
                    </li>
                ))}
            </ul>
        </div>
    )
}

interface ResponseDataEntry {
    key: string
    value: string
}

function formatValue(value: unknown): string {
    if (value === null || value === undefined) return '—'
    if (Array.isArray(value)) return `Array(${value.length})`
    if (typeof value === 'object') return JSON.stringify(value)
    return String(value)
}

const RESPONSE_TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableSearch: false,
    enableSort: false,
}

const RESPONSE_COLUMNS: IDraggableColumn<ResponseDataEntry>[] = [
    {
        key: 'key',
        header: 'Key',
        render: (item) => (
            <span className="font-mono font-medium text-slate-600 dark:text-slate-300">
                {item.key}
            </span>
        ),
    },
    {
        key: 'value',
        header: 'Value',
        render: (item) => (
            <span className="text-slate-500 dark:text-slate-400 break-all">
                {item.value}
            </span>
        ),
    },
]

function ResponseDataTable({ data }: { data: Record<string, unknown> }) {
    const tableData = useMemo(
        () =>
            Object.entries(data)
                .filter(
                    ([, value]) =>
                        typeof value !== 'object' ||
                        value === null ||
                        Array.isArray(value)
                )
                .map(([key, value]) => ({
                    key,
                    value: formatValue(value),
                })),
        [data]
    )

    return (
        <DraggableTable<ResponseDataEntry>
            columns={RESPONSE_COLUMNS}
            data={tableData}
            keyExtractor={(item) => item.key}
            config={RESPONSE_TABLE_CONFIG}
            showTableHeader={false}
            className="text-xs"
        />
    )
}
