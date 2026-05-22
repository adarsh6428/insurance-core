/**
 * useMemberMappingPersist Hook
 *
 * Persists/loads column+value mappings from quotation group metadata.
 * Uses the existing saveQuotationGroup and getQuotationGroup APIs.
 */
import { useCallback, useState } from 'react'
import {
    saveQuotationGroup,
    getQuotationGroup,
} from '../../services/ghiQuotationService'
import { logger } from '@/utils/logger'
import type { IGHIQuotationGroup } from '../../types/ghi.types'
import type {
    IMemberMappingConfig,
    IColumnMapping,
    IValueMapping,
} from '../../types/ghiMemberUpload.types'

/**
 * Extract group from the polymorphic API response.
 * Response can be: { quotationgrouplist: IGHIQuotationGroup[] } | IGHIQuotationGroup | IGHIQuotationGroup[]
 */
function extractGroup(response: unknown): IGHIQuotationGroup | null {
    if (!response) return null
    const resp = response as Record<string, unknown>
    if (Array.isArray(resp)) {
        return (resp as IGHIQuotationGroup[])[0] ?? null
    }
    if (
        'quotationgrouplist' in resp &&
        Array.isArray(resp.quotationgrouplist)
    ) {
        return (resp.quotationgrouplist as IGHIQuotationGroup[])[0] ?? null
    }
    if ('quotationgroupid' in resp) {
        return resp as unknown as IGHIQuotationGroup
    }
    return null
}

export function useMemberMappingPersist() {
    const [savedMapping, setSavedMapping] =
        useState<IMemberMappingConfig | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    /** Load mapping from quotation group metadata */
    const loadMapping = useCallback(
        async (groupId: string): Promise<IMemberMappingConfig | null> => {
            try {
                setIsLoading(true)
                const response = await getQuotationGroup({
                    quotationgroupid: groupId,
                })
                const group = extractGroup(response.data?.response)

                if (!group?.metadata) {
                    setSavedMapping(null)
                    return null
                }

                const metadata: Record<string, unknown> =
                    typeof group.metadata === 'string'
                        ? JSON.parse(group.metadata as string)
                        : (group.metadata as Record<string, unknown>)

                const config = metadata?.memberMappingConfig as
                    | IMemberMappingConfig
                    | undefined
                if (config && config.version) {
                    setSavedMapping(config)
                    return config
                }

                setSavedMapping(null)
                return null
            } catch (err) {
                logger.warn(
                    'MemberMapping',
                    'Failed to load member mapping config',
                    err
                )
                setSavedMapping(null)
                return null
            } finally {
                setIsLoading(false)
            }
        },
        []
    )

    /** Save mapping to quotation group metadata */
    const saveMapping = useCallback(
        async (
            groupId: string,
            columnMappings: IColumnMapping[],
            valueMappings: IValueMapping[]
        ): Promise<void> => {
            try {
                // Build mapping config
                const config: IMemberMappingConfig = {
                    version: 1,
                    columnMappings: columnMappings
                        .filter((cm) => cm.targetKeyword)
                        .map((cm) => ({
                            sourceColumn: cm.sourceColumn,
                            targetKeyword: cm.targetKeyword,
                        })),
                    valueMappings: valueMappings.map((vm) => ({
                        keyword: vm.keyword,
                        mappings: vm.mappings,
                    })),
                    savedAt: new Date().toISOString(),
                }

                // Load existing metadata to merge
                const response = await getQuotationGroup({
                    quotationgroupid: groupId,
                })
                const group = extractGroup(response.data?.response)

                let existingMetadata: Record<string, unknown> = {}
                if (group?.metadata) {
                    existingMetadata =
                        typeof group.metadata === 'string'
                            ? JSON.parse(group.metadata as string)
                            : (group.metadata as Record<string, unknown>)
                }

                // Merge memberMappingConfig into existing metadata
                const mergedMetadata = JSON.stringify({
                    ...existingMetadata,
                    memberMappingConfig: config,
                })

                await saveQuotationGroup(
                    groupId,
                    group?.customerid,
                    mergedMetadata
                )
                setSavedMapping(config)
            } catch (err) {
                logger.error(
                    'MemberMapping',
                    'Failed to save member mapping config',
                    err
                )
                throw err
            }
        },
        []
    )

    return {
        savedMapping,
        isLoading,
        loadMapping,
        saveMapping,
    }
}
