/**
 * IntimateNewClaim - Multi-step wizard for claim intimation
 * Design: Premium corporate fintech with step progression
 */
import React, { useState, useMemo, useCallback } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { clsx } from 'clsx'
import {
    ArrowLeft,
    ArrowRight,
    Search,
    Shield,
    FileText,
    Calendar,
    User,
    DollarSign,
    Building2,
    CreditCard,
    CheckCircle,
    AlertTriangle,
    Upload,
    AlertCircle,
    Check,
    Flame,
    Car,
    Heart,
    Droplets,
    Zap,
    Home,
    Package,
    HelpCircle,
    Sparkles,
    ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui'
import {
    RHFTextInput,
    RHFTextarea,
    RHFSelect,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { DocumentsPanel } from '@/components/Documents'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/constants/currency'
import { intimateClaim, type ClaimantDetails } from '@/services/claimService'
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import {
    claimFormSchema,
    type ClaimFormData,
    LOSS_STEP_FIELDS,
    CLAIMANT_STEP_FIELDS,
} from './schemas/claim.schema'

// ===== Types =====
type WizardStep = 'policy' | 'loss' | 'claimant' | 'documents' | 'review'

interface PolicyDetails {
    policyid: string
    policynumber: string
    policyholder: string
    lob: string
    sublob: string
    productname: string
    suminsured: number
    effectivedate: string
    expirydate: string
}

// ===== Step Progress Component =====
const StepProgressBar: React.FC<{
    steps: Array<{ id: WizardStep; label: string; icon: React.ReactNode }>
    currentStep: WizardStep
}> = ({ steps, currentStep }) => {
    const currentIndex = steps.findIndex((s) => s.id === currentStep)

    return (
        <div className="flex items-center justify-center gap-2">
            {steps.map((step, idx) => {
                const isActive = step.id === currentStep
                const isCompleted = idx < currentIndex

                return (
                    <React.Fragment key={step.id}>
                        <div className="flex flex-col items-center gap-1.5">
                            <div
                                className={clsx(
                                    'w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300',
                                    isCompleted
                                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                                        : isActive
                                          ? 'bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500-30 scale-110'
                                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                                )}
                            >
                                {isCompleted ? (
                                    <Check className="w-5 h-5" />
                                ) : (
                                    step.icon
                                )}
                            </div>
                            <span
                                className={clsx(
                                    'text-xs font-medium transition-colors duration-200 hidden sm:block',
                                    isActive
                                        ? 'text-primary-600 dark:text-primary-400'
                                        : isCompleted
                                          ? 'text-emerald-600 dark:text-emerald-400'
                                          : 'text-slate-400 dark:text-slate-500'
                                )}
                            >
                                {step.label}
                            </span>
                        </div>

                        {idx < steps.length - 1 && (
                            <div
                                className={clsx(
                                    'w-12 lg:w-20 h-1 rounded-full transition-all duration-300',
                                    idx < currentIndex
                                        ? 'bg-emerald-500'
                                        : 'bg-slate-200 dark:bg-slate-700'
                                )}
                            />
                        )}
                    </React.Fragment>
                )
            })}
        </div>
    )
}

// ===== Info Item Component =====
const InfoItem: React.FC<{
    icon?: React.ReactNode
    label: string
    value: React.ReactNode
}> = ({ icon, label, value }) => (
    <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            {icon}
            <span className="text-xs font-medium">{label}</span>
        </div>
        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {value || '-'}
        </div>
    </div>
)

// ===== Policy Card Component =====
const PolicyCard: React.FC<{
    policy: PolicyDetails
    selected?: boolean
    onSelect?: () => void
}> = ({ policy, selected, onSelect }) => (
    <div
        onClick={onSelect}
        className={clsx(
            'p-5 rounded-2xl border-2 transition-all duration-200 cursor-pointer',
            'hover:shadow-lg',
            selected
                ? 'border-primary-500 bg-primary-50-50 dark:bg-slate-700 shadow-lg shadow-primary-500-10'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-primary-300 dark:hover:border-primary-700'
        )}
    >
        <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
                <div
                    className={clsx(
                        'w-12 h-12 rounded-xl flex items-center justify-center',
                        selected
                            ? 'bg-primary-100 dark:bg-slate-700 text-primary-600 dark:text-primary-400'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    )}
                >
                    <FileText className="w-6 h-6" />
                </div>
                <div>
                    <p className="font-display font-bold text-slate-800 dark:text-slate-100 text-lg">
                        {policy.policynumber}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {policy.policyholder}
                    </p>
                </div>
            </div>
            {selected && (
                <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center">
                    <Check className="w-5 h-5 text-white" />
                </div>
            )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <InfoItem
                icon={<Building2 className="w-3.5 h-3.5" />}
                label="Product"
                value={policy.productname}
            />
            <InfoItem
                icon={<Shield className="w-3.5 h-3.5" />}
                label="LOB"
                value={`${policy.lob} - ${policy.sublob}`}
            />
            <InfoItem
                icon={<DollarSign className="w-3.5 h-3.5" />}
                label="Sum Insured"
                value={formatCurrency(policy.suminsured)}
            />
            <InfoItem
                icon={<Calendar className="w-3.5 h-3.5" />}
                label="Valid Till"
                value={policy.expirydate}
            />
        </div>
    </div>
)

// ===== Section Header Component =====
const SectionHeader: React.FC<{
    icon: React.ReactNode
    title: string
    subtitle?: string
    iconColor?: string
}> = ({
    icon,
    title,
    subtitle,
    iconColor = 'text-primary-600 dark:text-primary-400',
}) => (
    <div className="flex items-center gap-3 mb-6">
        <div
            className={clsx(
                'w-11 h-11 rounded-xl flex items-center justify-center',
                'bg-linear-to-br from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800',
                iconColor
            )}
        >
            {icon}
        </div>
        <div>
            <h3 className="font-display text-lg font-bold text-slate-800 dark:text-slate-100">
                {title}
            </h3>
            {subtitle && (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {subtitle}
                </p>
            )}
        </div>
    </div>
)

// ===== Loss Type Icons =====
const lossTypeIcons: Record<string, React.ReactNode> = {
    ACCIDENT: <Car className="w-5 h-5" />,
    FIRE: <Flame className="w-5 h-5" />,
    THEFT: <AlertTriangle className="w-5 h-5" />,
    NATURAL: <Droplets className="w-5 h-5" />,
    MEDICAL: <Heart className="w-5 h-5" />,
    ELECTRICAL: <Zap className="w-5 h-5" />,
    PROPERTY: <Home className="w-5 h-5" />,
    CARGO: <Package className="w-5 h-5" />,
    OTHER: <HelpCircle className="w-5 h-5" />,
}

// ===== Main Component =====
export const IntimateNewClaim: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const goBack = useGoBack('/product/claims')
    const { user } = useAuthStore()

    // Wizard state
    const [currentStep, setCurrentStep] = useState<WizardStep>('policy')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [showSuccess, setShowSuccess] = useState(false)
    const [createdClaimNumber, setCreatedClaimNumber] = useState('')

    // Policy search state
    const [policySearch, setPolicySearch] = useState('')
    const [isSearching, setIsSearching] = useState(false)
    const [searchResults, setSearchResults] = useState<PolicyDetails[]>([])
    const [selectedPolicy, setSelectedPolicy] = useState<PolicyDetails | null>(
        null
    )

    // Form state (loss details + claimant details)
    const form = useForm<ClaimFormData>({
        resolver: zodResolver(claimFormSchema),
        defaultValues: {
            lossDate: '',
            lossType: '',
            lossLocation: '',
            lossDescription: '',
            estimatedAmount: '',
            claimantType: 'INSURED',
            claimantName: '',
            contactNumber: '',
            email: '',
            address: '',
            accountNumber: '',
            bankName: '',
            branchName: '',
            ifscCode: '',
        },
    })

    // Declaration state
    const [declarationAccepted, setDeclarationAccepted] = useState(false)

    // Steps configuration
    const steps = useMemo(
        () => [
            {
                id: 'policy' as WizardStep,
                label: t('claims.intimate.steps.policy', 'Policy'),
                icon: <FileText className="w-5 h-5" />,
            },
            {
                id: 'loss' as WizardStep,
                label: t('claims.intimate.steps.loss', 'Loss Details'),
                icon: <AlertTriangle className="w-5 h-5" />,
            },
            {
                id: 'claimant' as WizardStep,
                label: t('claims.intimate.steps.claimant', 'Claimant'),
                icon: <User className="w-5 h-5" />,
            },
            {
                id: 'documents' as WizardStep,
                label: t('claims.intimate.steps.documents', 'Documents'),
                icon: <Upload className="w-5 h-5" />,
            },
            {
                id: 'review' as WizardStep,
                label: t('claims.intimate.steps.review', 'Review'),
                icon: <CheckCircle className="w-5 h-5" />,
            },
        ],
        [t]
    )

    const currentStepIndex = steps.findIndex((s) => s.id === currentStep)

    // Policy search handler
    const handlePolicySearch = useCallback(async () => {
        if (!policySearch.trim()) return

        setIsSearching(true)
        try {
            const response = await apiClient.post(
                API_ENDPOINTS.POLICIES.GET_BY_ID,
                {
                    policynumber: policySearch,
                }
            )

            if (response.data?.statusCode === 200 && response.data?.response) {
                const data = response.data.response
                const policies = Array.isArray(data) ? data : [data]
                setSearchResults(
                    policies.map((p: Record<string, unknown>) => ({
                        policyid: String(p.policyid || ''),
                        policynumber: String(p.policynumber || ''),
                        policyholder: String(
                            p.policyholder || p.insuredname || ''
                        ),
                        lob: String(p.lob || ''),
                        sublob: String(p.sublob || ''),
                        productname: String(p.productname || ''),
                        suminsured: Number(p.suminsured || 0),
                        effectivedate: String(
                            p.effectivedate || p.policyeffectivedate || ''
                        ),
                        expirydate: String(
                            p.expirydate || p.policyexpirydate || ''
                        ),
                    }))
                )
            } else {
                setSearchResults([])
            }
        } catch {
            setSearchResults([])
        } finally {
            setIsSearching(false)
        }
    }, [policySearch])

    // Step validation (for non-form steps; form steps use form.trigger())
    const canProceed = useMemo(() => {
        switch (currentStep) {
            case 'policy':
                return !!selectedPolicy
            case 'loss':
            case 'claimant':
                return true // Validated via form.trigger() on Next click
            case 'documents':
                return true
            case 'review':
                return declarationAccepted
            default:
                return false
        }
    }, [currentStep, selectedPolicy, declarationAccepted])

    // Navigation handlers
    const handleNext = async () => {
        if (currentStep === 'loss') {
            const valid = await form.trigger([...LOSS_STEP_FIELDS])
            if (!valid) return
        } else if (currentStep === 'claimant') {
            const valid = await form.trigger([...CLAIMANT_STEP_FIELDS])
            if (!valid) return
        } else if (!canProceed) return

        if (currentStepIndex < steps.length - 1) {
            setCurrentStep(steps[currentStepIndex + 1].id)
        }
    }

    const handleBack = () => {
        if (currentStepIndex > 0) {
            setCurrentStep(steps[currentStepIndex - 1].id)
        }
    }

    // Submit handler
    const handleSubmit = async () => {
        if (!selectedPolicy || !user) return

        const data = form.getValues()
        setIsSubmitting(true)
        try {
            const claimantData: ClaimantDetails = {
                claimantname: data.claimantName,
                claimanttype: data.claimantType,
                contactnumber: data.contactNumber,
                email: data.email,
                address: data.address,
            }

            if (data.accountNumber) {
                claimantData.bankdetails = {
                    accountnumber: data.accountNumber,
                    bankname: data.bankName,
                    branchname: data.branchName,
                    ifsccode: data.ifscCode,
                }
            }

            const result = await intimateClaim({
                policynumber: selectedPolicy.policynumber,
                lossdate: data.lossDate,
                lossdescription: data.lossDescription,
                losstype: data.lossType,
                losslocation: data.lossLocation,
                claimamount: data.estimatedAmount
                    ? parseFloat(data.estimatedAmount)
                    : undefined,
                claimantdetails: claimantData,
                userid: user.id,
            })

            if (result) {
                setCreatedClaimNumber(result.claimnumber)
                setShowSuccess(true)
            }
        } catch {
            // Error handled by service
        } finally {
            setIsSubmitting(false)
        }
    }

    // Loss type options
    const lossTypeOptions = [
        { value: 'ACCIDENT', label: t('claims.lossType.accident', 'Accident') },
        { value: 'FIRE', label: t('claims.lossType.fire', 'Fire') },
        {
            value: 'THEFT',
            label: t('claims.lossType.theft', 'Theft / Burglary'),
        },
        {
            value: 'NATURAL',
            label: t('claims.lossType.natural', 'Natural Disaster'),
        },
        {
            value: 'MEDICAL',
            label: t('claims.lossType.medical', 'Medical Emergency'),
        },
        {
            value: 'ELECTRICAL',
            label: t('claims.lossType.electrical', 'Electrical Damage'),
        },
        {
            value: 'PROPERTY',
            label: t('claims.lossType.property', 'Property Damage'),
        },
        { value: 'CARGO', label: t('claims.lossType.cargo', 'Cargo Loss') },
        { value: 'OTHER', label: t('claims.lossType.other', 'Other') },
    ]

    const formValues = form.getValues()

    return (
        <FormProvider {...form}>
            <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-8">
                {/* Header */}
                <div
                    className={clsx(
                        'relative overflow-hidden rounded-2xl',
                        'bg-linear-to-r from-primary-600 via-primary-700 to-primary-800',
                        'dark:from-primary-800 dark:via-primary-900 dark:to-slate-900',
                        'border border-primary-500-20 dark:border-slate-600'
                    )}
                >
                    {/* Decorative elements */}
                    <div className="absolute inset-0 overflow-hidden">
                        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-white/5" />
                        <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-white/5" />
                    </div>

                    <div className="relative px-6 py-5">
                        <div className="flex items-center gap-4 mb-6">
                            <button
                                onClick={goBack}
                                className={clsx(
                                    'w-10 h-10 rounded-xl flex items-center justify-center',
                                    'bg-white/10 hover:bg-white/20',
                                    'text-white',
                                    'transition-all duration-200'
                                )}
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                            <div>
                                <h1 className="font-display text-xl lg:text-2xl font-bold text-white">
                                    {t(
                                        'claims.intimate.title',
                                        'Intimate New Claim'
                                    )}
                                </h1>
                                <p className="text-primary-100 dark:text-slate-400 text-sm">
                                    {t(
                                        'claims.intimate.subtitle',
                                        'Register a new insurance claim'
                                    )}
                                </p>
                            </div>
                        </div>

                        <StepProgressBar
                            steps={steps}
                            currentStep={currentStep}
                        />
                    </div>
                </div>

                {/* Main Content Card */}
                <Card padding="lg" className="overflow-visible">
                    {/* Step 1: Policy Search */}
                    {currentStep === 'policy' && (
                        <div className="space-y-6 animate-fade-in">
                            <SectionHeader
                                icon={<FileText className="w-5 h-5" />}
                                title={t(
                                    'claims.intimate.policySearch',
                                    'Search Policy'
                                )}
                                subtitle={t(
                                    'claims.intimate.policySearchSub',
                                    'Find the policy to file a claim against'
                                )}
                            />

                            {/* Search Input */}
                            <div className="flex gap-3">
                                <div className="flex-1">
                                    <Input
                                        placeholder={t(
                                            'claims.intimate.policyPlaceholder',
                                            'Enter policy number...'
                                        )}
                                        value={policySearch}
                                        onChange={(e) =>
                                            setPolicySearch(e.target.value)
                                        }
                                        onKeyDown={(e) =>
                                            e.key === 'Enter' &&
                                            handlePolicySearch()
                                        }
                                        leftIcon={
                                            <Search className="w-4 h-4" />
                                        }
                                    />
                                </div>
                                <Button
                                    variant="primary"
                                    onClick={handlePolicySearch}
                                    loading={isSearching}
                                    icon={<Search className="w-4 h-4" />}
                                >
                                    {t('common.search', 'Search')}
                                </Button>
                            </div>

                            {/* Search Results */}
                            {searchResults.length > 0 && (
                                <div className="space-y-4">
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'claims.intimate.resultsFound',
                                            '{{count}} policy found',
                                            { count: searchResults.length }
                                        )}
                                    </p>
                                    {searchResults.map((policy) => (
                                        <PolicyCard
                                            key={policy.policyid}
                                            policy={policy}
                                            selected={
                                                selectedPolicy?.policyid ===
                                                policy.policyid
                                            }
                                            onSelect={() =>
                                                setSelectedPolicy(policy)
                                            }
                                        />
                                    ))}
                                </div>
                            )}

                            {/* No Results */}
                            {policySearch &&
                                searchResults.length === 0 &&
                                !isSearching && (
                                    <div className="text-center py-12">
                                        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                            <Search className="w-8 h-8 text-slate-400" />
                                        </div>
                                        <p className="text-slate-600 dark:text-slate-300 font-medium">
                                            {t(
                                                'claims.intimate.noResults',
                                                'No policies found'
                                            )}
                                        </p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                            {t(
                                                'claims.intimate.tryAgain',
                                                'Please check the policy number and try again'
                                            )}
                                        </p>
                                    </div>
                                )}
                        </div>
                    )}

                    {/* Step 2: Loss Details */}
                    {currentStep === 'loss' && (
                        <div className="space-y-6 animate-fade-in">
                            <SectionHeader
                                icon={<AlertTriangle className="w-5 h-5" />}
                                title={t(
                                    'claims.intimate.lossDetails',
                                    'Loss Details'
                                )}
                                subtitle={t(
                                    'claims.intimate.lossDetailsSub',
                                    'Provide information about the incident'
                                )}
                                iconColor="text-amber-600 dark:text-amber-400"
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <RHFDateInput
                                    name="lossDate"
                                    label={t(
                                        'claims.intimate.lossDate',
                                        'Date of Loss'
                                    )}
                                    required
                                    storeAsString
                                />

                                <RHFSelect
                                    name="lossType"
                                    label={t(
                                        'claims.intimate.lossType',
                                        'Type of Loss'
                                    )}
                                    required
                                    placeholder={t(
                                        'common.select',
                                        'Select...'
                                    )}
                                    options={lossTypeOptions}
                                />
                            </div>

                            {/* Selected Loss Type Card */}
                            {formValues.lossType && (
                                <div
                                    className={clsx(
                                        'flex items-center gap-3 p-4 rounded-xl',
                                        'bg-amber-50 dark:bg-amber-900/20',
                                        'border border-amber-200 dark:border-amber-800/30'
                                    )}
                                >
                                    <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
                                        {lossTypeIcons[formValues.lossType] || (
                                            <HelpCircle className="w-5 h-5" />
                                        )}
                                    </div>
                                    <span className="font-medium text-amber-800 dark:text-amber-200">
                                        {
                                            lossTypeOptions.find(
                                                (o) =>
                                                    o.value ===
                                                    formValues.lossType
                                            )?.label
                                        }
                                    </span>
                                </div>
                            )}

                            <RHFTextInput
                                name="lossLocation"
                                label={t(
                                    'claims.intimate.lossLocation',
                                    'Location of Loss'
                                )}
                                placeholder={t(
                                    'claims.intimate.locationPlaceholder',
                                    'Enter the location where the incident occurred'
                                )}
                            />

                            <RHFTextarea
                                name="lossDescription"
                                label={t(
                                    'claims.intimate.lossDescription',
                                    'Description of Loss'
                                )}
                                placeholder={t(
                                    'claims.intimate.descriptionPlaceholder',
                                    'Provide detailed description of what happened...'
                                )}
                                rows={4}
                                required
                            />

                            <RHFTextInput
                                name="estimatedAmount"
                                label={t(
                                    'claims.intimate.estimatedAmount',
                                    'Estimated Claim Amount'
                                )}
                                placeholder="0.00"
                            />
                        </div>
                    )}

                    {/* Step 3: Claimant Details */}
                    {currentStep === 'claimant' && (
                        <div className="space-y-6 animate-fade-in">
                            <SectionHeader
                                icon={<User className="w-5 h-5" />}
                                title={t(
                                    'claims.intimate.claimantDetails',
                                    'Claimant Details'
                                )}
                                subtitle={t(
                                    'claims.intimate.claimantDetailsSub',
                                    'Who is filing this claim?'
                                )}
                                iconColor="text-emerald-600 dark:text-emerald-400"
                            />

                            <RHFSelect
                                name="claimantType"
                                label={t(
                                    'claims.intimate.claimantType',
                                    'Claimant Type'
                                )}
                                required
                                options={[
                                    {
                                        value: 'INSURED',
                                        label: t(
                                            'claims.claimantType.insured',
                                            'Insured'
                                        ),
                                    },
                                    {
                                        value: 'THIRD_PARTY',
                                        label: t(
                                            'claims.claimantType.thirdParty',
                                            'Third Party'
                                        ),
                                    },
                                    {
                                        value: 'BENEFICIARY',
                                        label: t(
                                            'claims.claimantType.beneficiary',
                                            'Beneficiary'
                                        ),
                                    },
                                ]}
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <RHFTextInput
                                    name="claimantName"
                                    label={t(
                                        'claims.intimate.claimantName',
                                        'Claimant Name'
                                    )}
                                    required
                                />

                                <RHFTextInput
                                    name="contactNumber"
                                    label={t(
                                        'claims.intimate.contactNumber',
                                        'Contact Number'
                                    )}
                                    required
                                />
                            </div>

                            <RHFTextInput
                                name="email"
                                label={t(
                                    'claims.intimate.email',
                                    'Email Address'
                                )}
                            />

                            <RHFTextarea
                                name="address"
                                label={t('claims.intimate.address', 'Address')}
                                rows={2}
                            />

                            {/* Bank Details Section */}
                            <div
                                className={clsx(
                                    'p-5 rounded-xl border',
                                    'bg-slate-50 dark:bg-slate-800/50',
                                    'border-slate-200 dark:border-slate-700'
                                )}
                            >
                                <div className="flex items-center gap-2 mb-4">
                                    <CreditCard className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                                        {t(
                                            'claims.intimate.bankDetails',
                                            'Bank Details'
                                        )}
                                    </span>
                                    <Badge variant="default" size="sm">
                                        {t('common.optional', 'Optional')}
                                    </Badge>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <RHFTextInput
                                        name="accountNumber"
                                        label={t(
                                            'claims.intimate.accountNumber',
                                            'Account Number'
                                        )}
                                    />
                                    <RHFTextInput
                                        name="bankName"
                                        label={t(
                                            'claims.intimate.bankName',
                                            'Bank Name'
                                        )}
                                    />
                                    <RHFTextInput
                                        name="branchName"
                                        label={t(
                                            'claims.intimate.branchName',
                                            'Branch Name'
                                        )}
                                    />
                                    <RHFTextInput
                                        name="ifscCode"
                                        label={t(
                                            'claims.intimate.ifscCode',
                                            'IFSC Code'
                                        )}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 4: Documents */}
                    {currentStep === 'documents' && (
                        <div className="space-y-6 animate-fade-in">
                            <SectionHeader
                                icon={<Upload className="w-5 h-5" />}
                                title={t(
                                    'claims.intimate.documents',
                                    'Upload Documents'
                                )}
                                subtitle={t(
                                    'claims.intimate.documentsSub',
                                    'Attach supporting documents for your claim'
                                )}
                                iconColor="text-primary-600 dark:text-primary-400"
                            />

                            <div
                                className={clsx(
                                    'p-4 rounded-xl',
                                    'bg-blue-50 dark:bg-blue-900/20',
                                    'border border-blue-200 dark:border-blue-800/30'
                                )}
                            >
                                <div className="flex items-start gap-3">
                                    <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                                            {t(
                                                'claims.intimate.documentsNote',
                                                'Recommended Documents'
                                            )}
                                        </p>
                                        <ul className="mt-2 text-sm text-blue-700 dark:text-blue-300 space-y-1">
                                            <li>
                                                •{' '}
                                                {t(
                                                    'claims.intimate.doc1',
                                                    'Incident/Police Report (if applicable)'
                                                )}
                                            </li>
                                            <li>
                                                •{' '}
                                                {t(
                                                    'claims.intimate.doc2',
                                                    'Photos of damage'
                                                )}
                                            </li>
                                            <li>
                                                •{' '}
                                                {t(
                                                    'claims.intimate.doc3',
                                                    'Medical bills/receipts (for health claims)'
                                                )}
                                            </li>
                                            <li>
                                                •{' '}
                                                {t(
                                                    'claims.intimate.doc4',
                                                    'Repair estimates'
                                                )}
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {selectedPolicy && (
                                <DocumentsPanel
                                    referenceIdKey="policynumber"
                                    referenceIdValue={
                                        selectedPolicy.policynumber
                                    }
                                    productConfig={{
                                        lob: selectedPolicy.lob,
                                        sublob: selectedPolicy.sublob,
                                        productid: selectedPolicy.policyid,
                                    }}
                                />
                            )}
                        </div>
                    )}

                    {/* Step 5: Review */}
                    {currentStep === 'review' && (
                        <div className="space-y-6 animate-fade-in">
                            <SectionHeader
                                icon={<CheckCircle className="w-5 h-5" />}
                                title={t(
                                    'claims.intimate.review',
                                    'Review & Submit'
                                )}
                                subtitle={t(
                                    'claims.intimate.reviewSub',
                                    'Please review all details before submitting'
                                )}
                                iconColor="text-purple-600 dark:text-purple-400"
                            />

                            {/* Policy Summary */}
                            {selectedPolicy && (
                                <div
                                    className={clsx(
                                        'p-5 rounded-xl border',
                                        'bg-slate-50 dark:bg-slate-800/50',
                                        'border-slate-200 dark:border-slate-700'
                                    )}
                                >
                                    <div className="flex items-center gap-2 mb-4">
                                        <FileText className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                                            {t(
                                                'claims.intimate.policySummary',
                                                'Policy Details'
                                            )}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        <InfoItem
                                            label={t(
                                                'claims.intimate.policyNo',
                                                'Policy No.'
                                            )}
                                            value={selectedPolicy.policynumber}
                                        />
                                        <InfoItem
                                            label={t(
                                                'claims.intimate.holder',
                                                'Holder'
                                            )}
                                            value={selectedPolicy.policyholder}
                                        />
                                        <InfoItem
                                            label={t(
                                                'claims.intimate.product',
                                                'Product'
                                            )}
                                            value={selectedPolicy.productname}
                                        />
                                        <InfoItem
                                            label={t(
                                                'claims.intimate.sumInsured',
                                                'Sum Insured'
                                            )}
                                            value={formatCurrency(
                                                selectedPolicy.suminsured
                                            )}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Loss Summary */}
                            <div
                                className={clsx(
                                    'p-5 rounded-xl border',
                                    'bg-slate-50 dark:bg-slate-800/50',
                                    'border-slate-200 dark:border-slate-700'
                                )}
                            >
                                <div className="flex items-center gap-2 mb-4">
                                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                                        {t(
                                            'claims.intimate.lossSummary',
                                            'Loss Details'
                                        )}
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                                    <InfoItem
                                        label={t(
                                            'claims.intimate.lossDate',
                                            'Date'
                                        )}
                                        value={formValues.lossDate}
                                    />
                                    <InfoItem
                                        label={t(
                                            'claims.intimate.type',
                                            'Type'
                                        )}
                                        value={
                                            lossTypeOptions.find(
                                                (o) =>
                                                    o.value ===
                                                    formValues.lossType
                                            )?.label
                                        }
                                    />
                                    <InfoItem
                                        label={t(
                                            'claims.intimate.location',
                                            'Location'
                                        )}
                                        value={formValues.lossLocation || '-'}
                                    />
                                    <InfoItem
                                        label={t(
                                            'claims.intimate.estimate',
                                            'Estimate'
                                        )}
                                        value={
                                            formValues.estimatedAmount
                                                ? formatCurrency(
                                                      parseFloat(
                                                          formValues.estimatedAmount
                                                      )
                                                  )
                                                : '-'
                                        }
                                    />
                                </div>
                                {formValues.lossDescription && (
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                                            {t(
                                                'claims.intimate.description',
                                                'Description'
                                            )}
                                        </p>
                                        <p className="text-sm text-slate-700 dark:text-slate-300">
                                            {formValues.lossDescription}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Claimant Summary */}
                            <div
                                className={clsx(
                                    'p-5 rounded-xl border',
                                    'bg-slate-50 dark:bg-slate-800/50',
                                    'border-slate-200 dark:border-slate-700'
                                )}
                            >
                                <div className="flex items-center gap-2 mb-4">
                                    <User className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                                        {t(
                                            'claims.intimate.claimantSummary',
                                            'Claimant Details'
                                        )}
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                    <InfoItem
                                        label={t(
                                            'claims.intimate.name',
                                            'Name'
                                        )}
                                        value={formValues.claimantName}
                                    />
                                    <InfoItem
                                        label={t(
                                            'claims.intimate.type',
                                            'Type'
                                        )}
                                        value={formValues.claimantType}
                                    />
                                    <InfoItem
                                        label={t(
                                            'claims.intimate.phone',
                                            'Phone'
                                        )}
                                        value={formValues.contactNumber}
                                    />
                                    <InfoItem
                                        label={t(
                                            'claims.intimate.email',
                                            'Email'
                                        )}
                                        value={formValues.email || '-'}
                                    />
                                </div>
                            </div>

                            {/* Declaration */}
                            <div
                                className={clsx(
                                    'p-5 rounded-xl border-2',
                                    declarationAccepted
                                        ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-700'
                                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                                )}
                            >
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={declarationAccepted}
                                        onChange={(e) =>
                                            setDeclarationAccepted(
                                                e.target.checked
                                            )
                                        }
                                        className="mt-1 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                                    />
                                    <div>
                                        <span className="font-medium text-slate-800 dark:text-slate-100">
                                            {t(
                                                'claims.intimate.declaration',
                                                'Declaration'
                                            )}
                                        </span>
                                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                                            {t(
                                                'claims.intimate.declarationText',
                                                'I hereby declare that the information provided above is true and correct to the best of my knowledge. I understand that any false information may result in the rejection of my claim.'
                                            )}
                                        </p>
                                    </div>
                                </label>
                            </div>
                        </div>
                    )}
                </Card>

                {/* Navigation Footer */}
                <div
                    className={clsx(
                        'flex items-center justify-between',
                        'p-4 rounded-2xl',
                        'bg-white/80 dark:bg-slate-800/80 backdrop-blur-xs',
                        'border border-slate-200/60 dark:border-slate-700/60',
                        'sticky bottom-4'
                    )}
                >
                    <Button
                        variant="outline"
                        onClick={handleBack}
                        disabled={currentStepIndex === 0}
                        icon={<ArrowLeft className="w-4 h-4" />}
                    >
                        {t('common.back', 'Back')}
                    </Button>

                    <div className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'claims.intimate.stepOf',
                            'Step {{current}} of {{total}}',
                            {
                                current: currentStepIndex + 1,
                                total: steps.length,
                            }
                        )}
                    </div>

                    {currentStep === 'review' ? (
                        <Button
                            variant="primary"
                            onClick={handleSubmit}
                            loading={isSubmitting}
                            disabled={!canProceed}
                            icon={<CheckCircle className="w-4 h-4" />}
                        >
                            {t('claims.intimate.submit', 'Submit Claim')}
                        </Button>
                    ) : (
                        <Button
                            variant="primary"
                            onClick={handleNext}
                            disabled={!canProceed}
                            icon={<ArrowRight className="w-4 h-4" />}
                        >
                            {t('common.next', 'Next')}
                        </Button>
                    )}
                </div>

                {/* Success Modal */}
                <Modal
                    isOpen={showSuccess}
                    onClose={() => {}}
                    title=""
                    size="sm"
                    closable={false}
                >
                    <div className="text-center py-6">
                        {/* Celebration animation */}
                        <div className="relative w-24 h-24 mx-auto mb-6">
                            <div className="absolute inset-0 rounded-full bg-emerald-100 dark:bg-emerald-900/30 animate-ping opacity-30" />
                            <div className="relative w-24 h-24 rounded-full bg-linear-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-xl shadow-emerald-500/30">
                                <Sparkles className="w-12 h-12 text-white animate-pulse" />
                            </div>
                        </div>

                        <h3 className="font-display text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                            {t(
                                'claims.intimate.successTitle',
                                'Claim Submitted!'
                            )}
                        </h3>

                        <p className="text-slate-600 dark:text-slate-300 mb-4">
                            {t(
                                'claims.intimate.successMessage',
                                'Your claim has been successfully registered.'
                            )}
                        </p>

                        <div
                            className={clsx(
                                'inline-flex items-center gap-2 px-4 py-3 rounded-xl mb-6',
                                'bg-emerald-50 dark:bg-emerald-900/30',
                                'border border-emerald-200 dark:border-emerald-800/30'
                            )}
                        >
                            <span className="text-sm text-emerald-600 dark:text-emerald-400">
                                {t(
                                    'claims.intimate.claimNumber',
                                    'Claim Number'
                                )}
                                :
                            </span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-300 text-lg">
                                {createdClaimNumber}
                            </span>
                        </div>

                        <div className="flex flex-col gap-3">
                            <Button
                                variant="primary"
                                onClick={() =>
                                    navigate(
                                        `/product/claims/${createdClaimNumber}`
                                    )
                                }
                                icon={<ExternalLink className="w-4 h-4" />}
                                className="w-full"
                            >
                                {t(
                                    'claims.intimate.viewClaim',
                                    'View Claim Details'
                                )}
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() =>
                                    navigate('/product/claims/workspace')
                                }
                                className="w-full"
                            >
                                {t(
                                    'claims.intimate.backToWorkspace',
                                    'Back to Workspace'
                                )}
                            </Button>
                        </div>
                    </div>
                </Modal>
            </div>
        </FormProvider>
    )
}

export default IntimateNewClaim
