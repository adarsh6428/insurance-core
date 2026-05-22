import { useMemo, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Input } from '@/components/ui/form-inputs/Input'
import { Button } from '@/components/ui'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import overridable from '@/lib/overridable'
import { usePartnerList, useUpdatePartner } from '../../hooks/usePartnerConfig'
import type { IPartnerBasicInfoContentProps } from '../../types/partner.types'

export const PartnerBasicInfoContent = overridable(
    'PartnerBasicInfoContent',
    ({ partnerId, onSubmitSuccess }: IPartnerBasicInfoContentProps) => {
        const { t } = useTranslation()
        const { showSuccess, showError } = useFeedbackContext()
        const updatePartnerData = useUpdatePartner()

        const { data: partners } = usePartnerList()
        const partner = useMemo(
            () => partners?.find((p) => p.partnerid === partnerId),
            [partners, partnerId]
        )

        // Initialize state from existing metadata
        const parsedMetadata = useMemo(() => {
            if (!partner?.metadata) return {}
            try {
                return JSON.parse(partner.metadata)
            } catch {
                return {}
            }
        }, [partner?.metadata])

        // Wait until partner loads to set initial state correctly
        const [partnerCode, setPartnerCode] = useState(
            parsedMetadata?.partnerCode || partner?.partnercode || ''
        )
        const [fullName, setFullName] = useState(parsedMetadata?.fullName || '')
        const [phoneNumber, setPhoneNumber] = useState(
            parsedMetadata?.phoneNumber || ''
        )
        const [isSubmitting, setIsSubmitting] = useState(false)

        // Ensure state corresponds to current partner when loaded
        useMemo(() => {
            if (parsedMetadata || partner) {
                setPartnerCode(
                    parsedMetadata?.partnerCode || partner?.partnercode || ''
                )
                setFullName(parsedMetadata?.fullName || '')
                setPhoneNumber(parsedMetadata?.phoneNumber || '')
            }
        }, [parsedMetadata, partner])

        const handleSubmit = async () => {
            if (!partner) return
            setIsSubmitting(true)
            try {
                const updatedMetadata = {
                    ...parsedMetadata,
                    partnerCode,
                    fullName,
                    phoneNumber,
                }

                await updatePartnerData.mutateAsync({
                    partnerid: partner.partnerid,
                    partnername: partner.partnername,
                    metadata: JSON.stringify(updatedMetadata),
                    effectivefromepoch: partner.effectivefromepoch,
                    effectivetoepoch: partner.effectivetoepoch,
                })
                showSuccess(
                    t(
                        'config.partner.detailsSubmitted',
                        'Partner details updated successfully!'
                    )
                )
                onSubmitSuccess?.()
            } catch (error) {
                showError('Failed to update partner details. Please try again.')
            } finally {
                setIsSubmitting(false)
            }
        }

        return (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                        label={t(
                            'config.partner.fields.partnerEntityName',
                            'Partner Entity Name'
                        )}
                        value={partner?.partnername || ''}
                        disabled
                    />
                    <Input
                        label={t(
                            'config.partner.fields.partnerCode',
                            'Partner Code'
                        )}
                        value={partnerCode}
                        onChange={(e) => setPartnerCode(e.target.value)}
                        placeholder="Enter partner code"
                        name="partner-code-prevent-autofill"
                        autoComplete="new-password"
                        inputClassName="[transition:background-color_9999s_ease-in-out_0s,color_9999s_ease-in-out_0s]"
                    />
                    <Input
                        label={t('config.partner.fields.fullName', 'Full Name')}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter full name"
                        name="partner-fullname-prevent-autofill"
                        autoComplete="new-password"
                        inputClassName="[transition:background-color_9999s_ease-in-out_0s,color_9999s_ease-in-out_0s]"
                    />
                    <Input
                        label={t(
                            'config.partner.fields.phoneNumber',
                            'Phone Number'
                        )}
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="Enter phone number"
                        name="partner-phone-prevent-autofill"
                        autoComplete="new-password"
                        inputClassName="[transition:background-color_9999s_ease-in-out_0s,color_9999s_ease-in-out_0s]"
                    />
                </div>

                <div className="mt-6 flex justify-end">
                    <Button
                        variant="primary"
                        onClick={handleSubmit}
                        loading={isSubmitting}
                    >
                        {t('common.submitDetails', 'Submit Details')}
                    </Button>
                </div>
            </div>
        )
    }
)
