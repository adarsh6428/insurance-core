/**
 * PartnerInfoContent — Backup of the full Partner Info stepper wizard.
 * Steps 1-4: Structured forms (Legal Entity, Contacts, Agreement, Onboarding Docs)
 * Not currently rendered anywhere — kept as reference for future engagement-specific UIs.
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import {
    Plus,
    Save,
    Loader2,
    FileText,
    X,
    ChevronLeft,
    ChevronRight,
    Building2,
    Phone,
    FolderCheck,
    Upload,
    Trash2,
    FileIcon,
    Eye,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { Button, StepIndicator } from '@/components/ui'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import type { Step } from '@/types/stepIndicator.types'
import {
    uploadDocument,
    validateFile,
    getSavedDocuments,
} from '@/services/documentService'
import { useAuthStore } from '@/store/authStore'
import type {
    IPartnerAttribute,
    IPartnerContact,
    IAttributeStepConfig,
    IKeyValuePair,
    IKeyValueEditorProps,
    IContactCardProps,
    IStructuredFormData,
    IOnboardingDocument,
    IOnboardingDocCardProps,
    IPartnerInfoContentProps,
} from '../../types/partner.types'
import {
    useAddUpdateAttribute,
    usePartnerAttributes,
} from '../../hooks/usePartnerConfig'

// ============================================================================
// Attribute Step Definitions
// ============================================================================

const ATTRIBUTE_STEPS: IAttributeStepConfig[] = [
    {
        id: 'LEGAL_ENTITY',
        label: 'Legal Entity',
        description: 'Regulatory registration, license, and compliance details',
        icon: <Building2 className="w-4 h-4" />,
        isStructured: true,
    },
    {
        id: 'CONTACTS',
        label: 'Contact Information',
        description: 'Business, technical, operations, and escalation contacts',
        icon: <Phone className="w-4 h-4" />,
        isStructured: true,
    },
    {
        id: 'AGREEMENT',
        label: 'Partnership Agreement',
        description:
            'Contract terms, partner type, and agreement configuration',
        icon: <FileText className="w-4 h-4" />,
        isStructured: true,
    },
    {
        id: 'ONBOARDING_DOCS',
        label: 'Onboarding Documentation',
        description: 'Regulatory, KYC, and onboarding checklist documents',
        icon: <FolderCheck className="w-4 h-4" />,
        isStructured: true,
    },
]

const STEP_ICONS: Record<string, React.ReactNode> = {}
for (const step of ATTRIBUTE_STEPS) {
    STEP_ICONS[step.id] = step.icon
}

const STRUCTURED_STEP_IDS = new Set(
    ATTRIBUTE_STEPS.filter((s) => s.isStructured).map((s) => s.id)
)

// TODO: Populate with actual business-defined property keys when requirements are available
const STEP_PROPERTY_OPTIONS: Record<
    string,
    { value: string; label: string }[]
> = {
    CONFIG: [],
    JOUR: [],
    PRODACCESS: [],
    PRODCONFIG: [],
    PROPOSAL: [],
    CONT: [],
}

// ============================================================================
// Constants for structured forms
// ============================================================================

const PARTNER_TYPE_OPTIONS = [
    { value: 'INSURER', label: 'Insurer' },
    { value: 'REINSURER', label: 'Reinsurer' },
    { value: 'AGENT', label: 'Agent' },
    { value: 'BROKER', label: 'Broker' },
    { value: 'AGGREGATOR', label: 'Aggregator' },
    { value: 'SERVICE_PROVIDER', label: 'Service Provider' },
]

const OPERATIONAL_STATUS_OPTIONS = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'INACTIVE', label: 'Inactive' },
    { value: 'SUSPENDED', label: 'Suspended' },
    { value: 'BLOCKED', label: 'Blocked' },
    { value: 'DUE_FOR_RENEWAL', label: 'Due for Renewal' },
]

const AGREEMENT_TYPE_OPTIONS = [
    { value: 'BROKERAGE', label: 'Brokerage' },
    { value: 'UNDERWRITING', label: 'Underwriting' },
    { value: 'TPA', label: 'TPA' },
    { value: 'DISTRIBUTION', label: 'Distribution' },
]

const CONTACT_TYPE_OPTIONS = [
    { value: 'PRIMARY', label: 'Primary Business Contact' },
    { value: 'TECHNICAL', label: 'Technical Contact' },
    { value: 'OPERATIONS', label: 'Operations Contact' },
    { value: 'FINANCE', label: 'Finance / Accounts Contact' },
    { value: 'ESCALATION_TECH', label: 'Escalation - Technical Support' },
    { value: 'ESCALATION_BIZ', label: 'Escalation - Business Support' },
]

const EMPTY_CONTACT: IPartnerContact = {
    contactType: '',
    name: '',
    title: '',
    email: '',
    phone: '',
}

// ============================================================================
// Onboarding Document Types
// ============================================================================

const ONBOARDING_DOC_TYPE_OPTIONS = [
    { value: 'KYC_FORM', label: 'KYC Form' },
    { value: 'CR', label: 'CR (Commercial Registration)' },
    { value: 'LICENSE', label: 'License' },
    { value: 'PROOF_OF_ADDRESS', label: 'Proof of Address' },
    { value: 'OTHER', label: 'Others' },
]

const EMPTY_DOCUMENT: IOnboardingDocument = {
    docType: '',
    label: '',
    fileName: '',
    status: 'pending',
    docId: '',
    docPath: '',
    notes: '',
}

// ============================================================================
// Key-Value Pair Helpers
// ============================================================================

function parseJsonToKeyValues(json: string | null): IKeyValuePair[] {
    if (!json) return []
    try {
        const obj = JSON.parse(json)
        if (typeof obj !== 'object' || obj === null || Array.isArray(obj))
            return []
        return Object.entries(obj).map(([key, value]) => ({
            key,
            value:
                typeof value === 'object'
                    ? JSON.stringify(value)
                    : String(value ?? ''),
        }))
    } catch {
        return []
    }
}

function keyValuesToJson(pairs: IKeyValuePair[]): string {
    const obj: Record<string, unknown> = {}
    for (const pair of pairs) {
        if (!pair.key.trim()) continue
        try {
            obj[pair.key.trim()] = JSON.parse(pair.value)
        } catch {
            obj[pair.key.trim()] = pair.value
        }
    }
    return JSON.stringify(obj)
}

// ============================================================================
// Structured Form Data Helpers
// ============================================================================

function parseStructuredJson(json: string | null): IStructuredFormData {
    if (!json) return {}
    try {
        const parsed = JSON.parse(json)
        return typeof parsed === 'object' && parsed !== null ? parsed : {}
    } catch {
        return {}
    }
}

// ============================================================================
// Key-Value Pair Editor
// ============================================================================

const CUSTOM_OPTION_VALUE = '__CUSTOM__'

const KeyValueEditor: React.FC<IKeyValueEditorProps> = ({
    pairs,
    onChange,
    propertyOptions,
    disabled,
}) => {
    const { t } = useTranslation()
    const [customRows, setCustomRows] = useState<Set<number>>(new Set())

    const handleAdd = () => onChange([...pairs, { key: '', value: '' }])

    const handleRemove = (index: number) => {
        onChange(pairs.filter((_, i) => i !== index))
        setCustomRows((prev) => {
            const next = new Set<number>()
            for (const r of prev) {
                if (r < index) next.add(r)
                else if (r > index) next.add(r - 1)
            }
            return next
        })
    }

    const handleChange = (
        index: number,
        field: 'key' | 'value',
        val: string
    ) => {
        onChange(
            pairs.map((p, i) => (i === index ? { ...p, [field]: val } : p))
        )
    }

    const handlePropertySelect = (index: number, val: string) => {
        if (val === CUSTOM_OPTION_VALUE) {
            setCustomRows((prev) => new Set(prev).add(index))
            handleChange(index, 'key', '')
        } else {
            setCustomRows((prev) => {
                const n = new Set(prev)
                n.delete(index)
                return n
            })
            handleChange(index, 'key', val)
        }
    }

    const usedKeys = useMemo(
        () => new Set(pairs.map((p) => p.key).filter(Boolean)),
        [pairs]
    )
    const isKnownOption = useCallback(
        (key: string) => propertyOptions.some((o) => o.value === key),
        [propertyOptions]
    )
    const hasOptions = propertyOptions.length > 0

    return (
        <div className="space-y-2">
            {pairs.length > 0 && (
                <div className="grid grid-cols-[1fr_1fr_36px] gap-2 px-1">
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('config.partner.attr.key', 'Property')}
                    </span>
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('config.partner.attr.value', 'Value')}
                    </span>
                    <span />
                </div>
            )}

            {pairs.map((pair, index) => {
                const isCustom =
                    !hasOptions ||
                    customRows.has(index) ||
                    (!isKnownOption(pair.key) && pair.key !== '')
                return (
                    <div
                        key={index}
                        className="grid grid-cols-[1fr_1fr_36px] gap-2 items-start"
                    >
                        {isCustom && hasOptions ? (
                            <div className="flex gap-1">
                                <Input
                                    value={pair.key}
                                    onChange={(e) =>
                                        handleChange(
                                            index,
                                            'key',
                                            e.target.value
                                        )
                                    }
                                    disabled={disabled}
                                    placeholder={t(
                                        'config.partner.attr.customKeyPlaceholder',
                                        'Custom property name'
                                    )}
                                    size="sm"
                                />
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setCustomRows((prev) => {
                                            const n = new Set(prev)
                                            n.delete(index)
                                            return n
                                        })
                                        handleChange(index, 'key', '')
                                    }}
                                    disabled={disabled}
                                    title={t(
                                        'config.partner.attr.backToDropdown',
                                        'Back to dropdown'
                                    )}
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        ) : hasOptions ? (
                            <Select
                                value={pair.key}
                                onChange={(val) =>
                                    handlePropertySelect(index, String(val))
                                }
                                options={[
                                    ...propertyOptions.map((opt) => ({
                                        ...opt,
                                        disabled:
                                            usedKeys.has(String(opt.value)) &&
                                            pair.key !== opt.value,
                                    })),
                                    {
                                        value: CUSTOM_OPTION_VALUE,
                                        label: t(
                                            'config.partner.attr.customOption',
                                            '+ Custom Property...'
                                        ),
                                    },
                                ]}
                                placeholder={t(
                                    'config.partner.attr.selectProperty',
                                    '— Select Property —'
                                )}
                                disabled={disabled}
                                size="sm"
                            />
                        ) : (
                            <Input
                                value={pair.key}
                                onChange={(e) =>
                                    handleChange(index, 'key', e.target.value)
                                }
                                disabled={disabled}
                                placeholder={t(
                                    'config.partner.attr.keyPlaceholder',
                                    'Property name'
                                )}
                                size="sm"
                            />
                        )}
                        <Input
                            value={pair.value}
                            onChange={(e) =>
                                handleChange(index, 'value', e.target.value)
                            }
                            disabled={disabled}
                            placeholder={t(
                                'config.partner.attr.valuePlaceholder',
                                'e.g. 15'
                            )}
                            size="sm"
                        />
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemove(index)}
                            disabled={disabled}
                            className="text-gray-400 hover:text-red-500"
                        >
                            <X className="w-4 h-4" />
                        </Button>
                    </div>
                )
            })}

            {pairs.length === 0 && (
                <div className="text-center py-6 text-gray-400 dark:text-gray-500 text-sm">
                    {t(
                        'config.partner.attr.noProperties',
                        'No properties configured. Click below to add.'
                    )}
                </div>
            )}

            <Button
                variant="ghost"
                size="sm"
                onClick={handleAdd}
                disabled={disabled}
                className="text-primary-600 dark:text-primary-400"
            >
                <Plus className="w-4 h-4 mr-2" />
                {t('config.partner.attr.addProperty', 'Add Property')}
            </Button>
        </div>
    )
}

// ============================================================================
// Contact Card Component
// ============================================================================

const ContactCard: React.FC<IContactCardProps> = ({
    contact,
    index,
    onChange,
    onRemove,
    disabled,
}) => {
    const { t } = useTranslation()
    return (
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3 bg-gray-50 dark:bg-gray-800/50">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                        {t('config.partner.contact.cardTitle', 'Contact')} #
                        {index + 1}
                    </span>
                </div>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(index)}
                    disabled={disabled}
                    className="text-gray-400 hover:text-red-500"
                >
                    <X className="w-3.5 h-3.5" />
                </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                    label={t('config.partner.contact.type', 'Contact Type')}
                    value={contact.contactType}
                    onChange={(val) =>
                        onChange(index, 'contactType', String(val))
                    }
                    options={CONTACT_TYPE_OPTIONS}
                    placeholder={t(
                        'config.partner.contact.selectType',
                        'Select type...'
                    )}
                    disabled={disabled}
                    size="sm"
                />
                <Input
                    label={t('config.partner.contact.name', 'Name')}
                    value={contact.name}
                    onChange={(e) => onChange(index, 'name', e.target.value)}
                    disabled={disabled}
                    placeholder="Full name"
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.contact.title',
                        'Title / Designation'
                    )}
                    value={contact.title}
                    onChange={(e) => onChange(index, 'title', e.target.value)}
                    disabled={disabled}
                    placeholder="e.g. CTO, Operations Manager"
                    size="sm"
                />
                <Input
                    label={t('config.partner.contact.email', 'Email')}
                    type="email"
                    value={contact.email}
                    onChange={(e) => onChange(index, 'email', e.target.value)}
                    disabled={disabled}
                    placeholder="email@company.com"
                    size="sm"
                />
                <Input
                    label={t('config.partner.contact.phone', 'Phone')}
                    type="tel"
                    value={contact.phone}
                    onChange={(e) => onChange(index, 'phone', e.target.value)}
                    disabled={disabled}
                    placeholder="+966 5XX XXX XXXX"
                    size="sm"
                />
            </div>
        </div>
    )
}

// ============================================================================
// Onboarding Document Card with File Upload
// ============================================================================

const ACCEPTED_FILE_TYPES = '.pdf,.jpg,.jpeg,.png,.gif'

const OnboardingDocCard: React.FC<IOnboardingDocCardProps> = ({
    doc,
    index,
    onChange,
    onRemove,
    disabled,
    statusIcon,
    partnerId,
}) => {
    const { t } = useTranslation()
    const { showError, showSuccess } = useFeedbackContext()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [uploading, setUploading] = useState(false)
    const userId = useAuthStore((s) => s.user?.id || '')

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        const validation = validateFile(file)
        if (!validation.valid) {
            showError(
                validation.error ||
                    t('config.partner.onboarding.invalidFile', 'Invalid file')
            )
            return
        }

        setUploading(true)
        try {
            const result = await uploadDocument(
                file,
                { partnerid: partnerId },
                userId,
                {
                    type: 'PARTNER_ONBOARDING',
                    subtype: doc.docType || 'OTHER',
                    label: doc.label || file.name,
                    gcbucketpathcode: 'NVESTDEMO_QUOTATION',
                    journeyapplicable: ['PARTNER'],
                    referenceidkey: 'partnerid',
                }
            )
            onChange(index, 'fileName', file.name)
            onChange(index, 'status', 'uploaded')
            showSuccess(
                t(
                    'config.partner.onboarding.uploadSuccess',
                    `"${file.name}" uploaded successfully`
                )
            )
            if (result.docid) {
                onChange(index, 'docId', String(result.docid))
                try {
                    const docs = await getSavedDocuments(
                        'partnerid',
                        partnerId,
                        ['PARTNER']
                    )
                    const uploaded = docs.find(
                        (d) =>
                            d.docid === result.docid &&
                            d.filestatus === 'AVAILABLE'
                    )
                    if (uploaded?.docpath) {
                        onChange(index, 'docPath', uploaded.docpath)
                    }
                } catch {
                    // Non-critical — view link won't be available
                }
            }
        } catch {
            showError(
                t(
                    'config.partner.onboarding.uploadFailed',
                    'Failed to upload file'
                )
            )
        } finally {
            setUploading(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    return (
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3 bg-gray-50 dark:bg-gray-800/50">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {statusIcon(doc.status)}
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                        {t('config.partner.onboarding.docTitle', 'Document')} #
                        {index + 1}
                    </span>
                </div>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemove(index)}
                    disabled={disabled}
                    className="text-gray-400 hover:text-red-500"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                    label={t('config.partner.onboarding.type', 'Document Type')}
                    value={doc.docType}
                    onChange={(val) => onChange(index, 'docType', String(val))}
                    options={ONBOARDING_DOC_TYPE_OPTIONS}
                    placeholder={t(
                        'config.partner.onboarding.selectType',
                        'Select type...'
                    )}
                    disabled={disabled}
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.onboarding.label',
                        'Label / Description'
                    )}
                    value={doc.label}
                    onChange={(e) => onChange(index, 'label', e.target.value)}
                    disabled={disabled}
                    placeholder="e.g. SAMA License Copy 2025"
                    size="sm"
                />
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        {t('config.partner.onboarding.file', 'Upload File')}
                    </label>
                    {/* Hidden native file input — triggered by buttons below */}
                    <Input
                        ref={fileInputRef}
                        type="file"
                        accept={ACCEPTED_FILE_TYPES}
                        onChange={handleFileSelect}
                        disabled={disabled || uploading}
                        wrapperClassName="hidden"
                    />
                    {doc.fileName ? (
                        <div className="flex items-center gap-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800">
                            <FileIcon className="w-4 h-4 text-primary-500 shrink-0" />
                            {doc.docPath ? (
                                <a
                                    href={doc.docPath}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm text-primary-600 dark:text-primary-400 hover:underline truncate flex-1"
                                    title={doc.fileName}
                                >
                                    {doc.fileName}
                                </a>
                            ) : (
                                <span className="text-sm text-gray-700 dark:text-gray-300 truncate flex-1">
                                    {doc.fileName}
                                </span>
                            )}
                            {doc.docPath && (
                                <a
                                    href={doc.docPath}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1 text-primary-500 hover:text-primary-700 dark:hover:text-primary-300 rounded-md hover:bg-primary-50 dark:hover:bg-primary-900/20 shrink-0"
                                    title={t('common.view', 'View')}
                                >
                                    <Eye className="w-3.5 h-3.5" />
                                </a>
                            )}
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={disabled || uploading}
                            >
                                {t(
                                    'config.partner.onboarding.replace',
                                    'Replace'
                                )}
                            </Button>
                        </div>
                    ) : (
                        <Button
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={disabled || uploading}
                            className={clsx(
                                'w-full justify-center border-dashed',
                                'text-gray-500 dark:text-gray-400'
                            )}
                        >
                            {uploading ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                                <Upload className="w-4 h-4 mr-2" />
                            )}
                            {uploading
                                ? t(
                                      'config.partner.onboarding.uploading',
                                      'Uploading...'
                                  )
                                : t(
                                      'config.partner.onboarding.chooseFile',
                                      'Choose file (PDF, JPG, PNG — max 5MB)'
                                  )}
                        </Button>
                    )}
                </div>
                <div className="sm:col-span-2">
                    <Input
                        label={t('config.partner.onboarding.notes', 'Notes')}
                        value={doc.notes}
                        onChange={(e) =>
                            onChange(index, 'notes', e.target.value)
                        }
                        disabled={disabled}
                        placeholder="Optional remarks"
                        size="sm"
                    />
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// PartnerInfoContent — Main exported component
// ============================================================================

