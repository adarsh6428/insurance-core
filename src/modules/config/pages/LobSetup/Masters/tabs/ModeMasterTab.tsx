import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useFeedback } from '@/components/ui/feedback/useFeedback'
import { Input } from '@/components/ui/form-inputs/Input'
import type { MasterTabProps, MasterItem } from '../types'
import { MasterTable } from '../MasterTable'
import { useLobMasterKeywords } from '../hooks/useLobMasterKeywords'
import { useUpsertLobMasterKeyword } from '../hooks/useUpsertLobMasterKeyword'
import { useDeleteLobMasterKeyword } from '../hooks/useDeleteLobMasterKeyword'
import { MASTER_TAB_KEYWORDS } from '../lobMasterTabs.config'

export function ModeMasterTab({ masterLabel, lobCode }: MasterTabProps) {
    const { t } = useTranslation()
    const { showSuccess } = useFeedback()
    const [searchTerm, setSearchTerm] = useState('')

    const { data = [], isLoading } = useLobMasterKeywords(
        MASTER_TAB_KEYWORDS.mode,
        lobCode
    )

    const filteredData = useMemo(() => {
        if (!searchTerm) return data
        const term = searchTerm.toLowerCase()
        return data.filter(
            (item) =>
                item.name?.toLowerCase().includes(term) ||
                item.keyworddisplay?.toLowerCase().includes(term) ||
                item.keywordvalue?.toLowerCase().includes(term) ||
                item.description?.toLowerCase().includes(term)
        )
    }, [data, searchTerm])

    const upsertMutation = useUpsertLobMasterKeyword()
    const deleteMutation = useDeleteLobMasterKeyword()

    const handleSave = async (
        formData: {
            entries: Array<{
                keyword: string
                keyworddisplay: string
                keywordvalue: string
                keyworddescription: string
                defaultselected: boolean
            }>
        },
        item: MasterItem | null
    ) => {
        await upsertMutation.mutateAsync({
            formData,
            editItemId: item?.id ?? null,
        })
        showSuccess(
            item
                ? t('config.masters.toast.updated', 'Data updated successfully')
                : t('config.masters.toast.added', 'Data added successfully')
        )
    }

    const handleDelete = (item: MasterItem) => {
        deleteMutation.mutate(item.id, {
            onSuccess: () => {
                showSuccess(
                    t(
                        'config.masters.toast.deleted',
                        'Data deleted successfully'
                    )
                )
            },
        })
    }

    return (
        <div className="space-y-3">
            <Input
                placeholder={t(
                    'config.masters.modeMaster.searchPlaceholder',
                    'Search mode master...'
                )}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
                rightIcon={
                    searchTerm ? (
                        <span
                            onClick={() => setSearchTerm('')}
                            className="cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </span>
                    ) : undefined
                }
                rightIconClickable
            />
            <MasterTable
                items={filteredData}
                searchTerm=""
                loading={isLoading}
                masterLabel={masterLabel}
                keywordName={MASTER_TAB_KEYWORDS.mode}
                onSave={handleSave}
                isSaving={upsertMutation.isPending}
                onDelete={handleDelete}
                isDeleting={deleteMutation.isPending}
            />
        </div>
    )
}
