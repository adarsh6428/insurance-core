import React, { useMemo } from 'react'
import {
    RefreshCw,
    ScrollText,
    CheckCircle2,
    XCircle,
    Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import type { IDeploymentEntry } from '@modules/config/types/ADMIN/dbExport.types'
import { formatDateTime as formatDate } from '@/utils/formatters'

// const formatDate = (iso: string | null) => {
//     if (!iso) return '—'
//     const d = new Date(iso)
//     if (isNaN(d.getTime())) return iso
//     return d.toLocaleString('en-US', {
//         day: '2-digit',
//         month: 'short',
//         year: 'numeric',
//         hour: '2-digit',
//         minute: '2-digit',
//     })
// }

interface IDeploymentLogTabProps {
    deploymentLogs: IDeploymentEntry[]
    isLoading: boolean
    onRefresh: () => void
}

const StatusCell = ({ status }: { status: string }) => {
    const lower = status?.toLowerCase()
    if (lower === 'success')
        return (
            <Badge variant="success" icon={<CheckCircle2 />}>
                {status}
            </Badge>
        )
    if (lower === 'failed' || lower === 'failure')
        return (
            <Badge variant="danger" icon={<XCircle />}>
                {status}
            </Badge>
        )
    return (
        <Badge variant="warning" icon={<Clock />}>
            {status}
        </Badge>
    )
}

const DeploymentLogTab: React.FC<IDeploymentLogTabProps> = ({
    deploymentLogs,
    isLoading,
    onRefresh,
}) => {
    const columns: IDraggableColumn<IDeploymentEntry>[] = useMemo(
        () => [
            {
                key: 'deploymenttype',
                header: 'Deployment Type',
                render: (entry) => (
                    <Badge variant="default">{entry.deploymenttype}</Badge>
                ),
            },
            {
                key: 'deploymentstatus',
                header: 'Deployment Status',
                render: (entry) => (
                    <StatusCell status={entry.deploymentstatus} />
                ),
            },
            {
                key: 'addeddate',
                header: 'Added Date',
                render: (entry) => (
                    <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
                        {formatDate(entry.addeddate)}
                    </span>
                ),
            },
            {
                key: 'addedby',
                header: 'Added By',
                render: (entry) => (
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                        {entry.addedby}
                    </span>
                ),
            },
            {
                key: 'regcode',
                header: 'Reg Code',
                render: (entry) => (
                    <Badge variant="info">{entry.regcode}</Badge>
                ),
            },
        ],
        []
    )

    return (
        <div className="pt-3 space-y-2">
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                            <ScrollText className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        </div>
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            Deployment History
                        </span>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onRefresh}
                        loading={isLoading}
                    >
                        <RefreshCw className="w-3 h-3 mr-1.5" />
                        Refresh
                    </Button>
                </div>

                {/* DraggableTable */}
                <div className="p-4">
                    <DraggableTable
                        columns={columns}
                        data={deploymentLogs}
                        keyExtractor={(entry) => String(entry.id)}
                        config={{ enableDragDrop: false }}
                        emptyMessage="No deployment logs found. Click Refresh to load."
                        loading={isLoading}
                    />
                </div>
            </div>
        </div>
    )
}

export { DeploymentLogTab }
