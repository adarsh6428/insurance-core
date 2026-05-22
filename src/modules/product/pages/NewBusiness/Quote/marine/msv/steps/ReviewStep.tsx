/**
 * MSV Review Step
 * Marine Specific Voyage - Review all details before submission
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    User,
    Navigation,
    Package,
    Shield,
    History,
    Truck,
    Building,
    FileCheck,
    Box,
} from 'lucide-react'
import { BaseReviewStep } from '../../../../Shared/components'
import type { ReviewStepConfig } from '../../../../Shared/components'
import type { MsvFormData } from '../../types'
import { CustomerInfoStep } from './CustomerInfoStep'
import { VoyageDetailsStep } from './VoyageDetailsStep'
import { ProductInfoStep } from './ProductInfoStep'
import { CommodityStep } from './CommodityStep'
import { CoverDetailsStep } from './CoverDetailsStep'
import { ClaimHistoryStep } from './ClaimHistoryStep'
import { ProposerStep } from './ProposerStep'
import { ConsignmentStep } from './ConsignmentStep'
import { FinancierStep } from './FinancierStep'
import { ClausesStep } from './ClausesStep'

interface ReviewStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    onEditStep: (step: number) => void
    lob: string
    sublob: string
    productId?: number
    viewMode?: boolean
    readOnly?: boolean
}

export const ReviewStep: React.FC<ReviewStepProps> = ({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    onEditStep,
    lob,
    sublob,
    productId,
    viewMode,
    readOnly,
}) => {
    const { t } = useTranslation()

    // Resolve from FormProvider context when props not provided
    const formContext = useFormContext()
    const formData = (propsFormData ?? formContext?.getValues()) as MsvFormData
    const updateFormData =
        propsUpdateFormData ??
        ((updates: Partial<MsvFormData>) => {
            if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    // Step configurations for review - matching the new MSV wizard steps
    const stepConfigs: ReviewStepConfig[] = [
        {
            stepIndex: 1,
            stepKey: 'customerinfo',
            title: t('marine.steps.customerInfo', 'Customer Info'),
            icon: <User className="w-4 h-4" />,
            iconColor: 'text-primary-600 dark:text-primary-400',
            Component: CustomerInfoStep,
            componentProps: { errorFields: new Set<string>() },
        },
        {
            stepIndex: 2,
            stepKey: 'voyagedetails',
            title: t('marine.steps.voyageDetails', 'Voyage Details'),
            icon: <Navigation className="w-4 h-4" />,
            iconColor: 'text-emerald-600 dark:text-emerald-400',
            Component: VoyageDetailsStep,
            componentProps: { errorFields: new Set<string>() },
        },
        {
            stepIndex: 3,
            stepKey: 'productinfo',
            title: t('marine.steps.productInfo', 'Product Info'),
            icon: <Box className="w-4 h-4" />,
            iconColor: 'text-blue-600 dark:text-blue-400',
            Component: ProductInfoStep,
            componentProps: { errorFields: new Set<string>() },
        },
        {
            stepIndex: 4,
            stepKey: 'commodity',
            title: t('marine.steps.commodity', 'Commodity'),
            icon: <Package className="w-4 h-4" />,
            iconColor: 'text-amber-600 dark:text-amber-400',
            Component: CommodityStep,
            componentProps: { errorFields: new Set<string>() },
        },
        {
            stepIndex: 5,
            stepKey: 'coverdetails',
            title: t('marine.steps.coverDetails', 'Cover Details'),
            icon: <Shield className="w-4 h-4" />,
            iconColor: 'text-purple-600 dark:text-purple-400',
            Component: CoverDetailsStep,
            componentProps: { errorFields: new Set<string>() },
        },
        {
            stepIndex: 6,
            stepKey: 'claimhistory',
            title: t('marine.steps.claimHistory', 'Claim History'),
            icon: <History className="w-4 h-4" />,
            iconColor: 'text-rose-600 dark:text-rose-400',
            Component: ClaimHistoryStep,
            componentProps: { errorFields: new Set<string>() },
        },
        {
            stepIndex: 7,
            stepKey: 'proposer',
            title: t('wizard.steps.proposer', 'Proposer'),
            icon: <User className="w-4 h-4" />,
            iconColor: 'text-teal-600 dark:text-teal-400',
            Component: ProposerStep,
            componentProps: { errorFields: new Set<string>() },
        },
        {
            stepIndex: 8,
            stepKey: 'consignment',
            title: t('marine.steps.consignment', 'Consignment'),
            icon: <Truck className="w-4 h-4" />,
            iconColor: 'text-indigo-600 dark:text-indigo-400',
            Component: ConsignmentStep,
            componentProps: { errorFields: new Set<string>() },
        },
        {
            stepIndex: 9,
            stepKey: 'financier',
            title: t('marine.steps.financier', 'Financier'),
            icon: <Building className="w-4 h-4" />,
            iconColor: 'text-cyan-600 dark:text-cyan-400',
            Component: FinancierStep,
            componentProps: { errorFields: new Set<string>() },
        },
        {
            stepIndex: 10,
            stepKey: 'clauses',
            title: t('marine.steps.clauses', 'Clauses'),
            icon: <FileCheck className="w-4 h-4" />,
            iconColor: 'text-orange-600 dark:text-orange-400',
            Component: ClausesStep,
            componentProps: { errorFields: new Set<string>() },
        },
    ]

    return (
        <BaseReviewStep
            formData={formData as unknown as Record<string, unknown>}
            updateFormData={
                updateFormData as (updates: Record<string, unknown>) => void
            }
            onEditStep={onEditStep}
            stepConfigs={stepConfigs}
            lob={lob}
            sublob={sublob}
            productId={productId}
            viewMode={viewMode}
            readOnly={readOnly}
        />
    )
}

export default ReviewStep
