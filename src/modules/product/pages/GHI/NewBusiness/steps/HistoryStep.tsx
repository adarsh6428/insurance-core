import React, { useCallback, useState, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { FileText, Users, ClipboardList, FileSpreadsheet } from 'lucide-react'
import {
    DynamicSectionRenderer,
    Section,
} from '@modules/product/pages/NewBusiness/Shared/components'
import { Badge } from '@/components/ui/Badge'
import { LoadingOverlay } from '@/components/ui/loading'
import { ClaimsUploadDrawer } from '../../ClaimsDataUpload/components/ClaimsUploadDrawer'
import { useClaimsAutoPopulate } from '../hooks/useClaimsAutoPopulate'
import { storage } from '@/hooks/useStorage'
import type { IGHIFormData } from '../../types/ghi.types'
import type { ITransformedClaimsRecord } from '../../services/ghiClaimsAnalyticsService'
import type {
    TransformedClaimsRecord,
    IClaimsUploadSummary,
} from '../../types/ghiClaimsUpload.types'

interface HistoryStepProps {
    formData?: IGHIFormData
    updateFormData?: (updates: Partial<IGHIFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
    groupId?: string
}

export const HistoryStep: React.FC<HistoryStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly,
    groupId: groupIdProp,
}) => {
    const { t } = useTranslation()
    const formContext = useFormContext()
    const resolvedFormData = formData ??
        (formContext?.getValues() as unknown as IGHIFormData) ?? {
            demography: [],
            coverageSections: {},
            repeaters: {},
        }
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<IGHIFormData>) => {
            if (updateFormData) {
                updateFormData(updates)
            } else if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormData, formContext]
    )

    const [claimsLoaded, setClaimsLoaded] = useState(false)
    const [claimsCount, setClaimsCount] = useState(0)
    const [isClaimsDrawerOpen, setIsClaimsDrawerOpen] = useState(false)
    const [claimsDrawerMode, setClaimsDrawerMode] = useState<'upload' | 'view'>(
        'upload'
    )

    // Resolve groupId from prop or storage fallback
    const groupId = useMemo(() => {
        if (groupIdProp) return groupIdProp
        const formValues = resolvedFormData as unknown as Record<string, string>
        return (
            formValues.quotationgroupid ||
            storage.getData<Record<string, string>>('selectedConfig')
                ?.quotationgroupid ||
            ''
        )
    }, [groupIdProp, resolvedFormData])

    const { handleClaimsUploaded, autoPopulatedFields, isProcessing } =
        useClaimsAutoPopulate(resolvedFormData, resolvedUpdateFormData)

    const handleChange = useCallback(
        (keyword: string, value: string) => {
            resolvedUpdateFormData({
                [keyword]: value,
            } as Partial<IGHIFormData>)
        },
        [resolvedUpdateFormData]
    )

    const handleRepeaterChange = useCallback(
        (keyword: string, records: Record<string, string>[]) => {
            const currentRepeaters = resolvedFormData.repeaters ?? {}
            resolvedUpdateFormData({
                repeaters: { ...currentRepeaters, [keyword]: records },
            } as Partial<IGHIFormData>)
        },
        [resolvedFormData.repeaters, resolvedUpdateFormData]
    )

    const handleClaimsDataReceived = useCallback(
        (claims: TransformedClaimsRecord[], summary: IClaimsUploadSummary) => {
            setClaimsLoaded(true)
            setClaimsCount(summary.totalClaims)
            handleClaimsUploaded(
                claims as unknown as ITransformedClaimsRecord[],
                { totalClaims: summary.totalClaims }
            )
            resolvedUpdateFormData({
                _claimsDataUploaded: true,
            } as Partial<IGHIFormData>)
            setIsClaimsDrawerOpen(false)
        },
        [handleClaimsUploaded, resolvedUpdateFormData]
    )

    const handleUploadClick = useCallback(() => {
        setClaimsDrawerMode('upload')
        setIsClaimsDrawerOpen(true)
    }, [])

    const handleClaimsRemoveComplete = useCallback(() => {
        setClaimsLoaded(false)
        setClaimsCount(0)
        resolvedUpdateFormData({
            _claimsDataUploaded: false,
        } as Partial<IGHIFormData>)
        setIsClaimsDrawerOpen(false)
    }, [resolvedUpdateFormData])

    return (
        <div className="space-y-4">
            <Section
                icon={<FileText />}
                title={t(
                    'ghi.history.previousPolicy',
                    'Previous Policy Details'
                )}
                subtitle={t(
                    'ghi.history.previousPolicySubtitle',
                    'Rollover policy information'
                )}
            >
                <DynamicSectionRenderer
                    sections={['PREVIOUSPOLICYSECTION']}
                    values={
                        resolvedFormData as unknown as Record<string, string>
                    }
                    onChange={handleChange}
                    columns={3}
                    errorFields={errorFields}
                    readOnly={readOnly}
                    nestedYesNoMode={true}
                    repeaters={resolvedFormData.repeaters}
                    onRepeaterChange={handleRepeaterChange}
                />
            </Section>

            {/* Claims Upload Section */}
            <LoadingOverlay
                isLoading={isProcessing}
                message="Computing claims metrics..."
            >
                <Section
                    icon={<FileSpreadsheet />}
                    title={t('ghi.history.uploadClaims', 'Claims Data')}
                    subtitle={t(
                        'ghi.history.uploadClaimsSubtitle',
                        "Upload previous insurer's claims dump to auto-populate claims fields below"
                    )}
                    action={
                        claimsLoaded ? (
                            <div className="flex items-center gap-2">
                                <Badge variant="success" size="xs">
                                    {claimsCount} claims loaded
                                </Badge>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setClaimsDrawerMode('view')
                                        setIsClaimsDrawerOpen(true)
                                    }}
                                    disabled={readOnly}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-md hover:bg-green-100 dark:hover:bg-green-900 transition-colors disabled:opacity-50"
                                >
                                    <FileSpreadsheet className="w-3.5 h-3.5" />
                                    {t(
                                        'ghi.claimsUpload.viewClaimsData',
                                        'View Claims'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleUploadClick}
                                    disabled={readOnly}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-transparent border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                                >
                                    {t('ghi.history.reUpload', 'Re-upload')}
                                </button>
                            </div>
                        ) : groupId ? (
                            <button
                                type="button"
                                onClick={handleUploadClick}
                                disabled={readOnly}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md hover:bg-amber-100 dark:hover:bg-amber-900 transition-colors disabled:opacity-50"
                            >
                                <FileSpreadsheet className="w-3.5 h-3.5" />
                                {t(
                                    'ghi.claimsUpload.uploadClaimsData',
                                    'Upload Claims Data'
                                )}
                            </button>
                        ) : undefined
                    }
                >
                    {!claimsLoaded ? (
                        !groupId ? (
                            <p className="text-xs text-amber-600 dark:text-amber-400 py-1">
                                {t(
                                    'ghi.history.saveFirst',
                                    'Save the proposer step first to enable claims upload'
                                )}
                            </p>
                        ) : (
                            <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
                                {t(
                                    'ghi.history.uploadClaimsHint',
                                    'Upload claims Excel to auto-fill fields below'
                                )}
                            </p>
                        )
                    ) : (
                        <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-3 text-sm text-blue-700 dark:text-blue-300">
                            {t(
                                'ghi.history.autoPopulated',
                                '{{count}} fields auto-populated from claims data. Fields are editable — adjust values as needed.',
                                { count: autoPopulatedFields.size }
                            )}
                        </div>
                    )}
                </Section>
            </LoadingOverlay>

            <Section
                icon={<ClipboardList />}
                title={t('ghi.history.claimsHistory', 'Claims History')}
                subtitle={t(
                    'ghi.history.claimsSubtitle',
                    'Previous claims details'
                )}
            >
                <DynamicSectionRenderer
                    sections={['CLAIMSHISTORY']}
                    values={
                        resolvedFormData as unknown as Record<string, string>
                    }
                    onChange={handleChange}
                    columns={3}
                    errorFields={errorFields}
                    readOnly={readOnly}
                    nestedYesNoMode={true}
                    repeaters={resolvedFormData.repeaters}
                    onRepeaterChange={handleRepeaterChange}
                />
            </Section>

            <Section
                icon={<Users />}
                title={t('ghi.history.livesConfig', 'Lives Statistics')}
                subtitle={t(
                    'ghi.history.livesSubtitle',
                    'Member count and configuration'
                )}
            >
                <DynamicSectionRenderer
                    sections={['LIVESCONFIG']}
                    values={
                        resolvedFormData as unknown as Record<string, string>
                    }
                    onChange={handleChange}
                    columns={3}
                    errorFields={errorFields}
                    readOnly={readOnly}
                />
            </Section>

            <ClaimsUploadDrawer
                isOpen={isClaimsDrawerOpen}
                onClose={() => setIsClaimsDrawerOpen(false)}
                groupId={groupId}
                mode={claimsDrawerMode}
                onSaveComplete={handleClaimsDataReceived}
                onRemoveComplete={handleClaimsRemoveComplete}
                readOnly={readOnly}
            />
        </div>
    )
}

export default HistoryStep
