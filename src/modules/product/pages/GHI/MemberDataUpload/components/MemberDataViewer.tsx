/**
 * MemberDataViewer — Read-only viewer for saved member data.
 *
 * Loads MEMBERDATA from the API via useGHIQuotationAttribute,
 * displays summary cards + data table (first 100 rows),
 * and offers Remove / Re-upload actions.
 */
import React, { useMemo, useState, useCallback } from 'react'
import { Users, Trash2, Upload, AlertCircle, Download } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    useGHIQuotationAttribute,
    ghiQueryKeys,
} from '../../hooks/queries/useGHIQueries'
import { getMemberDataKeywords, saveQuotationAttribute } from '../../services'

import { GHI_ATTRIBUTE_TYPES } from '../../constants/ghi'
import { SectionLoader } from '@/components/ui/loading'
import { toast } from '@/utils/toast'
import { exportToExcel } from '@/utils/exportUtils'
import { DataQualityPanel } from '../../DataQuality/components/DataQualityPanel'
import type { IDQKeywordInfo } from '../../services/ghiDataQualityService'
import type { IMemberDataKeyword } from '../../types/ghiMemberUpload.types'

interface MemberDataViewerProps {
    groupId: string
    onRemove: () => void
    onReUpload: () => void
    isRemoving: boolean
    readOnly?: boolean
}

const PREVIEW_ROW_LIMIT = 100

