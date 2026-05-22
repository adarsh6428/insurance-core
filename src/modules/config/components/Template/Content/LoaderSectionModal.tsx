import { Layers } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Table, type Column } from '@/components/ui/Table'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import {
    saveSectionLoaderMapping,
    useGetTemplateLoaderSectionsList,
    useGetUISectionLoaderList,
} from '../../../services/Template/templateService'
import type {
    ILoaderSectionModalProps,
    IUISectionLoaderItem,
} from '../../../types/Template/template.types'

// ─── Component ───────────────────────────────────────────────────────────────

export const LoaderSectionModal: React.FC<ILoaderSectionModalProps> = ({
    isOpen,
    templateId,
    companycode,
    loaderItem,
    onClose,
    onSaveSuccess,
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const user = getUser()
    const searchForm = useForm({ defaultValues: { search: '' } })
    const [searchTerm, setSearchTerm] = useState('')

    // Sync search field with local state
    useEffect(() => {
        const subscription = searchForm.watch((value) => {
            setSearchTerm(value.search ?? '')
        })
        return () => subscription.unsubscribe()
    }, [searchForm])
    const [selectedCodes, setSelectedCodes] = useState<Set<string | number>>(
        new Set()
    )
    const [isSaving, setIsSaving] = useState(false)

    // ─── Fetch all sections for the loader ─────────────────────────────────
    const { data: sectionData, isLoading: isLoadingSections } =
        useGetUISectionLoaderList(
            {
                fktemplateuid: templateId,
                loadercontentuid: loaderItem?.loadercontentid ?? '',
                loadercode: loaderItem?.loadercode ?? '',
                companycode,
            },
            isOpen && !!loaderItem
        )

    // ─── Fetch saved (checked) section codes ────────────────────────────────
    const { data: savedSectionsData, isLoading: isLoadingSaved } =
        useGetTemplateLoaderSectionsList(
            {
                fktemplateuid: templateId,
                loadercontentuid: loaderItem?.loadercontentid ?? '',
                companycode,
            },
            isOpen && !!loaderItem
        )

    const isLoading = isLoadingSections || isLoadingSaved

    const sections = useMemo<IUISectionLoaderItem[]>(() => {
        const raw = sectionData?.data?.response
        if (!Array.isArray(raw)) return []
        return raw
    }, [sectionData])

    // ─── Pre-check saved sections on data load ──────────────────────────────
    useEffect(() => {
        const savedCodes = savedSectionsData?.data?.response
        if (Array.isArray(savedCodes) && savedCodes.length > 0) {
            setSelectedCodes(new Set(savedCodes))
        }
    }, [savedSectionsData])

    // ─── Table columns ──────────────────────────────────────────────────────
    const columns = useMemo<Column<IUISectionLoaderItem>[]>(
        () => [
            {
                key: 'moduleformcode',
                header: t(
                    'config.template.content.loaders.moduleFormCode',
                    'Module Form Code'
                ),
                render: (item: IUISectionLoaderItem) => (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 text-xs font-mono font-semibold">
                        {item.moduleformcode}
                    </span>
                ),
            },
            {
                key: 'sectionname',
                header: t(
                    'config.template.content.loaders.sectionName',
                    'Section Name'
                ),
                render: (item: IUISectionLoaderItem) => (
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {item.sectionname}
                    </span>
                ),
            },
        ],
        [t]
    )

    // ─── Searchable value extractor ─────────────────────────────────────────
    const getSearchableValue = useCallback(
        (item: IUISectionLoaderItem) =>
            `${item.moduleformcode ?? ''} ${item.sectionname ?? ''}`,
        []
    )

    // ─── Reset state on close ───────────────────────────────────────────────
    const handleClose = useCallback(() => {
        searchForm.reset({ search: '' })
        setSearchTerm('')
        setSelectedCodes(new Set())
        onClose()
    }, [onClose, searchForm])

    // ─── Save handler ───────────────────────────────────────────────────────
    const handleSave = useCallback(async () => {
        if (!loaderItem) return

        try {
            setIsSaving(true)

            await saveSectionLoaderMapping({
                loadercontentuid: loaderItem.loadercontentid,
                loadercode: loaderItem.loadercode,
                fktemplateuid: templateId,
                sectioncodes: Array.from(selectedCodes) as string[],
                companycode,
                addedby: user?.email ?? 'System',
            })

            await queryClient.invalidateQueries({
                queryKey: ['template-loader-sections-list'],
            })

            toast.success(
                t(
                    'config.template.content.loaders.sectionSaveSuccess',
                    'Sections saved successfully'
                )
            )
            onSaveSuccess?.()
            handleClose()
        } catch (error) {
            console.error('Failed to save loader sections:', error)
            toast.error(
                t(
                    'config.template.content.loaders.sectionSaveFailed',
                    'Something went wrong while saving sections'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        loaderItem,
        templateId,
        selectedCodes,
        companycode,
        user?.email,
        queryClient,
        handleClose,
        onSaveSuccess,
        t,
    ])

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={
                loaderItem?.templateloadername ?? loaderItem?.loadercode ?? ''
            }
            subtitle={loaderItem?.loadercode}
            icon={<Layers className="w-4 h-4" />}
            size="lg"
            footer={
                <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {selectedCodes.size > 0 ? (
                            <span className="inline-flex items-center gap-1.5">
                                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-bold">
                                    {selectedCodes.size}
                                </span>
                                {t(
                                    'config.template.content.loaders.sectionsSelected',
                                    'section(s) selected'
                                )}
                            </span>
                        ) : (
                            t(
                                'config.template.content.loaders.noSectionsSelected',
                                'No sections selected'
                            )
                        )}
                    </span>
                    <div className="flex items-center gap-2.5">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleClose}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleSave}
                            loading={isSaving}
                            disabled={isLoading}
                            className="min-w-20"
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="space-y-4">
                {/* Search */}
                <FormProvider {...searchForm}>
                    <RHFTextInput
                        name="search"
                        placeholder={t(
                            'config.template.content.loaders.searchSections',
                            'Search sections...'
                        )}
                        size="sm"
                    />
                </FormProvider>

                {/* Table */}
                {isLoading ? (
                    <SectionLoader padding="lg" />
                ) : (
                    <Table
                        columns={columns}
                        data={sections}
                        keyField="sectioncode"
                        selectable
                        selectedKeys={selectedCodes}
                        onSelectionChange={setSelectedCodes}
                        clientSearch={searchTerm}
                        getSearchableValue={getSearchableValue}
                        size="sm"
                        hoverable
                        emptyMessage={t(
                            'config.template.content.loaders.noSections',
                            'No sections found'
                        )}
                    />
                )}
            </div>
        </Modal>
    )
}
