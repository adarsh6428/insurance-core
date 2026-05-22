import { useMemo } from 'react'
import { Save } from 'lucide-react'

import { DraggableTable } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { type IDraggableColumn } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import toast from '@/utils/toast'
import {
    useInsuredCategory,
    useSubsetOptions,
} from '@/modules/config/hooks/ProductGenericSetup/useInsuredCategory'
import type {
    InsuredCategoryItem,
    InsuredCategoryFieldValue,
} from '@/modules/config/types/ProductGenericSetup/types'

// Sub-component that fetches subset options from API per row (same pattern as SubLOB dropdown)
const SubsetSelect: React.FC<{
    item: InsuredCategoryItem
    updateField: (
        id: string,
        field: keyof InsuredCategoryItem,
        value: InsuredCategoryFieldValue
    ) => void
}> = ({ item, updateField }) => {
    const { t } = useTranslation()
    const { data: options = [], isLoading: isLoadingOptions } =
        useSubsetOptions(String(item.categoryCode || ''), !!item.isSubset)

    return (
        <Select
            value={item.subset || ''}
            onChange={(value) =>
                updateField(item.id || '', 'subset', value as string)
            }
            options={options}
            size="sm"
            disabled={!item.isSubset}
            clearable
            placeholder={
                isLoadingOptions
                    ? t('common.loading', 'Loading...')
                    : item.isSubset
                      ? t('common.select', 'Select')
                      : ''
            }
        />
    )
}

export const InsuredCategoryTab: React.FC<{
    coverageType?: string
    coverageTypeDisplay?: string
    onNextStep?: (responseData?: unknown) => void
}> = ({ coverageType, coverageTypeDisplay, onNextStep }) => {
    const { t } = useTranslation()
    const {
        tableData,
        isLoading,
        toggleField,
        updateField,
        saveInsuredCategory,
    } = useInsuredCategory(coverageType)

    const isIndividual = coverageTypeDisplay?.toLowerCase() === 'individual'

    const columns = useMemo<IDraggableColumn<InsuredCategoryItem>[]>(
        () => [
            {
                key: 'select',
                header: '',
                render: (item) => (
                    <Checkbox
                        checked={item.selected || false}
                        onChange={() => toggleField(item.id || '', 'selected')}
                        size="sm"
                    />
                ),
            },
            ...(isIndividual
                ? []
                : ([
                      {
                          key: 'familyCombo',
                          header: t(
                              'config.products.insuredCategory.familyCombo',
                              'FAMILY COMBO'
                          ),
                          render: (item: InsuredCategoryItem) => (
                              <Switch
                                  checked={item.familyCombo || false}
                                  onChange={() =>
                                      toggleField(item.id || '', 'familyCombo')
                                  }
                                  size="sm"
                              />
                          ),
                      },
                  ] as IDraggableColumn<InsuredCategoryItem>[])),
            {
                key: 'category',
                header: t(
                    'config.products.insuredCategory.category',
                    'CATEGORY'
                ),
            },
            {
                key: 'minCount',
                header: t(
                    'config.products.insuredCategory.minCount',
                    'MIN COUNT'
                ),
                render: (item) => (
                    <Input
                        type="number"
                        value={item.minCount ?? 0}
                        onChange={(e) =>
                            updateField(
                                item.id || '',
                                'minCount',
                                Number(
                                    (e as React.ChangeEvent<HTMLInputElement>)
                                        .target.value
                                ) || 0
                            )
                        }
                        size="sm"
                        className="w-20"
                    />
                ),
            },
            {
                key: 'maxCount',
                header: t(
                    'config.products.insuredCategory.maxCount',
                    'MAX COUNT'
                ),
                render: (item) => (
                    <Input
                        type="number"
                        value={item.maxCount ?? 0}
                        onChange={(e) =>
                            updateField(
                                item.id || '',
                                'maxCount',
                                Number(
                                    (e as React.ChangeEvent<HTMLInputElement>)
                                        .target.value
                                ) || 0
                            )
                        }
                        size="sm"
                        className="w-20"
                    />
                ),
            },
            {
                key: 'section',
                header: t('config.products.insuredCategory.section', 'SECTION'),
                render: (item) => (
                    <Select
                        value={item.section || ''}
                        onChange={(value) =>
                            updateField(item.id || '', 'section', value)
                        }
                        size="sm"
                        options={[
                            { label: 'Primary', value: 'Primary' },
                            { label: 'Secondary', value: 'Secondary' },
                        ]}
                    />
                ),
            },
            {
                key: 'isSubset',
                header: t(
                    'config.products.insuredCategory.isSubset',
                    'ISSUBSET'
                ),
                render: (item) => (
                    <Checkbox
                        checked={item.isSubset || false}
                        onChange={() => toggleField(item.id || '', 'isSubset')}
                        size="sm"
                    />
                ),
            },
            {
                key: 'subset',
                header: t('config.products.insuredCategory.subset', 'SUBSET'),
                render: (item) => (
                    <SubsetSelect item={item} updateField={updateField} />
                ),
            },
        ],
        [t, toggleField, updateField, isIndividual]
    )

    const handleSave = async () => {
        const result = await saveInsuredCategory()
        if (result?.success && result?.statusCode === 200) {
            toast.success('Insured category saved successfully')
            onNextStep?.(result.data)
        } else {
            toast.error(
                result?.message || 'Failed to save insured category data'
            )
        }
    }

    return (
        <div className="space-y-2">
            <DraggableTable<InsuredCategoryItem>
                columns={columns}
                data={tableData}
                keyExtractor={(item) => item.id || String(Math.random())}
                emptyMessage={t(
                    'config.products.insuredCategory.emptyMessage',
                    'No insured categories configured'
                )}
                mobileConfig={{
                    titleKey: 'category',
                    subtitleKey: 'familyCombo',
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
                    {t('common.nextStep', 'Next Step')}
                </Button>
            </div>
        </div>
    )
}
