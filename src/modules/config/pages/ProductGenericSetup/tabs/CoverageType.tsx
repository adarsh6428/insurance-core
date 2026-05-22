import { useState, useMemo } from 'react'

import { Save } from 'lucide-react'

import { DraggableTable } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { type IDraggableColumn } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useCoverageType } from '@/modules/config/hooks/ProductGenericSetup/useCoverageType'
import {
    ICoverageTypeRow,
    ITabProps,
} from '@/modules/config/types/ProductGenericSetup/types'
import { InsuredCategorySidePanel } from '../components/InsuredCategorySidePanel'

export const CoverageTypeTab: React.FC<ITabProps> = ({ onSave }) => {
    const { t } = useTranslation()
    const { tableData, isLoading, toggleField, saveCoverageType } =
        useCoverageType()
    const [isSidePanelOpen, setIsSidePanelOpen] = useState(false)
    const [selectedCoverageType, setSelectedCoverageType] = useState<
        string | undefined
    >()
    const [selectedHasFamilyCombo, setSelectedHasFamilyCombo] = useState(false)
    const [selectedCoverageTypeDisplay, setSelectedCoverageTypeDisplay] =
        useState<string>()

    const columns = useMemo<IDraggableColumn<ICoverageTypeRow>[]>(
        () => [
            {
                key: 'applicable',
                header: t(
                    'config.products.coverageType.applicable',
                    'APPLICABLE'
                ),
                render: (item) => (
                    <Switch
                        checked={item?.applicable}
                        onChange={() => toggleField(item.id, 'applicable')}
                        size="sm"
                    />
                ),
            },
            {
                key: 'familyCombo',
                header: t(
                    'config.products.coverageType.familyCombo',
                    'FAMILY COMBO'
                ),
                render: (item) => {
                    const isIndividual =
                        item?.type?.toLowerCase() === 'individual'
                    return (
                        <Switch
                            checked={item?.familyCombo}
                            onChange={() => toggleField(item.id, 'familyCombo')}
                            size="sm"
                            disabled={isIndividual}
                        />
                    )
                },
            },
            {
                key: 'type',
                header: t('config.products.coverageType.type', 'TYPE'),
            },
            {
                key: 'setupStatus',
                header: t(
                    'config.products.coverageType.setupStatus',
                    'SETUP STATUS'
                ),
                render: (item) => (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            if (item?.keywordvalue) {
                                setSelectedCoverageType(item.keywordvalue)
                                setSelectedCoverageTypeDisplay(item.type)
                                setSelectedHasFamilyCombo(item.familyCombo)
                                setIsSidePanelOpen(true)
                            }
                        }}
                    >
                        {t(
                            'config.products.coverageType.manageSetup',
                            'Manage SetUp'
                        )}
                    </Button>
                ),
            },
        ],
        [t, toggleField]
    )

    const handleSave = async () => {
        const result = await saveCoverageType()
        if (result?.success) {
            onSave({ coverageData: tableData })
        }
    }

    return (
        <>
            <div className="space-y-2">
                <DraggableTable<ICoverageTypeRow>
                    columns={columns}
                    data={tableData}
                    keyExtractor={(item) => item.id}
                    emptyMessage={t(
                        'config.products.coverageType.emptyMessage',
                        'No coverage types configured'
                    )}
                    mobileConfig={{
                        titleKey: 'type',
                        subtitleKey: 'applicable',
                    }}
                    loading={isLoading}
                />

                <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <Button
                        onClick={handleSave}
                        icon={<Save />}
                        variant="primary"
                        className="w-full sm:w-auto order-1 sm:order-2"
                        size="sm"
                    >
                        {t('common.saveChanges', 'Save Changes')}
                    </Button>
                </div>
            </div>

            <InsuredCategorySidePanel
                isOpen={isSidePanelOpen}
                onClose={() => setIsSidePanelOpen(false)}
                coverageType={selectedCoverageType}
                coverageTypeDisplay={selectedCoverageTypeDisplay}
                hasFamilyCombo={selectedHasFamilyCombo}
            />
        </>
    )
}
