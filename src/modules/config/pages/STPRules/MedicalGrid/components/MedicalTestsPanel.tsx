import { useCallback, useEffect, useMemo } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FlaskConical, Loader2, Plus } from 'lucide-react'

import { Button } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'

import type { IKeywordValueItem } from '../../../../types/UW/uwRates.types'
import type { IMedicalTestsPanelProps } from '../../../../types/STPRules/medicalGrid.types'
import {
    addMedicalTestSchema,
    type AddMedicalTestFormData,
    ADD_MEDICAL_TEST_DEFAULT_VALUES,
} from '../../../../schemas/addMedicalTest.schema'

// ============ Component ============

export function MedicalTestsPanel({
    isOpen,
    onClose,
    tests,
    isLoading,
    onSaveNewTest,
    isSavingTest = false,
    isAddModalOpen,
    onOpenAddModal,
    onCloseAddModal,
}: IMedicalTestsPanelProps) {
    const { t } = useTranslation()

    const form = useForm<AddMedicalTestFormData>({
        resolver: zodResolver(addMedicalTestSchema),
        defaultValues: ADD_MEDICAL_TEST_DEFAULT_VALUES,
    })

    // Reset form when modal opens
    useEffect(() => {
        if (isAddModalOpen) {
            form.reset(ADD_MEDICAL_TEST_DEFAULT_VALUES)
        }
    }, [isAddModalOpen, form])

    const handleClose = useCallback(() => {
        onClose()
    }, [onClose])

    const onValid = useCallback(
        async (data: AddMedicalTestFormData) => {
            if (!onSaveNewTest) return
            await onSaveNewTest(data.testCode, data.testName)
            onCloseAddModal()
        },
        [onSaveNewTest, onCloseAddModal]
    )

    const columns: IDraggableColumn<IKeywordValueItem>[] = useMemo(
        () => [
            {
                key: 'keywordvalue',
                header: t('config.stp.medicalGrid.testCode', 'Test Code'),
                sortable: true,
                minWidth: '200px',
            },
            {
                key: 'keyworddisplay',
                header: t('config.stp.medicalGrid.testName', 'Test Name'),
                sortable: true,
                minWidth: '200px',
                render: (item: IKeywordValueItem) =>
                    item.keyworddisplay || item.keywordvalue,
            },
        ],
        [t]
    )

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={handleClose}
            title={t('config.stp.medicalGrid.medicalTests', 'Medical Tests')}
            headerIcon={<FlaskConical className="w-5 h-5" />}
            subtitle={t(
                'config.stp.medicalGrid.medicalTestsSubtitle',
                'View and manage available medical tests'
            )}
            size="xl"
            contentClassName="px-4 sm:px-6 lg:px-5 py-6"
        >
            <DraggableTable<IKeywordValueItem>
                columns={columns}
                data={tests}
                keyExtractor={(item) => item.keywordvalue}
                loading={isLoading}
                stickyHeader
                emptyMessage={t(
                    'config.stp.medicalGrid.noTestsAvailable',
                    'No medical tests available'
                )}
                config={{
                    enableDragDrop: false,
                    enableSearch: true,
                }}
                searchPlaceholder={t(
                    'config.stp.medicalGrid.searchTests',
                    'Search by code or name...'
                )}
                searchKeys={['keywordvalue', 'keyworddisplay']}
                toolbarExtra={
                    onSaveNewTest ? (
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Plus className="w-4 h-4" />}
                            onClick={onOpenAddModal}
                        >
                            {t(
                                'config.stp.medicalGrid.addMedicalTest',
                                'Add Medical Test'
                            )}
                        </Button>
                    ) : undefined
                }
            />

            {/* Add Medical Test Modal */}
            <Modal
                isOpen={isAddModalOpen}
                onClose={onCloseAddModal}
                title={t(
                    'config.stp.medicalGrid.addMedicalTest',
                    'Add Medical Test'
                )}
                icon={<FlaskConical className="w-4 h-4" />}
                headerVariant="gradient"
                size="lg"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onCloseAddModal}
                            disabled={isSavingTest}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={form.handleSubmit(onValid)}
                            disabled={isSavingTest}
                            icon={
                                isSavingTest ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : undefined
                            }
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                }
            >
                <FormProvider {...form}>
                    <div className="grid grid-cols-2 gap-4">
                        <RHFTextInput
                            name="testCode"
                            label={t(
                                'config.stp.medicalGrid.testCode',
                                'Test Code'
                            )}
                            placeholder={t('common.enterValue', 'Enter Value')}
                            required
                        />
                        <RHFTextInput
                            name="testName"
                            label={t(
                                'config.stp.medicalGrid.testName',
                                'Test Name'
                            )}
                            placeholder={t('common.enterValue', 'Enter Value')}
                            required
                        />
                    </div>
                </FormProvider>
            </Modal>
        </SlidePanel>
    )
}
