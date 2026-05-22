/**
 * useMemberMappingPersist Hook
 *
 * Persists/loads column+value mappings from quotation group metadata.
 * Uses the existing GTL saveQuotationGroup and getQuotationGroup APIs.
 * Per-company mapping storage via group metadata.
 */
import { useCallback, useState } from 'react'

import { logger } from '@/utils/logger'

import {
    saveQuotationGroup,
    getQuotationGroup,
} from '../../services/gtlQuotationService'

import type {
    IMemberMappingConfig,
    IColumnMapping,
    IValueMapping,
} from '@/shared/types/ghiMemberUpload.types'

export function useMemberMappingPersist() {
    const [savedMapping, setSavedMapping] =
        useState<IMemberMappingConfig | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    /** Load mapping from quotation group metadata */
    const loadMapping = useCallback(
        async (groupId: string): Promise<IMemberMappingConfig | null> => {
            try {
                setIsLoading(true)
                const group = await getQuotationGroup(groupId)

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
                    'GTLMemberMapping',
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
                const group = await getQuotationGroup(groupId)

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

                await saveQuotationGroup({
                    quotationgroupid: groupId,
                    customerid: group?.customerid,
                    metadata: mergedMetadata,
                })
                setSavedMapping(config)
            } catch (err) {
                logger.error(
                    'GTLMemberMapping',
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
