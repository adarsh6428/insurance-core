/**
 * DocConfigNextPage
 * Post-save page: shows template selection, saves it, then navigates.
 * SINGLE → detail page (DCSP). MULTIPLE → variant config (DCDVC).
 * Matches DB flow: SUDM seq=3 → DCST → DCSP/DCDVC.
 */

import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { CheckCircle, ArrowLeft, ArrowRight } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import {
    fetchDocConfigTemplates,
    saveDocConfigMap,
} from './services/docConfigService'
import { TemplateSelectionSection } from './components'
import type { IDocConfigItem } from './types'

export function DocConfigNextPage() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const { selectedConfig, user } = useAuthStore()
    const { showToast } = useUIStore()

    const state = location.state as { docItem?: IDocConfigItem } | null
    const docItem = state?.docItem ?? null
    const isSingle = docItem?.variationtype !== 'MULTIPLE'
    const configdocmappingcode = docItem?.configdocmappingcode || ''
    const [isSaving, setIsSaving] = useState(false)

    // ─── Fetch templates (matches SUDM seq=3 → DCST)
    const { data: templates = [], isLoading: isTemplatesLoading } = useQuery({
        queryKey: [
            'docConfig',
            'templates',
            selectedConfig.companycode,
            docItem?.configdoctype,
        ],
        queryFn: () =>
            fetchDocConfigTemplates({
                productid: selectedConfig.productid
                    ? Number(selectedConfig.productid)
                    : null,
                riderid: selectedConfig.riderid
                    ? Number(selectedConfig.riderid)
                    : null,
                lob: selectedConfig.lob || null,
                sublob: selectedConfig.sublob || null,
                transactioncode: selectedConfig.transactioncode || null,
                companycode: selectedConfig.companycode || null,
                configdoctype: docItem?.configdoctype || null,
                doccategory: null,
            }),
        enabled: !!docItem?.configdoctype,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Template selection state
    const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(
        null
    )
    const [skipTemplate, setSkipTemplate] = useState(false)

    const handleContinue = async () => {
        if (!configdocmappingcode) {
            navigate('/config/doc-config')
            return
        }
        const encoded = btoa(configdocmappingcode)

        // Validate: must select a template or check skip
        if (!skipTemplate && !selectedTemplateId) {
            showToast(
                t(
                    'config.docConfig.templateSelectionRequired',
                    'Please select a template or skip to start from scratch'
                ),
                'error'
            )
            return
        }

        // Save the selected template before navigating
        if (!skipTemplate && selectedTemplateId) {
            const selectedTemplate = templates.find(
                (tpl) => tpl.id === selectedTemplateId
            )
            if (selectedTemplate) {
                setIsSaving(true)
                try {
                    await saveDocConfigMap({
                        configdocmappingcode,
                        doccateg: docItem?.doccateg || 'CUSTOM',
                        lob: docItem?.lob || null,
                        sublob: docItem?.sublob || null,
                        productid: docItem?.productid || null,
                        riderid: docItem?.riderid || null,
                        transactioncode: docItem?.transactioncode || null,
                        configdoctype: docItem?.configdoctype || '',
                        referredtemplate:
                            selectedTemplate.configdocmappingcode || null,
                        referredconfigdocvariantid:
                            selectedTemplate.configdocvariantid || null,
                        addedupdatedby: user?.id || 'System',
                        statuscode: docItem?.statuscode || 'INPR',
                        configdocvariantid: null,
                        variationtype:
                            (docItem?.variationtype as 'SINGLE' | 'MULTIPLE') ||
                            'SINGLE',
                        companycode: selectedConfig.companycode || null,
                    })
                } catch (error) {
                    showToast(
                        t(
                            'config.docConfig.templateSaveError',
                            'Failed to save template selection'
                        ),
                        'error'
                    )
                    setIsSaving(false)
                    return
                }
                setIsSaving(false)
            }
        }

        if (isSingle) {
            navigate(`/config/doc-config/${encoded}`, {
                state: { docItem },
            })
        } else {
            navigate(`/config/doc-config/${encoded}/variants`, {
                state: { docItem },
            })
        }
    }

    return (
        <div className="max-w-3xl mx-auto py-10 px-6 space-y-8">
            {/* Success banner */}
            <div className="flex items-center gap-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-5">
                <div className="flex items-center justify-center w-12 h-12 bg-emerald-100 dark:bg-emerald-900/40 rounded-full shrink-0">
                    <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                    <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                        {t(
                            'config.docConfig.savedSuccessfully',
                            'Document Configuration Saved'
                        )}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {docItem?.configdocname || configdocmappingcode}
                    </p>
                </div>
            </div>

            {/* Template Selection */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('config.docConfig.selectTemplate', 'Select a Template')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                    {t(
                        'config.docConfig.selectTemplateDesc',
                        'Choose a template to start with, or skip to create from scratch.'
                    )}
                </p>
                {isTemplatesLoading ? (
                    <SectionLoader />
                ) : (
                    <TemplateSelectionSection
                        templates={templates}
                        isLoading={false}
                        selectedTemplateId={selectedTemplateId}
                        onSelectTemplate={setSelectedTemplateId}
                        skipTemplate={skipTemplate}
                        onSkipChange={setSkipTemplate}
                    />
                )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between">
                <Button
                    variant="outline"
                    onClick={() => navigate('/config/doc-config')}
                >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    {t('config.docConfig.backToList', 'Back to List')}
                </Button>
                <Button
                    variant="primary"
                    onClick={handleContinue}
                    loading={isSaving}
                    disabled={isSaving}
                >
                    {t('config.docConfig.continueSetup', 'Continue Setup')}
                    <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
            </div>
        </div>
    )
}
