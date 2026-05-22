import { useState, useMemo, useCallback } from 'react'

import {
    Button,
    Checkbox,
    DraggableTable,
    Input,
    type IDraggableColumn,
} from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import type {
    FundMappingRow,
    FundMappingSubTabProps,
} from '@/modules/config/types/ProductGenericSetup/types'
import { getSelectedConfig } from '@/utils/apiClient'

import {
    useProductFundMap,
    useSaveProductFundMap,
} from '../../../../hooks/ProductGenericSetup/useFundMapping'

export const FundMappingSubTab: React.FC<FundMappingSubTabProps> = ({
    fundMasterRaw,
    activeFundStrategyCode,
}) => {
    const { t } = useTranslation()
    const { productid, companycode, regcode, transactioncode } =
        getSelectedConfig()

    const [fundMappingSelection, setFundMappingSelection] = useState<
        Record<string, { isDefault: boolean; isFundApplicable: boolean }>
    >({})

    const { data: productFundMap = [] } = useProductFundMap(
        String(productid) || '',
        activeFundStrategyCode,
        !!productid && !!activeFundStrategyCode
    )

    const productFundMapSet = useMemo(() => {
        const map: Record<string, { defaultfund: boolean }> = {}
        productFundMap?.forEach((item) => {
            if (item?.fundcode) {
                map[item.fundcode] = { defaultfund: !!item.defaultfund }
            }
        })
        return map
    }, [productFundMap])

    const fundMappingData = useMemo<FundMappingRow[]>(() => {
        if (!fundMasterRaw?.length) return []
        return fundMasterRaw.map((fund, idx) => {
            const key = fund.fundcode ?? ''
            const sel = fundMappingSelection[key]
            const mapped = productFundMapSet[key]
            return {
                ...fund,
                _uid: `fm-${fund.fundcode || idx}`,
                isDefault: sel?.isDefault ?? mapped?.defaultfund ?? false,
                isFundApplicable: sel?.isFundApplicable ?? !!mapped,
            }
        })
    }, [fundMasterRaw, fundMappingSelection, productFundMapSet])

    const handleFundMappingCheckbox = (
        fundcode: string,
        field: 'isDefault' | 'isFundApplicable',
        checked: boolean
    ) => {
        setFundMappingSelection((prev) => {
            const next = { ...prev }
            if (field === 'isDefault' && checked) {
                Object.keys(next).forEach((key) => {
                    if (next[key]?.isDefault) {
                        next[key] = { ...next[key], isDefault: false }
                    }
                })
            }
            next[fundcode] = {
                isDefault:
                    field === 'isDefault'
                        ? checked
                        : (prev[fundcode]?.isDefault ?? false),
                isFundApplicable:
                    field === 'isFundApplicable'
                        ? checked
                        : (prev[fundcode]?.isFundApplicable ?? false),
            }
            return next
        })
    }

    const { mutate: saveProductFundMap, isPending: isSavingFundMap } =
        useSaveProductFundMap()

    const handleSaveFundMapping = useCallback(() => {
        if (!productid) return
        const pid = Number(productid)
        const today = new Date().toISOString().split('T')[0]

        const productFundMapList = fundMappingData
            .filter((item) => item?.isFundApplicable)
            .map((item) => ({
                fundstrategycode: activeFundStrategyCode,
                productid: pid,
                transactioncode: transactioncode || 'DEFAULT',
                fundcode: item?.fundcode ?? '',
                fromeffectivedate: today,
                toeffectivedate: '2099-12-02',
                companycode: companycode || '',
                regCode: regcode || 'DEFAULT',
                defaultfund: item?.isDefault ? 1 : 0,
            }))

        saveProductFundMap({ productId: pid, productFundMapList })
    }, [
        productid,
        fundMappingData,
        activeFundStrategyCode,
        transactioncode,
        companycode,
        regcode,
        saveProductFundMap,
    ])

    const fundMappingColumns: IDraggableColumn<FundMappingRow>[] = [
        {
            key: 'isDefault',
            header: t('config.products.fundMapping.default', 'Default Fund'),
            render: (item) => (
                <Input
                    type="radio"
                    checked={item?.isDefault}
                    onChange={(e) =>
                        handleFundMappingCheckbox(
                            item?.fundcode ?? '',
                            'isDefault',
                            e.target.checked
                        )
                    }
                    className="w-4 h-4"
                    label=""
                />
            ),
            className: 'w-30 text-center',
        },
        {
            key: 'isFundApplicable',
            header: t(
                'config.products.fundMapping.fundApplicable',
                'Applicable'
            ),
            render: (item) => (
                <Checkbox
                    checked={item?.isFundApplicable}
                    onChange={(e) =>
                        handleFundMappingCheckbox(
                            item?.fundcode ?? '',
                            'isFundApplicable',
                            e.target.checked
                        )
                    }
                    className="w-4 h-4"
                    label=""
                />
            ),
            className: 'w-30 text-center',
        },
        {
            key: 'fundname',
            header: t('config.products.fundMapping.fundName', 'Fund Name'),
            render: (item) => (
                <span>
                    {item?.funddescription ?? item?.fundname ?? item?.fundcode}
                </span>
            ),
        },
    ]

    return (
        <>
            <DraggableTable
                columns={fundMappingColumns}
                data={fundMappingData}
                keyExtractor={(item) =>
                    (item as any)._uid ?? `fm-${item?.fundcode || ''}`
                }
                config={{ enableDragDrop: false, enablePagination: true }}
                mobileConfig={{ titleKey: 'fundname' }}
            />
            <div className="flex justify-end pt-4">
                <Button
                    variant="primary"
                    onClick={handleSaveFundMapping}
                    disabled={isSavingFundMap}
                >
                    {isSavingFundMap
                        ? t('common.saving', 'Saving...')
                        : t('common.save', 'Save')}
                </Button>
            </div>
        </>
    )
}
