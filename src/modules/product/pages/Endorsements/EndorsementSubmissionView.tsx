/**
 * EndorsementSubmissionView
 * Renders submitted endorsement form values in read-only mode using the same
 * DynamicSectionRenderer stack as the creation page — no duplication.
 *
 * Fetches productid from the policy record (policyId is always available on
 * the endorsement; productid is not reliably present in GetEndorsementInfo).
 */
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Loader2 } from 'lucide-react'
import React, { useEffect, useMemo } from 'react'

import { Card } from '@/components/ui/Card'
import { CALC_STEPS } from '@/constants/api'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import { getPolicyById } from '@/services/policyService'
import { DynamicSectionRenderer } from '@/modules/product/pages/NewBusiness/Shared/components/DynamicSectionRenderer'
import { logger } from '@/utils/logger'

interface EndorsementSubmissionViewProps {
    policyId: string
    lob: string
    sublob: string
    transactionCode: string
    inputDetails: Record<string, unknown>
}

// Inner component — lives inside ProductConfigProvider
const SubmissionFormContent: React.FC<
    EndorsementSubmissionViewProps & { productId: number; productName: string }
> = ({
    productId,
    lob,
    sublob,
    transactionCode,
    policyId,
    inputDetails,
    productName,
}) => {
    const { loadConfig, loading, error, getAllSections, config } =
        useProductConfig()

    useEffect(() => {
        logger.info('EndorsementSubmissionView', 'Calling loadConfig', {
            productId,
            lob,
            sublob,
            transactionCode,
            policyId,
        })
        loadConfig(
            productId,
            lob,
            sublob,
            productName,
            transactionCode,
            CALC_STEPS.TRANSACTION,
            { policyid: policyId }
        )
    }, [
        productId,
        lob,
        sublob,
        productName,
        transactionCode,
        policyId,
        loadConfig,
    ])

    const formValues = useMemo<Record<string, string>>(() => {
        const result: Record<string, string> = {}
        for (const [key, val] of Object.entries(inputDetails)) {
            if (val !== null && val !== undefined) {
                result[key] = String(val)
            }
        }
        return result
    }, [inputDetails])

    const sections = useMemo(() => getAllSections(), [getAllSections])

    const hasUnassignedFields = useMemo(
        () =>
            config?.keywords.some(
                (k) =>
                    !k.keywordsection &&
                    k.inputoroutput?.toUpperCase() === 'INPUT'
            ) ?? false,
        [config]
    )

    if (error) {
        return (
            <div className="flex items-center gap-2 py-8 text-rose-500">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span className="text-sm">{error}</span>
            </div>
        )
    }

    if (loading || !config) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
            </div>
        )
    }

    if (sections.length === 0 && !hasUnassignedFields) return null

    return (
        <div className="space-y-5">
            {sections.map((section) => (
                <Card key={section} className="p-5 sm:p-6">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wider">
                        {section.replace(/_/g, ' ')}
                    </h3>
                    <DynamicSectionRenderer
                        sections={section}
                        values={formValues}
                        onChange={() => {}}
                        columns={3}
                        nestedYesNoMode
                        readOnly
                    />
                </Card>
            ))}
            {hasUnassignedFields && (
                <Card key="__UNASSIGNED__" className="p-5 sm:p-6">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wider">
                        Additional Details
                    </h3>
                    <DynamicSectionRenderer
                        sections="__UNASSIGNED__"
                        values={formValues}
                        onChange={() => {}}
                        columns={3}
                        nestedYesNoMode
                        readOnly
                    />
                </Card>
            )}
        </div>
    )
}

export const EndorsementSubmissionView: React.FC<
    EndorsementSubmissionViewProps
> = (props) => {
    // Fetch policy to get productId — cached by React Query so no duplicate requests
    const { data: policy, isLoading } = useQuery({
        queryKey: ['policy-detail-endorsement', props.policyId],
        queryFn: () => getPolicyById(props.policyId, { POLICYDETAILS: {} }),
        enabled: !!props.policyId,
        staleTime: 5 * 60 * 1000,
    })

    if (isLoading || !policy?.productid) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
            </div>
        )
    }

    return (
        <ProductConfigProvider>
            <SubmissionFormContent
                {...props}
                productId={policy.productid}
                productName={policy.productname || ''}
            />
        </ProductConfigProvider>
    )
}
