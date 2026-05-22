import { useMemo } from 'react'

import { clsx } from 'clsx'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'

import { useGetTemplateLoaderList } from '../../../services/Template/templateService'
import type {
    ITemplateLoaderItem,
    IUseLoadersSectionParams,
} from '../../../types/Template/template.types'

export const useLoadersSection = ({
    templateId,
    companycode,
}: IUseLoadersSectionParams) => {
    const { t } = useTranslation()

    // ============ FETCH LOADERS ============
    const {
        data: loaderData,
        isLoading,
        refetch: refetchLoaders,
    } = useGetTemplateLoaderList(
        {
            productid: null,
            riderid: null,
            prodtype: null,
            lob: null,
            sublob: null,
            versionid: null,
            fktemplateuid: templateId,
            companycode,
        },
        !!templateId && !!companycode
    )

    const loaders = useMemo<ITemplateLoaderItem[]>(() => {
        const raw = loaderData?.data?.response
        if (!Array.isArray(raw)) return []
        return raw
    }, [loaderData])

    // ============ TABLE COLUMNS ============
    const columns = useMemo<IDraggableColumn<ITemplateLoaderItem>[]>(
        () => [
            {
                key: 'templateloadername',
                header: t(
                    'config.template.content.loaders.name',
                    'Template Loader Name'
                ),
                render: (item: ITemplateLoaderItem) => (
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {item.templateloadername}
                    </span>
                ),
            },
            {
                key: 'loadercode',
                header: t(
                    'config.template.content.loaders.code',
                    'Loader Code'
                ),
                render: (item: ITemplateLoaderItem) => (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-xs font-mono font-semibold border border-primary-100 dark:border-primary-800/40">
                        {item.loadercode}
                    </span>
                ),
            },
            {
                key: 'sectionsmapped',
                header: t(
                    'config.template.content.loaders.sectionsMapped',
                    'Sections Mapped'
                ),
                render: (item: ITemplateLoaderItem) => (
                    <span
                        className={clsx(
                            'inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold',
                            item.sectionsmapped > 0
                                ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/40'
                                : 'bg-slate-100 dark:bg-slate-700/50 text-slate-400 dark:text-slate-500'
                        )}
                    >
                        {item.sectionsmapped}
                    </span>
                ),
            },
        ],
        [t]
    )

    const searchKeys = useMemo<(keyof ITemplateLoaderItem)[]>(
        () => ['templateloadername', 'loadercode'],
        []
    )

    return {
        t,
        loaders,
        columns,
        searchKeys,
        isLoading,
        refetchLoaders,
    }
}
