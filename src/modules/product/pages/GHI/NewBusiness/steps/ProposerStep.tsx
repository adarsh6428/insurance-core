/**
 * ProposerStep - Step 1: Proposer Details for GHI LOB
 *
 * Sub-tabs:
 * - RM / IMD (sub-tab 0): RM and IMD details
 * - Client Details (sub-tab 1): Client, GST, Address, Contact, Banking
 * - Documents (sub-tab 2): Document uploads
 *
 * ARCHITECTURE:
 * - All fields come dynamically from GetProductInitialData API
 * - Each API section renders as a separate subtle card with icon header
 * - DynamicSectionRenderer returns null when a section has no fields
 */
import React, { useState, useCallback, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    Building2,
    Receipt,
    MapPin,
    Phone,
    Landmark,
    UserCog,
    Users,
    FileUp,
    Upload,
    Eye,
} from 'lucide-react'
import { toast } from '@/utils/toast'
import {
    computeMemberCounts,
    MEMBER_COUNT_KEYWORDS,
} from '../../services/ghiMemberCountUtils'
import {
    DynamicSectionRenderer,
    Section,
} from '@modules/product/pages/NewBusiness/Shared/components'
import { DocumentSectionRenderer } from '@modules/product/pages/NewBusiness/Shared/components/DocumentSectionRenderer'
import { MemberUploadDrawer } from '../../MemberDataUpload/components/MemberUploadDrawer'
import type { IGHIFormData, IDemographyRow } from '../../types/ghi.types'
import type { TransformedMemberRecord } from '../../types/ghiMemberUpload.types'

interface ProposerStepProps {
    formData?: IGHIFormData
    updateFormData?: (updates: Partial<IGHIFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
    activeSubStep?: number
    onSubStepChange?: (subStep: number) => void
}

export const ProposerStep: React.FC<ProposerStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly,
    activeSubStep = 0,
    onSubStepChange,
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

    // Local subtab state for when parent doesn't control tabs (e.g., review mode)
    const [localSubStep, setLocalSubStep] = useState(0)
    const currentSubStep = onSubStepChange ? activeSubStep : localSubStep
    const handleSubStepChange = onSubStepChange ?? setLocalSubStep

    // Member upload drawer state
    const [isMemberUploadOpen, setIsMemberUploadOpen] = useState(false)
    const [memberDrawerMode, setMemberDrawerMode] = useState<'upload' | 'view'>(
        'upload'
    )
    const groupId =
        ((resolvedFormData as Record<string, unknown>)
            .quotationgroupid as string) || ''

