/**
 * BankMasterFormModal - Modal for creating/editing bank master records
 * Uses React Hook Form + Zod validation
 * State → City → District cascading suggestions from existing bank master data
 */
import { useEffect, useMemo, useRef } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
    Building2,
    MapPin,
    Landmark,
    Save,
    ShieldAlert,
    CheckCircle,
    XCircle,
    Hash,
    GitBranch,
    Phone,
    Barcode,
    Globe,
    MapPinned,
    Map,
    Navigation,
} from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { useBankMasterList } from '@/hooks/queries/useBankMasterList'
import { useBankNames } from '@/hooks/queries/useIfscLookup'
import type { BankMaster } from '@/hooks/queries/useIfscLookup'

import {
    bankMasterSchema,
    type BankMasterFormData,
    BANK_MASTER_DEFAULT_VALUES,
} from '../schemas/bankMaster.schema'
import { SuggestionInput } from '@/components/ui/form-inputs/SuggestionInput'

interface IBankMasterFormModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (data: BankMasterFormData) => Promise<void>
    onStatusToggle?: (record: BankMaster) => void
    record: BankMaster | null
    isEditing: boolean
    isSaving: boolean
}

const mapRecordToFormData = (record: BankMaster): BankMasterFormData => ({
    bankname: record.bankname || '',
    branchname: record.branchname || '',
    ifsccode: record.ifsccode || '',
    address: record.address || '',
    city: record.city || '',
    district: record.district || '',
    statename: record.statename || '',
    pincode: record.pincode || '',
    stdcode: record.stdcode || '',
    contactnumber: record.contactnumber || '',
    micrcode: record.micrcode || '',
    swiftcode: record.swiftcode || '',
})

/** Extract sorted unique non-empty strings from a field */
function getUniqueValues(
    records: BankMaster[],
    field: keyof BankMaster
): string[] {
    const unique = new Set<string>()
    for (const r of records) {
        const val = r[field]
        if (val && typeof val === 'string' && val.trim()) {
            unique.add(val.trim())
        }
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b))
}

/** Icon wrapper for startAdornment — keeps consistent sizing */
const FieldIcon: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <span className="text-slate-400 dark:text-slate-500">{children}</span>
)