export const MemberDataViewer: React.FC<MemberDataViewerProps> = ({
    groupId,
    onRemove,
    onReUpload,
    isRemoving,
    readOnly,
}) => {
    const { t } = useTranslation()
    const { config } = useProductConfig()
    const queryClient = useQueryClient()
    const [showConfirmRemove, setShowConfirmRemove] = useState(false)
    const [isExporting, setIsExporting] = useState(false)

    // Load MEMBERDATA attribute from API
    const { data: attributeData, isLoading } = useGHIQuotationAttribute(
        groupId,
        [GHI_ATTRIBUTE_TYPES.MEMBER_DATA]
    )

    // Get keywords for column metadata
    const keywords: IMemberDataKeyword[] = useMemo(() => {
        if (!config) return []
        return getMemberDataKeywords(config)
    }, [config])

    // Extract member records from attribute data
    const members = useMemo(() => {
        if (!attributeData || !Array.isArray(attributeData)) return []
        const memberAttr = attributeData.find(
            (attr: { attributetype: string; data: Record<string, unknown> }) =>
                attr.attributetype === GHI_ATTRIBUTE_TYPES.MEMBER_DATA
        )
        const memberData = memberAttr?.data?.MEMBERDATA
        return Array.isArray(memberData) ? memberData : []
    }, [attributeData])

    // Get columns that have data — keyword columns first (by sequence), then _EXTRA_ columns
    const displayColumns = useMemo(() => {
        const keysWithData = new Set<string>()
        for (const row of members.slice(0, PREVIEW_ROW_LIMIT)) {
            for (const [key, val] of Object.entries(row)) {
                if (val !== '' && val !== undefined && val !== null) {
                    keysWithData.add(key)
                }
            }
        }
        const kwMap = new Map(keywords.map((k) => [k.keyword, k]))
        return [...keysWithData].sort((a, b) => {
            const aExtra = a.startsWith('_EXTRA_')
            const bExtra = b.startsWith('_EXTRA_')
            if (aExtra && !bExtra) return 1
            if (!aExtra && bExtra) return -1
            if (aExtra && bExtra) return a.localeCompare(b)
            const seqA = kwMap.get(a)?.sequence ?? 999
            const seqB = kwMap.get(b)?.sequence ?? 999
            return seqA - seqB || a.localeCompare(b)
        })
    }, [members, keywords])

    // Summary stats
    const summary = useMemo(() => {
        const relationshipBreakdown: Record<string, number> = {}
        for (const row of members) {
            const rel = String(row['MEMBERDATARELATIONSHIP'] || 'Unknown')
            relationshipBreakdown[rel] = (relationshipBreakdown[rel] || 0) + 1
        }
        return { total: members.length, relationshipBreakdown }
    }, [members])

    const kwCaptionMap = useMemo(
        () => new Map(keywords.map((k) => [k.keyword, k.caption])),
        [keywords]
    )

    // Convert member keywords to DQ keyword info for DataQualityPanel
    const dqKeywords: IDQKeywordInfo[] = useMemo(
        () =>
            keywords.map((k) => ({
                keyword: k.keyword,
                caption: k.caption,
                type: k.type,
                isMandatory: k.isMandatory,
                options: k.options.map((o) => ({
                    value: o.value,
                    display: o.display,
                })),
            })),
        [keywords]
    )

    const handleDownload = useCallback(async () => {
        if (members.length === 0) return
        setIsExporting(true)
        try {
            const columns = displayColumns.map((col) => {
                const isExtra = col.startsWith('_EXTRA_')
                const header = isExtra
                    ? `${col.replace('_EXTRA_', '')} (extra)`
                    : kwCaptionMap.get(col) || col
                return {
                    key: col,
                    header,
                    width: Math.max(header.length + 2, 15),
                }
            })

            await exportToExcel({
                filename: `MemberData_${groupId}_${Date.now()}`,
                columns,
                data: members as Record<string, unknown>[],
                sheetName: 'Member Data',
            })
        } catch {
            toast.error('Failed to export member data')
        } finally {
            setIsExporting(false)
        }
    }, [members, displayColumns, kwCaptionMap, groupId])

    const handleConfirmRemove = useCallback(async () => {
        try {
            // Save empty MEMBERDATA to clear it
            await saveQuotationAttribute(
                groupId,
                [
                    {
                        attributetype: GHI_ATTRIBUTE_TYPES.MEMBER_DATA,
                        data: { MEMBERDATA: [] },
                    },
                ],
                true
            )
            // Invalidate React Query cache
            queryClient.invalidateQueries({
                queryKey: ghiQueryKeys.quotationAttribute(groupId, [
                    GHI_ATTRIBUTE_TYPES.MEMBER_DATA,
                ]),
            })
            setShowConfirmRemove(false)
            onRemove()
        } catch {
            toast.error('Failed to remove member data')
        }
    }, [groupId, queryClient, onRemove])

    if (isLoading) {
        return <SectionLoader size="md" />
    }

    // Empty state
    if (members.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center">
                <Users className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    {t(
                        'ghi.memberUpload.noMemberData',
                        'No member data uploaded yet'
                    )}
                </p>
                <button
                    type="button"
                    onClick={onReUpload}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white transition-colors"
                >
                    <Upload className="w-4 h-4" />
                    {t(
                        'ghi.memberUpload.uploadMemberData',
                        'Upload Member Data'
                    )}
                </button>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                        <Users className="w-4 h-4" />
                        <span className="text-xs font-medium uppercase">
                            {t(
                                'ghi.memberUpload.totalMembers',
                                'Total Members'
                            )}
                        </span>
                    </div>
                    <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                        {summary.total}
                    </p>
                </div>

                {Object.entries(summary.relationshipBreakdown).map(
                    ([rel, count]) => (
                        <div
                            key={rel}
                            className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3"
                        >
                            <p
                                className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase truncate"
                                title={rel}
                            >
                                {rel}
                            </p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                                {count}
                            </p>
                        </div>
                    )
                )}
            </div>

            {/* Data Quality (condensed) */}
            {dqKeywords.length > 0 && (
                <DataQualityPanel
                    title={t('ghi.dataQuality.memberDQ', 'Data Quality')}
                    data={members as Record<string, string | number>[]}
                    keywords={dqKeywords}
                    compact
                />
            )}

            {/* Data table */}
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {t('ghi.memberUpload.memberData', 'Member Data')}
                    </h4>
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-500">
                            {members.length > PREVIEW_ROW_LIMIT
                                ? t(
                                      'ghi.memberUpload.showingRows',
                                      'Showing first {{limit}} of {{total}} rows',
                                      {
                                          limit: String(PREVIEW_ROW_LIMIT),
                                          total: String(members.length),
                                      }
                                  )
                                : t(
                                      'ghi.memberUpload.showingAllRows',
                                      '{{total}} rows',
                                      {
                                          total: String(members.length),
                                      }
                                  )}
                        </span>
                        <button
                            type="button"
                            onClick={handleDownload}
                            disabled={isExporting}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                            title={t(
                                'ghi.memberUpload.downloadExcel',
                                'Download as Excel'
                            )}
                        >
                            <Download className="w-3.5 h-3.5" />
                            {isExporting
                                ? t('common.exporting', 'Exporting...')
                                : t('common.download', 'Download')}
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-gray-100 dark:bg-gray-750">
                            <tr>
                                <th className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                                    #
                                </th>
                                {displayColumns.map((col) => {
                                    const isExtra = col.startsWith('_EXTRA_')
                                    const label = isExtra
                                        ? `${col.replace('_EXTRA_', '')} (extra)`
                                        : kwCaptionMap.get(col) || col
                                    return (
                                        <th
                                            key={col}
                                            className={`text-left px-3 py-2 text-xs font-semibold uppercase whitespace-nowrap ${isExtra ? 'text-gray-400 italic' : 'text-gray-500'}`}
                                            title={col}
                                        >
                                            {label}
                                        </th>
                                    )
                                })}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {members
                                .slice(0, PREVIEW_ROW_LIMIT)
                                .map(
                                    (
                                        row: Record<string, unknown>,
                                        idx: number
                                    ) => (
                                        <tr
                                            key={idx}
                                            className="hover:bg-gray-50 dark:hover:bg-gray-800"
                                        >
                                            <td className="px-3 py-1.5 text-gray-400 whitespace-nowrap">
                                                {idx + 1}
                                            </td>
                                            {displayColumns.map((col) => (
                                                <td
                                                    key={col}
                                                    className="px-3 py-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap max-w-[200px] truncate"
                                                >
                                                    {row[col] !== undefined &&
                                                    row[col] !== null
                                                        ? String(row[col])
                                                        : ''}
                                                </td>
                                            ))}
                                        </tr>
                                    )
                                )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Confirmation dialog */}
            {showConfirmRemove && (
                <div className="border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                            <p className="text-sm font-medium text-red-800 dark:text-red-200">
                                {t(
                                    'ghi.memberUpload.confirmRemoveTitle',
                                    'Remove all uploaded member data?'
                                )}
                            </p>
                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                {t(
                                    'ghi.memberUpload.confirmRemoveDesc',
                                    'This will re-enable manual editing of member counts and demography.'
                                )}
                            </p>
                            <div className="flex items-center gap-2 mt-3">
                                <button
                                    type="button"
                                    onClick={handleConfirmRemove}
                                    disabled={isRemoving}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-50"
                                >
                                    {isRemoving
                                        ? 'Removing...'
                                        : t(
                                              'ghi.memberUpload.confirmRemove',
                                              'Yes, Remove'
                                          )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmRemove(false)}
                                    className="px-3 py-1.5 text-xs font-medium rounded-md text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                >
                                    {t('common.cancel', 'Cancel')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Footer actions */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-slate-700">
                {!readOnly && (
                    <button
                        type="button"
                        onClick={() => setShowConfirmRemove(true)}
                        disabled={isRemoving || showConfirmRemove}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900 transition-colors disabled:opacity-50"
                    >
                        <Trash2 className="w-4 h-4" />
                        {t(
                            'ghi.memberUpload.removeMemberData',
                            'Remove Member Data'
                        )}
                    </button>
                )}

                <button
                    type="button"
                    onClick={onReUpload}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors ml-auto"
                >
                    <Upload className="w-4 h-4" />
                    {t('ghi.memberUpload.reUpload', 'Re-upload')}
                </button>
            </div>
        </div>
    )
}
