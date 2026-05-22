/**
 * RiGroupEditModal - Modal for creating/editing RI Groups
 */
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Select, SelectOption } from '@/components/ui'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getUniqueLobs } from '@/services/lobService'
import type { RIGroup, RiGroupType } from '@/types/reinsurance'
import { clsx } from 'clsx'
import { GitBranch, Save } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { RiGroupFormData } from './types'

interface RiGroupEditModalProps {
    isOpen: boolean
    group: RIGroup | null
    formData: RiGroupFormData
    formErrors: Record<string, string>
    isSaving: boolean
    onClose: () => void
    onSave: () => void
    onUpdateField: <K extends keyof RiGroupFormData>(
        field: K,
        value: RiGroupFormData[K]
    ) => void
}

// Group type options for dropdown
const GROUP_TYPE_OPTIONS: SelectOption[] = [
    { value: 'PROP', label: 'Proportional' },
    { value: 'NONPROP', label: 'Non-Proportional' },
]

export const RiGroupEditModal = ({
    isOpen,
    group,
    formData,
    formErrors,
    isSaving,
    onClose,
    onSave,
    onUpdateField,
}: RiGroupEditModalProps) => {
    const { t } = useTranslation()
    const isEditMode = !!group

    // LOB list from master data
    const { data: lobSubLobData = [], isLoading: isLoadingLob } =
        useLobSubLobMaster()
    const lobOptions = getUniqueLobs(lobSubLobData).map((lob) => ({
        value: lob.value,
        label: lob.label,
    }))

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t('reinsurance.pages.riGroups.editGroup', 'Edit RI Group')
                    : t('reinsurance.pages.riGroups.addNew', 'Add RI Group')
            }
            icon={<GitBranch className="w-5 h-5" />}
            size="lg"
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={onSave}
                        loading={isSaving}
                        icon={<Save />}
                    >
                        {isEditMode
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                {/* General Error */}
                {formErrors.general && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg">
                        <p className="text-sm text-rose-600 dark:text-rose-400">
                            {formErrors.general}
                        </p>
                    </div>
                )}

                {/* Group Type Selection (Only in Add Mode) */}
                {!isEditMode && (
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.pages.riGroups.groupType',
                                'Group Type'
                            )}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <Select
                            value={formData.groupType}
                            onChange={(val) =>
                                onUpdateField('groupType', val as RiGroupType)
                            }
                            options={GROUP_TYPE_OPTIONS}
                            placeholder={t(
                                'reinsurance.pages.riGroups.selectGroupType',
                                'Select group type...'
                            )}
                            size="md"
                        />
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Code */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('reinsurance.common.code', 'Code')}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.code}
                            onChange={(e) =>
                                onUpdateField(
                                    'code',
                                    e.target.value.toUpperCase()
                                )
                            }
                            disabled={isEditMode}
                            className={clsx(
                                'input-base w-full',
                                formErrors.code && 'input-error',
                                isEditMode && 'opacity-60 cursor-not-allowed'
                            )}
                            placeholder="e.g., GRP001"
                        />
                        {formErrors.code && (
                            <p className="mt-1 text-xs text-rose-500">
                                {formErrors.code}
                            </p>
                        )}
                    </div>

                    {/* LOB (Multi-select) */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('reinsurance.common.lob', 'Line of Business')}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <Select
                            value={
                                formData.lob
                                    ? formData.lob.split(',').filter(Boolean)
                                    : []
                            }
                            onChange={(val) => {
                                // Convert array to comma-separated string
                                const newValue = Array.isArray(val)
                                    ? val.join(',')
                                    : val || ''
                                onUpdateField('lob', newValue as string)
                            }}
                            options={lobOptions}
                            placeholder={
                                isLoadingLob
                                    ? t('common.loading', 'Loading...')
                                    : t(
                                          'reinsurance.common.selectLob',
                                          'Select Line(s) of Business'
                                      )
                            }
                            disabled={isLoadingLob}
                            searchable
                            multiSelect
                            size="md"
                            error={formErrors.lob}
                        />
                        {formErrors.lob && (
                            <p className="mt-1 text-xs text-rose-500">
                                {formErrors.lob}
                            </p>
                        )}
                    </div>

                    {/* Name */}
                    <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.tables.headers.groupName',
                                'Group Name'
                            )}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) =>
                                onUpdateField('name', e.target.value)
                            }
                            className={clsx(
                                'input-base w-full',
                                formErrors.name && 'input-error'
                            )}
                            placeholder="Enter group name3"
                        />
                        {formErrors.name && (
                            <p className="mt-1 text-xs text-rose-500">
                                {formErrors.name}
                            </p>
                        )}
                    </div>

                    {/* Effective From */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.common.effectiveFrom',
                                'Effective From'
                            )}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <DatePicker
                            value={null}
                            onChange={() => {}}
                            stringValue={formData.effectiveFrom}
                            onStringChange={(value) =>
                                onUpdateField('effectiveFrom', value)
                            }
                            placeholder={t('common.selectDate', 'Select date')}
                            size="md"
                        />
                        {formErrors.effectiveFrom && (
                            <p className="mt-1 text-xs text-rose-500">
                                {formErrors.effectiveFrom}
                            </p>
                        )}
                    </div>

                    {/* Effective To */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t(
                                'reinsurance.common.effectiveTo',
                                'Effective To'
                            )}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <DatePicker
                            value={null}
                            onChange={() => {}}
                            stringValue={formData.effectiveTo}
                            onStringChange={(value) =>
                                onUpdateField('effectiveTo', value)
                            }
                            placeholder={t('common.selectDate', 'Select date')}
                            size="md"
                        />
                        {formErrors.effectiveTo && (
                            <p className="mt-1 text-xs text-rose-500">
                                {formErrors.effectiveTo}
                            </p>
                        )}
                    </div>

                    {/* Description */}
                    <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('reinsurance.common.description', 'Description')}
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) =>
                                onUpdateField('description', e.target.value)
                            }
                            rows={3}
                            className="textarea-base w-full"
                            placeholder="Add description..."
                        />
                    </div>
                </div>
            </div>
        </Modal>
    )
}