export const PartnerInfoContent: React.FC<IPartnerInfoContentProps> = ({
    partnerId,
}) => {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedbackContext()

    const { data: attributes } = usePartnerAttributes(partnerId, !!partnerId)
    const addUpdateMutation = useAddUpdateAttribute()

    const [currentStepId, setCurrentStepId] = useState(ATTRIBUTE_STEPS[0].id)
    const [savingType, setSavingType] = useState<string | null>(null)
    const [stepPairs, setStepPairs] = useState<Record<string, IKeyValuePair[]>>(
        {}
    )
    const [stepFormData, setStepFormData] = useState<
        Record<string, IStructuredFormData>
    >({})
    const [dirtySteps, setDirtySteps] = useState<Set<string>>(new Set())

    const attributeMap = useMemo(() => {
        const map = new globalThis.Map<string, IPartnerAttribute>()
        if (attributes) {
            for (const attr of attributes) {
                map.set(attr.attributetype, attr)
            }
        }
        return map
    }, [attributes])

    useEffect(() => {
        if (!attributes) return
        const existing = attributeMap.get(currentStepId)
        if (!dirtySteps.has(currentStepId)) {
            if (STRUCTURED_STEP_IDS.has(currentStepId)) {
                setStepFormData((prev) => ({
                    ...prev,
                    [currentStepId]: parseStructuredJson(
                        existing?.attributedetail ?? null
                    ),
                }))
            } else {
                setStepPairs((prev) => ({
                    ...prev,
                    [currentStepId]: parseJsonToKeyValues(
                        existing?.attributedetail ?? null
                    ),
                }))
            }
        }
    }, [currentStepId, attributes, attributeMap, dirtySteps])

    const steps: Step[] = useMemo(
        () =>
            ATTRIBUTE_STEPS.map((cfg) => ({
                id: cfg.id,
                label: cfg.label,
                description: cfg.description,
                isComplete: attributeMap.has(cfg.id),
            })),
        [attributeMap]
    )

    const currentStepIndex = ATTRIBUTE_STEPS.findIndex(
        (s) => s.id === currentStepId
    )
    const isFirstStep = currentStepIndex === 0
    const isLastStep = currentStepIndex === ATTRIBUTE_STEPS.length - 1
    const currentPairs = stepPairs[currentStepId] || []
    const currentFormData = stepFormData[currentStepId] || {}
    const isCurrentDirty = dirtySteps.has(currentStepId)
    const isCurrentSaving =
        addUpdateMutation.isPending && savingType === currentStepId
    const isCurrentStructured = STRUCTURED_STEP_IDS.has(currentStepId)

    const handlePairsChange = useCallback(
        (pairs: IKeyValuePair[]) => {
            setStepPairs((prev) => ({ ...prev, [currentStepId]: pairs }))
            setDirtySteps((prev) => new Set(prev).add(currentStepId))
        },
        [currentStepId]
    )

    const updateFormField = useCallback(
        (field: string, value: unknown) => {
            setStepFormData((prev) => ({
                ...prev,
                [currentStepId]: {
                    ...(prev[currentStepId] || {}),
                    [field]: value,
                },
            }))
            setDirtySteps((prev) => new Set(prev).add(currentStepId))
        },
        [currentStepId]
    )

    const handleSaveStep = useCallback(
        async (stepId: string) => {
            if (!partnerId) return
            let json: string
            if (STRUCTURED_STEP_IDS.has(stepId)) {
                const data = stepFormData[stepId] || {}
                const cleaned = Object.fromEntries(
                    Object.entries(data).filter(([, v]) => {
                        if (v === undefined || v === null || v === '')
                            return false
                        if (Array.isArray(v) && v.length === 0) return false
                        return true
                    })
                )
                json = JSON.stringify(cleaned)
            } else {
                json = keyValuesToJson(stepPairs[stepId] || [])
            }
            setSavingType(stepId)
            try {
                await addUpdateMutation.mutateAsync({
                    partnerId,
                    data: { attributetype: stepId, attributedetail: json },
                })
                showSuccess(
                    t(
                        'config.partner.attributeSaveSuccess',
                        'Attribute saved successfully'
                    )
                )
                setDirtySteps((prev) => {
                    const n = new Set(prev)
                    n.delete(stepId)
                    return n
                })
            } catch {
                showError(
                    t(
                        'config.partner.attributeSaveError',
                        'Failed to save attribute'
                    )
                )
            } finally {
                setSavingType(null)
            }
        },
        [
            stepPairs,
            stepFormData,
            addUpdateMutation,
            partnerId,
            showSuccess,
            showError,
            t,
        ]
    )

    const handleSaveAndNext = useCallback(async () => {
        if (isCurrentDirty) await handleSaveStep(currentStepId)
        if (!isLastStep)
            setCurrentStepId(ATTRIBUTE_STEPS[currentStepIndex + 1].id)
    }, [
        isCurrentDirty,
        handleSaveStep,
        currentStepId,
        isLastStep,
        currentStepIndex,
    ])

    const handlePrevious = useCallback(() => {
        if (!isFirstStep)
            setCurrentStepId(ATTRIBUTE_STEPS[currentStepIndex - 1].id)
    }, [isFirstStep, currentStepIndex])

    // ========================================================================
    // Structured Form Renderers
    // ========================================================================

    const renderLegalEntityForm = () => {
        const d = currentFormData
        const update = updateFormField
        const dis = isCurrentSaving

        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                    label={t(
                        'config.partner.fields.fullLegalName',
                        'Full Legal Name'
                    )}
                    value={String(d.fullLegalName || '')}
                    onChange={(e) => update('fullLegalName', e.target.value)}
                    disabled={dis}
                    placeholder="Official registered name"
                    size="sm"
                />
                <Input
                    label={t('config.partner.fields.tradeName', 'Trade Name')}
                    value={String(d.tradeName || '')}
                    onChange={(e) => update('tradeName', e.target.value)}
                    disabled={dis}
                    placeholder="Name commonly known as (if different)"
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.registrationNumber',
                        'Registration Number (CR/URN)'
                    )}
                    value={String(d.registrationNumber || '')}
                    onChange={(e) =>
                        update('registrationNumber', e.target.value)
                    }
                    disabled={dis}
                    placeholder="Chamber of Commerce registration no."
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.entityActivity',
                        'Entity Activity'
                    )}
                    value={String(d.entityActivity || '')}
                    onChange={(e) => update('entityActivity', e.target.value)}
                    disabled={dis}
                    placeholder="Activity as detailed in CR document"
                    size="sm"
                />
                <Input
                    label={t('config.partner.fields.licenseId', 'License ID')}
                    value={String(d.licenseId || '')}
                    onChange={(e) => update('licenseId', e.target.value)}
                    disabled={dis}
                    placeholder="e.g. SAMA License ID"
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.taxId',
                        'Tax ID / VAT Number'
                    )}
                    value={String(d.taxId || '')}
                    onChange={(e) => update('taxId', e.target.value)}
                    disabled={dis}
                    placeholder="Tax identification number"
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.licenseIssueDate',
                        'License Issue Date'
                    )}
                    type="date"
                    value={String(d.licenseIssueDate || '')}
                    onChange={(e) => update('licenseIssueDate', e.target.value)}
                    disabled={dis}
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.licenseExpiryDate',
                        'License Expiry Date'
                    )}
                    type="date"
                    value={String(d.licenseExpiryDate || '')}
                    onChange={(e) =>
                        update('licenseExpiryDate', e.target.value)
                    }
                    disabled={dis}
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.jurisdiction',
                        'Jurisdiction / Country of Registration'
                    )}
                    value={String(d.jurisdiction || '')}
                    onChange={(e) => update('jurisdiction', e.target.value)}
                    disabled={dis}
                    placeholder="e.g. Saudi Arabia, UAE, India"
                    size="sm"
                />
                <Input
                    label={t('config.partner.fields.websiteUrl', 'Website URL')}
                    type="url"
                    value={String(d.websiteUrl || '')}
                    onChange={(e) => update('websiteUrl', e.target.value)}
                    disabled={dis}
                    placeholder="https://www.example.com"
                    size="sm"
                />
                <div className="sm:col-span-2">
                    <Input
                        label={t(
                            'config.partner.fields.nationalAddress',
                            'National Address'
                        )}
                        value={String(d.nationalAddress || '')}
                        onChange={(e) =>
                            update('nationalAddress', e.target.value)
                        }
                        disabled={dis}
                        placeholder="Official physical / mailing address"
                        size="sm"
                    />
                </div>
            </div>
        )
    }

    const renderContactsForm = () => {
        const contacts: IPartnerContact[] = Array.isArray(
            currentFormData.contacts
        )
            ? (currentFormData.contacts as IPartnerContact[])
            : []
        const dis = isCurrentSaving

        const handleContactChange = (
            index: number,
            field: keyof IPartnerContact,
            value: string
        ) => {
            updateFormField(
                'contacts',
                contacts.map((c, i) =>
                    i === index ? { ...c, [field]: value } : c
                )
            )
        }
        const handleAddContact = () =>
            updateFormField('contacts', [...contacts, { ...EMPTY_CONTACT }])
        const handleRemoveContact = (index: number) =>
            updateFormField(
                'contacts',
                contacts.filter((_, i) => i !== index)
            )

        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {t(
                            'config.partner.contact.subtitle',
                            'Add contacts for business, technical, operations, and escalation.'
                        )}
                    </p>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleAddContact}
                        disabled={dis}
                        className="text-primary-600 dark:text-primary-400"
                    >
                        <Plus className="w-3.5 h-3.5 mr-1.5" />
                        {t('config.partner.contact.add', 'Add Contact')}
                    </Button>
                </div>
                {contacts.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                        <Phone className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'config.partner.contact.empty',
                                'No contacts added yet. Click "Add Contact" to add one.'
                            )}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {contacts.map((contact, index) => (
                            <ContactCard
                                key={index}
                                contact={contact}
                                index={index}
                                onChange={handleContactChange}
                                onRemove={handleRemoveContact}
                                disabled={dis}
                            />
                        ))}
                    </div>
                )}
            </div>
        )
    }

    const renderAgreementForm = () => {
        const d = currentFormData
        const update = updateFormField
        const dis = isCurrentSaving

        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                    label={t(
                        'config.partner.fields.partnerType',
                        'Partner Type'
                    )}
                    value={String(d.partnerType || '')}
                    onChange={(val) => update('partnerType', String(val))}
                    options={PARTNER_TYPE_OPTIONS}
                    placeholder="Select partner type..."
                    disabled={dis}
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.insurerCode',
                        'Insurer ID (IC Code)'
                    )}
                    value={String(d.insurerCode || '')}
                    onChange={(e) => update('insurerCode', e.target.value)}
                    disabled={dis}
                    placeholder="Required if partner is an insurer"
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.effectiveFrom',
                        'Effective Date of Agreement'
                    )}
                    type="date"
                    value={String(d.effectiveDate || '')}
                    onChange={(e) => update('effectiveDate', e.target.value)}
                    disabled={dis}
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.effectiveTo',
                        'Termination Date'
                    )}
                    type="date"
                    value={String(d.terminationDate || '')}
                    onChange={(e) => update('terminationDate', e.target.value)}
                    disabled={dis}
                    size="sm"
                />
                <Select
                    label={t(
                        'config.partner.fields.operationalStatus',
                        'Operational Status'
                    )}
                    value={String(d.operationalStatus || '')}
                    onChange={(val) => update('operationalStatus', String(val))}
                    options={OPERATIONAL_STATUS_OPTIONS}
                    placeholder="Select status..."
                    disabled={dis}
                    size="sm"
                />
                <Select
                    label={t(
                        'config.partner.fields.agreementType',
                        'Agreement Type'
                    )}
                    value={String(d.agreementType || '')}
                    onChange={(val) => update('agreementType', String(val))}
                    options={AGREEMENT_TYPE_OPTIONS}
                    placeholder="Select agreement type..."
                    disabled={dis}
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.renewalDate',
                        'Renewal Date'
                    )}
                    type="date"
                    value={String(d.renewalDate || '')}
                    onChange={(e) => update('renewalDate', e.target.value)}
                    disabled={dis}
                    size="sm"
                />
                <Input
                    label={t(
                        'config.partner.fields.commissionModelRef',
                        'Commission Model Reference'
                    )}
                    value={String(d.commissionModelRef || '')}
                    onChange={(e) =>
                        update('commissionModelRef', e.target.value)
                    }
                    disabled={dis}
                    placeholder="Reference to commission structure"
                    size="sm"
                />
            </div>
        )
    }

    const renderOnboardingDocsForm = () => {
        const docs: IOnboardingDocument[] = Array.isArray(
            currentFormData.documents
        )
            ? (currentFormData.documents as IOnboardingDocument[])
            : []
        const dis = isCurrentSaving

        const handleDocChange = (
            index: number,
            field: keyof IOnboardingDocument,
            value: string
        ) => {
            setStepFormData((prev) => {
                const stepData = prev[currentStepId] || {}
                const currentDocs: IOnboardingDocument[] = Array.isArray(
                    stepData.documents
                )
                    ? (stepData.documents as IOnboardingDocument[])
                    : []
                return {
                    ...prev,
                    [currentStepId]: {
                        ...stepData,
                        documents: currentDocs.map((d, i) =>
                            i === index ? { ...d, [field]: value } : d
                        ),
                    },
                }
            })
            setDirtySteps((prev) => new Set(prev).add(currentStepId))
        }
        const handleAddDoc = () =>
            updateFormField('documents', [...docs, { ...EMPTY_DOCUMENT }])
        const handleRemoveDoc = (index: number) =>
            updateFormField(
                'documents',
                docs.filter((_, i) => i !== index)
            )

        const statusIcon = (status: string) => {
            if (status === 'verified')
                return <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            if (status === 'uploaded')
                return <Upload className="w-4 h-4 text-blue-500" />
            return <AlertCircle className="w-4 h-4 text-amber-500" />
        }

        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {t(
                            'config.partner.onboarding.subtitle',
                            'Track documents required for regulatory, KYC, and onboarding compliance.'
                        )}
                    </p>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleAddDoc}
                        disabled={dis}
                        className="text-primary-600 dark:text-primary-400"
                    >
                        <Plus className="w-3.5 h-3.5 mr-1.5" />
                        {t('config.partner.onboarding.add', 'Add Document')}
                    </Button>
                </div>

                {docs.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                        <FileIcon className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'config.partner.onboarding.empty',
                                'No documents added yet. Click "Add Document" to start the checklist.'
                            )}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {docs.map((doc, index) => (
                            <OnboardingDocCard
                                key={index}
                                doc={doc}
                                index={index}
                                onChange={handleDocChange}
                                onRemove={handleRemoveDoc}
                                disabled={dis}
                                statusIcon={statusIcon}
                                partnerId={partnerId}
                            />
                        ))}
                    </div>
                )}
            </div>
        )
    }

    // ========================================================================
    // Render
    // ========================================================================

    return (
        <>
            <StepIndicator
                steps={steps}
                currentStep={currentStepId}
                onStepClick={setCurrentStepId}
                restrictNavigation={false}
                compact
                stepIcons={STEP_ICONS}
            />

            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 space-y-4">
                <div className="pb-3 border-b border-gray-100 dark:border-gray-700">
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                        {ATTRIBUTE_STEPS[currentStepIndex]?.label}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        {ATTRIBUTE_STEPS[currentStepIndex]?.description}
                    </p>
                </div>

                {isCurrentStructured ? (
                    <>
                        {currentStepId === 'LEGAL_ENTITY' &&
                            renderLegalEntityForm()}
                        {currentStepId === 'CONTACTS' && renderContactsForm()}
                        {currentStepId === 'AGREEMENT' && renderAgreementForm()}
                        {currentStepId === 'ONBOARDING_DOCS' &&
                            renderOnboardingDocsForm()}
                    </>
                ) : (
                    <KeyValueEditor
                        pairs={currentPairs}
                        onChange={handlePairsChange}
                        propertyOptions={
                            STEP_PROPERTY_OPTIONS[currentStepId] || []
                        }
                        disabled={isCurrentSaving}
                    />
                )}
            </div>

            <div className="flex items-center justify-between bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <Button
                    variant="outline"
                    onClick={handlePrevious}
                    disabled={isFirstStep || isCurrentSaving}
                >
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    {t('config.partner.attr.previous', 'Previous')}
                </Button>
                <div className="flex items-center gap-2">
                    {isCurrentDirty && (
                        <Button
                            variant="outline"
                            onClick={() => handleSaveStep(currentStepId)}
                            disabled={isCurrentSaving}
                        >
                            {isCurrentSaving ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                                <Save className="w-4 h-4 mr-2" />
                            )}
                            {t('common.save', 'Save')}
                        </Button>
                    )}
                    {isLastStep ? (
                        <Button
                            onClick={async () => {
                                if (isCurrentDirty)
                                    await handleSaveStep(currentStepId)
                            }}
                            disabled={isCurrentSaving}
                        >
                            {t('config.partner.attr.finish', 'Finish')}
                        </Button>
                    ) : (
                        <Button
                            onClick={handleSaveAndNext}
                            disabled={isCurrentSaving}
                        >
                            {isCurrentDirty
                                ? t(
                                      'config.partner.attr.saveAndNext',
                                      'Save & Next'
                                  )
                                : t('config.partner.attr.next', 'Next')}
                            <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                    )}
                </div>
            </div>
        </>
    )
}