    const handleFieldChange = useCallback(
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

    const handleMemberUploadComplete = useCallback(
        (members: TransformedMemberRecord[], demography?: IDemographyRow[]) => {
            const counts = computeMemberCounts(members)
            const updates: Partial<IGHIFormData> = {
                ...counts,
                _memberDataUploaded: true,
            } as Partial<IGHIFormData>

            if (demography?.length) {
                updates.demography = demography
            }

            resolvedUpdateFormData(updates)
            setIsMemberUploadOpen(false)
            toast.success(`Saved ${members.length} member records`)
        },
        [resolvedUpdateFormData]
    )

    const handleMemberRemoveComplete = useCallback(() => {
        const clearCounts: Record<string, unknown> = {}
        for (const kw of MEMBER_COUNT_KEYWORDS) {
            clearCounts[kw] = ''
        }
        resolvedUpdateFormData({
            ...clearCounts,
            _memberDataUploaded: false,
        } as Partial<IGHIFormData>)
        setIsMemberUploadOpen(false)
        toast.success('Member data removed')
    }, [resolvedUpdateFormData])

    const uploadedMemberCount = useMemo(() => {
        if (!(resolvedFormData as Record<string, unknown>)._memberDataUploaded)
            return 0
        const fv = resolvedFormData as Record<string, unknown>
        return (
            (parseInt(String(fv.NO_EMPLOYEES || 0)) || 0) +
            (parseInt(String(fv.TOTAL_DEP || 0)) || 0)
        )
    }, [
        (resolvedFormData as Record<string, unknown>)._memberDataUploaded,
        (resolvedFormData as Record<string, unknown>).NO_EMPLOYEES,
        (resolvedFormData as Record<string, unknown>).TOTAL_DEP,
    ])

    const values = resolvedFormData as unknown as Record<string, string>

    const tabs = [
        { key: 0, label: t('ghi.steps.rmImd', 'RM / IMD') },
        { key: 1, label: t('ghi.steps.client', 'Client Details') },
        { key: 2, label: t('ghi.steps.documents', 'Documents') },
    ]

    // Common props for all DynamicSectionRenderer instances
    const commonProps = {
        values,
        onChange: handleFieldChange,
        columns: 3 as const,
        errorFields,
        readOnly,
        repeaters: resolvedFormData.repeaters,
        onRepeaterChange: handleRepeaterChange,
    }

    return (
        <div className="space-y-6">
            {/* Sub-tab navigation */}
            <div className="flex gap-1 border-b border-slate-200 dark:border-slate-700">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => handleSubStepChange(tab.key)}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                            currentSubStep === tab.key
                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Sub-tab 0: RM / IMD Details */}
            {currentSubStep === 0 && (
                <div className="space-y-4">
                    <Section
                        icon={<UserCog />}
                        title={t('ghi.proposer.rmTitle', 'RM Details')}
                        subtitle={t(
                            'ghi.proposer.rmSubtitle',
                            'Relationship manager information'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['RMDETAIL']}
                            {...commonProps}
                        />
                    </Section>

                    <Section
                        icon={<Users />}
                        title={t('ghi.proposer.imdTitle', 'IMD Details')}
                        subtitle={t(
                            'ghi.proposer.imdSubtitle',
                            'Intermediary details'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['IMDDETAIL']}
                            {...commonProps}
                        />
                    </Section>
                </div>
            )}

            {/* Sub-tab 1: Client Details — each section as a separate card */}
            {currentSubStep === 1 && (
                <div className="space-y-4">
                    <Section
                        icon={<Building2 />}
                        title={t('ghi.proposer.clientTitle', 'Client Details')}
                        subtitle={t(
                            'ghi.proposer.clientSubtitle',
                            'Company and proposer information'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['CLIENTDETAIL']}
                            {...commonProps}
                        />
                    </Section>

                    <Section
                        icon={<Receipt />}
                        title={t('ghi.proposer.gstTitle', 'GST Details')}
                        subtitle={t(
                            'ghi.proposer.gstSubtitle',
                            'Tax registration and exemption'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['GSTDETAIL']}
                            {...commonProps}
                        />
                    </Section>

                    <Section
                        icon={<MapPin />}
                        title={t(
                            'ghi.proposer.addressTitle',
                            'Address Details'
                        )}
                        subtitle={t(
                            'ghi.proposer.addressSubtitle',
                            'Registered address'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['ADDRESSDETAIL']}
                            {...commonProps}
                        />
                    </Section>

                    <Section
                        icon={<Phone />}
                        title={t(
                            'ghi.proposer.contactTitle',
                            'Contact Details'
                        )}
                        subtitle={t(
                            'ghi.proposer.contactSubtitle',
                            'Contact persons'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['CONTACTDETAIL']}
                            {...commonProps}
                        />
                    </Section>

                    <Section
                        icon={<Landmark />}
                        title={t(
                            'ghi.proposer.bankingTitle',
                            'Banking Details'
                        )}
                        subtitle={t(
                            'ghi.proposer.bankingSubtitle',
                            'Bank account information'
                        )}
                    >
                        <DynamicSectionRenderer
                            sections={['BANKINGDETAIL']}
                            {...commonProps}
                        />
                    </Section>
                </div>
            )}

            {/* Sub-tab 2: Documents */}
            {currentSubStep === 2 && (
                <Section
                    icon={<FileUp />}
                    title={t('ghi.proposer.documentsTitle', 'Documents')}
                    subtitle={t(
                        'ghi.proposer.documentsSubtitle',
                        'Required document uploads'
                    )}
                    action={
                        groupId ? (
                            (resolvedFormData as Record<string, unknown>)
                                ._memberDataUploaded ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMemberDrawerMode('view')
                                        setIsMemberUploadOpen(true)
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-md hover:bg-green-100 dark:hover:bg-green-900 transition-colors"
                                >
                                    <Eye className="w-3.5 h-3.5" />
                                    {t(
                                        'ghi.memberUpload.viewMemberData',
                                        'View Member Data'
                                    )}
                                    {uploadedMemberCount > 0 && (
                                        <span className="ml-1 px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200">
                                            {uploadedMemberCount}
                                        </span>
                                    )}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMemberDrawerMode('upload')
                                        setIsMemberUploadOpen(true)
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                                >
                                    <Upload className="w-3.5 h-3.5" />
                                    {t(
                                        'ghi.memberUpload.uploadMemberData',
                                        'Upload Member Data'
                                    )}
                                </button>
                            )
                        ) : undefined
                    }
                >
                    <DocumentSectionRenderer
                        sections={['DOCUMENTSECTION']}
                        formData={resolvedFormData}
                        updateFormData={(updates) =>
                            resolvedUpdateFormData(
                                updates as Partial<IGHIFormData>
                            )
                        }
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}

            {/* Member Upload Drawer */}
            <MemberUploadDrawer
                isOpen={isMemberUploadOpen}
                onClose={() => setIsMemberUploadOpen(false)}
                groupId={groupId}
                mode={memberDrawerMode}
                onSaveComplete={handleMemberUploadComplete}
                onRemoveComplete={handleMemberRemoveComplete}
                readOnly={readOnly}
            />
        </div>
    )
}

export default ProposerStep
