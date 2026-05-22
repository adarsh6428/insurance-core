import { Settings, ClipboardList, Loader2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { DraggableTable, type IDraggableColumn } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import type {
    ITabProps,
    IPtPptRow,
} from '@/modules/config/types/ProductGenericSetup/types'
import type { RateTableData } from '@/modules/config/types'
import RateTableSidePanel from '@/modules/config/pages/RateTable/RateTableSidePanel'

import {
    usePtPptConfigList,
    usePtPptTableData,
} from '../../../hooks/ProductGenericSetup/usePtPptMaster'

export const PTPPTMaster: React.FC<ITabProps> = () => {
    const { t } = useTranslation()
    const [isSidePanelOpen, setIsSidePanelOpen] = useState(false)

    /* ------------------------------ API Calls ------------------------------ */

    const { data: configList = [], isLoading: isConfigLoading } =
        usePtPptConfigList()

    const ptPptConfig = configList[0]

    const { data: tableResponse, isLoading: isDataLoading } = usePtPptTableData(
        ptPptConfig?.ratetabletypeuid ?? null,
        ptPptConfig?.ratetabledetailuid ?? null
    )

    const data = useMemo<IPtPptRow[]>(() => {
        const rateData = tableResponse?.ratedata ?? []
        return rateData.map((item: RateTableData, index: number) => ({
            rowId: String(item.rowid ?? item.rowindex ?? index + 1),
            prPt: String(item.pr_pt ?? item.prpt ?? ''),
            displayPrPt: String(item.display_pr_pt ?? item.displayprpt ?? ''),
            prPpt: String(item.pr_ppt ?? item.prppt ?? ''),
            displayPrPpt: String(
                item.display_pr_ppt ?? item.displayprppt ?? ''
            ),
            sequence: Number(item.sequence ?? index + 1),
            ...item,
        }))
    }, [tableResponse])

    /* ------------------------------ Columns ------------------------------ */

    const columns: IDraggableColumn<IPtPptRow>[] = [
        {
            key: 'rowId',
            header: t('config.products.ptPpt.rowId', 'Row ID'),
        },
        {
            key: 'PR_PT',
            header: t('config.products.ptPpt.prPt', 'Pr_Pt'),
        },
        {
            key: 'DISPLAY_PR_PT',
            header: t('config.products.ptPpt.displayPrPt', 'Display_Pr_Pt'),
        },
        {
            key: 'PR_PPT',
            header: t('config.products.ptPpt.prPpt', 'Pr_Ppt'),
        },
        {
            key: 'DISPLAY_PR_PPT',
            header: t('config.products.ptPpt.displayPrPpt', 'Display_Pr_Ppt'),
        },
    ]

    /* ------------------------------ Loading ------------------------------ */

    // Show loading if first API is loading, or if we have a config but second API hasn't resolved yet
    const isWaitingForTableData =
        !!ptPptConfig?.ratetabletypeuid && !tableResponse
    const isLoading = isConfigLoading || isDataLoading || isWaitingForTableData

    /* ------------------------------ Content ------------------------------ */

    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                </div>
            )
        }

        if (data?.length === 0) {
            return (
                <div className="space-y-2">
                    <div className="flex flex-col items-center justify-center py-16 px-6 border border-dashed border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50/50 dark:bg-slate-800/30">
                        <div className="w-14 h-14 rounded-2xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4">
                            <ClipboardList className="w-7 h-7 text-primary-500 dark:text-primary-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                            {t(
                                'config.products.ptPpt.masterSetupPending',
                                'Master Setup Pending'
                            )}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-md mb-6">
                            {t(
                                'config.products.ptPpt.masterSetupDescription',
                                "In this setup, you'll be able to define the parameters that influence PT/PPT values and add corresponding entries to the table."
                            )}
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Settings className="w-4 h-4" />}
                            onClick={() => setIsSidePanelOpen(true)}
                        >
                            {t(
                                'config.products.ptPpt.configureMaster',
                                'Configure Master Setup'
                            )}
                        </Button>
                    </div>
                </div>
            )
        }

        return (
            <div className="space-y-2">
                <div className="flex justify-end">
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Settings className="w-4 h-4" />}
                        onClick={() => setIsSidePanelOpen(true)}
                    >
                        {t(
                            'config.products.ptPpt.setupMaster',
                            'Setup Pt/Ppt Master'
                        )}
                    </Button>
                </div>

                <DraggableTable<IPtPptRow>
                    columns={columns}
                    data={data}
                    keyExtractor={(item) => item.rowId}
                    config={{
                        enableDragDrop: true,
                        enablePagination: true,
                    }}
                    mobileConfig={{
                        titleKey: t(
                            'config.products.ptPpt.ptPptMaster',
                            'Pt/Ppt Master'
                        ),
                        subtitleKey: t(
                            'config.products.ptPpt.masterSetupDescription',
                            'Master Setup Description'
                        ),
                    }}
                />
            </div>
        )
    }

    /* ------------------------------ Render ------------------------------ */

    return (
        <>
            {renderContent()}

            <RateTableSidePanel
                isOpen={isSidePanelOpen}
                onClose={() => setIsSidePanelOpen(false)}
                panelMode="edit"
                source="ptpptmaster"
                editingRateTable={{
                    ratetableid: 'e105bed6-06e5-11f0-b721-57b9893627c8',
                    ratetabletypeuid: 'e105bed6-06e5-11f0-b721-57b9893627c8',
                    ratetabledetailuid: '',
                    ratetablename: 'ptpptmaster',
                    productid: 0,
                    status: 'ACTIVE',
                    fromeffectivedate: '',
                    toeffectivedate: null,
                    ismaxmatch: false,
                    addedby: '',
                    addeddate: '',
                    istemplate: true,
                }}
            />
        </>
    )
}
