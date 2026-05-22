import React from 'react'
import { FormProvider } from 'react-hook-form'
import { PlusCircle } from 'lucide-react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Tabs } from '@/components/ui/Tabs'
import { useTranslation } from '@/context/LanguageContext'
import type { AddNewInputDrawerProps } from '../../types'
import { useAddNewInputDrawerLogic } from './useAddNewInputDrawerLogic'
import { ExistingInputTab } from './components/ExistingInputTab'
import { NewInputTab } from './components/NewInputTab'

export const AddNewInputDrawer: React.FC<AddNewInputDrawerProps> = ({
    isOpen,
    onClose,
    apiFilter,
    existingKeywords,
    isLobFlow = false,
}) => {
    const { t } = useTranslation()

    const logic = useAddNewInputDrawerLogic({
        apiFilter,
        existingKeywords,
        onClose,
        isOpen,
        isLobFlow,
    })

    const drawerTitle = apiFilter.keywordsetcode
        ? `${t('config.addInput.title', 'Add New Input')} — ${apiFilter.keywordsetcode}`
        : t('config.addInput.title', 'Add New Input')

    const mainTabs = [
        {
            id: 'existing',
            label: t('config.addInput.existingInput', 'Existing Input'),
        },
        { id: 'new', label: t('config.addInput.newInput', 'New Input') },
    ]

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={logic.handleClose}
            title={drawerTitle}
            subtitle={t(
                'config.addInput.subtitle',
                'Select existing or create new input'
            )}
            headerIcon={<PlusCircle className="w-5 h-5" />}
            size="wide"
            position="right"
            ariaLabel="Add New Input Drawer"
        >
            <FormProvider {...logic.form}>
                <div className="flex flex-col h-full">
                    <div className="px-5 pt-4 border-b border-slate-200 dark:border-slate-700">
                        <Tabs
                            tabs={mainTabs}
                            activeTab={logic.mainTab}
                            onChange={(tabId) =>
                                logic.setMainTab(tabId as 'existing' | 'new')
                            }
                            variant="underline"
                            size="md"
                        />
                    </div>

                    <div className="flex-1 overflow-y-auto min-h-0">
                        {logic.mainTab === 'existing' ? (
                            <ExistingInputTab
                                apiFilter={logic.apiFilter}
                                existingKeywords={logic.existingKeywords}
                                selectedKeys={logic.selectedExistingKeys}
                                onSelectionChange={
                                    logic.setSelectedExistingKeys
                                }
                                onSaveSuccess={() => {
                                    logic.refreshParentList()
                                    logic.handleClose()
                                }}
                                isLobFlow={isLobFlow}
                            />
                        ) : null}

                        {logic.mainTab === 'new' ? (
                            <NewInputTab
                                isListDataType={logic.isListDataType}
                                visibleSubTabs={logic.visibleSubTabs}
                                activeSubTab={logic.activeSubTab}
                                setActiveSubTab={logic.setActiveSubTab}
                                apiFilter={logic.apiFilter}
                                onSaveSuccess={() => {
                                    logic.refreshParentList()
                                }}
                                isLobFlow={isLobFlow}
                            />
                        ) : null}
                    </div>
                </div>
            </FormProvider>
        </SlidePanel>
    )
}

export default AddNewInputDrawer
