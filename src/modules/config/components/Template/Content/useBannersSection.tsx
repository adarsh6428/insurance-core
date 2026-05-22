import { useMemo } from 'react'

import { clsx } from 'clsx'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'

import { useGetTemplateBannerList } from '../../../services/Template/templateService'
import type {
    ITemplateBannerItem,
    IUseBannersSectionParams,
} from '../../../types/Template/template.types'

export const useBannersSection = ({
    templateId,
    companycode,
}: IUseBannersSectionParams) => {
    const { t } = useTranslation()

    // ============ FETCH BANNERS ============
    const {
        data: bannerData,
        isLoading,
        refetch: refetchBanners,
    } = useGetTemplateBannerList(
        {
            fktemplateuid: templateId,
            companycode,
        },
        !!templateId && !!companycode
    )

    const banners = useMemo<ITemplateBannerItem[]>(() => {
        const raw = bannerData?.data?.response
        if (!Array.isArray(raw)) return []
        return raw
    }, [bannerData])

    // ============ TABLE COLUMNS ============
    const columns = useMemo<IDraggableColumn<ITemplateBannerItem>[]>(
        () => [
            {
                key: 'templatebannername',
                header: t(
                    'config.template.content.banners.name',
                    'Template Banner Name'
                ),
                render: (item: ITemplateBannerItem) => (
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {item.templatebannername}
                    </span>
                ),
            },
            {
                key: 'bannercode',
                header: t(
                    'config.template.content.banners.code',
                    'Banner Code'
                ),
                render: (item: ITemplateBannerItem) => (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-xs font-mono font-semibold border border-primary-100 dark:border-primary-800/40">
                        {item.bannercode}
                    </span>
                ),
            },
            {
                key: 'sectionsmapped',
                header: t(
                    'config.template.content.banners.sectionsMapped',
                    'Total Section Mapped'
                ),
                render: (item: ITemplateBannerItem) => (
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

    const searchKeys = useMemo<(keyof ITemplateBannerItem)[]>(
        () => ['templatebannername', 'bannercode'],
        []
    )

    return {
        t,
        banners,
        columns,
        searchKeys,
        isLoading,
        refetchBanners,
    }
}
