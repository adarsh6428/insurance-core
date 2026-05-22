import { Save } from 'lucide-react'
import { useState, useMemo } from 'react'

import {
    Checkbox,
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IMasterData,
    InputSubTab,
    ITabProps,
} from '@/modules/config/types/ProductGenericSetup/types'
import { getUser } from '@/store/authStore'
import { getSelectedConfig } from '@/utils/apiClient'

import {
    useGetFieldValueCodeMasters,
    useGetProductKeywordValue,
    useReplaceProductKeywordValue,
} from '../../../hooks/ProductGenericSetup/useGenericInput'
import { BonusScenarioTable } from './sub-tabs/BonusScenarioTable'
import { KeywordSectionTable } from './sub-tabs/KeywordSectionTable'
import { ProductChannelTable } from './sub-tabs/ProductChannelTable'

/* -------------------------------------------------------------------------- */
/*                       LOB-based Sub-tab Configuration                       */
/* -------------------------------------------------------------------------- */

const ALL_SUB_TABS: { id: InputSubTab; labelKey: string; fallback: string }[] =
    [
        {
            id: 'mode',
            labelKey: 'config.products.input.mode',
            fallback: 'Mode',
        },
        {
            id: 'life_assured',
            labelKey: 'config.products.input.lifeAssured',
            fallback: 'Life Assured Details',
        },
        {
            id: 'proposer',
            labelKey: 'config.products.input.proposer',
            fallback: 'Proposer Details',
        },
        {
            id: 'bonus_scenario',
            labelKey: 'config.products.input.bonusScenario',
            fallback: 'Bonus Scenario',
        },
        {
            id: 'product_channel',
            labelKey: 'config.products.input.productChannel',
            fallback: 'Product Channel Definition',
        },
    ]

const LOB_SUB_TABS: Record<string, InputSubTab[]> = {
    LIFE: [
        'mode',
        'life_assured',
        'proposer',
        'bonus_scenario',
        'product_channel',
    ],
    HLTH: ['life_assured', 'proposer'],
}

const DEFAULT_SUB_TABS: InputSubTab[] = ['proposer']

