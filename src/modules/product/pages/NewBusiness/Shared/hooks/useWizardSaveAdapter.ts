/**
 * useWizardSaveAdapter — Bridges CRC's onStepSave to InsuranceCore's save flow
 *
 * CRC's onStepSave receives: { stepId, formData, isAutoSave }
 * InsuranceCore's save flow needs: lob, sublob, productId, step sections, etc.
 *
 * This adapter replicates the old BaseQuoteWizard's save behavior:
 * - Filters form data with filterFormDataForApi (removes hidden fields,
 *   unknown keywords, SKIP_FIELDS, repeater child keys at root level)
 * - Preserves structural objects that the API expects (repeaters, claims)
 * - Saves with status: DRAFT (matching old BaseQuoteWizard)
 * - Reads quotationId from sessionStorage (like old useWizardSave did)
 * - Manages quotationId state and persists to sessionStorage
 *
 * Usage:
 *   const { onStepSave, quotationId } = useWizardSaveAdapter({ lob, sublob, productId, steps })
 *   <QuotationWizard onStepSave={onStepSave} ... />
 */
import { useCallback, useRef } from 'react'

import { storage } from '@/hooks/useStorage'
import { saveQuotation } from '@/services/productConfig'
import { useProductConfig } from '@/context/ProductConfigContext'
import { RECORD_STATUS } from '@/constants/status'
import type { StepDefinition } from '@nvest-solutions/common-react-components'

import { createWizardMeta } from '../utils/stepDataFilter'
import { filterFormDataForApi } from '../utils/apiDataFilter'

interface UseWizardSaveAdapterConfig {
    lob: string
    sublob: string
    productId: string
    steps: StepDefinition[]
    /** Optional: pre-existing quotation ID (for editing saved quotes) */
    quotationId?: string
}

interface SaveResult {
    id?: string
}

export function useWizardSaveAdapter({
    lob,
    sublob,
    productId,
    steps,
    quotationId: initialQuotationId,
}: UseWizardSaveAdapterConfig) {
    const quotationIdRef = useRef<string | undefined>(initialQuotationId)
    const { config, checkFieldVisibility } = useProductConfig()

    const onStepSave = useCallback(
        async (params: {
            stepId: number
            formData: Record<string, string>
            isAutoSave: boolean
        }): Promise<SaveResult | null> => {
            try {
                // Filter form data using the same logic as old BaseQuoteWizard:
                // - Removes SKIP_FIELDS (documents, termsData, premiumData, IDs, UI state)
                // - Removes hidden fields (via checkFieldVisibility)
                // - Removes unknown keywords (not in ProductConfig)
                // - Removes repeater child keys from root level
                // - Removes empty values
                // - Preserves repeaters/claims objects with visibility filtering
                const validKeywords =
                    config?.keywords.map((k) => k.keyword) || []
                const cleanData = filterFormDataForApi(
                    params.formData as unknown as Record<string, unknown>,
                    validKeywords,
                    checkFieldVisibility,
                    config?.keywords
                )

                // Add product ID, wizard step, and metadata for the API
                cleanData.PR_ID = parseInt(productId, 10)
                cleanData.WIZARD_STEP = params.stepId
                cleanData.WIZARD_META = createWizardMeta(params.stepId)

                // Read quotationId from storage (like old BaseQuoteWizard did)
                // to ensure we always have the latest ID, even across re-renders
                const selectedConfig = storage.getData<{
                    quotationid?: string
                    proposalid?: string
                    prospectid?: string
                }>('selectedConfig')
                const currentQuotationId =
                    quotationIdRef.current || selectedConfig?.quotationid

                // saveQuotation(productId, lob, sublob, data, ids?, options?)
                // Old BaseQuoteWizard: ENABLE_PARTIAL_SAVE=false → always full save, status DRAFT
                const axiosResponse = await saveQuotation(
                    parseInt(productId, 10),
                    lob,
                    sublob,
                    cleanData,
                    {
                        quotationid: currentQuotationId,
                        proposalid: selectedConfig?.proposalid,
                        prospectid: selectedConfig?.prospectid,
                    },
                    {
                        status: RECORD_STATUS.DRAFT,
                    }
                )

                const quotationid = axiosResponse?.data?.response?.quotationid

                if (quotationid) {
                    quotationIdRef.current = quotationid
                    // Persist to storage so other wizards (e.g. Proposal) can load it
                    storage.updateObject('selectedConfig', {
                        quotationid,
                    })
                }

                return { id: quotationid }
            } catch (error) {
                console.error('Wizard save failed:', error)
                return null
            }
        },
        [lob, sublob, productId, steps, config, checkFieldVisibility]
    )

    return {
        onStepSave,
        quotationId: quotationIdRef.current,
    }
}
