/**
 * QuoteEditModal - Modal for editing quote data in review mode
 * Shows editable sections and saves changes via API
 * Design: Matches the application's premium fintech aesthetic
 */
import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { logger } from '@/utils/logger'
import { useTranslation } from '@/context/LanguageContext'
import {
    Save,
    Loader2,
    AlertCircle,
    FileText,
    Building2,
    Shield,
    User,
    MapPin,
} from 'lucide-react'
import { Modal } from './ui/Modal'
import { Button } from './ui/Button'
import { Tabs, TabPanel } from './ui/Tabs'
import {
    ProductConfigProvider,
    useProductConfig,
} from '../context/ProductConfigContext'
import {
    DynamicSectionRenderer,
    Section,
} from '@/components/shared/QuoteComponents'
import { saveQuotation } from '../services/productConfig'
import { useUIStore } from '../store'
import { clsx } from 'clsx'

interface QuoteEditModalProps {
    isOpen: boolean
    onClose: () => void
    quotationData: {
        quotationid: string
        productid: number
        lob: string
        sublob: string
        rawInputData: Record<string, unknown>
    }
    onSaveSuccess?: () => void
}

/**
 * Section tabs for different parts of the quote
 */
const getSectionTabs = (lob: string) => {
    if (lob === 'ENGR') {
        return [
            {
                id: 'project',
                label: 'Project Details',
                sections: ['PROJECT_DETAILS'],
                icon: <Building2 className="w-4 h-4" />,
            },
            {
                id: 'risk',
                label: 'Risk Details',
                sections: ['RISK_DETAILS'],
                icon: <Shield className="w-4 h-4" />,
            },
            {
                id: 'coverage',
                label: 'Coverage',
                sections: ['COVERSECTION'],
                icon: <FileText className="w-4 h-4" />,
            },
        ]
    }
    // FIRE and other LOBs
    return [
        {
            id: 'proposer',
            label: 'Proposer',
            sections: ['PROPOSER'],
            icon: <User className="w-4 h-4" />,
        },
        {
            id: 'risk',
            label: 'Risk',
            sections: ['RISK'],
            icon: <MapPin className="w-4 h-4" />,
        },
        {
            id: 'coverage',
            label: 'Coverage',
            sections: ['COVERAGE'],
            icon: <Shield className="w-4 h-4" />,
        },
    ]
}

/**
 * Inner content that uses ProductConfig context
 */
