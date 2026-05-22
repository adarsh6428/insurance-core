/**
 * useVariantColumnConfig Hook
 * Business logic for DCDVC — variant column configuration.
 * Fetches variant dynamic columns, manages display, navigates to DCSP when done.
 */

import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import {
    fetchVariantDynamicColumns,
    fetchVariantDependencies,
} from '../services/docConfigService'
import type { IDocConfigItem } from '../types'

export function useVariantColumnConfig() {
    const { code } = useParams<{ code: string }>()
    const location = useLocation()
    const navigate = useNavigate()
    const { selectedConfig } = useAuthStore()

    const state = location.state as { docItem?: IDocConfigItem } | null
    const docItem = state?.docItem ?? null
    const configdocmappingcode = code ? atob(code) : ''
    const docName = docItem?.configdocname || configdocmappingcode

    // ─── Fetch variant dynamic columns
    const columnsQuery = useQuery({
        queryKey: ['docConfig', 'variantDynCols', configdocmappingcode],
        queryFn: () =>
            fetchVariantDynamicColumns({
                configdocmappingcode,
                templatetype: 'DATA',
                companycode: selectedConfig.companycode || undefined,
            }),
        enabled: !!configdocmappingcode,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Fetch variant dependencies (for column headers)
    const depsQuery = useQuery({
        queryKey: ['docConfig', 'variantDeps', configdocmappingcode],
        queryFn: () =>
            fetchVariantDependencies({
                configdocmappingcode,
                sectioncode: null,
                companycode: selectedConfig.companycode || null,
            }),
        enabled: !!configdocmappingcode,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Navigate to DCSP (detail page) for a specific variant
    const handleConfigure = useCallback(
        (variantRow: Record<string, unknown>) => {
            const configdocvariantid =
                (variantRow.configdocvariantid as string) || null
            navigate(`/config/doc-config/${code}`, {
                state: { docItem, configdocvariantid },
            })
        },
        [navigate, code, docItem]
    )

    const handleBack = useCallback(() => {
        navigate('/config/doc-config')
    }, [navigate])

    return {
        configdocmappingcode,
        docName,
        docItem,
        columnsQuery,
        depsQuery,
        handleConfigure,
        handleBack,
    }
}
