import { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Select } from '@/components/ui'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getLobDisplay, getSubLobDisplay } from '@/services/lobService'
import type { StepContentProps } from '../types'
import { TypeGroupedSections } from './TypeGroupedSections'
import { filterBySearchText, groupByType } from '../utils'

export const LobStepContent = ({
    items,
    searchText,
    onView,
    onEdit,
    onDelete,
    onAdd,
}: StepContentProps) => {
    const { t } = useTranslation()
    const { data: lobSubLobData = [] } = useLobSubLobMaster()

    const [selectedLob, setSelectedLob] = useState<string>('')
    const [selectedSubLob, setSelectedSubLob] = useState<string>('')

    // Derive unique LOBs present in items
    const availableLobs = useMemo(() => {
        const seen = new Set<string>()
        const options: { value: string; label: string }[] = []
        for (const item of items) {
            if (item.lob && !seen.has(item.lob)) {
                seen.add(item.lob)
                options.push({
                    value: item.lob,
                    label: getLobDisplay(lobSubLobData, item.lob),
                })
            }
        }
        return options
    }, [items, lobSubLobData])

    // Derive sub-LOBs for the selected LOB
    const availableSubLobs = useMemo(() => {
        if (!selectedLob) return []
        const seen = new Set<string>()
        const options: { value: string; label: string }[] = []
        for (const item of items) {
            if (
                item.lob === selectedLob &&
                item.sublob &&
                !seen.has(item.sublob)
            ) {
                seen.add(item.sublob)
                options.push({
                    value: item.sublob,
                    label: getSubLobDisplay(lobSubLobData, item.sublob),
                })
            }
        }
        return options
    }, [items, selectedLob, lobSubLobData])

    const filtered = useMemo(() => {
        let result = items

        if (selectedLob) {
            result = result.filter((item) => item.lob === selectedLob)
        }

        if (selectedSubLob) {
            result = result.filter((item) => item.sublob === selectedSubLob)
        }

        return filterBySearchText(result, searchText)
    }, [items, selectedLob, selectedSubLob, searchText])

    const grouped = useMemo(() => groupByType(filtered), [filtered])

    const handleLobChange = (
        value: string | number | boolean | (string | number | boolean)[]
    ) => {
        const val = Array.isArray(value)
            ? String(value[0] ?? '')
            : String(value)
        setSelectedLob(val)
        setSelectedSubLob('')
    }

    const handleSubLobChange = (
        value: string | number | boolean | (string | number | boolean)[]
    ) => {
        const val = Array.isArray(value)
            ? String(value[0] ?? '')
            : String(value)
        setSelectedSubLob(val)
    }

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-3">
                <div className="w-56">
                    <Select
                        name="lob-filter"
                        label={t('config.termsConditions.filterByLob', 'LOB')}
                        value={selectedLob}
                        onChange={handleLobChange}
                        options={availableLobs}
                        placeholder={t(
                            'config.termsConditions.allLobs',
                            'All LOBs'
                        )}
                        clearable
                    />
                </div>

                {selectedLob && availableSubLobs.length > 0 && (
                    <div className="w-56">
                        <Select
                            name="sublob-filter"
                            label={t(
                                'config.termsConditions.filterBySubLob',
                                'Sub LOB'
                            )}
                            value={selectedSubLob}
                            onChange={handleSubLobChange}
                            options={availableSubLobs}
                            placeholder={t(
                                'config.termsConditions.allSubLobs',
                                'All Sub LOBs'
                            )}
                            clearable
                        />
                    </div>
                )}
            </div>

            {/* Results */}
            <TypeGroupedSections
                grouped={grouped}
                filtered={filtered}
                items={items}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
                onAdd={onAdd}
                view="lob"
                lobSubLobData={lobSubLobData}
            />
        </div>
    )
}
