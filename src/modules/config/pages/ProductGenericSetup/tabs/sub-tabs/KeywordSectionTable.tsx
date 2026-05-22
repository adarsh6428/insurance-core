import { Save, Settings } from 'lucide-react'
import { useState, useMemo } from 'react'

import {
    Checkbox,
    DraggableTable,
    TooltipIconButton,
    type IDraggableColumn,
} from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import { EditKeywordDrawer } from '@/modules/config/components/EditKeywordDrawer/EditKeywordDrawer'
import {
    IKeywordSectionDetail,
    KeywordSectionTableProps,
} from '@/modules/config/types/ProductGenericSetup/types'
import type { ProductKeyword } from '@/modules/config/types'
import { useAuthStore } from '@/store/authStore'

import {
    useGetProductKeyword,
    useGetMasterKeywords,
    useReplaceProductKeyword,
} from '../../../../hooks/ProductGenericSetup/useGenericInput'

export const KeywordSectionTable: React.FC<KeywordSectionTableProps> = ({
    keywordsection,
    showSettings = false,
    onSave,
}) => {
    const { t } = useTranslation()
    const [selection, setSelection] = useState<Record<string, boolean>>({})
    const [editingKeyword, setEditingKeyword] = useState<ProductKeyword | null>(
        null
    )

    const {
        transactioncode,
        calcstep,
        companycode,
        regcode,
        lob,
        sublob,
        prodtype,
        versionid,
        productid,
    } = useAuthStore((s) => s.selectedConfig)

    /* ------------------------------ API Calls ------------------------------ */

    const isConfigReady =
        !!productid && !!lob && !!transactioncode && !!calcstep

    const { data: masterKeywords = [] } = useGetMasterKeywords(
        {
            lob: lob ?? '',
            transactioncode: transactioncode ?? '',
            calcstep: calcstep ?? '',
            sublob: sublob ?? '',
            prodtype: prodtype ?? '',
            companycode: companycode,
            regcode: regcode,
            keywordsection,
        },
        isConfigReady
    )

    const { data: productKeywords = [] } = useGetProductKeyword(
        {
            productid: String(productid),
            fieldsToMatch: ['productid'],
            riderid: null,
            lob: lob ?? '',
            transactioncode: transactioncode ?? '',
            calcstep: calcstep ?? '',
            sublob: sublob ?? '',
            prodtype: prodtype ?? '',
            companycode: companycode,
            versionid: versionid ?? '',
            keywordsection,
            keywordgroupid: [],
            isdependacy: false,
        },
        isConfigReady
    )

    // ============ MUTATION ============
    const { mutateAsync: replaceKeywords, isPending: isSaving } =
        useReplaceProductKeyword()

    /* ------------------------------ Merge Logic ------------------------------ */
    const mergedData = useMemo<IKeywordSectionDetail[]>(() => {
        if (!masterKeywords?.length) return []

        const productMap = new Map(
            productKeywords?.map((item) => [item?.keyword, item])
        )

        // Deduplicate master keywords by keyword key
        const seen = new Set<string>()
        const result: IKeywordSectionDetail[] = []
        let idx = 0

        for (const master of masterKeywords) {
            if (seen.has(master?.keyword)) continue
            seen.add(master?.keyword)

            const matchedProduct = productMap.get(master?.keyword)
            const metadataValue = matchedProduct?.metadata ?? master?.metadata

            result.push({
                ...master,
                ...matchedProduct,
                isselected: selection[master?.keyword] ?? !!matchedProduct,
                keyworddisplay:
                    matchedProduct?.keyworddisplay ??
                    master?.keyworddisplay ??
                    '',
                keysequence:
                    matchedProduct?.keysequence ?? master?.keysequence ?? 0,
                keywordsection:
                    matchedProduct?.keywordsection ??
                    master?.keywordsection ??
                    '',
                metadata:
                    typeof metadataValue === 'string'
                        ? metadataValue
                        : metadataValue
                          ? JSON.stringify(metadataValue)
                          : '',
                _uid: `${keywordsection}-${idx}`,
            } as IKeywordSectionDetail)
            idx++
        }

        return result
    }, [masterKeywords, productKeywords, selection, keywordsection])

    /* ------------------------------ Handlers ------------------------------ */

    const handleCheckbox = (keyword: string, checked: boolean) => {
        setSelection((prev) => ({
            ...prev,
            [keyword]: checked,
        }))
    }

    /* ------------------------------ Columns ------------------------------ */

    const columns: IDraggableColumn<IKeywordSectionDetail>[] = [
        {
            key: 'isselected',
            header: '',
            render: (item) => (
                <Checkbox
                    label=""
                    checked={item?.isselected ?? false}
                    onChange={(e) =>
                        handleCheckbox(item?.keyword, e.target.checked)
                    }
                    className="w-4 h-4"
                />
            ),
            className: 'w-12 text-center',
        },
        {
            key: 'keyword',
            header: t('config.products.input.keywordId', 'Keyword ID'),
        },
        {
            key: 'keywordcaption',
            header: t(
                'config.products.input.keywordCaption',
                'Keyword Caption'
            ),
        },
        {
            key: 'keywordtype',
            header: t('config.products.input.keywordType', 'Keyword Type'),
        },
        ...(showSettings
            ? [
                  {
                      key: 'settings' as const,
                      header: '',
                      render: (item: IKeywordSectionDetail) =>
                          item?.isselected ? (
                              <TooltipIconButton
                                  tooltip={t(
                                      'config.products.input.settings',
                                      'Settings'
                                  )}
                                  icon={<Settings className="w-4 h-4" />}
                                  onClick={() =>
                                      setEditingKeyword(
                                          item as unknown as ProductKeyword
                                      )
                                  }
                              />
                          ) : null,
                      className: 'w-12 text-center',
                  },
              ]
            : []),
    ]

    /* ------------------------------ Save Handler ------------------------------ */

    const handleSave = async () => {
        const selectedItems = mergedData.filter((item) => item?.isselected)
        if (!selectedItems.length) {
            toast.warning(
                t(
                    'config.products.input.selectAtLeastOneKeyword',
                    'Please select at least one keyword before saving'
                )
            )
            return
        }
        await replaceKeywords({
            selectedItems,
            keywordsection,
        })
        onSave?.(selectedItems)
    }

    /* ------------------------------ API Filter for Edit Drawer ------------------------------ */

    const apiFilter = useMemo(
        () => ({
            productid: productid ?? null,
            fieldsToMatch: null,
            riderid: null,
            lob: lob ?? null,
            transactioncode: transactioncode ?? '',
            calcstep: calcstep ?? '',
            sublob: sublob ?? null,
            prodtype: prodtype ?? null,
            companycode: companycode ?? '',
            versionid: versionid ?? null,
            keywordsection,
            keywordgroupid: [],
            isdependacy: false,
            keyword: null,
        }),
        [
            productid,
            lob,
            transactioncode,
            calcstep,
            sublob,
            prodtype,
            companycode,
            versionid,
            keywordsection,
        ]
    )

    /* ------------------------------ Render ------------------------------ */

    return (
        <div className="space-y-2">
            <DraggableTable
                columns={columns}
                key={keywordsection}
                data={mergedData}
                keyExtractor={(i) => `${i?.keyword}-${i?.isselected}`}
                config={{
                    enableDragDrop: true,
                    enablePagination: true,
                }}
                mobileConfig={{
                    titleKey: 'keyword',
                    subtitleKey: 'keywordcaption',
                }}
            />
            <div className="flex justify-end p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
                <Button
                    onClick={handleSave}
                    icon={<Save />}
                    variant="primary"
                    className="w-full sm:w-auto"
                    loading={isSaving}
                    disabled={isSaving}
                >
                    {t('common.saveChanges', 'Save Changes')}
                </Button>
            </div>

            {showSettings && (
                <EditKeywordDrawer
                    isOpen={!!editingKeyword}
                    onClose={() => setEditingKeyword(null)}
                    editingKeyword={editingKeyword}
                    apiFilter={apiFilter}
                />
            )}
        </div>
    )
}
