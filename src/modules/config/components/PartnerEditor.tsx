/**
 * Partner Editor - Modal for creating/editing partners
 * Basic partner identification fields only.
 * Legal Entity, Contacts, and Agreement are in the Attribute Panel stepper.
 */

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import type {
    IPartnerEditorProps,
    IPartnerFormData,
} from '../types/partner.types'
import {
    useCreatePartner,
    useUpdatePartner,
    usePartnerList,
} from '../hooks/usePartnerConfig'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import clsx from 'clsx'

// ============================================================================
// Constants
// ============================================================================

const INITIAL_FORM_DATA: IPartnerFormData = {
    partnername: '',
    partnercode: '',
    partnerkey: '',
    channeltype: '',
    companycode: '',
    effectivefromepoch: '',
    effectivetoepoch: '',
    fullLegalName: '',
    tradeName: '',
    registrationNumber: '',
    entityActivity: '',
    licenseId: '',
    licenseIssueDate: '',
    licenseExpiryDate: '',
    taxId: '',
    jurisdiction: '',
    nationalAddress: '',
    websiteUrl: '',
    contacts: [],
    insurerCode: '',
    partnerType: '',
    operationalStatus: '',
    renewalDate: '',
    agreementType: '',
    commissionModelRef: '',
}

// ============================================================================
// Main Component
// ============================================================================