export const BankMasterFormModal: React.FC<IBankMasterFormModalProps> = ({
    isOpen,
    onClose,
    onSave,
    onStatusToggle,
    record,
    isEditing,
    isSaving,
}) => {
    const { t } = useTranslation()

    // Fetch all unique bank names (uses selector/groupbyselector — no pagination limit)
    const { bankNames: bankNameSuggestions } = useBankNames()

    // Fetch bank masters for state/city/district cascading suggestions
    const { bankMasters } = useBankMasterList({
        pageSize: 10000,
        enabled: isOpen,
    })
    const prevStateRef = useRef('')
    const prevCityRef = useRef('')

    const form = useForm<BankMasterFormData>({
        resolver: zodResolver(bankMasterSchema),
        defaultValues: BANK_MASTER_DEFAULT_VALUES,
    })

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            const values = record
                ? mapRecordToFormData(record)
                : BANK_MASTER_DEFAULT_VALUES
            prevStateRef.current = values.statename ?? ''
            prevCityRef.current = values.city ?? ''
            form.reset(values)
        }
    }, [isOpen, record, form])

    // Watch state and city for cascading (targeted watch — only these 2 fields)
    const selectedState = form.watch('statename') ?? ''
    const selectedCity = form.watch('city') ?? ''

    // State suggestions (unfiltered)
    const stateSuggestions = useMemo(
        () => getUniqueValues(bankMasters, 'statename'),
        [bankMasters]
    )

    // City suggestions filtered by selected state
    const citySuggestions = useMemo(() => {
        const filtered = selectedState
            ? bankMasters.filter(
                  (r) => r.statename?.trim() === selectedState.trim()
              )
            : bankMasters
        return getUniqueValues(filtered, 'city')
    }, [bankMasters, selectedState])

    // District suggestions filtered by selected state + city
    const districtSuggestions = useMemo(() => {
        let filtered = bankMasters
        if (selectedState) {
            filtered = filtered.filter(
                (r) => r.statename?.trim() === selectedState.trim()
            )
        }
        if (selectedCity) {
            filtered = filtered.filter(
                (r) => r.city?.trim() === selectedCity.trim()
            )
        }
        return getUniqueValues(filtered, 'district')
    }, [bankMasters, selectedState, selectedCity])

    // Cascade reset: when state changes → clear city & district
    useEffect(() => {
        if (selectedState === prevStateRef.current) return
        prevStateRef.current = selectedState
        prevCityRef.current = ''
        form.setValue('city', '')
        form.setValue('district', '')
    }, [selectedState, form])

    // Cascade reset: when city changes → clear district
    useEffect(() => {
        if (selectedCity === prevCityRef.current) return
        prevCityRef.current = selectedCity
        form.setValue('district', '')
    }, [selectedCity, form])

    const onValid = async (data: BankMasterFormData) => {
        await onSave(data)
    }

    const onInvalid = () => {
        // Zod errors are automatically shown by RHF components
    }

    // Inactive records are read-only in edit mode
    const isInactive = isEditing && record?.status !== 'ACTV'
    const isFieldDisabled = isInactive

    // Only show save/update button when form has changes (or it's a new record)
    const { isDirty } = form.formState
    const shouldShowSaveButton = !isEditing || isDirty

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditing
                    ? t('bankMaster.editBank', 'Edit Bank Record')
                    : t('bankMaster.addBank', 'Add Bank Record')
            }
            icon={<Landmark className="w-4 h-4" />}
            headerVariant="gradient"
            size="2xl"
            closeOnBackdropClick={false}
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {isEditing && !shouldShowSaveButton
                            ? t('common.close', 'Close')
                            : t('common.cancel', 'Cancel')}
                    </Button>
                    {shouldShowSaveButton && !isInactive && (
                        <Button
                            onClick={form.handleSubmit(onValid, onInvalid)}
                            disabled={isSaving}
                            loading={isSaving}
                        >
                            <Save className="w-4 h-4 mr-1.5" />
                            {isEditing
                                ? t('common.update', 'Update')
                                : t('common.save', 'Save')}
                        </Button>
                    )}
                </div>
            }
        >
            <FormProvider {...form}>
                <div className="space-y-4">
                    {/* Status banner — only shown in edit mode */}
                    {isEditing && record && (
                        <div
                            className={`flex items-center justify-between px-3 py-2.5 rounded-lg border ${
                                isInactive
                                    ? 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800/40'
                                    : 'bg-slate-50 border-slate-200 dark:bg-slate-800/60 dark:border-slate-700/60'
                            }`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                {isInactive && (
                                    <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                                )}
                                <div className="min-w-0">
                                    <p className="text-sm font-display font-semibold text-slate-800 dark:text-slate-100 truncate">
                                        {record.bankname}
                                        <span className="font-body font-normal text-slate-500 dark:text-slate-400">
                                            {' '}
                                            — {record.branchname}
                                        </span>
                                    </p>
                                    {isInactive && (
                                        <p className="text-xs font-body text-amber-700 dark:text-amber-300 mt-0.5">
                                            {t(
                                                'bankMaster.inactiveWarning',
                                                'This record is inactive. Editing is disabled.'
                                            )}
                                        </p>
                                    )}
                                </div>
                            </div>
                            {/* Segmented status toggle */}
                            <div className="shrink-0 inline-flex rounded-full border border-slate-200 dark:border-slate-600 bg-slate-100 dark:bg-slate-700/60 p-0.5">
                                <button
                                    type="button"
                                    onClick={() =>
                                        record.status !== 'ACTV' &&
                                        onStatusToggle?.(record)
                                    }
                                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-body font-semibold tracking-wide transition-all duration-200 focus:outline-none ${
                                        record.status === 'ACTV'
                                            ? 'bg-emerald-500 text-white shadow-sm dark:bg-emerald-600'
                                            : 'text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer'
                                    }`}
                                    disabled={record.status === 'ACTV'}
                                >
                                    <CheckCircle className="w-3 h-3" />
                                    {t('status.active', 'Active')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        record.status === 'ACTV' &&
                                        onStatusToggle?.(record)
                                    }
                                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-body font-semibold tracking-wide transition-all duration-200 focus:outline-none ${
                                        record.status !== 'ACTV'
                                            ? 'bg-slate-500 text-white shadow-sm dark:bg-slate-500'
                                            : 'text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer'
                                    }`}
                                    disabled={record.status !== 'ACTV'}
                                >
                                    <XCircle className="w-3 h-3" />
                                    {t('status.inactive', 'Inactive')}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Bank Details & Address Details — stacked */}
                    <div className="space-y-4">
                        {/* Bank Details Section */}
                        <div className="relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-gradient-to-br from-white via-slate-50/50 to-primary-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-primary-900/10 shadow-sm">
                            <div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary-500/8 to-transparent dark:from-primary-400/5 border-b border-slate-200/60 dark:border-slate-700/40">
                                <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-primary-500/10 dark:bg-primary-400/10">
                                    <Building2 className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                                </div>
                                <h3 className="text-xs font-display font-bold text-slate-700 dark:text-slate-200 uppercase tracking-widest">
                                    {t(
                                        'bankMaster.bankDetails',
                                        'Bank Details'
                                    )}
                                </h3>
                            </div>
                            <div className="p-3.5 space-y-3">
                                <div className="grid grid-cols-3 gap-3">
                                    <RHFTextInput
                                        name="ifsccode"
                                        label={t(
                                            'bankMaster.ifscCode',
                                            'IFSC Code'
                                        )}
                                        placeholder={t(
                                            'bankMaster.enterIfscCode',
                                            'Enter IFSC code'
                                        )}
                                        required
                                        disabled={isEditing}
                                        size="sm"
                                        startAdornment={
                                            <FieldIcon>
                                                <Hash className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                    <RHFTextInput
                                        name="micrcode"
                                        label={t(
                                            'bankMaster.micrCode',
                                            'MICR Code'
                                        )}
                                        placeholder={t(
                                            'bankMaster.enterMicrCode',
                                            'MICR code'
                                        )}
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        startAdornment={
                                            <FieldIcon>
                                                <Barcode className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                    <RHFTextInput
                                        name="swiftcode"
                                        label={t(
                                            'bankMaster.swiftCode',
                                            'SWIFT Code'
                                        )}
                                        placeholder={t(
                                            'bankMaster.enterSwiftCode',
                                            'Enter SWIFT code'
                                        )}
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        startAdornment={
                                            <FieldIcon>
                                                <Globe className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <SuggestionInput
                                        name="bankname"
                                        label={t(
                                            'bankMaster.bankName',
                                            'Bank Name'
                                        )}
                                        placeholder={t(
                                            'bankMaster.enterBankName',
                                            'Type or select bank name'
                                        )}
                                        required
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        suggestions={bankNameSuggestions}
                                        startAdornment={
                                            <FieldIcon>
                                                <Landmark className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                    <RHFTextInput
                                        name="branchname"
                                        label={t(
                                            'bankMaster.branchName',
                                            'Branch Name'
                                        )}
                                        placeholder={t(
                                            'bankMaster.enterBranchName',
                                            'Enter branch name'
                                        )}
                                        required
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        startAdornment={
                                            <FieldIcon>
                                                <GitBranch className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <RHFTextInput
                                        name="stdcode"
                                        label={t(
                                            'bankMaster.stdCode',
                                            'STD Code'
                                        )}
                                        placeholder={t(
                                            'bankMaster.enterStdCode',
                                            'STD code'
                                        )}
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        startAdornment={
                                            <FieldIcon>
                                                <Phone className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                    <RHFTextInput
                                        name="contactnumber"
                                        label={t(
                                            'bankMaster.contactNumber',
                                            'Contact'
                                        )}
                                        placeholder={t(
                                            'bankMaster.enterContactNumber',
                                            'Contact number'
                                        )}
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        startAdornment={
                                            <FieldIcon>
                                                <Phone className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Address Section */}
                        <div className="relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-gradient-to-br from-white via-slate-50/50 to-emerald-50/20 dark:from-slate-800/80 dark:via-slate-800/40 dark:to-emerald-900/10 shadow-sm">
                            <div className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-500/8 to-transparent dark:from-emerald-400/5 border-b border-slate-200/60 dark:border-slate-700/40">
                                <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/10 dark:bg-emerald-400/10">
                                    <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <h3 className="text-xs font-display font-bold text-slate-700 dark:text-slate-200 uppercase tracking-widest">
                                    {t(
                                        'bankMaster.addressDetails',
                                        'Address Details'
                                    )}
                                </h3>
                            </div>
                            <div className="p-3.5 space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                    <RHFTextInput
                                        name="address"
                                        label={t('common.address', 'Address')}
                                        placeholder={t(
                                            'bankMaster.enterAddress',
                                            'Enter branch address'
                                        )}
                                        required
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        startAdornment={
                                            <FieldIcon>
                                                <MapPinned className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                    <SuggestionInput
                                        name="statename"
                                        label={t('common.state', 'State')}
                                        placeholder={t(
                                            'bankMaster.enterState',
                                            'Type or select state'
                                        )}
                                        required
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        suggestions={stateSuggestions}
                                        startAdornment={
                                            <FieldIcon>
                                                <Map className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                </div>
                                <div className="grid grid-cols-3 gap-3">
                                    <SuggestionInput
                                        name="city"
                                        label={t('common.city', 'City')}
                                        placeholder={t(
                                            'bankMaster.enterCity',
                                            'Select city'
                                        )}
                                        required
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        suggestions={citySuggestions}
                                        startAdornment={
                                            <FieldIcon>
                                                <Building2 className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                    <SuggestionInput
                                        name="district"
                                        label={t('common.district', 'District')}
                                        placeholder={t(
                                            'bankMaster.enterDistrict',
                                            'Select district'
                                        )}
                                        required
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        suggestions={districtSuggestions}
                                        startAdornment={
                                            <FieldIcon>
                                                <Navigation className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                    <RHFTextInput
                                        name="pincode"
                                        label={t(
                                            'bankMaster.pincode',
                                            'Pincode'
                                        )}
                                        placeholder={t(
                                            'bankMaster.enterPincode',
                                            'Enter pincode'
                                        )}
                                        disabled={isFieldDisabled}
                                        size="sm"
                                        startAdornment={
                                            <FieldIcon>
                                                <Hash className="w-3.5 h-3.5" />
                                            </FieldIcon>
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </FormProvider>
        </Modal>
    )
}
