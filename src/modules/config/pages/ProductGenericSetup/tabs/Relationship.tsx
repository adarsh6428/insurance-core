import { useEffect, useMemo } from 'react'
import { Save } from 'lucide-react'

import { Switch } from '@/components/ui/form-inputs/Switch'
import { Select } from '@/components/ui/form-inputs/Select'
import { Button } from '@/components/ui/Button'
import { DraggableTable, type IDraggableColumn } from '@/components/ui'
import { IRelationship } from '@/modules/config/types/ProductGenericSetup/relationship.types'
import { ITabProps } from '@/modules/config/types/ProductGenericSetup/types'
import { useTranslation } from '@/context/LanguageContext'
import { useRelationshipData } from '@/modules/config/hooks/useRelationshipData'

export const RelationshipTab: React.FC<ITabProps> = ({ onSave }) => {
    const { t } = useTranslation()
    const {
        relationshipData,
        coverageTypeOptions,
        crossRelationshipOptions,
        loading,
        loadRelationshipData,
        saveRelationshipData,
        updateRelationshipItem,
    } = useRelationshipData()

    useEffect(() => {
        loadRelationshipData()
    }, [loadRelationshipData])

    const handleSave = async () => {
        const success = await saveRelationshipData()
        if (success) {
            onSave(relationshipData)
        }
    }

    const relationshipColumns = useMemo<IDraggableColumn<IRelationship>[]>(
        () => [
            {
                key: 'isApplicable',
                header: t(
                    'config.products.relationship.applicable',
                    'APPLICABLE'
                ),
                render: (item) => (
                    <Switch
                        size="sm"
                        checked={item?.isApplicable}
                        onChange={(checked) => {
                            updateRelationshipItem(item?.id, {
                                isApplicable: checked,
                            })
                        }}
                    />
                ),
            },
            {
                key: 'relationshipName',
                header: t(
                    'config.products.relationship.relationshipName',
                    'RELATIONSHIP NAME'
                ),
                render: (item) => (
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item?.relationshipName}
                    </span>
                ),
            },
            {
                key: 'crossRelationship',
                header: t(
                    'config.products.relationship.crossRelationship',
                    'CROSS RELATIONSHIP'
                ),
                render: (item) => {
                    const filteredOptions = crossRelationshipOptions.filter(
                        (opt) => opt.value !== item?.keywordValue
                    )
                    return (
                        <Select
                            value={item?.crossRelationship}
                            onChange={(value) => {
                                updateRelationshipItem(item?.id, {
                                    crossRelationship: value as string[],
                                })
                            }}
                            options={filteredOptions}
                            placeholder="Select"
                            size="sm"
                            multiSelect
                        />
                    )
                },
            },
            {
                key: 'coverageType',
                header: t(
                    'config.products.relationship.coverageType',
                    'COVERAGE TYPE'
                ),
                render: (item) => (
                    <Select
                        value={item?.coverageType}
                        onChange={(value) => {
                            updateRelationshipItem(item?.id, {
                                coverageType: value as string[],
                            })
                        }}
                        options={coverageTypeOptions}
                        placeholder="Select"
                        size="sm"
                        multiSelect
                    />
                ),
            },
            {
                key: 'category',
                header: t('config.products.relationship.category', 'CATEGORY'),
                render: (item) => (
                    <span className="text-slate-700 dark:text-slate-300">
                        {item?.category}
                    </span>
                ),
            },
            {
                key: 'gender',
                header: t('config.products.relationship.gender', 'GENDER'),
                render: (item) => (
                    <span className="text-slate-700 dark:text-slate-300">
                        {item?.gender}
                    </span>
                ),
            },
        ],
        [
            updateRelationshipItem,
            t,
            crossRelationshipOptions,
            coverageTypeOptions,
        ]
    )

    return (
        <div className="space-y-6">
            {/* Relationship Table */}
            <DraggableTable<IRelationship>
                columns={relationshipColumns}
                data={relationshipData}
                loading={loading}
                keyExtractor={(item) => item?.id}
                emptyMessage={t(
                    'config.products.relationship.noData',
                    'No relationship data available'
                )}
                mobileConfig={{
                    titleKey: 'relationshipName',
                    subtitleKey: 'category',
                }}
            />

            {/* Save Button */}
            <div className="flex justify-end p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                <Button
                    onClick={handleSave}
                    icon={<Save />}
                    disabled={loading}
                    loading={loading}
                    className="px-6"
                >
                    {t('common.saveChanges', 'Save Changes')}
                </Button>
            </div>
        </div>
    )
}