export const PartnerEditor: React.FC<IPartnerEditorProps> = ({
    isOpen,
    onClose,
    onSave,
    editPartner,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { showSuccess, showError } = useFeedbackContext()
    const createMutation = useCreatePartner()
    const updateMutation = useUpdatePartner()
    const { data: partners } = usePartnerList()
    const isEditing = !!editPartner

    const [formData, setFormData] =
        useState<IPartnerFormData>(INITIAL_FORM_DATA)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [copyFromId, setCopyFromId] = useState<string>('')

    useEffect(() => {
        if (editPartner) {
            setFormData({
                ...INITIAL_FORM_DATA,
                partnername: editPartner.partnername || '',
                partnercode: editPartner.partnercode || '',
                partnerkey: editPartner.partnerkey || '',
                channeltype: editPartner.channeltype || '',
                companycode: editPartner.companycode || '',
                effectivefromepoch: editPartner.effectivefromepoch
                    ? new Date(editPartner.effectivefromepoch * 1000)
                          .toISOString()
                          .split('T')[0]
                    : '',
                effectivetoepoch: editPartner.effectivetoepoch
                    ? new Date(editPartner.effectivetoepoch * 1000)
                          .toISOString()
                          .split('T')[0]
                    : '',
            })
        } else {
            setFormData(INITIAL_FORM_DATA)
        }
        setErrors({})
    }, [editPartner, isOpen])

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {}
        if (!formData.partnername.trim()) {
            newErrors.partnername = t(
                'config.partner.errors.nameRequired',
                'Partner name is required'
            )
        }
        if (isEditing && !formData.partnercode.trim()) {
            newErrors.partnercode = t(
                'config.partner.errors.codeRequired',
                'Partner code is required'
            )
        }
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSave = async () => {
        if (!validate()) return

        try {
            if (isEditing && editPartner) {
                await updateMutation.mutateAsync({
                    partnerid: editPartner.partnerid,
                    partnername: formData.partnername,
                    effectivefromepoch: formData.effectivefromepoch
                        ? Math.floor(
                              new Date(formData.effectivefromepoch).getTime() /
                                  1000
                          )
                        : null,
                    effectivetoepoch: formData.effectivetoepoch
                        ? Math.floor(
                              new Date(formData.effectivetoepoch).getTime() /
                                  1000
                          )
                        : null,
                    metadata: editPartner.metadata || undefined,
                })
                showSuccess(
                    t(
                        'config.partner.updateSuccess',
                        'Partner updated successfully'
                    )
                )
            } else {
                const newPartnerId = await createMutation.mutateAsync({
                    partnername: formData.partnername,
                    partnercode:
                        formData.partnercode ||
                        formData.partnername
                            .replace(/\s+/g, '')
                            .substring(0, 50)
                            .toUpperCase(),
                })
                showSuccess(
                    t(
                        'config.partner.createSuccess',
                        'Partner created successfully'
                    )
                )
                onSave()
                navigate(`/config/partner-config/${newPartnerId}/attributes`)
                return
            }
            onSave()
        } catch {
            showError(
                isEditing
                    ? t(
                          'config.partner.updateError',
                          'Failed to update partner'
                      )
                    : t(
                          'config.partner.createError',
                          'Failed to create partner'
                      )
            )
        }
    }

    const isSaving = createMutation.isPending || updateMutation.isPending

    const updateField = (field: keyof IPartnerFormData, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }))
        if (errors[field]) {
            setErrors((prev) => {
                const next = { ...prev }
                delete next[field]
                return next
            })
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditing
                    ? t('config.partner.editTitle', 'Edit Partner')
                    : 'Add New Partner'
            }
            size="lg"
            footer={
                isEditing ? (
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="outline"
                            onClick={onClose}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button onClick={handleSave} disabled={isSaving}>
                            {isSaving && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            {t('common.update', 'Update')}
                        </Button>
                    </div>
                ) : undefined
            }
        >
            <div className={clsx('space-y-4', !isEditing && 'px-4 pb-4')}>
                {isEditing ? (
                    <>
                        <div className="flex flex-col gap-4">
                            <Input
                                label={t(
                                    'config.partner.fields.name',
                                    'Partner Name'
                                )}
                                required
                                value={formData.partnername}
                                onChange={(e) =>
                                    updateField('partnername', e.target.value)
                                }
                                error={errors.partnername}
                                placeholder={t(
                                    'config.partner.placeholders.name',
                                    'Enter partner name'
                                )}
                                autoComplete="new-password"
                            />
                        </div>

                        <p className="text-xs text-gray-400 dark:text-gray-500 pt-2">
                            {t(
                                'config.partner.attributeHint',
                                'After creating the partner, use the Attributes panel to configure Legal Entity, Contacts, Agreement, and other settings.'
                            )}
                        </p>
                    </>
                ) : (
                    <div className="flex flex-col w-full h-full">
                        <p className="text-base font-medium text-slate-500 dark:text-slate-400 mb-6 font-poppins">
                            You will need to fill in information about company
                            for onboarding as a partner.
                        </p>

                        <Input
                            label="Enter Partner Name"
                            required
                            value={formData.partnername}
                            onChange={(e) =>
                                updateField('partnername', e.target.value)
                            }
                            error={errors.partnername}
                            placeholder="Enter Partner Name"
                            name="partner-uid-prevent-autofill"
                            autoComplete="new-password"
                            inputClassName="[transition:background-color_9999s_ease-in-out_0s,color_9999s_ease-in-out_0s]"
                        />

                        <hr className="border-gray-200 dark:border-gray-700 my-8" />

                        <div className="flex items-center gap-6">
                            <div className="flex-1 flex justify-center">
                                <Button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="py-3 px-8 min-w-50"
                                >
                                    {isSaving && (
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    )}
                                    Create New Partner
                                </Button>
                            </div>

                            <div className="flex flex-col items-center">
                                <div className="w-px h-12 bg-gray-400 dark:bg-gray-600"></div>
                                <span className="py-2 text-sm text-gray-500 dark:text-gray-400 font-medium">
                                    OR
                                </span>
                                <div className="w-px h-12 bg-gray-400 dark:bg-gray-600"></div>
                            </div>

                            <div className="flex-1 flex flex-col gap-4">
                                <Select
                                    label="Copy From"
                                    value={copyFromId}
                                    onChange={(val) =>
                                        setCopyFromId(String(val))
                                    }
                                    options={(partners || []).map((p) => ({
                                        value: p.partnerid,
                                        label: p.partnername,
                                    }))}
                                    placeholder="--Select--"
                                />
                                <div className="flex justify-center mt-2">
                                    <Button
                                        onClick={() => {
                                            if (copyFromId) {
                                                showError(
                                                    'Copy feature pending API integration'
                                                )
                                            } else {
                                                showError(
                                                    'Please select a partner to copy from'
                                                )
                                            }
                                        }}
                                        disabled={isSaving}
                                        className="py-3 px-8 min-w-[240px]"
                                    >
                                        Copy From Existing Partner
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    )
}
