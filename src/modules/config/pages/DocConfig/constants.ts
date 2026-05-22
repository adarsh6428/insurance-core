/**
 * Constants for Document Configuration module
 * Status mappings, table config, dropdown options, and shared values.
 */

import type { IDraggableTableConfig } from '@/components/ui/DraggableTable'

// ============================================================================
// Table Config
// ============================================================================

export const DOC_CONFIG_TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableSearch: false,
    enableSort: true,
}

export const RATE_TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableSearch: false,
    enableSort: false,
}

// ============================================================================
// Dropdown Options
// ============================================================================

export const VARIATION_OPTIONS_FALLBACK: { value: string; label: string }[] = [
    { value: 'SINGLE', label: 'Single' },
    { value: 'MULTIPLE', label: 'Multiple' },
]

export const IO_OPTIONS_FALLBACK = [
    { value: 'INPUT', label: 'Input' },
    { value: 'CUSTOM', label: 'Custom' },
    { value: 'OUTPUT', label: 'Output' },
] as const

// ============================================================================
// Status Variant Mapping
// ============================================================================

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'default'

export const STATUS_VARIANT_MAP: Record<string, BadgeVariant> = {
    ACTV: 'success',
    ACTIVE: 'success',
    NEEW: 'info',
    NEW: 'info',
    INACTV: 'danger',
    INACTIVE: 'danger',
}

export function getStatusVariant(status: string | null): BadgeVariant {
    if (!status) return 'default'
    return STATUS_VARIANT_MAP[status.toUpperCase()] ?? 'default'
}

// ============================================================================
// Date Formatting
// ============================================================================

// export function formatDate(dateStr: string | null): string {
//     if (!dateStr) return '—'
//     try {
//         return new Date(dateStr).toLocaleDateString('en-IN', {
//             day: '2-digit',
//             month: 'short',
//             year: 'numeric',
//         })
//     } catch {
//         return dateStr
//     }
// }
export { formatDisplayDate as formatDate } from '@/constants/date'

// ============================================================================
// Options Builder
// ============================================================================

/**
 * Build {value, label} select options from a dynamic array using configurable keys.
 * @param items - array of objects (e.g. [{code: "10", display: null}])
 * @param codeKey - key to use as option value (default: 'code')
 * @param displayKey - key to use as option label, falls back to codeKey value (default: 'display')
 */
export function buildOptionsFromArray(
    items: Record<string, unknown>[] | null | undefined,
    codeKey = 'code',
    displayKey = 'display'
): { value: string; label: string }[] {
    if (!items || !Array.isArray(items)) return []
    return items.map((item) => {
        const val = item[codeKey] != null ? String(item[codeKey]) : ''
        const lbl = item[displayKey] != null ? String(item[displayKey]) : val
        return { value: val, label: lbl || val }
    })
}

// ============================================================================
// Detail Page Tabs
// ============================================================================

import type { SectionType } from './types'

export const DOC_CONFIG_DETAIL_TABS = [
    {
        id: 'sections' as const,
        label: 'Sections',
        sectionType: 'STANDARD' as SectionType,
    },
    {
        id: 'headers' as const,
        label: 'Headers',
        sectionType: 'HEADER' as SectionType,
    },
    {
        id: 'footers' as const,
        label: 'Footers',
        sectionType: 'FOOTER' as SectionType,
    },
    {
        id: 'properties' as const,
        label: 'Document Properties',
        sectionType: null,
    },
] as const

// ============================================================================
// Query Keys
// ============================================================================

export const DOC_CONFIG_QUERY_KEY = 'docConfigList'
