import {
    partnerService,
    reinsurerBankAccountService,
    reinsurerContactService,
    countryService,
    currencyService,
    frnMasterService,
    reinsurerCreditHistoryService,
    ratingAuthorityService,
    ratingMasterService,
} from '@/services/reinsurance'
import type {
    LookupOption,
    PaginatedResponse,
    PartnerMaster,
    ReinsurerBankAccount,
    ReinsurerContact,
    ReinsurerSubType,
} from '@/types/reinsurance'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { useLanguage } from '@/context/LanguageContext'
import type {
    ReinsurerBankAccountFormData,
    ReinsurerContactFormData,
    ReinsurerFormData,
    FRNMaster,
    ReinsurerRatingRecord,
    PendingFRN,
    PendingRating,
    PendingBankAccount,
    PendingContact,
} from '../Components/types'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'

// ============================================================================
// INITIAL FORM STATE HELPERS
// ============================================================================

const getInitialFormData = (
    partner?: PartnerMaster | null
): ReinsurerFormData => {
    const metadata = partner?.metadata
    const reinsurerType = metadata?.reinsurertype

    return {
        // Basic Info (from partner + metadata)
        reinsurerCode: partner?.partnercode || '',
        reinsurerName: partner?.partnername || '',
        reinsurerType,
        reinsurerSubType: metadata?.reinsurersubtype || '',
        isActive: partner?.isactive ?? true,

        // Partner Info (from metadata)
        partnerId: partner?.partnerid || null,
        // Auto-set based on reinsurerType: IR -> DOMESTIC, others -> FOREIGN
        partnerSubType: reinsurerType === 'IR' ? 'DOMESTIC' : 'FOREIGN',
        countryCode: metadata?.countrycode || '',
        currencyCode: metadata?.currencycode || '',
        website: metadata?.website || '',
        panNo: metadata?.panno || '',
        gstNo: metadata?.gstno || '',
        tanNo: metadata?.tanno || '',

        // Registered Address (from metadata)
        addressType: 'REGISTERED',
        addressLine1: metadata?.addressline1 || '',
        addressLine2: metadata?.addressline2 || '',
        cityName: metadata?.cityname || '',
        stateName: metadata?.statename || '',
        pinCode: metadata?.pincode || '',
        countryName: metadata?.countryname || '',
        addressCountryCode: metadata?.addresscountrycode || '',

        // Regulatory Info (from metadata)
        irdaiRegistrationNo: metadata?.irdairegistrationno || '',
        registrationDate: metadata?.registrationdate?.split('T')[0] || '',

        // Capacity Info (from metadata)
        maxCapacity: metadata?.maxcapacity ?? 0,
        retentionCapacity: metadata?.retentioncapacity ?? 0,

        // Internal tracking
        reinsurerId: metadata?.reinsurerid || null,
        reinsurercredithistoryid: null,
    }
}

const EMPTY_GUID = '00000000-0000-0000-0000-000000000000'

const getInitialBankAccountForm = (
    account?: ReinsurerBankAccount | null
): ReinsurerBankAccountFormData => ({
    accountType:
        (account?.accountType as ReinsurerBankAccountFormData['accountType']) ||
        'SAVINGS',
    bankCode: account?.bankCode || '',
    bankName: account?.bankName || '',
    branchCode: account?.branchCode || '',
    branchName: account?.branchName || '',
    accountNumber: account?.accountNumber || '',
    accountName: account?.accountName || '',
    currencyId: account?.currencyId ?? null,
    ibanNumber: account?.ibanNumber || '',
    swiftCode: account?.swiftCode || '',
    ifscCode: account?.ifscCode || '',
    isDefault: account?.isDefault ?? false,
    status: account?.status || 'ACTIVE',
})

const getInitialContactForm = (
    contact?: ReinsurerContact | null
): ReinsurerContactFormData => ({
    addressType: contact?.addressType || 'GENERAL',
    contactPersonName: contact?.contactPersonName || '',
    designation: contact?.designation || '',
    telephone: contact?.telephone || '',
    mobile: contact?.mobile || '',
    fax: contact?.fax || '',
    email: contact?.email || '',
    isPrimary: contact?.isPrimary ?? false,
})

// ============================================================================
// HOOK
// ============================================================================

const EMPTY_DATA: PaginatedResponse<PartnerMaster> = {
    data: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
}