const QuoteEditContent: React.FC<{
    quotationData: QuoteEditModalProps['quotationData']
    onClose: () => void
    onSaveSuccess?: () => void
}> = ({ quotationData, onClose, onSaveSuccess }) => {
    const { t } = useTranslation()
    const { config, loading: configLoading, loadConfig } = useProductConfig()
    const { showToast } = useUIStore()

    // Load config when modal opens
    useEffect(() => {
        if (
            quotationData.productid &&
            quotationData.lob &&
            quotationData.sublob
        ) {
            loadConfig(
                quotationData.productid,
                quotationData.lob,
                quotationData.sublob
            )
        }
    }, [
        quotationData.productid,
        quotationData.lob,
        quotationData.sublob,
        loadConfig,
    ])

    // Migrated to React Hook Form (Phase 6)
    const initialValues = useMemo(() => {
        const initial: Record<string, string> = {}
        if (quotationData.rawInputData) {
            Object.entries(quotationData.rawInputData).forEach(
                ([key, value]) => {
                    if (value !== null && value !== undefined) {
                        initial[key] = String(value)
                    }
                }
            )
        }
        return initial
    }, [quotationData.rawInputData])

    const form = useForm<Record<string, string>>({
        defaultValues: initialValues,
    })
    const {
        setValue,
        watch,
        getValues,
        setError,
        clearErrors,
        formState: { errors },
    } = form
    const formData = watch()

    const errorFields = useMemo(() => new Set(Object.keys(errors)), [errors])

    const [isSaving, setIsSaving] = useState(false)
    const [activeTab, setActiveTab] = useState('')

    // Section tabs based on LOB
    const sectionTabs = useMemo(
        () => getSectionTabs(quotationData.lob),
        [quotationData.lob]
    )

    // Initialize active tab
    useEffect(() => {
        if (sectionTabs.length > 0 && !activeTab) {
            setActiveTab(sectionTabs[0].id)
        }
    }, [sectionTabs, activeTab])

    // Handle field change
    const handleChange = useCallback(
        (keyword: string, value: string) => {
            setValue(keyword, value, { shouldDirty: true })
            clearErrors(keyword)
        },
        [setValue, clearErrors]
    )

    // Validate required fields before save
    const validateForm = useCallback(() => {
        if (!config) return false

        let hasErrors = false
        const currentValues = getValues()
        config.keywords?.forEach((field) => {
            if (field.ismandatory) {
                const value = currentValues[field.keyword]
                if (!value || value.trim() === '') {
                    setError(field.keyword, {
                        type: 'required',
                        message: 'Required',
                    })
                    hasErrors = true
                }
            }
        })

        return !hasErrors
    }, [config, getValues, setError])

    // Handle save
    const handleSave = async () => {
        if (!validateForm()) {
            showToast(
                t(
                    'common.validation.fixErrors',
                    'Please fix validation errors'
                ),
                'error'
            )
            return
        }

        setIsSaving(true)
        try {
            // Build API payload from form values
            const apiPayload: Record<string, unknown> = {}
            const currentValues = getValues()

            Object.entries(currentValues).forEach(([key, value]) => {
                // Convert to uppercase for API (API keywords are uppercase)
                const apiKey = key.toUpperCase()
                apiPayload[apiKey] = value
            })

            // Add required identifiers
            apiPayload.quotationid = quotationData.quotationid
            apiPayload.PR_ID = quotationData.productid // Product ID - required by API

            // Call save quotation API
            await saveQuotation(
                quotationData.productid,
                quotationData.lob,
                quotationData.sublob,
                apiPayload,
                { quotationid: quotationData.quotationid }
            )

            showToast(
                t('common.saveSuccess', 'Changes saved successfully'),
                'success'
            )
            onSaveSuccess?.()
            onClose()
        } catch (error) {
            logger.error('QuoteEditModal', 'Failed to save quote', error)
            showToast(t('common.saveFailed', 'Failed to save changes'), 'error')
        } finally {
            setIsSaving(false)
        }
    }

    // Loading state
    if (configLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-16 bg-slate-900 rounded-lg">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
                <p className="mt-3 text-slate-400">
                    {t('common.loadingConfig', 'Loading configuration...')}
                </p>
            </div>
        )
    }

    if (!config) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center bg-slate-900 rounded-lg">
                <AlertCircle className="w-12 h-12 text-red-500 mb-3" />
                <p className="text-slate-400">
                    {t(
                        'common.configError',
                        'Failed to load product configuration'
                    )}
                </p>
            </div>
        )
    }

    // Tabs for navigation
    const tabs = sectionTabs.map((tab) => ({
        id: tab.id,
        label: tab.label,
        icon: tab.icon,
    }))

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div
                className={clsx(
                    'flex items-center justify-between pb-4 mb-4',
                    'border-b border-slate-700'
                )}
            >
                <div>
                    <h2 className="text-lg font-semibold text-slate-100 font-display">
                        {t('applicationDetail.editQuote', 'Edit Quote')}
                    </h2>
                    <p className="text-sm text-slate-400 mt-0.5">
                        {quotationData.quotationid} • {quotationData.lob}/
                        {quotationData.sublob}
                    </p>
                </div>
            </div>

            {/* Tabs - matching app style */}
            <div className="mb-4">
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    variant="pills"
                    size="sm"
                />
            </div>

            {/* Content - with app-matching styling */}
            <div
                className={clsx(
                    'flex-1 overflow-y-auto py-4',
                    'min-h-[350px] max-h-[55vh]',
                    'scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-800'
                )}
            >
                {sectionTabs.map((tab) => (
                    <TabPanel key={tab.id} tabId={tab.id} activeTab={activeTab}>
                        <Section
                            title={tab.label}
                            icon={tab.icon}
                            variant="default"
                        >
                            <DynamicSectionRenderer
                                sections={tab.sections}
                                values={formData}
                                onChange={handleChange}
                                columns={2}
                                errorFields={errorFields}
                                readOnly={false}
                            />
                        </Section>
                    </TabPanel>
                ))}
            </div>

            {/* Footer - matching app style */}
            <div
                className={clsx(
                    'flex items-center justify-end gap-3 pt-4',
                    'border-t border-slate-700'
                )}
            >
                <Button
                    variant="ghost"
                    onClick={onClose}
                    disabled={isSaving}
                    className="text-slate-300 hover:text-slate-100"
                >
                    {t('common.cancel', 'Cancel')}
                </Button>
                <Button
                    variant="primary"
                    icon={
                        isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Save className="w-4 h-4" />
                        )
                    }
                    onClick={handleSave}
                    disabled={isSaving}
                    loading={isSaving}
                    className="bg-secondary-500 hover:bg-secondary-600 text-white"
                >
                    {t('common.saveChanges', 'Save Changes')}
                </Button>
            </div>
        </div>
    )
}

/**
 * Main modal component with ProductConfigProvider
 * Uses xl size and custom dark theme styling to match app
 */
export const QuoteEditModal: React.FC<QuoteEditModalProps> = ({
    isOpen,
    onClose,
    quotationData,
    onSaveSuccess,
}) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title=""
            size="xl"
            showCloseButton
        >
            <ProductConfigProvider>
                <QuoteEditContent
                    quotationData={quotationData}
                    onClose={onClose}
                    onSaveSuccess={onSaveSuccess}
                />
            </ProductConfigProvider>
        </Modal>
    )
}
