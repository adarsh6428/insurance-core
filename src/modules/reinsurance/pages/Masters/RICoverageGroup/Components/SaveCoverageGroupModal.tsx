/**
 * SaveCoverageGroupModal - Modal for creating/editing/cloning Coverage Groups
 */
import { useState, useEffect } from 'react'
import { Save, X, Layers, Copy } from 'lucide-react'
import { Button, Modal, Select, Input, SectionLoader } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getUniqueLobs } from '@/services/lobService'
import { useAuthStore } from '@/store'
import type { RICoverageGroupItem } from '@/services/reinsurance'

interface ISaveCoverageGroupModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
    editData?: RICoverageGroupItem | null
    cloneSource?: RICoverageGroupItem | null
}

export function SaveCoverageGroupModal({
    isOpen,
    onClose,
    onSuccess,
    editData,
    cloneSource,
}: ISaveCoverageGroupModalProps) {
    const { t } = useTranslation()
    const { user } = useAuthStore()

    const isEditMode = !!editData && !cloneSource
    const isCloneMode = !!cloneSource

    const [isSubmitting, setIsSubmitting] = useState(false)
    const [cloneStep, setCloneStep] = useState<'creating' | 'copying' | null>(
        null
    )

    const { data: lobSubLobData = [], isLoading: isLoadingLOB } =
        useLobSubLobMaster()

    const [coverageGroupCode, setCoverageGroupCode] = useState('')
    const [coverageGroupName, setCoverageGroupName] = useState('')
    const [selectedLOB, setSelectedLOB] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

    useEffect(() => {
        if (isOpen) {
            if (isCloneMode && cloneSource) {
                setCoverageGroupCode('RI_')
                setCoverageGroupName(`Copy of ${cloneSource.coverageGroupName}`)
                setSelectedLOB(cloneSource.lineOfBusiness)
            } else if (editData) {
                setCoverageGroupCode(editData.coverageGroupCode)
                setCoverageGroupName(editData.coverageGroupName)
                setSelectedLOB(editData.lineOfBusiness)
            } else {
                resetForm()
            }
            setError(null)
            setFieldErrors({})
            setCloneStep(null)
        }
    }, [isOpen, editData, cloneSource])

    const resetForm = () => {
        setCoverageGroupCode('RI_')
        setCoverageGroupName('')
        setSelectedLOB('')
    }

    const validateForm = (): boolean => {
        const errors: Record<string, string> = {}

        if (!coverageGroupCode.trim() || coverageGroupCode.trim() === 'RI_') {
            errors.coverageGroupCode = t(
                'reinsurance.pages.riCoverageGroup.addModal.errorCode',
                'Coverage Group Code is required'
            )
        } else if (!coverageGroupCode.startsWith('RI_')) {
            errors.coverageGroupCode = t(
                'reinsurance.pages.riCoverageGroup.addModal.errorCodePrefix',
                'Coverage Group Code must start with RI_'
            )
        }

        if (!coverageGroupName.trim()) {
            errors.coverageGroupName = t(
                'reinsurance.pages.riCoverageGroup.addModal.errorName',
                'Coverage Group Name is required'
            )
        }

        if (!selectedLOB) {
            errors.lob = t(
                'reinsurance.pages.riCoverageGroup.addModal.errorLOB',
                'Line of Business is required'
            )
        }

        setFieldErrors(errors)
        return Object.keys(errors).length === 0
    }

    const handleSubmit = async () => {
        if (!validateForm()) {
            return
        }

        setIsSubmitting(true)
        setError(null)

        try {
            const { regcode, companycode } = getSelectedConfig()
            const newCode = coverageGroupCode.trim().toUpperCase()

            // Step 1: Save / create the coverage group
            if (isCloneMode) {
                setCloneStep('creating')
            }

            const payload: Record<string, unknown> = {
                coverageGroupCode: newCode,
                coverageGroupName: coverageGroupName.trim(),
                lob: selectedLOB,
                regcode,
                companycode,
                addedby:
                    isEditMode && editData
                        ? editData.addedBy
                        : user?.email || '',
            }

            if (isEditMode && editData) {
                payload.coveragegroupmasteruid = editData.coveragegroupmasteruid
                payload.updatedby = user?.email || ''
            }

            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.SAVE_RI_COVERAGE_GROUP,
                payload
            )

            if (response.data?.statusCode !== 200) {
                throw new Error(
                    response.data?.message?.[0]?.value ||
                        'Failed to save coverage group'
                )
            }

            // Step 2: Copy mappings from source (clone mode only)
            if (isCloneMode && cloneSource) {
                setCloneStep('copying')

                const mappingResponse = await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP_MAPPING,
                    {
                        coveragegroupcode: cloneSource.coverageGroupCode,
                        regcode,
                        companycode,
                    }
                )

                const sourceMappings: Record<string, unknown>[] =
                    mappingResponse.data?.response || []

                if (sourceMappings.length > 0) {
                    const mappings = sourceMappings.map((m) => ({
                        coveragegroupcode: newCode,
                        coveragecode: m.coveragecode,
                        siinclusion: m.siinclusion,
                        pmlpercentage: m.pmlpercentage,
                    }))

                    await apiClient.post(
                        API_ENDPOINTS.REINSURANCE
                            .SAVE_RI_COVERAGE_GROUP_MAPPING,
                        {
                            coveragegroupcode: newCode,
                            mappings,
                            regcode,
                            companycode,
                        }
                    )
                }
            }

            onSuccess()
            onClose()
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : t(
                          'reinsurance.pages.riCoverageGroup.addModal.error',
                          'Failed to save coverage group'
                      )
            )
        } finally {
            setIsSubmitting(false)
            setCloneStep(null)
        }
    }

    const lobOptions = getUniqueLobs(lobSubLobData).map((lob) => ({
        label: lob.label,
        value: lob.value,
    }))

    const modalTitle = isCloneMode
        ? t(
              'reinsurance.pages.riCoverageGroup.cloneModal.title',
              'Clone Coverage Group'
          )
        : isEditMode
          ? t(
                'reinsurance.pages.riCoverageGroup.editModal.title',
                'Edit Coverage Group'
            )
          : t(
                'reinsurance.pages.riCoverageGroup.addModal.title',
                'Add Coverage Group'
            )

    const submitLabel = isCloneMode
        ? t('common.clone', 'Clone')
        : isEditMode
          ? t('common.update', 'Update')
          : t('common.save', 'Save')

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={modalTitle}
            icon={isCloneMode ? <Copy /> : <Layers />}
            size="lg"
        >
            <div className="space-y-6">
                {isLoadingLOB ? (
                    <SectionLoader size="md" />
                ) : (
                    <>
                        {/* Clone step progress indicator */}
                        {isCloneMode && cloneStep && (
                            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg text-sm text-blue-600 dark:text-blue-400 flex items-center gap-2">
                                <div className="w-4 h-4 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin shrink-0" />
                                {cloneStep === 'creating'
                                    ? t(
                                          'reinsurance.pages.riCoverageGroup.cloneModal.creating',
                                          'Creating group...'
                                      )
                                    : t(
                                          'reinsurance.pages.riCoverageGroup.cloneModal.copying',
                                          'Copying mappings...'
                                      )}
                            </div>
                        )}

                        {/* Coverage Group Code */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.addModal.code',
                                    'Coverage Group Code'
                                )}
                                <span className="text-red-500 ml-1">*</span>
                            </label>
                            <Input
                                type="text"
                                value={coverageGroupCode}
                                onChange={(e) => {
                                    const value = e.target.value.toUpperCase()
                                    if (
                                        value.startsWith('RI_') ||
                                        value === 'RI' ||
                                        value === 'R' ||
                                        value === ''
                                    ) {
                                        setCoverageGroupCode(
                                            value === '' || value.length < 3
                                                ? 'RI_'
                                                : value
                                        )
                                    } else if (!value.startsWith('RI_')) {
                                        setCoverageGroupCode('RI_' + value)
                                    }
                                    setFieldErrors((prev) => ({
                                        ...prev,
                                        coverageGroupCode: '',
                                    }))
                                }}
                                placeholder={t(
                                    'reinsurance.pages.riCoverageGroup.addModal.codePlaceholder',
                                    'e.g., RI_FIRE_GRP'
                                )}
                                error={fieldErrors.coverageGroupCode}
                                disabled={isEditMode}
                            />
                            {!fieldErrors.coverageGroupCode && (
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    {isEditMode
                                        ? t(
                                              'reinsurance.pages.riCoverageGroup.editModal.codeHelp',
                                              'Coverage Group Code cannot be changed'
                                          )
                                        : t(
                                              'reinsurance.pages.riCoverageGroup.addModal.codeHelp',
                                              'Must start with RI_ and will be converted to uppercase'
                                          )}
                                </p>
                            )}
                        </div>

                        {/* Coverage Group Name */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.addModal.name',
                                    'Coverage Group Name'
                                )}
                                <span className="text-red-500 ml-1">*</span>
                            </label>
                            <Input
                                type="text"
                                value={coverageGroupName}
                                onChange={(e) => {
                                    setCoverageGroupName(e.target.value)
                                    setFieldErrors((prev) => ({
                                        ...prev,
                                        coverageGroupName: '',
                                    }))
                                }}
                                placeholder={t(
                                    'reinsurance.pages.riCoverageGroup.addModal.namePlaceholder',
                                    'e.g., Fire Insurance Group'
                                )}
                                error={fieldErrors.coverageGroupName}
                            />
                        </div>

                        {/* Line of Business */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.addModal.lob',
                                    'Line of Business'
                                )}
                                <span className="text-red-500 ml-1">*</span>
                                {isCloneMode && (
                                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-2 font-normal">
                                        {t(
                                            'reinsurance.pages.riCoverageGroup.cloneModal.lobLocked',
                                            '(locked — must match source for mappings)'
                                        )}
                                    </span>
                                )}
                            </label>
                            <Select
                                value={selectedLOB}
                                onChange={(value) => {
                                    setSelectedLOB(value as string)
                                    setFieldErrors((prev) => ({
                                        ...prev,
                                        lob: '',
                                    }))
                                }}
                                options={lobOptions}
                                placeholder={t(
                                    'reinsurance.pages.riCoverageGroup.addModal.lobPlaceholder',
                                    'Select Line of Business...'
                                )}
                                searchable
                                error={fieldErrors.lob}
                                disabled={isCloneMode}
                            />
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
                                {error}
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-slate-700">
                <Button
                    variant="outline"
                    onClick={onClose}
                    disabled={isSubmitting}
                    icon={<X />}
                >
                    {t('common.cancel', 'Cancel')}
                </Button>
                <Button
                    variant="primary"
                    onClick={handleSubmit}
                    disabled={isSubmitting || isLoadingLOB}
                    loading={isSubmitting}
                    icon={isCloneMode ? <Copy /> : <Save />}
                >
                    {submitLabel}
                </Button>
            </div>
        </Modal>
    )
}