export const useReinsurers = () => {
    const { t } = useLanguage()
    const queryClient = useQueryClient()

    // ============================================================================
    // LIST STATE
    // ============================================================================
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [statusFilter, setStatusFilter] = useState<string>('all')

    // ============================================================================
    // REINSURER MODAL STATES
    // ============================================================================
    const [viewModalOpen, setViewModalOpen] = useState(false)
    const [editModalOpen, setEditModalOpen] = useState(false)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)
    const [selectedReinsurer, setSelectedReinsurer] =
        useState<PartnerMaster | null>(null)
    const [formData, setFormData] =
        useState<ReinsurerFormData>(getInitialFormData())
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    // ============================================================================
    // VIEW MODAL RELATED DATA STATE
    // ============================================================================
    const [viewReinsurerCode, setViewReinsurerCode] = useState<string | null>(
        null
    )
    const [viewReinsurerName, setViewReinsurerName] = useState<string>('')

    // Bank Accounts state
    const [bankAccounts, setBankAccounts] = useState<ReinsurerBankAccount[]>([])
    const [isLoadingBankAccounts, setIsLoadingBankAccounts] = useState(false)
    const [showBankAccountModal, setShowBankAccountModal] = useState(false)
    const [editingBankAccount, setEditingBankAccount] =
        useState<ReinsurerBankAccount | null>(null)
    const [bankAccountForm, setBankAccountForm] =
        useState<ReinsurerBankAccountFormData>(getInitialBankAccountForm())
    const [bankAccountFormErrors, setBankAccountFormErrors] = useState<
        Record<string, string>
    >({})
    const [isSavingBankAccount, setIsSavingBankAccount] = useState(false)

    // Contacts state
    const [contacts, setContacts] = useState<ReinsurerContact[]>([])
    const [isLoadingContacts, setIsLoadingContacts] = useState(false)
    const [showContactModal, setShowContactModal] = useState(false)
    const [editingContact, setEditingContact] =
        useState<ReinsurerContact | null>(null)
    const [contactForm, setContactForm] = useState<ReinsurerContactFormData>(
        getInitialContactForm()
    )
    const [contactFormErrors, setContactFormErrors] = useState<
        Record<string, string>
    >({})
    const [isSavingContact, setIsSavingContact] = useState(false)

    // ============================================================================
    // FRN (Filing Reference Number) STATE
    // ============================================================================
    const [frnList, setFrnList] = useState<FRNMaster[]>([])
    const [isLoadingFrn, setIsLoadingFrn] = useState(false)

    // ============================================================================
    // REINSURER RATING STATE
    // ============================================================================
    const [ratingList, setRatingList] = useState<ReinsurerRatingRecord[]>([])
    const [isLoadingRating, setIsLoadingRating] = useState(false)
    const [ratingAgencies, setRatingAgencies] = useState<LookupOption[]>([])
    const [ratingCodes, setRatingCodes] = useState<LookupOption[]>([])
    const [isLoadingRatingCodes, setIsLoadingRatingCodes] = useState(false)

    // ============================================================================
    // LOOKUP DATA STATE
    // ============================================================================
    const [countryOptions, setCountryOptions] = useState<
        Array<{ value: string; label: string }>
    >([])
    const [currencyOptions, setCurrencyOptions] = useState<
        Array<{ value: string; label: string }>
    >([])

    // ============================================================================
    // DATA LOADING
    // ============================================================================
    const { data = EMPTY_DATA, isLoading } = useQuery({
        queryKey: queryKeys.reinsurance.reinsurers.all,
        queryFn: async (): Promise<PartnerMaster[]> => {
            const { companycode, regcode } = getSelectedConfig()

            // Step 1: Get reinsurer master list (primary data source)
            const reinsurerMasterResponse = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_REINSURER_MASTER,
                { companycode, regcode }
            )

            // Step 2: Get partner details
            const allPartners = await partnerService.getPartners()

            if (reinsurerMasterResponse.data?.statusCode !== 200) {
                throw new Error('Failed to load reinsurer master list')
            }

            const reinsurerMasterList =
                reinsurerMasterResponse.data.response || []

            // Step 3: Combine data - use reinsurer master as primary, enrich with partner details
            return reinsurerMasterList.map((master: any) => {
                const partnerDetails = allPartners.find(
                    (p) =>
                        p.partnercode?.toUpperCase() ===
                            master.reinsurercode?.toUpperCase() ||
                        p.metadata?.reinsurerid === master.reinsurerid
                )

                return {
                    partnerid: partnerDetails?.partnerid || null,
                    partnercode: master.reinsurercode,
                    partnername: master.reinsurername,
                    isactive: master.isactive,
                    addedby: partnerDetails?.addedby || master.addedby,
                    addeddate: partnerDetails?.addeddate || master.addeddate,
                    metadata: {
                        reinsurerid: master.reinsurerid,
                        reinsurercode: master.reinsurercode,
                        reinsurername: master.reinsurername,
                        reinsurertype: master.reinsurertype,
                        reinsurersubtype: master.reinsurersubtype,
                        irdairegistrationno: master.irdairegistrationno,
                        registrationdate: master.registrationdate,
                        maxcapacity: master.maxcapacity,
                        retentioncapacity: master.retentioncapacity,
                        collateralflag: master.collateralflag,
                        collateraltype: master.collateraltype,
                        withheldpercentage: master.withheldpercentage,
                        countrycode: master.countrycode,
                        currencycode: master.currencycode,
                        partnertype: 'REINSURER',
                        partnersubtype:
                            partnerDetails?.metadata?.partnersubtype,
                        website: partnerDetails?.metadata?.website,
                        panno: partnerDetails?.metadata?.panno,
                        gstno: partnerDetails?.metadata?.gstno,
                        tanno: partnerDetails?.metadata?.tanno,
                        addressline1: partnerDetails?.metadata?.addressline1,
                        addressline2: partnerDetails?.metadata?.addressline2,
                        cityname: partnerDetails?.metadata?.cityname,
                        statename: partnerDetails?.metadata?.statename,
                        pincode: partnerDetails?.metadata?.pincode,
                        countryname: partnerDetails?.metadata?.countryname,
                        addresscountrycode:
                            partnerDetails?.metadata?.addresscountrycode,
                    },
                } as PartnerMaster
            })
        },
        select: (allReinsurers) => {
            let reinsurers = allReinsurers
            if (searchTerm) {
                const searchLower = searchTerm.toLowerCase()
                reinsurers = reinsurers.filter(
                    (r: PartnerMaster) =>
                        r.partnercode?.toLowerCase().includes(searchLower) ||
                        r.partnername?.toLowerCase().includes(searchLower)
                )
            }
            if (statusFilter && statusFilter !== 'all') {
                const isActive = statusFilter === 'active'
                reinsurers = reinsurers.filter(
                    (r: PartnerMaster) => r.isactive === isActive
                )
            }
            const total = reinsurers.length
            const totalPages = Math.ceil(total / pageSize)
            const startIndex = (page - 1) * pageSize
            return {
                data: reinsurers.slice(startIndex, startIndex + pageSize),
                total,
                page,
                pageSize,
                totalPages,
            }
        },
        ...CACHE_TIMES.STANDARD,
    })

    const loadData = () =>
        queryClient.invalidateQueries({
            queryKey: queryKeys.reinsurance.reinsurers.all,
        })

    // Load lookup data on mount
    useEffect(() => {
        const loadLookupData = async () => {
            try {
                const [countries, currencies, agencies] = await Promise.all([
                    countryService.lookup(),
                    currencyService.lookup(),
                    ratingAuthorityService.lookup(),
                ])
                setCountryOptions(countries)
                setCurrencyOptions(currencies)
                setRatingAgencies(agencies)
            } catch (error) {
                console.error('Failed to load lookup data:', error)
            }
        }
        loadLookupData()
    }, [])

    const totalPages = useMemo(
        () => Math.ceil(data.total / pageSize),
        [data.total, pageSize]
    )

    const filterOptions = [
        { label: t('reinsurance.filters.all', 'All'), value: 'all' },
        { label: t('reinsurance.filters.active', 'Active'), value: 'active' },
        {
            label: t('reinsurance.filters.inactive', 'Inactive'),
            value: 'inactive',
        },
    ]

    // Handlers that reset page to 1 when filters change
    const handleSearchTermChange = useCallback((value: string) => {
        setSearchTerm(value)
        setPage(1)
    }, [])

    const handleStatusFilterChange = useCallback((value: string) => {
        setStatusFilter(value)
        setPage(1)
    }, [])

    // ============================================================================
    // VIEW MODAL DATA LOADING
    // ============================================================================

    const loadBankAccounts = useCallback(async (reinsurerCode: string) => {
        setIsLoadingBankAccounts(true)
        try {
            const accounts =
                await reinsurerBankAccountService.getByReinsurer(reinsurerCode)
            setBankAccounts(accounts)
        } catch (error) {
            console.error('Failed to load bank accounts:', error)
            setBankAccounts([])
        } finally {
            setIsLoadingBankAccounts(false)
        }
    }, [])

    const loadContacts = useCallback(async (reinsurerCode: string) => {
        setIsLoadingContacts(true)
        try {
            const contactsList =
                await reinsurerContactService.getByReinsurer(reinsurerCode)
            setContacts(contactsList)
        } catch (error) {
            console.error('Failed to load contacts:', error)
            setContacts([])
        } finally {
            setIsLoadingContacts(false)
        }
    }, [])

    // Load FRN list for a reinsurer
    const loadFrnList = useCallback(async (reinsurerCode: string) => {
        setIsLoadingFrn(true)
        try {
            const frnData = await frnMasterService.getByReinsurer(reinsurerCode)
            setFrnList(frnData as FRNMaster[])
        } catch (error) {
            console.error('Failed to load FRN list:', error)
            setFrnList([])
        } finally {
            setIsLoadingFrn(false)
        }
    }, [])

    // Load Rating list for a reinsurer
    const loadRatingList = useCallback(async (reinsurerCode: string) => {
        setIsLoadingRating(true)
        try {
            const ratingData =
                await reinsurerCreditHistoryService.getByReinsurer(
                    reinsurerCode
                )
            setRatingList(ratingData as unknown as ReinsurerRatingRecord[])
        } catch (error) {
            console.error('Failed to load rating list:', error)
            setRatingList([])
        } finally {
            setIsLoadingRating(false)
        }
    }, [])

    // Load rating codes when agency changes
    const loadRatingCodes = useCallback(async (agencyCode: string) => {
        if (!agencyCode) {
            setRatingCodes([])
            return
        }
        setIsLoadingRatingCodes(true)
        try {
            const codes = await ratingMasterService.lookup(agencyCode)
            setRatingCodes(codes)
        } catch (error) {
            console.error('Failed to load rating codes:', error)
            setRatingCodes([])
        } finally {
            setIsLoadingRatingCodes(false)
        }
    }, [])

    // ============================================================================
    // BANK ACCOUNT MODAL HANDLERS
    // ============================================================================

    const openBankAccountModal = useCallback(
        (account?: ReinsurerBankAccount) => {
            if (account) {
                setEditingBankAccount(account)
                setBankAccountForm(getInitialBankAccountForm(account))
            } else {
                setEditingBankAccount(null)
                setBankAccountForm(getInitialBankAccountForm())
            }
            setBankAccountFormErrors({})
            setShowBankAccountModal(true)
        },
        []
    )

    const closeBankAccountModal = useCallback(() => {
        setShowBankAccountModal(false)
        setEditingBankAccount(null)
        setBankAccountForm(getInitialBankAccountForm())
        setBankAccountFormErrors({})
    }, [])

    const updateBankAccountForm = useCallback(
        <K extends keyof ReinsurerBankAccountFormData>(
            field: K,
            value: ReinsurerBankAccountFormData[K]
        ) => {
            setBankAccountForm((prev) => ({ ...prev, [field]: value }))
            setBankAccountFormErrors((prev) => {
                const next = { ...prev }
                delete next[field]
                return next
            })
        },
        []
    )

    const validateBankAccountForm = useCallback((): boolean => {
        const errors: Record<string, string> = {}
        if (!bankAccountForm.bankName.trim())
            errors.bankName = t('validation.required', 'This field is required')
        if (!bankAccountForm.accountNumber.trim())
            errors.accountNumber = t(
                'validation.required',
                'This field is required'
            )
        if (!bankAccountForm.accountName.trim())
            errors.accountName = t(
                'validation.required',
                'This field is required'
            )
        setBankAccountFormErrors(errors)
        return Object.keys(errors).length === 0
    }, [bankAccountForm, t])

    const handleSaveBankAccount = useCallback(async () => {
        if (!validateBankAccountForm() || !viewReinsurerCode) return

        setIsSavingBankAccount(true)
        try {
            const accountData = {
                reinsurerCode: viewReinsurerCode,
                accountType:
                    bankAccountForm.accountType as ReinsurerBankAccount['accountType'],
                bankCode: bankAccountForm.bankCode || undefined,
                bankName: bankAccountForm.bankName,
                branchCode: bankAccountForm.branchCode || undefined,
                branchName: bankAccountForm.branchName || undefined,
                accountNumber: bankAccountForm.accountNumber,
                accountName: bankAccountForm.accountName,
                currencyId: bankAccountForm.currencyId || undefined,
                ibanNumber: bankAccountForm.ibanNumber || undefined,
                swiftCode: bankAccountForm.swiftCode || undefined,
                ifscCode: bankAccountForm.ifscCode || undefined,
                isDefault: bankAccountForm.isDefault,
                status: bankAccountForm.status,
            }

            if (editingBankAccount) {
                await reinsurerBankAccountService.update(
                    editingBankAccount.reinsurerBankAccountId,
                    accountData
                )
            } else {
                await reinsurerBankAccountService.create(accountData)
            }

            closeBankAccountModal()
            loadBankAccounts(viewReinsurerCode)
        } catch (error) {
            console.error('Failed to save bank account:', error)
        } finally {
            setIsSavingBankAccount(false)
        }
    }, [
        validateBankAccountForm,
        viewReinsurerCode,
        bankAccountForm,
        editingBankAccount,
        closeBankAccountModal,
        loadBankAccounts,
    ])

    const handleDeleteBankAccount = useCallback(
        async (account: ReinsurerBankAccount) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.reinsurers.confirmDeleteAccount',
                        'Are you sure you want to delete the bank account "{{bank}} - {{number}}"?',
                        {
                            bank: account.bankName,
                            number: account.accountNumber,
                        }
                    )
                )
            ) {
                try {
                    await reinsurerBankAccountService.delete(
                        account.reinsurerBankAccountId
                    )
                    if (viewReinsurerCode) {
                        loadBankAccounts(viewReinsurerCode)
                    }
                } catch (error) {
                    console.error('Failed to delete bank account:', error)
                }
            }
        },
        [viewReinsurerCode, loadBankAccounts, t]
    )

    // ============================================================================
    // CONTACT MODAL HANDLERS
    // ============================================================================

    const openContactModal = useCallback((contact?: ReinsurerContact) => {
        if (contact) {
            setEditingContact(contact)
            setContactForm(getInitialContactForm(contact))
        } else {
            setEditingContact(null)
            setContactForm(getInitialContactForm())
        }
        setContactFormErrors({})
        setShowContactModal(true)
    }, [])

    const closeContactModal = useCallback(() => {
        setShowContactModal(false)
        setEditingContact(null)
        setContactForm(getInitialContactForm())
        setContactFormErrors({})
    }, [])

    const updateContactForm = useCallback(
        <K extends keyof ReinsurerContactFormData>(
            field: K,
            value: ReinsurerContactFormData[K]
        ) => {
            setContactForm((prev) => ({ ...prev, [field]: value }))
            setContactFormErrors((prev) => {
                const next = { ...prev }
                delete next[field]
                return next
            })
        },
        []
    )

    const validateContactForm = useCallback((): boolean => {
        const errors: Record<string, string> = {}

        // Contact Person is required
        if (!contactForm.contactPersonName.trim()) {
            errors.contactPersonName = t(
                'validation.required',
                'Contact person name is required'
            )
        }

        // Contact Type is required
        if (!contactForm.addressType) {
            errors.addressType = t(
                'validation.required',
                'Contact type is required'
            )
        }

        // Email is required and must be valid format
        if (!contactForm.email.trim()) {
            errors.email = t('validation.required', 'Email is required')
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email)) {
            errors.email = t(
                'validation.invalidEmail',
                'Please enter a valid email address'
            )
        }

        // Mobile is required and must be exactly 10 digits
        if (!contactForm.mobile.trim()) {
            errors.mobile = t(
                'validation.required',
                'Mobile number is required'
            )
        } else if (contactForm.mobile.length !== 10) {
            errors.mobile = t(
                'validation.mobileLength',
                'Mobile number must be exactly 10 digits'
            )
        }

        setContactFormErrors(errors)
        return Object.keys(errors).length === 0
    }, [contactForm, t])

    const handleSaveContact = useCallback(async () => {
        if (!validateContactForm() || !viewReinsurerCode) return

        setIsSavingContact(true)
        try {
            const contactData = {
                reinsurerCode: viewReinsurerCode,
                addressType: contactForm.addressType,
                contactPersonName: contactForm.contactPersonName,
                designation: contactForm.designation || undefined,
                telephone: contactForm.telephone || undefined,
                mobile: contactForm.mobile || undefined,
                fax: contactForm.fax || undefined,
                email: contactForm.email || undefined,
                isPrimary: contactForm.isPrimary,
            }

            if (editingContact) {
                await reinsurerContactService.update(
                    editingContact.reinsurerContactId,
                    contactData
                )
            } else {
                await reinsurerContactService.create(contactData)
            }

            closeContactModal()
            loadContacts(viewReinsurerCode)
        } catch (error) {
            console.error('Failed to save contact:', error)
        } finally {
            setIsSavingContact(false)
        }
    }, [
        validateContactForm,
        viewReinsurerCode,
        contactForm,
        editingContact,
        closeContactModal,
        loadContacts,
    ])

    const handleDeleteContact = useCallback(
        async (contact: ReinsurerContact) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.reinsurers.confirmDeleteContact',
                        'Are you sure you want to delete the contact "{{name}}"?',
                        { name: contact.contactPersonName }
                    )
                )
            ) {
                try {
                    await reinsurerContactService.delete(
                        contact.reinsurerContactId
                    )
                    if (viewReinsurerCode) {
                        loadContacts(viewReinsurerCode)
                    }
                } catch (error) {
                    console.error('Failed to delete contact:', error)
                }
            }
        },
        [viewReinsurerCode, loadContacts, t]
    )

    // ============================================================================
    // FRN HANDLERS
    // ============================================================================

    const handleDeleteFrn = useCallback(
        async (frn: FRNMaster, reinsurerCode: string) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.reinsurers.confirmDeleteFrn',
                        'Are you sure you want to delete FRN "{{frn}}"?',
                        { frn: frn.frnnumber }
                    )
                )
            ) {
                try {
                    await frnMasterService.delete(frn.frnmasterid)
                    loadFrnList(reinsurerCode)
                } catch (error) {
                    console.error('Failed to delete FRN:', error)
                }
            }
        },
        [loadFrnList, t]
    )

    // Inline FRN save handler for edit mode (supports both add and edit)
    const handleInlineSaveFrn = useCallback(
        async (
            reinsurerCode: string,
            frnData: {
                frnmasterid?: string
                frnnumber: string
                validfrom: string
                validto: string
            }
        ): Promise<boolean> => {
            try {
                await frnMasterService.save({
                    frnmasterid: frnData.frnmasterid || EMPTY_GUID,
                    reinsurercode: reinsurerCode,
                    frnnumber: frnData.frnnumber,
                    validfrom: frnData.validfrom,
                    validto: frnData.validto || null,
                    metadata: null,
                })
                loadFrnList(reinsurerCode)
                return true
            } catch (error) {
                console.error('Failed to save FRN:', error)
                return false
            }
        },
        [loadFrnList]
    )

    const handleInlineSaveBankAccount = useCallback(
        async (
            reinsurerCode: string,
            bankData: {
                reinsurerBankAccountId?: number
                accountType: 'SAVINGS' | 'CURRENT'
                bankName: string
                branchName?: string
                accountNumber: string
                accountName: string
                ifscCode?: string
                swiftCode?: string
                ibanNumber?: string
                isDefault: boolean
            }
        ): Promise<boolean> => {
            try {
                const { reinsurerBankAccountId, ...rest } = bankData
                const payload = {
                    reinsurerCode,
                    ...rest,
                    status: 'ACTIVE' as const,
                }
                if (reinsurerBankAccountId) {
                    await reinsurerBankAccountService.update(
                        reinsurerBankAccountId,
                        payload
                    )
                } else {
                    await reinsurerBankAccountService.create(payload)
                }
                loadBankAccounts(reinsurerCode)
                return true
            } catch (error) {
                console.error('Failed to save bank account:', error)
                return false
            }
        },
        [loadBankAccounts]
    )

    const handleInlineSaveContact = useCallback(
        async (
            reinsurerCode: string,
            contactData: {
                reinsurerContactId?: number
                addressType:
                    | 'GENERAL'
                    | 'CLAIMS'
                    | 'UNDERWRITING'
                    | 'ACCOUNTING'
                contactPersonName: string
                designation?: string
                telephone?: string
                mobile?: string
                fax?: string
                email?: string
                isPrimary: boolean
            }
        ): Promise<boolean> => {
            try {
                const { reinsurerContactId, ...rest } = contactData
                const payload = { reinsurerCode, ...rest }
                if (reinsurerContactId) {
                    await reinsurerContactService.update(
                        reinsurerContactId,
                        payload
                    )
                } else {
                    await reinsurerContactService.create(payload)
                }
                loadContacts(reinsurerCode)
                return true
            } catch (error) {
                console.error('Failed to save contact:', error)
                return false
            }
        },
        [loadContacts]
    )

    // ============================================================================
    // RATING HANDLERS
    // ============================================================================

    const handleDeleteRating = useCallback(
        async (rating: ReinsurerRatingRecord, reinsurerCode: string) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.reinsurers.confirmDeleteRating',
                        'Are you sure you want to delete this rating record?'
                    )
                )
            ) {
                try {
                    await apiClient.post(
                        API_ENDPOINTS.REINSURANCE
                            .DELETE_REINSURER_CREDIT_HISTORY,
                        {
                            reinsurercredithistoryid:
                                rating.reinsurercredithistoryid,
                        }
                    )
                    loadRatingList(reinsurerCode)
                } catch (error) {
                    console.error('Failed to delete rating:', error)
                }
            }
        },
        [loadRatingList, t]
    )

    // Inline Rating save handler for edit mode (supports both add and edit)
    const handleInlineSaveRating = useCallback(
        async (
            reinsurerCode: string,
            ratingData: {
                reinsurercredithistoryid?: string
                agencyCode: string
                ratingCode: string
                effectiveFrom: string
                effectiveTo: string
                remarks: string
            }
        ): Promise<boolean> => {
            try {
                await reinsurerCreditHistoryService.save({
                    reinsurercredithistoryid:
                        ratingData.reinsurercredithistoryid || EMPTY_GUID,
                    reinsurercode: reinsurerCode,
                    agencycode: ratingData.agencyCode,
                    ratingcode: ratingData.ratingCode,
                    effectivedate: ratingData.effectiveFrom,
                    enddate: ratingData.effectiveTo || null,
                    remarks: ratingData.remarks || null,
                })
                loadRatingList(reinsurerCode)
                return true
            } catch (error) {
                console.error('Failed to save rating:', error)
                return false
            }
        },
        [loadRatingList]
    )

    // ============================================================================
    // REINSURER MODAL HANDLERS
    // ============================================================================

    const openViewModal = useCallback(
        async (reinsurer: PartnerMaster) => {
            setSelectedReinsurer(reinsurer)
            setViewReinsurerCode(reinsurer.partnercode)
            setViewReinsurerName(reinsurer.partnername)
            setViewModalOpen(true)

            // Load bank accounts, contacts, FRN and ratings for the view modal
            loadBankAccounts(reinsurer.partnercode)
            loadContacts(reinsurer.partnercode)
            loadFrnList(reinsurer.partnercode)
            loadRatingList(reinsurer.partnercode)
        },
        [loadBankAccounts, loadContacts, loadFrnList, loadRatingList]
    )

    const closeViewModal = useCallback(() => {
        setViewModalOpen(false)
        setSelectedReinsurer(null)
        setViewReinsurerCode(null)
        setViewReinsurerName('')
        setBankAccounts([])
        setContacts([])
        setFrnList([])
        setRatingList([])
    }, [])

    const openEditModal = useCallback(
        async (reinsurer?: PartnerMaster) => {
            if (reinsurer) {
                setSelectedReinsurer(reinsurer)
                setFormData(getInitialFormData(reinsurer))
                setEditModalOpen(true)
                // Load FRN, Rating, Bank and Contact data for existing reinsurer
                loadFrnList(reinsurer.partnercode)
                loadRatingList(reinsurer.partnercode)
                loadBankAccounts(reinsurer.partnercode)
                loadContacts(reinsurer.partnercode)
            } else {
                setSelectedReinsurer(null)
                setFormData(getInitialFormData())
                setEditModalOpen(true)
                // Clear all lists for new reinsurer
                setFrnList([])
                setRatingList([])
                setBankAccounts([])
                setContacts([])
            }
            setFormErrors({})
        },
        [loadFrnList, loadRatingList, loadBankAccounts, loadContacts]
    )

    const closeEditModal = useCallback(() => {
        setEditModalOpen(false)
        setSelectedReinsurer(null)
        setFormData(getInitialFormData())
        setFormErrors({})
        // Reset FRN and Rating data
        setFrnList([])
        setRatingList([])
        setRatingCodes([])
    }, [])

    const switchToEditMode = useCallback(() => {
        setViewModalOpen(false)
        if (selectedReinsurer) {
            setFormData(getInitialFormData(selectedReinsurer))
            setFormErrors({})
            setEditModalOpen(true)
            // Load FRN and Rating data for the reinsurer
            loadFrnList(selectedReinsurer.partnercode)
            loadRatingList(selectedReinsurer.partnercode)
        }
    }, [selectedReinsurer, loadFrnList, loadRatingList])

    const openDeleteModal = useCallback((reinsurer: PartnerMaster) => {
        setSelectedReinsurer(reinsurer)
        setDeleteModalOpen(true)
    }, [])

    const closeDeleteModal = useCallback(() => {
        setDeleteModalOpen(false)
        setSelectedReinsurer(null)
    }, [])

    const updateFormField = useCallback(
        <K extends keyof ReinsurerFormData>(
            field: K,
            value: ReinsurerFormData[K]
        ) => {
            setFormData((prev) => {
                const updated = { ...prev, [field]: value }

                // Auto-update partnerSubType when reinsurerType changes
                if (field === 'reinsurerType') {
                    updated.partnerSubType =
                        value === 'INDIAN_REINSURER' ? 'DOMESTIC' : 'FOREIGN'
                }

                return updated
            })

            if (formErrors[field]) {
                setFormErrors((prev) => {
                    const next = { ...prev }
                    delete next[field]
                    return next
                })
            }
        },
        [formErrors]
    )

    const validateForm = useCallback((): boolean => {
        const errors: Record<string, string> = {}

        // ========================================
        // Basic Info Validations (Required)
        // ========================================
        if (!formData.reinsurerCode.trim()) {
            errors.reinsurerCode = t(
                'validation.required',
                'This field is required'
            )
        } else if (!/^[A-Z0-9]+$/.test(formData.reinsurerCode)) {
            errors.reinsurerCode = t(
                'validation.invalidCode',
                'Only uppercase letters and numbers allowed, no special characters'
            )
        } else if (
            formData.reinsurerCode.length < 2 ||
            formData.reinsurerCode.length > 20
        ) {
            errors.reinsurerCode = t(
                'validation.codeLength',
                'Code must be 2-20 characters'
            )
        }

        if (!formData.reinsurerName.trim()) {
            errors.reinsurerName = t(
                'validation.required',
                'This field is required'
            )
        } else if (formData.reinsurerName.length < 3) {
            errors.reinsurerName = t(
                'validation.minLength',
                'Name must be at least 3 characters'
            )
        }

        if (!formData.reinsurerType) {
            errors.reinsurerType = t(
                'validation.required',
                'This field is required'
            )
        }

        // ========================================
        // Partner Info Validations
        // ========================================
        // Partner SubType is required
        if (!formData.partnerSubType) {
            errors.partnerSubType = t(
                'validation.required',
                'Partner category is required'
            )
        }

        // Country code is always required
        if (!formData.countryCode.trim()) {
            errors.countryCode = t(
                'validation.required',
                'Country code is required'
            )
        }

        // PAN validation (Indian format: 5 letters + 4 digits + 1 letter)
        if (formData.panNo && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(formData.panNo)) {
            errors.panNo = t(
                'validation.invalidPan',
                'Invalid PAN format (e.g., ABCDE1234F)'
            )
        }

        // GST validation (Indian format: 15 characters)
        if (
            formData.gstNo &&
            !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(
                formData.gstNo
            )
        ) {
            errors.gstNo = t('validation.invalidGst', 'Invalid GST format')
        }

        // TAN validation (Indian format: 4 letters + 5 digits + 1 letter)
        if (formData.tanNo && !/^[A-Z]{4}[0-9]{5}[A-Z]$/.test(formData.tanNo)) {
            errors.tanNo = t(
                'validation.invalidTan',
                'Invalid TAN format (e.g., ABCD12345E)'
            )
        }

        // Website URL validation
        if (formData.website && !/^https?:\/\/.+\..+/.test(formData.website)) {
            errors.website = t(
                'validation.invalidUrl',
                'Enter valid URL (https://...)'
            )
        }

        // ========================================
        // Regulatory Info Validations
        // ========================================
        if (!formData.irdaiRegistrationNo.trim()) {
            errors.irdaiRegistrationNo = t(
                'validation.required',
                'IRDAI Registration No is required'
            )
        }
        if (!formData.registrationDate) {
            errors.registrationDate = t(
                'validation.required',
                'Registration Date is required'
            )
        }

        // Currency code validation
        if (!formData.currencyCode.trim()) {
            errors.currencyCode = t(
                'validation.required',
                'Currency code is required'
            )
        }

        // ========================================
        // Address Validations (always required)
        // ========================================
        if (!formData.addressLine1.trim()) {
            errors.addressLine1 = t(
                'validation.required',
                'Address line 1 is required'
            )
        }
        if (!formData.cityName.trim()) {
            errors.cityName = t('validation.required', 'City is required')
        }
        if (!formData.stateName.trim()) {
            errors.stateName = t('validation.required', 'State is required')
        }
        if (!formData.pinCode.trim()) {
            errors.pinCode = t('validation.required', 'PIN code is required')
        } else if (!/^[A-Z0-9-]{3,10}$/.test(formData.pinCode.toUpperCase())) {
            errors.pinCode = t(
                'validation.invalidPinCode',
                'Invalid PIN/ZIP code format'
            )
        }
        if (
            !formData.countryName.trim() &&
            !formData.addressCountryCode.trim()
        ) {
            errors.countryName = t('validation.required', 'Country is required')
        }

        // ========================================
        // Capacity Validations
        // ========================================
        if (formData.maxCapacity < 0) {
            errors.maxCapacity = t(
                'validation.positiveNumber',
                'Must be a positive number'
            )
        }

        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }, [formData, t])

    const handleSave = useCallback(
        async (
            pendingFrnList: PendingFRN[] = [],
            pendingRatingList: PendingRating[] = [],
            pendingBankList: PendingBankAccount[] = [],
            pendingContactList: PendingContact[] = []
        ) => {
            if (!validateForm()) return

            const isEditMode = !!formData.partnerId

            // Validate at least 1 FRN and 1 Rating for add mode
            if (!isEditMode) {
                const errors: Record<string, string> = {}
                if (pendingFrnList.length === 0) {
                    errors.frnList = t(
                        'validation.required',
                        'At least one Filing Reference Number is required'
                    )
                }
                if (pendingRatingList.length === 0) {
                    errors.ratingList = t(
                        'validation.required',
                        'At least one Credit Rating is required'
                    )
                }
                if (Object.keys(errors).length > 0) {
                    setFormErrors((prev) => ({ ...prev, ...errors }))
                    return
                }
            }

            // Check for duplicate code (only when creating, not editing)
            if (!formData.partnerId) {
                const duplicateExists = data.data.some(
                    (reinsurer) =>
                        reinsurer.partnercode?.toUpperCase() ===
                        formData.reinsurerCode.toUpperCase()
                )

                if (duplicateExists) {
                    setFormErrors({
                        reinsurerCode: t(
                            'validation.duplicateCode',
                            'A reinsurer with this code already exists'
                        ),
                    })
                    return
                }
            }

            setIsSaving(true)
            try {
                const { companycode, regcode } = getSelectedConfig()

                // Step 1: Save to Reinsurance_MS using SaveReinsurerMaster API
                const reinsurerResponse = await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.SAVE_REINSURER_MASTER,
                    {
                        reinsurerid: formData.reinsurerId || 0,
                        reinsurercode: formData.reinsurerCode,
                        reinsurername: formData.reinsurerName,
                        reinsurertype: formData.reinsurerType,
                        reinsurersubtype: formData.reinsurerSubType || null,
                        irdairegistrationno:
                            formData.irdaiRegistrationNo || null,
                        registrationdate: formData.registrationDate || null,
                        countrycode: formData.countryCode || null,
                        currencycode: formData.currencyCode || null,
                        maxcapacity: formData.maxCapacity,
                        retentioncapacity: null,
                        isactive: true,
                        regcode,
                        companycode,
                        metadata: JSON.stringify({
                            website: formData.website,
                        }),
                    }
                )

                if (reinsurerResponse.data?.statusCode !== 200) {
                    throw new Error(
                        reinsurerResponse.data?.message ||
                            'Failed to save reinsurer in Reinsurance_MS'
                    )
                }

                const reinsurerId = reinsurerResponse.data.response

                // Step 2: Save Partner with all data in metadata
                const metadata = {
                    // Partner type
                    partnertype: 'REINSURER' as const,
                    partnersubtype: formData.partnerSubType || undefined,
                    // Partner info
                    countrycode: formData.countryCode || undefined,
                    currencycode: formData.currencyCode || undefined,
                    website: formData.website || undefined,
                    panno: formData.panNo || undefined,
                    gstno: formData.gstNo || undefined,
                    tanno: formData.tanNo || undefined,
                    // Address info
                    addressline1: formData.addressLine1 || undefined,
                    addressline2: formData.addressLine2 || undefined,
                    cityname: formData.cityName || undefined,
                    statename: formData.stateName || undefined,
                    pincode: formData.pinCode || undefined,
                    countryname: formData.countryName || undefined,
                    addresscountrycode:
                        formData.addressCountryCode ||
                        formData.countryCode ||
                        undefined,
                    // Reinsurer-specific info
                    reinsurertype: formData.reinsurerType || undefined,
                    reinsurersubtype: (formData.reinsurerSubType ||
                        undefined) as ReinsurerSubType | undefined,
                    irdairegistrationno:
                        formData.irdaiRegistrationNo || undefined,
                    registrationdate: formData.registrationDate || undefined,
                    maxcapacity: formData.maxCapacity,
                    retentioncapacity: formData.retentionCapacity,
                    // Link to reinsurance master
                    reinsurerid: reinsurerId,
                }

                // Save partner (create or update)
                await partnerService.savePartner({
                    partnerid: formData.partnerId,
                    partnercode: formData.reinsurerCode,
                    partnername: formData.reinsurerName,
                    metadata,
                    isactive: formData.isActive,
                })

                // Step 3: Save pending FRN records (for add mode)
                if (pendingFrnList.length > 0) {
                    for (const frn of pendingFrnList) {
                        await frnMasterService.save({
                            frnmasterid: EMPTY_GUID,
                            reinsurercode: formData.reinsurerCode,
                            frnnumber: frn.frnnumber,
                            validfrom: frn.validfrom,
                            validto: frn.validto || null,
                            metadata: null,
                        })
                    }
                }

                // Step 4: Save pending Rating records (for add mode)
                if (pendingRatingList.length > 0) {
                    for (const rating of pendingRatingList) {
                        await reinsurerCreditHistoryService.save({
                            reinsurercredithistoryid: EMPTY_GUID,
                            reinsurercode: formData.reinsurerCode,
                            agencycode: rating.agencyCode,
                            ratingcode: rating.ratingCode,
                            effectivedate: rating.effectiveFrom,
                            enddate: rating.effectiveTo || null,
                            remarks: rating.remarks || null,
                        })
                    }
                }

                // Step 5: Save pending Bank Account records (for add mode)
                if (pendingBankList.length > 0) {
                    for (const bank of pendingBankList) {
                        await reinsurerBankAccountService.create({
                            reinsurerCode: formData.reinsurerCode,
                            accountType: bank.accountType,
                            bankCode: bank.bankCode || undefined,
                            bankName: bank.bankName,
                            branchCode: bank.branchCode || undefined,
                            branchName: bank.branchName || undefined,
                            accountNumber: bank.accountNumber,
                            accountName: bank.accountName,
                            ibanNumber: bank.ibanNumber || undefined,
                            swiftCode: bank.swiftCode || undefined,
                            ifscCode: bank.ifscCode || undefined,
                            isDefault: bank.isDefault,
                            status: 'ACTIVE',
                        })
                    }
                }

                // Step 6: Save pending Contact records (for add mode)
                if (pendingContactList.length > 0) {
                    for (const contact of pendingContactList) {
                        await reinsurerContactService.create({
                            reinsurerCode: formData.reinsurerCode,
                            addressType: contact.addressType,
                            contactPersonName: contact.contactPersonName,
                            designation: contact.designation || undefined,
                            telephone: contact.telephone || undefined,
                            mobile: contact.mobile || undefined,
                            fax: contact.fax || undefined,
                            email: contact.email || undefined,
                            isPrimary: contact.isPrimary,
                        })
                    }
                }

                closeEditModal()
                queryClient.invalidateQueries({
                    queryKey: queryKeys.reinsurance.reinsurers.all,
                })
            } catch (error) {
                console.error('Failed to save reinsurer:', error)
            } finally {
                setIsSaving(false)
            }
        },
        [validateForm, formData, closeEditModal, queryClient, t, data.data]
    )

    console.log(formData, 'updated form data here ->')
    const handleDelete = useCallback(async () => {
        if (!selectedReinsurer?.partnerid) return

        setIsDeleting(true)
        try {
            const { companycode, regcode } = getSelectedConfig()

            // Step 1: Delete from Reinsurer Master (Reinsurance_MS)
            if (selectedReinsurer.metadata?.reinsurerid) {
                await apiClient.post(
                    API_ENDPOINTS.REINSURANCE.DELETE_REINSURER_MASTER,
                    {
                        reinsurerid: selectedReinsurer.metadata.reinsurerid,
                        companycode,
                        regcode,
                    }
                )
            }

            // Step 2: Delete from Partner Master (UserManagement)
            await partnerService.deletePartner(selectedReinsurer.partnerid)

            closeDeleteModal()
            queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.reinsurers.all,
            })
        } catch (error) {
            console.error('Failed to delete reinsurer:', error)
        } finally {
            setIsDeleting(false)
        }
    }, [selectedReinsurer, closeDeleteModal, queryClient])

    return {
        // List state
        t,
        data,
        page,
        setPage,
        pageSize,
        setPageSize,
        isLoading,
        searchTerm,
        setSearchTerm: handleSearchTermChange,
        statusFilter,
        filterOptions,
        setStatusFilter: handleStatusFilterChange,
        totalPages,
        loadData,

        // Reinsurer modal states
        viewModalOpen,
        editModalOpen,
        deleteModalOpen,
        selectedReinsurer,
        formData,
        formErrors,
        isSaving,
        isDeleting,

        // Reinsurer modal handlers
        openViewModal,
        closeViewModal,
        openEditModal,
        closeEditModal,
        switchToEditMode,
        openDeleteModal,
        closeDeleteModal,
        updateFormField,
        handleSave,
        handleDelete,

        // View modal related data
        viewReinsurerName,

        // Lookup data
        countryOptions,
        currencyOptions,

        // Bank accounts state
        bankAccounts,
        isLoadingBankAccounts,
        showBankAccountModal,
        editingBankAccount,
        bankAccountForm,
        bankAccountFormErrors,
        isSavingBankAccount,

        // Bank account handlers
        openBankAccountModal,
        closeBankAccountModal,
        updateBankAccountForm,
        handleSaveBankAccount,
        handleDeleteBankAccount,

        // Contacts state
        contacts,
        isLoadingContacts,
        showContactModal,
        editingContact,
        contactForm,
        contactFormErrors,
        isSavingContact,

        // Contact handlers
        openContactModal,
        closeContactModal,
        updateContactForm,
        handleSaveContact,
        handleDeleteContact,

        // FRN state
        frnList,
        isLoadingFrn,

        // FRN handlers
        handleInlineSaveFrn,
        handleDeleteFrn,
        handleInlineSaveBankAccount,
        handleInlineSaveContact,

        // Rating state
        ratingList,
        isLoadingRating,
        ratingAgencies,
        ratingCodes,
        isLoadingRatingCodes,

        // Rating handlers
        loadRatingCodes,
        handleInlineSaveRating,
        handleDeleteRating,
    }
}
