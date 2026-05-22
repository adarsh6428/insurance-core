/**
 * useWizardLoadAdapter — Loads saved quotation/proposal data from the server
 *
 * Replicates BaseQuoteWizard's syncWithServer for CRC QuotationWizard migration.
 * Fetches saved formData + metadata from getquotationinfo / getproposalinfo API,
 * normalizes keys, and returns merged data for initialFormData.
 *
 * Usage:
 *   const { serverData, loading } = useWizardLoadAdapter({ mode: 'quote' })
 *   if (loading) return <Spinner />
 *   <QuotationWizard initialFormData={{ ...localDefaults, ...serverData }} />
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { storage } from '@/hooks/useStorage'
import {
    getSavedQuotation,
    parseQuotationData,
} from '@/services/productConfig/api'
import {
    getSavedProposal,
    parseProposalData,
} from '@/services/applicationService'
import type { ProductConfig } from '@/services/productConfig'
import { transformFromProposalLoad } from '../utils/apiDataFilter'
import { logger } from '@/utils/logger'

// ============================================
// TYPES
// ============================================

interface UseWizardLoadAdapterConfig {
    /** 'quote' or 'proposal' — determines which API to call */
    mode: 'quote' | 'proposal'
    /** Product config (needed for coverageMap and repeater keywords) */
    productConfig: ProductConfig | null
}

interface WizardLoadResult {
    /** Merged formData from server (empty object if no saved data) */
    serverData: Record<string, unknown>
    /** Metadata (premium, workflow) — merged into formData but filtered out on save */
    metadata: Record<string, unknown>
    /** True while the API call is in progress */
    loading: boolean
    /** The quotation/proposal ID that was loaded */
    loadedId: string | undefined
}

// System fields that should preserve case (not uppercased)
const SYSTEM_FIELDS = new Set([
    'quotationid',
    'proposalid',
    'premiumData',
    'premiumAmount',
    'proposalSubmitted',
    'quoteSubmitted',
    'lastactioncategory',
    'wfstatus',
    'workflowInfos',
    'workflowCurrentRoles',
    'workflowAllowedActions',
    'WIZARD_META',
    'WIZARD_STEP',
    'errorFields',
    'payment',
    'policyIssuanceStatus',
    'policyNumber',
    'policyId',
    'receiptInfo',
    'proposerName',
    'termsData',
    'quotationgroupid',
])

function isSystemField(key: string): boolean {
    if (SYSTEM_FIELDS.has(key)) return true
    // Complex objects are typically lowercase (e.g., 'documents', 'repeaters')
    if (key === key.toLowerCase() && key.length > 3) return true
    return false
}

// ============================================
// HOOK
// ============================================

export function useWizardLoadAdapter({
    mode,
    productConfig,
}: UseWizardLoadAdapterConfig): WizardLoadResult {
    const [serverData, setServerData] = useState<Record<string, unknown>>({})
    const [metadata, setMetadata] = useState<Record<string, unknown>>({})
    const [loading, setLoading] = useState(true)
    const [loadedId, setLoadedId] = useState<string | undefined>()
    const loadedRef = useRef(false)

    const loadData = useCallback(async () => {
        const selectedConfig = storage.getData<{
            quotationid?: string
            proposalid?: string
        }>('selectedConfig')

        // Proposal flow: try proposalid first, fall back to quotationid
        // (new proposal starts from an approved quote — only quotationid exists)
        const id =
            mode === 'proposal'
                ? selectedConfig?.proposalid || selectedConfig?.quotationid
                : selectedConfig?.quotationid
        const useProposalApi =
            mode === 'proposal' && !!selectedConfig?.proposalid

        if (!id) {
            setLoading(false)
            return
        }

        try {
            const parsed = useProposalApi
                ? parseProposalData((await getSavedProposal(id)).data)
                : parseQuotationData(
                      (await getSavedQuotation(id)).data,
                      productConfig?.coverageMap
                  )

            if (!parsed) {
                setLoading(false)
                return
            }

            // Extract metadata (premium, workflow, IDs)
            const meta: Record<string, unknown> = {}
            const pm = parsed.metadata
            if (pm.premiumData) meta.premiumData = pm.premiumData
            if (pm.premiumAmount) meta.premiumAmount = pm.premiumAmount
            if (pm.workflowInfos) meta.workflowInfos = pm.workflowInfos
            if (pm.workflowCurrentRoles)
                meta.workflowCurrentRoles = pm.workflowCurrentRoles
            if (pm.workflowAllowedActions)
                meta.workflowAllowedActions = pm.workflowAllowedActions
            if (pm.wfstatus) meta.wfstatus = pm.wfstatus
            if (pm.lastactioncategory !== undefined)
                meta.lastactioncategory = pm.lastactioncategory
            if (useProposalApi) meta.quoteSubmitted = true

            // Persist IDs to storage
            if (pm.prospectid) {
                storage.updateObject('selectedConfig', {
                    prospectid: pm.prospectid,
                })
            }
            if (pm.customerid) {
                storage.updateObject('selectedConfig', {
                    customerid: pm.customerid,
                })
            }

            // First-time proposal visit: empty formData but metadata available
            if (Object.keys(parsed.formData).length === 0) {
                setMetadata(meta)
                setLoading(false)
                setLoadedId(id)
                return
            }

            // Normalize keys to UPPERCASE (except system fields)
            const normalized: Record<string, unknown> = {}
            for (const [key, val] of Object.entries(parsed.formData)) {
                if (val === null || val === undefined || val === '') continue
                const normalizedKey = isSystemField(key)
                    ? key
                    : key.toUpperCase()
                normalized[normalizedKey] = val
            }

            // For proposal data: transform flat API format → internal repeaters format
            const formDataToMerge =
                useProposalApi && productConfig
                    ? transformFromProposalLoad(
                          normalized,
                          new Set(
                              productConfig.keywords
                                  .filter((k) => k.keywordtype === 'Repeater')
                                  .map((k) => k.keyword)
                          )
                      )
                    : normalized

            setServerData({ ...formDataToMerge, ...meta })
            setMetadata(meta)
            setLoadedId(id)
        } catch (error) {
            logger.error(
                'useWizardLoadAdapter',
                'Failed to load saved data',
                error
            )
        } finally {
            setLoading(false)
        }
    }, [mode, productConfig])

    useEffect(() => {
        if (loadedRef.current || !productConfig) return
        loadedRef.current = true
        loadData()
    }, [productConfig, loadData])

    return { serverData, metadata, loading, loadedId }
}
