/**
 * AddApiPage - Full-page stepper form for creating/editing an API
 *
 * Layout:
 *  - Top bar: title + custom step tabs
 *  - Step content area
 *  - Bottom bar: Previous / Next / Save / Cancel
 */

import { useState } from 'react'

import { FormProvider } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useLocation } from 'react-router-dom'
import { Globe, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { toast } from '@/utils/toast'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { useAddApiForm } from './hooks/useAddApiForm'
import { useDataSources } from '../../hooks/APIconfig/useApiConfig'
import { GeneralDetailsStep } from './components/GeneralDetailsStep'
import { DataSourcesStep } from './components/DataSourcesStep'
import type { AddApiRouteState } from '../../types/apiConfig/apiConfig.types'
import type { AddApiFormData } from './schemas/addApi.schema'

const STEPS = [
    { id: 'general', label: 'General Details' },
    { id: 'datasource', label: 'Data Sources' },
] as const

export function AddApiPage() {
    const navigate = useNavigate()
    const location = useLocation()
    const queryClient = useQueryClient()
    const routeState = (location.state as AddApiRouteState) || {}
    const { editingApi = null, panelMode = 'add' } = routeState

    const handleClose = async () => {
        await queryClient.refetchQueries({ queryKey: ['apiList'] })
        navigate(-1)
    }

    const {
        t,
        form,
        isEditMode,
        endpointFields,
        encryptionFields,
        handleAddEndpoint,
        handleRemoveEndpoint,
        handleAddEncryptionRow,
        handleRemoveEncryptionRow,
        isSaving,
        handleSave,
        savedApiItem,
    } = useAddApiForm({ onClose: handleClose, editingApi, panelMode })

    // Stepper state
    const [currentStep, setCurrentStep] = useState<string>(STEPS[0].id)
    const currentIndex = STEPS.findIndex((s) => s.id === currentStep)
    const isFirstStep = currentIndex === 0
    const isLastStep = currentIndex === STEPS.length - 1
    const [visitedSteps, setVisitedSteps] = useState<Set<string>>(
        new Set([STEPS[0].id])
    )

    const goToStep = (stepId: string) => {
        setVisitedSteps((prev) => new Set([...prev, stepId]))
        setCurrentStep(stepId)
    }

    const handleNext = () => {
        if (isLastStep) return
        goToStep(STEPS[currentIndex + 1].id)
    }

    // Save API + move to next step (add mode)
    const handleSaveAndNext = () => {
        form.handleSubmit(
            async (data) => {
                await handleSave(data as unknown as AddApiFormData, {
                    skipClose: true,
                })
                toast.success(t('config.apiConfig.saved', 'Saved successfully'))
                goToStep(STEPS[currentIndex + 1].id)
            },
            (errors) => {
                const firstError = Object.values(errors)[0]
                toast.error(
                    String(
                        firstError?.message ||
                            'Please fill in all required fields'
                    )
                )
            }
        )()
    }

    // Save (update) API only, stay on current step (edit mode)
    const handleSaveOnly = () => {
        form.handleSubmit(
            async (data) => {
                await handleSave(data as unknown as AddApiFormData, {
                    skipClose: true,
                })
                toast.success(t('config.apiConfig.saved', 'Saved successfully'))
                form.reset(data as unknown as AddApiFormData)
            },
            (errors) => {
                const firstError = Object.values(errors)[0]
                toast.error(
                    String(
                        firstError?.message ||
                            'Please fill in all required fields'
                    )
                )
            }
        )()
    }

    const handlePrevious = () => {
        if (isFirstStep) return
        if (!isEditMode && currentStep === 'datasource') {
            // After first save in add mode: re-navigate as edit with the created API data
            if (savedApiItem) {
                // Re-navigate as edit mode with the actual API item from the list
                navigate('/config/api-config/add', {
                    state: {
                        editingApi: savedApiItem,
                        panelMode: 'edit',
                    },
                    replace: true,
                })
            } else {
                // Fallback: just go back to previous step
                setCurrentStep(STEPS[currentIndex - 1].id)
            }
        } else {
            setCurrentStep(STEPS[currentIndex - 1].id)
        }
    }

    // Data sources
    const [dsSearchTerm, setDsSearchTerm] = useState('')
    const [dsActiveTab, setDsActiveTab] = useState('active')
    const apicode = form.watch('code')
    const { data: activeDataSources = [] } = useDataSources(
        apicode || '',
        'ACTIVEDATASOURCE',
        !!apicode
    )
    const { data: allDataSources = [] } = useDataSources(
        apicode || '',
        'ALLDATASOURCE',
        true
    )

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
            {/* Header with step tabs */}
            <ListingHeader
                title={
                    isEditMode
                        ? t('config.apiConfig.editApi', 'Edit API')
                        : t('config.apiConfig.addNewApi', 'Add New API')
                }
                subtitle={t(
                    'config.apiConfig.addApiStepInfo',
                    `Step ${currentIndex + 1} of ${STEPS.length}`
                )}
                icon={Globe}
                iconGradient="bg-gradient-to-br from-blue-500 to-indigo-600"
                searchValue={dsSearchTerm}
                onSearchChange={setDsSearchTerm}
                searchPlaceholder={t('common.search', 'Search')}
                hiddenControls={
                    currentStep === 'datasource' && dsActiveTab === 'all'
                        ? ['filter', 'sort']
                        : ['search', 'filter', 'sort']
                }
                tabGroups={[
                    {
                        key: 'steps',
                        tabs: STEPS.map((step) => ({
                            id: step.id,
                            label: step.label,
                        })),
                        activeTab: currentStep,
                        onTabChange: (tabId) => {
                            if (visitedSteps.has(tabId)) {
                                goToStep(tabId)
                            }
                        },
                    },
                ]}
                className="sticky top-0 z-10"
            />

            {/* Step Content */}
            <main className="flex-1 px-6 py-6">
                <div>
                    <FormProvider {...form}>
                        {currentStep === 'general' ? (
                            <GeneralDetailsStep
                                endpointFields={endpointFields}
                                encryptionFields={encryptionFields}
                                onAddEndpoint={handleAddEndpoint}
                                onRemoveEndpoint={handleRemoveEndpoint}
                                onAddEncryptionRow={handleAddEncryptionRow}
                                onRemoveEncryptionRow={
                                    handleRemoveEncryptionRow
                                }
                            />
                        ) : currentStep === 'datasource' ? (
                            <DataSourcesStep
                                t={t}
                                apicode={apicode}
                                allDataSources={allDataSources}
                                activeDataSources={activeDataSources}
                                searchTerm={dsSearchTerm}
                                onSearchChange={setDsSearchTerm}
                                activeTab={dsActiveTab}
                                onActiveTabChange={setDsActiveTab}
                            />
                        ) : null}
                    </FormProvider>
                </div>
            </main>

            {/* Bottom Navigation */}
            <div className="sticky bottom-0 z-10 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]">
                <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
                    <div>
                        {!isFirstStep ? (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handlePrevious}
                            >
                                <ChevronLeft className="w-4 h-4 mr-1" />
                                {t('common.previous', 'Previous')}
                            </Button>
                        ) : (
                            <span />
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        {!isLastStep ? (
                            <>
                                {currentStep === 'general' && !isEditMode ? (
                                    /* Add mode: Save button calls API + moves to next */
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={handleSaveAndNext}
                                        loading={isSaving}
                                        disabled={isSaving}
                                    >
                                        {t('common.save', 'Save')}
                                    </Button>
                                ) : currentStep === 'general' && isEditMode ? (
                                    /* Edit mode: Save (update only) + Next (navigate only) */
                                    <>
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={handleSaveOnly}
                                            loading={isSaving}
                                            disabled={
                                                isSaving ||
                                                !form.formState.isDirty
                                            }
                                            className={
                                                !form.formState.isDirty &&
                                                !isSaving
                                                    ? 'opacity-50 cursor-not-allowed'
                                                    : ''
                                            }
                                        >
                                            {t('common.save', 'Save')}
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={handleNext}
                                        >
                                            {t('common.next', 'Next Step')}
                                            <ChevronRight className="w-4 h-4 ml-1" />
                                        </Button>
                                    </>
                                ) : (
                                    /* Other steps: just Next */
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={handleNext}
                                    >
                                        {t('common.next', 'Next Step')}
                                        <ChevronRight className="w-4 h-4 ml-1" />
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleClose}
                                >
                                    {t('common.cancel', 'Cancel')}
                                </Button>
                            </>
                        ) : (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleClose}
                            >
                                {t('common.close', 'Close')}
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
