import { useMemo } from 'react'
import { Button } from '@/components/ui/Button'
import { Save } from 'lucide-react'
import { DraggableTable, Input, type IDraggableColumn } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { usePolicyTerm } from '@/modules/config/hooks/ProductGenericSetup/usePolicyTerm'
import {
    IMasterData,
    ITabProps,
} from '@/modules/config/types/ProductGenericSetup/types'

export const PolicyTermTab: React.FC<ITabProps> = ({ onSave }) => {
    const { t } = useTranslation()
    const { mergedData, isLoading, toggleSelection, savePolicyTerm, isSaving } =
        usePolicyTerm()

    const columns = useMemo<IDraggableColumn<IMasterData>[]>(
        () => [
            {
                key: 'selected',
                header: t(
                    'config.products.policyTerm.applicable',
                    'APPLICABLE'
                ),
                render: (item) => (
                    <Input
                        type="checkbox"
                        checked={item?.isSelected}
                        onChange={() => toggleSelection(item?.keywordvalue)}
                        className="w-4 h-4 cursor-pointer accent-primary-600"
                    />
                ),
                className: 'w-12 text-center',
            },
            {
                key: 'keyworddisplay',
                header: t('config.products.policyTerm.termType', 'Policy Term'),
            },
        ],
        [toggleSelection]
    )

    const handleSave = () => {
        savePolicyTerm()
        onSave({})
    }

    return (
        <div className="space-y-2">
            <DraggableTable<IMasterData>
                columns={columns}
                data={mergedData}
                keyExtractor={(i) =>
                    `${i?.keywordvalue ?? ''}_${i?.isSelected ? '1' : '0'}`
                }
                config={{
                    enableDragDrop: false,
                    enablePagination: false,
                }}
                pagination={{ pageSize: 10, type: 'arrowpage' }}
                emptyMessage={t(
                    'config.products.policyTerm.emptyMessage',
                    'No policy terms configured'
                )}
                mobileConfig={{
                    titleKey: 'keyworddisplay',
                    subtitleKey: 'keywordvalue',
                }}
                loading={isLoading}
            />

            {/* Action Buttons */}
            <div className="flex justify-end p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                <Button
                    onClick={handleSave}
                    icon={<Save />}
                    variant="primary"
                    className="w-full sm:w-auto"
                    disabled={isSaving}
                >
                    {isSaving
                        ? t('common.saving', 'Saving...')
                        : t('common.saveChanges', 'Save Changes')}
                </Button>
            </div>
        </div>
    )
}
