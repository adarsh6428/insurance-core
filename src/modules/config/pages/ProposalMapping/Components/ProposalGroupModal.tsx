import { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus } from 'lucide-react'
import { Button, Modal } from '@/components/ui'
import { RHFTextInput, RHFToggle } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import type { KeywordGroup } from '../../../types/LobSetup'
import {
    proposalGroupSchema,
    type ProposalGroupFormData,
} from '../schemas/proposalGroup.schema'

const DEFAULT_VALUES: ProposalGroupFormData = {
    keywordgroupname: '',
    isdefault: false,
}

interface ProposalGroupModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (data: ProposalGroupFormData) => void
    isSaving: boolean
    editItem: KeywordGroup | null
}

export function ProposalGroupModal({
    isOpen,
    onClose,
    onSave,
    isSaving,
    editItem,
}: ProposalGroupModalProps) {
    const { t } = useTranslation()
    const isEditMode = !!editItem

    const form = useForm<ProposalGroupFormData>({
        resolver: zodResolver(proposalGroupSchema),
        defaultValues: DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isOpen) {
            if (editItem) {
                form.reset({
                    keywordgroupname: editItem.keywordgroupname || '',
                    isdefault: parseMetadataDefault(editItem.metadata),
                })
            } else {
                form.reset(DEFAULT_VALUES)
            }
        }
    }, [isOpen, editItem, form])

    const onValid = (data: ProposalGroupFormData) => {
        onSave(data)
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'config.proposalMapping.editTemplate',
                          'Edit Proposal Template'
                      )
                    : t(
                          'config.proposalMapping.addTemplate',
                          'Add Proposal Template'
                      )
            }
            icon={
                isEditMode ? (
                    <Pencil className="w-5 h-5" />
                ) : (
                    <Plus className="w-5 h-5" />
                )
            }
            size="md"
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
                        onClick={form.handleSubmit(onValid)}
                        loading={isSaving}
                    >
                        {isEditMode
                            ? t('common.update', 'Update')
                            : t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    <RHFTextInput
                        name="keywordgroupname"
                        label={t(
                            'config.proposalMapping.templateName',
                            'Template Name'
                        )}
                        required
                    />
                    <RHFToggle
                        name="isdefault"
                        label={t(
                            'config.proposalMapping.setAsDefault',
                            'Set as Default'
                        )}
                        description={t(
                            'config.proposalMapping.defaultDesc',
                            'Mark this template as the default for this domain.'
                        )}
                    />
                </div>
            </FormProvider>
        </Modal>
    )
}

// ============ HELPERS ============

function parseMetadataDefault(metadata: string | null | undefined): boolean {
    if (!metadata) return false
    try {
        const parsed = JSON.parse(metadata)
        return parsed?.isdefault === true
    } catch {
        return false
    }
}