export const InputTab: React.FC<ITabProps> = ({ onSave }) => {
    const { t } = useTranslation()

    /* --------------------------- Selected Config --------------------------- */

    const {
        transactioncode,
        calcstep,
        companycode,
        productid,
        lob,
        sublob,
        regcode,
    } = getSelectedConfig()

    const allowedIds = LOB_SUB_TABS[lob ?? ''] ?? DEFAULT_SUB_TABS

    const subTabs = useMemo(
        () =>
            ALL_SUB_TABS.filter((tab) => allowedIds.includes(tab.id)).map(
                (tab) => ({ id: tab.id, label: t(tab.labelKey, tab.fallback) })
            ),
        [lob]
    )

    const [activeSubTab, setActiveSubTab] = useState<InputSubTab>(allowedIds[0])
    const [selection, setSelection] = useState<Record<string, boolean>>({})

    const { mutate: replaceKeywordValue } = useReplaceProductKeywordValue()

    /* ------------------------------ API Calls ------------------------------ */

    const { data: masterValue = [] } = useGetFieldValueCodeMasters('INPUTMODE')

    const { data: productValue = [] } = useGetProductKeywordValue({
        productId: Number(productid),
        transactioncode: transactioncode ?? '',
        calcstep: calcstep ?? '',
        companycode: companycode ?? '',
        keyword: 'INPUTMODE',
    })

    /* -------------------------------------------------------------------------- */
    /*                            MODE MERGE LOGIC                                 */
    /* -------------------------------------------------------------------------- */

    const masterData = useMemo(() => {
        if (!masterValue?.length) return [] as IMasterData[]

        const productMap: Record<string, (typeof productValue)[number]> = {}

        productValue?.forEach((item) => {
            if (item?.keywordvalue) {
                productMap[item.keywordvalue] = item
            }
        })

        return masterValue?.map((master, idx) => {
            const match = productMap[master?.keywordvalue ?? '']

            let parsedMetadata: string | number = ''

            try {
                if (match?.metadata) {
                    const meta =
                        typeof match?.metadata === 'string'
                            ? JSON.parse(match?.metadata)
                            : match?.metadata
                    parsedMetadata = meta?.MULTIPLIER ?? ''
                } else if (master?.metadata) {
                    const meta =
                        typeof master?.metadata === 'string'
                            ? JSON.parse(master?.metadata)
                            : master?.metadata
                    parsedMetadata = meta?.FREQUENCY ?? ''
                }
            } catch {
                parsedMetadata = ''
            }

            const key = master?.keywordvalue ?? ''
            return {
                ...master,
                _uid: `mode-${idx}`,
                isSelected: selection[key] ?? !!match,
                keywordvalueId: match?.keywordvalueid ?? null,
                keyworddisplay: master?.keyworddisplay ?? '',
                keywordvalue: String(parsedMetadata),
                originalKeywordValue: key,
                parsedMetadata,
            } as unknown as IMasterData
        })
    }, [masterValue, productValue, selection])

    /* -------------------------------------------------------------------------- */
    /*                                 COLUMNS                                    */
    /* -------------------------------------------------------------------------- */

    const handleCheckbox = (keywordvalue: string, checked: boolean) => {
        setSelection((prev) => ({ ...prev, [keywordvalue]: checked }))
    }

    const modeColumns: IDraggableColumn<IMasterData>[] = [
        {
            key: 'selected',
            header: t('config.products.input.applicable', 'Applicable'),
            render: (item) => (
                <Checkbox
                    label=""
                    checked={item?.isSelected ?? false}
                    onChange={(e) =>
                        handleCheckbox(
                            item?.originalKeywordValue ?? '',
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
            header: t('config.products.input.modeFrequency', 'Mode Frequency'),
        },
        {
            key: 'keywordvalue',
            header: t('config.products.input.modeMultiple', 'Mode Multiple'),
        },
    ]

    /* -------------------------------------------------------------------------- */
    /*                                   SAVE                                     */
    /* -------------------------------------------------------------------------- */

    const handleSave = () => {
        if (activeSubTab === 'mode') {
            const selectedItems = masterData.filter((item) => item?.isSelected)
            const productkeywordvalues = selectedItems.map((item) => ({
                keyword: 'INPUTMODE',
                keyworddisplay: item?.keyworddisplay,
                keywordvalueId: item?.keywordvalueId ?? null,
                keywordvalue: item?.originalKeywordValue ?? '',
                metadata: JSON.stringify({
                    MULTIPLIER: Number(item?.parsedMetadata) || 0,
                }),
                regcode: regcode || null,
                addedby: getUser()?.email || null,
            }))

            replaceKeywordValue({
                lob: lob ?? '',
                sublob: sublob ?? '',
                productid: Number(productid),
                transactioncode: transactioncode ?? '',
                productkeywordvalues,
            })
        } else {
            onSave({})
        }
    }

    /* -------------------------------------------------------------------------- */
    /*                                   UI                                       */
    /* -------------------------------------------------------------------------- */

    return (
        <div className="space-y-2">
            {/* Sub-tabs Navigation */}
            <Tabs
                tabs={subTabs}
                activeTab={activeSubTab}
                onChange={(tab) => setActiveSubTab(tab as InputSubTab)}
                size="sm"
            />

            {/* Content Area */}
            {activeSubTab === 'mode' ? (
                <DraggableTable
                    columns={modeColumns}
                    data={masterData}
                    keyExtractor={(i) =>
                        (i as IMasterData & { _uid: string })._uid
                    }
                    config={{
                        enableDragDrop: true,
                        enablePagination: true,
                    }}
                    mobileConfig={{
                        titleKey: 'keyworddisplay',
                        subtitleKey: 'keywordvalue',
                    }}
                />
            ) : activeSubTab === 'life_assured' ? (
                <KeywordSectionTable
                    title={t(
                        'config.products.lifeAssuredDetails',
                        'Life Assured Details'
                    )}
                    keywordsection="INSUREDSECTION"
                    showSettings
                    onSave={(selectedItems) => {
                        onSave({
                            section: 'INSUREDSECTION',
                            items: selectedItems,
                        })
                    }}
                />
            ) : activeSubTab === 'proposer' ? (
                <KeywordSectionTable
                    title={t(
                        'config.products.proposerDetails',
                        'Proposer Details'
                    )}
                    keywordsection="PROPOSERSECTION"
                    onSave={(selectedItems) => {
                        onSave({
                            section: 'PROPOSERSECTION',
                            items: selectedItems,
                        })
                    }}
                />
            ) : activeSubTab === 'bonus_scenario' ? (
                <BonusScenarioTable />
            ) : activeSubTab === 'product_channel' ? (
                <ProductChannelTable />
            ) : null}

            {/* Action Buttons — only for tabs without their own save button */}
            {activeSubTab !== 'life_assured' &&
                activeSubTab !== 'proposer' &&
                activeSubTab !== 'bonus_scenario' &&
                activeSubTab !== 'product_channel' && (
                    <div className="flex justify-end p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                        <Button
                            onClick={handleSave}
                            icon={<Save />}
                            variant="primary"
                            className="w-full sm:w-auto"
                        >
                            {t('common.saveChanges', 'Save Changes')}
                        </Button>
                    </div>
                )}
        </div>
    )
}
