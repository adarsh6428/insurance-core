import { Save } from 'lucide-react'
import { useState, useMemo } from 'react'

import {
    Checkbox,
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { IMasterData } from '@/modules/config/types/ProductGenericSetup/types'
import { getUser } from '@/store/authStore'
import { getSelectedConfig } from '@/utils/apiClient'

import {
    useGetFieldValueCodeMasters,
    useGetProductKeywordValue,
    useReplaceProductKeywordValue,
} from '../../../../hooks/ProductGenericSetup/useGenericInput'

export const ProductChannelTable: React.FC = () => {
    const { t } = useTranslation()
    const [selection, setSelection] = useState<Record<string, boolean>>({})

    const {
        transactioncode,
        calcstep,
        companycode,
        productid,
        lob,
        sublob,
        regcode,
    } = getSelectedConfig()

    /* ------------------------------ API Calls ------------------------------ */

    const { data: masterValue = [] } = useGetFieldValueCodeMasters('PR_CHANNEL')

    const { data: productValue = [] } = useGetProductKeywordValue({
        productId: Number(productid),
        transactioncode: transactioncode ?? '',
        calcstep: calcstep ?? '',
        companycode: companycode ?? '',
        keyword: 'PR_CHANNEL',
    })

    const { mutate: replaceKeywordValue, isPending: isSaving } =
        useReplaceProductKeywordValue()

    /* ------------------------------ Merge Logic ------------------------------ */

    const masterData = useMemo(() => {
        if (!masterValue?.length) return [] as IMasterData[]

        const productMap: Record<string, (typeof productValue)[number]> = {}

        productValue?.forEach((item) => {
            if (item?.keywordvalue) {
                productMap[item?.keywordvalue] = item
            }
        })

        return masterValue?.map((master, idx) => {
            const key = master?.keywordvalue ?? ''
            const match = productMap[key]

            return {
                ...master,
                _uid: `channel-${idx}`,
                isSelected: selection[key] ?? !!match,
                keywordvalueId: match?.keywordvalueid ?? null,
                keyworddisplay: master?.keyworddisplay ?? '',
                keywordvalue: master?.keywordvalue ?? '',
            } as unknown as IMasterData
        })
    }, [masterValue, productValue, selection])

    /* ------------------------------ Handlers ------------------------------ */

    const handleCheckbox = (keywordvalue: string, checked: boolean) => {
        setSelection((prev) => ({ ...prev, [keywordvalue]: checked }))
    }

    const handleSave = () => {
        const selectedItems = masterData.filter((item) => item?.isSelected)
        const productkeywordvalues = selectedItems.map((item) => ({
            keyword: 'PR_CHANNEL',
            keyworddisplay: item?.keyworddisplay,
            keywordvalueid: item?.keywordvalueId ?? null,
            keywordvalue: item?.keywordvalue,
            regcode: regcode || null,
            addedby: getUser()?.email || null,
        }))

        replaceKeywordValue({
            lob: lob ?? '',
            sublob: sublob ?? '',
            productid: Number(productid),
            transactioncode: transactioncode ?? '',
            companycode: companycode ?? '',
            productkeywordvalues,
        })
    }

    /* ------------------------------ Columns ------------------------------ */

    const columns: IDraggableColumn<IMasterData>[] = [
        {
            key: 'selected',
            header: t('config.products.input.applicable', 'Applicable'),
            render: (item) => (
                <Checkbox
                    label=""
                    checked={item?.isSelected ?? false}
                    onChange={(e) =>
                        handleCheckbox(
                            item?.keywordvalue ?? '',
                            e.target.checked
                        )
                    }
                    className="w-4 h-4"
                />
            ),
            className: 'w-12 text-center',
        },
        {
            key: 'keyworddisplay',
            header: t('config.products.input.channelName', 'Channel Name'),
        },
        {
            key: 'keywordvalue',
            header: t('config.products.input.value', 'Value'),
        },
    ]

    /* ------------------------------ Render ------------------------------ */

    return (
        <div className="space-y-2">
            <DraggableTable
                columns={columns}
                data={masterData}
                keyExtractor={(i) => (i as IMasterData & { _uid: string })._uid}
                config={{
                    enableDragDrop: true,
                    enablePagination: true,
                }}
                mobileConfig={{
                    titleKey: 'keyworddisplay',
                    subtitleKey: 'keywordvalue',
                }}
            />
            <div className="flex justify-end p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                <Button
                    onClick={handleSave}
                    icon={<Save />}
                    variant="primary"
                    className="w-full sm:w-auto"
                    disabled={isSaving}
                >
                    {t('common.saveChanges', 'Save Changes')}
                </Button>
            </div>
        </div>
    )
}
