import { useState, useCallback } from 'react'
import { FormProvider } from 'react-hook-form'
import { Loader2, Rows, FlaskConical } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import type { SelectedConfig } from '@/store/authStore'
import { storage } from '@/hooks/useStorage'

import { useUWAddRowForm } from '../../../hooks/UW/useUWAddRowForm'
import { RowFormFields } from './components/RowFormFields'
import { ProductTestingPage } from '../../ProductTestingV1/ProductTestingV1Page'
import type { IUWAddRowPanelProps } from '../../../types/UW/UWAddRow.types'

export function UWAddRowPanel({
    isOpen,
    onClose,
    editingRow,
}: IUWAddRowPanelProps) {
    const { t } = useTranslation()
    const { selectedConfig, setSelectedConfig } = useAuthStore()
    const [isTestingOpen, setIsTestingOpen] = useState(false)

    const {
        dynamicFields,
        isDependencyLoading,
        isEditMode,
        form,
        fields,
        handleSave,
        handleTesting,
        isSaving,
    } = useUWAddRowForm(isOpen, onClose, editingRow)

    // Sync product info from sessionStorage into auth store before opening testing
    const openTesting = useCallback(() => {
        const sessionConfig =
            storage.getData<Partial<SelectedConfig>>('selectedConfig')
        // Merge session values into selectedConfig so ProductTestingPage can use them
        if (!selectedConfig.productid && sessionConfig?.productid) {
            setSelectedConfig({
                ...selectedConfig,
                productid: sessionConfig.productid ?? selectedConfig.productid,
                productname:
                    sessionConfig.productname ?? selectedConfig.productname,
                lob: sessionConfig.lob ?? selectedConfig.lob,
                sublob: sessionConfig.sublob ?? selectedConfig.sublob,
                transactioncode:
                    sessionConfig.transactioncode ??
                    selectedConfig.transactioncode,
                calcstep: sessionConfig.calcstep ?? selectedConfig.calcstep,
            })
        }
        handleTesting()
        setIsTestingOpen(true)
    }, [selectedConfig, setSelectedConfig, handleTesting])

    return (
        <>
            <SlidePanel
                isOpen={isOpen}
                onClose={onClose}
                title={
                    isEditMode
                        ? t('config.uw.editRow', 'Edit Row')
                        : t('config.uw.addRow', 'Add Row')
                }
                size="xl"
                position="right"
                footer={
                    <div className="flex items-center justify-between">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onClose}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={openTesting}
                                disabled={isSaving || isDependencyLoading}
                                icon={<FlaskConical className="w-4 h-4" />}
                            >
                                {t('common.testing', 'Testing')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleSave}
                                disabled={isSaving || isDependencyLoading}
                                icon={
                                    isSaving ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Rows className="w-4 h-4" />
                                    )
                                }
                            >
                                {isSaving
                                    ? t('common.saving', 'Saving...')
                                    : isEditMode
                                      ? t('common.update', 'Update')
                                      : t(
                                            'config.rateTables.addRows',
                                            'Add Rows'
                                        )}
                            </Button>
                        </div>
                    </div>
                }
            >
                <div className="p-4 space-y-4">
                    {isDependencyLoading ? (
                        <SectionLoader />
                    ) : dynamicFields.length === 0 ? (
                        <div className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">
                            {t(
                                'config.uw.noFieldsFound',
                                'No fields found for this rate table.'
                            )}
                        </div>
                    ) : (
                        <FormProvider {...form}>
                            <RowFormFields
                                dynamicFields={dynamicFields}
                                formFields={fields}
                                isSaving={isSaving}
                            />
                        </FormProvider>
                    )}
                </div>
            </SlidePanel>

            <SlidePanel
                isOpen={isTestingOpen}
                onClose={() => setIsTestingOpen(false)}
                title={t('common.testing', 'Testing')}
                size="xl"
                position="right"
            >
                <div className="p-4">
                    <ProductTestingPage />
                </div>
            </SlidePanel>
        </>
    )
}
