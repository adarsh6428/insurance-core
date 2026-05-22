/**
 * ViewProgramModal - Side panel for viewing program details (read-only)
 */
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { Eye, Edit, X } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { initialProgramFormData, type ProgramFormData } from '../types'
import { ReviewStep } from './AddProgramModal/ReviewStep'

interface ViewProgramModalProps {
    isOpen: boolean
    onClose: () => void
    formData: ProgramFormData | null
    programName?: string
    onEdit?: () => void
}

export function ViewProgramModal({
    isOpen,
    onClose,
    formData,
    programName,
    onEdit,
}: ViewProgramModalProps) {
    const { t } = useTranslation()

    // Create a read-only form context for ReviewStep
    const form = useForm<ProgramFormData>({
        defaultValues: formData || initialProgramFormData,
    })

    // Reset form when formData changes
    useEffect(() => {
        if (formData) {
            form.reset(formData)
        }
    }, [formData, form])

    if (!formData) return null

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                programName ||
                t('reinsurance.programs.viewProgram', 'View Program')
            }
            headerIcon={<Eye className="w-5 h-5" />}
            size="2xl"
            position="right"
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        icon={<X className="w-4 h-4" />}
                    >
                        {t('common.close', 'Close')}
                    </Button>
                    {onEdit && (
                        <Button
                            variant="primary"
                            icon={<Edit className="w-4 h-4" />}
                            onClick={onEdit}
                        >
                            {t('common.edit', 'Edit')}
                        </Button>
                    )}
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="px-6 py-4">
                    <ReviewStep />
                </div>
            </FormProvider>
        </SlidePanel>
    )
}
