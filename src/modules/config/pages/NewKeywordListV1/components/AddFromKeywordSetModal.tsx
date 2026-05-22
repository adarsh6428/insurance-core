/**
 * AddFromKeywordSetModal — Modal with a multiselect dropdown to pick keyword sets
 * and save them via UpsertKeywordSet.
 */

import { useState, useEffect, useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/form-inputs/Select'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { getMasterKeywordValuesByNames } from '../../../services/keywordService'
import { keywordQueryKeys } from '../../../hooks/useKeywords'
import { upsertKeywordSet } from '../../KeywordSet/services/keywordSetService'
import type { IKeywordSetUpsertItem } from '../../KeywordSet/types'
import type { IProductKeywordFilter } from '../../../types/inputKeywords/NewKeywordListV1Types'

interface AddFromKeywordSetModalProps {
    isOpen: boolean
    onClose: () => void
    apiFilter: IProductKeywordFilter
}

export function AddFromKeywordSetModal({
    isOpen,
    onClose,
    apiFilter,
}: AddFromKeywordSetModalProps) {
    const { t } = useTranslation()
    const { selectedConfig } = useAuthStore()
    const { showToast } = useUIStore()
    const queryClient = useQueryClient()
    const [selectedSets, setSelectedSets] = useState<string[]>([])

    useEffect(() => {
        if (isOpen) setSelectedSets([])
    }, [isOpen])

    // ─── Fetch keyword set options via GetMasterKeywordValues
    const { data: keywordSets = [], isLoading: isLoadingSets } = useQuery({
        queryKey: ['keywordSetOptions', selectedConfig.companycode],
        queryFn: () =>
            getMasterKeywordValuesByNames(
                ['KEYWORDSETNAMES'],
                selectedConfig.companycode || null,
                {
                    groupprioritykeys: ['RegCode', 'COMPANYCODE'],
                }
            ),
        enabled: isOpen,
        staleTime: 5 * 60 * 1000,
    })

    const options = keywordSets.map((ks) => ({
        value: String(ks.id ?? ks.keywordvalue),
        label: ks.keyworddisplay || ks.keywordvalue,
    }))

    // ─── Upsert mutation
    const upsertMutation = useMutation({
        mutationFn: (items: IKeywordSetUpsertItem[]) => upsertKeywordSet(items),
        onSuccess: () => {
            showToast(
                t(
                    'config.keywordSet.saveSuccess',
                    'Keyword sets saved successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: [...keywordQueryKeys.all, 'productKeywords'],
            })
            queryClient.invalidateQueries({
                queryKey: [...keywordQueryKeys.all, 'masterKeywordsLob'],
            })
            onClose()
        },
        onError: (error: Error) => {
            showToast(
                t('config.keywordSet.saveError', 'Failed to save: {{error}}', {
                    error: error.message,
                }),
                'error'
            )
        },
    })

    const handleSave = useCallback(() => {
        if (!selectedSets.length) return

        const items: IKeywordSetUpsertItem[] = selectedSets.map((setId) => {
            const ks = keywordSets.find(
                (k) => String(k.id ?? k.keywordvalue) === setId
            )
            return {
                keywordsetid: null,
                keywordsetcode: ks?.keyworddisplay || ks?.keywordvalue || '',
                lob: selectedConfig.lob || null,
                sublob: selectedConfig.sublob || null,
                productid: selectedConfig.productid
                    ? Number(selectedConfig.productid)
                    : null,
                riderid: selectedConfig.riderid
                    ? Number(selectedConfig.riderid)
                    : null,
                transactioncode: selectedConfig.transactioncode || null,
                calcstep: selectedConfig.calcstep || null,
                prodtype: selectedConfig.prodtype || null,
                metadata: null,
                companycode: selectedConfig.companycode || null,
                fromeffectivedate: null,
                toeffectivedate: null,
                fromversionid: 1,
                fromriderversionid: null,
                keywordgroupid: apiFilter.keywordgroupid?.[0] || null,
                isdeleted: false,
            }
        })

        upsertMutation.mutate(items)
    }, [selectedSets, keywordSets, selectedConfig, apiFilter, upsertMutation])

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.keywordSet.addFromSet', 'Add from Keyword Set')}
            size="md"
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={upsertMutation.isPending}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        loading={upsertMutation.isPending}
                        disabled={!selectedSets.length}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="p-4">
                {isLoadingSets ? (
                    <SectionLoader />
                ) : (
                    <Select
                        label={t(
                            'config.keywordSet.selectSets',
                            'Select Keyword Sets'
                        )}
                        value={selectedSets}
                        onChange={(val) => setSelectedSets(val as string[])}
                        options={options}
                        multiSelect
                        searchable
                        placeholder={t(
                            'config.keywordSet.selectSetsPlaceholder',
                            'Choose keyword sets...'
                        )}
                        required
                    />
                )}
            </div>
        </Modal>
    )
}
