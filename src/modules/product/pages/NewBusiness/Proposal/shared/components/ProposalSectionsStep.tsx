/**
 * ProposalSectionsStep - Dynamic proposal sections step for ALL proposal wizards
 *
 * Renders up to 22 product-config-driven sections as collapsible Section cards.
 * Sections with no fields are auto-hidden.
 * Section ordering is driven by `sectionorder` metadata via `getAllSections()`.
 */
import React, { useMemo } from 'react'
import {
    Heart,
    Users,
    FileText,
    Mail,
    UserCheck,
    Shield,
    DollarSign,
    UserPlus,
    ClipboardList,
    Banknote,
    User,
    Contact,
    MapPin,
    Fingerprint,
    Building2,
    Globe,
    ShieldCheck,
    Activity,
    Scissors,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'

// The proposal sections to check
export const PROPOSAL_SECTIONS = [
    'HEALTHINPUTSECTION',
    'TRUSTEESECTION',
    'BENEFICIARYSECTION',
    'DOCUMENTSECTION',
    'COMMUNICATIONPREFERENCESECTION',
    'APPOINTEESECTION',
    'INSUREDSECTION',
    'PAYORSECTION',
    'ASSIGNEESECTION',
    'PROPOSERSECTION',
    'PAYOUTSECTION',
    'NOMINEEDETAILSSECTION',
    'PROPOSERADDRESSSECTION',
    'CKYCSECTION',
    'BANKDETAILSSECTION',
    'FATCASECTION',
    'DECLAUTHSECTION',
    'PREVIOUSPOLICYSECTION',
    'HEALTHQUESTIONNAIRESECTION',
    'LIFESTYLESECTION',
    'FAMILYHISTORYSECTION',
    'SURGERYHISTORYSECTION',
] as const

type ProposalSectionName = (typeof PROPOSAL_SECTIONS)[number]

// Section display metadata: icon, iconColor, translationKey
const SECTION_META: Record<
    ProposalSectionName,
    {
        icon: React.ReactNode
        iconColor: string
        translationKey: string
    }
> = {
    HEALTHINPUTSECTION: {
        icon: <Heart className="w-5 h-5" />,
        iconColor: 'text-rose-600 dark:text-rose-400',
        translationKey: 'proposal.sections.healthInput',
    },
    TRUSTEESECTION: {
        icon: <Users className="w-5 h-5" />,
        iconColor: 'text-indigo-600 dark:text-indigo-400',
        translationKey: 'proposal.sections.trustee',
    },
    BENEFICIARYSECTION: {
        icon: <UserPlus className="w-5 h-5" />,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        translationKey: 'proposal.sections.beneficiary',
    },
    DOCUMENTSECTION: {
        icon: <FileText className="w-5 h-5" />,
        iconColor: 'text-amber-600 dark:text-amber-400',
        translationKey: 'proposal.sections.documents',
    },
    COMMUNICATIONPREFERENCESECTION: {
        icon: <Mail className="w-5 h-5" />,
        iconColor: 'text-sky-600 dark:text-sky-400',
        translationKey: 'proposal.sections.communicationPreference',
    },
    APPOINTEESECTION: {
        icon: <UserCheck className="w-5 h-5" />,
        iconColor: 'text-teal-600 dark:text-teal-400',
        translationKey: 'proposal.sections.appointee',
    },
    INSUREDSECTION: {
        icon: <Shield className="w-5 h-5" />,
        iconColor: 'text-blue-600 dark:text-blue-400',
        translationKey: 'proposal.sections.insured',
    },
    PAYORSECTION: {
        icon: <DollarSign className="w-5 h-5" />,
        iconColor: 'text-green-600 dark:text-green-400',
        translationKey: 'proposal.sections.payor',
    },
    ASSIGNEESECTION: {
        icon: <Contact className="w-5 h-5" />,
        iconColor: 'text-purple-600 dark:text-purple-400',
        translationKey: 'proposal.sections.assignee',
    },
    PROPOSERSECTION: {
        icon: <User className="w-5 h-5" />,
        iconColor: 'text-primary-600 dark:text-primary-400',
        translationKey: 'proposal.sections.proposer',
    },
    PAYOUTSECTION: {
        icon: <Banknote className="w-5 h-5" />,
        iconColor: 'text-orange-600 dark:text-orange-400',
        translationKey: 'proposal.sections.payout',
    },
    NOMINEEDETAILSSECTION: {
        icon: <ClipboardList className="w-5 h-5" />,
        iconColor: 'text-cyan-600 dark:text-cyan-400',
        translationKey: 'proposal.sections.nomineeDetails',
    },
    PROPOSERADDRESSSECTION: {
        icon: <MapPin className="w-5 h-5" />,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        translationKey: 'proposal.sections.proposerAddress',
    },
    CKYCSECTION: {
        icon: <Fingerprint className="w-5 h-5" />,
        iconColor: 'text-violet-600 dark:text-violet-400',
        translationKey: 'proposal.sections.ckyc',
    },
    BANKDETAILSSECTION: {
        icon: <Building2 className="w-5 h-5" />,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        translationKey: 'proposal.sections.bankDetails',
    },
    FATCASECTION: {
        icon: <Globe className="w-5 h-5" />,
        iconColor: 'text-blue-600 dark:text-blue-400',
        translationKey: 'proposal.sections.fatca',
    },
    DECLAUTHSECTION: {
        icon: <ShieldCheck className="w-5 h-5" />,
        iconColor: 'text-purple-600 dark:text-purple-400',
        translationKey: 'proposal.sections.declAuth',
    },
    PREVIOUSPOLICYSECTION: {
        icon: <FileText className="w-5 h-5" />,
        iconColor: 'text-amber-600 dark:text-amber-400',
        translationKey: 'proposal.sections.previousPolicy',
    },
    HEALTHQUESTIONNAIRESECTION: {
        icon: <Heart className="w-5 h-5" />,
        iconColor: 'text-rose-600 dark:text-rose-400',
        translationKey: 'proposal.sections.healthQuestionnaire',
    },
    LIFESTYLESECTION: {
        icon: <Activity className="w-5 h-5" />,
        iconColor: 'text-green-600 dark:text-green-400',
        translationKey: 'proposal.sections.lifestyle',
    },
    FAMILYHISTORYSECTION: {
        icon: <Users className="w-5 h-5" />,
        iconColor: 'text-indigo-600 dark:text-indigo-400',
        translationKey: 'proposal.sections.familyHistory',
    },
    SURGERYHISTORYSECTION: {
        icon: <Scissors className="w-5 h-5" />,
        iconColor: 'text-orange-600 dark:text-orange-400',
        translationKey: 'proposal.sections.surgeryHistory',
    },
}

// Default fallback labels (used as t() fallback)
const SECTION_DEFAULT_LABELS: Record<ProposalSectionName, string> = {
    HEALTHINPUTSECTION: 'Health Details',
    TRUSTEESECTION: 'Trustee Details',
    BENEFICIARYSECTION: 'Beneficiary Details',
    DOCUMENTSECTION: 'Document Details',
    COMMUNICATIONPREFERENCESECTION: 'Communication Preferences',
    APPOINTEESECTION: 'Appointee Details',
    INSUREDSECTION: 'Insured Details',
    PAYORSECTION: 'Payor Details',
    ASSIGNEESECTION: 'Assignee Details',
    PROPOSERSECTION: 'Proposer Details',
    PAYOUTSECTION: 'Payout Details',
    NOMINEEDETAILSSECTION: 'Nominee Details',
    PROPOSERADDRESSSECTION: 'Proposer Address',
    CKYCSECTION: 'CKYC Verification',
    BANKDETAILSSECTION: 'Bank Details',
    FATCASECTION: 'FATCA Declaration',
    DECLAUTHSECTION: 'Declaration & Authorization',
    PREVIOUSPOLICYSECTION: 'Previous Policy Details',
    HEALTHQUESTIONNAIRESECTION: 'Health Questionnaire',
    LIFESTYLESECTION: 'Lifestyle Details',
    FAMILYHISTORYSECTION: 'Family History',
    SURGERYHISTORYSECTION: 'Surgery History',
}

interface ProposalSectionsStepProps {
    formData: Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const ProposalSectionsStep: React.FC<ProposalSectionsStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields, getAllSections } = useProductConfig()

    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    // Determine which sections have fields and their order
    const visibleSections = useMemo(() => {
        if (!config) return []

        // Get all sections ordered by sectionorder metadata
        const allOrdered = getAllSections()

        // Build a set for quick lookup of proposal section names
        const proposalSectionSet = new Set<string>(PROPOSAL_SECTIONS)

        // Filter to only proposal sections that have fields, preserving sectionorder
        const ordered: ProposalSectionName[] = []
        for (const sectionName of allOrdered) {
            if (proposalSectionSet.has(sectionName)) {
                const fields = getSectionFields(sectionName)
                if (fields.length > 0) {
                    ordered.push(sectionName as ProposalSectionName)
                }
            }
        }

        // Also check for any proposal sections not in allOrdered (fallback: append at end)
        for (const sectionName of PROPOSAL_SECTIONS) {
            if (!ordered.includes(sectionName)) {
                const fields = getSectionFields(sectionName)
                if (fields.length > 0) {
                    ordered.push(sectionName)
                }
            }
        }

        return ordered
    }, [config, getAllSections, getSectionFields])

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // If no sections have fields, render nothing
    if (visibleSections.length === 0) {
        return null
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('proposal.steps.proposal', 'Proposal')}
                subtitle={t(
                    'proposal.steps.proposalSubtitle',
                    'Complete the proposal-specific information below'
                )}
            />

            {visibleSections.map((sectionName) => {
                const meta = SECTION_META[sectionName]
                return (
                    <Section
                        key={sectionName}
                        title={t(
                            meta.translationKey,
                            SECTION_DEFAULT_LABELS[sectionName]
                        )}
                        icon={meta.icon}
                        iconColor={meta.iconColor}
                    >
                        <DynamicSectionRenderer
                            sections={sectionName}
                            values={values}
                            onChange={handleFieldChange}
                            columns={4}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    </Section>
                )
            })}
        </div>
    )
}
