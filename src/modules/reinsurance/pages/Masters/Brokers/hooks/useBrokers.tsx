import { useLanguage } from '@/context/LanguageContext'
import {
    brokerBankAccountService,
    brokerContactService,
    brokerService,
    partnerService,
} from '@/services/reinsurance'
import type {
    BrokerBankAccount,
    BrokerContact,
} from '@/services/reinsurance/mockService'
import type { Broker, PaginatedResponse } from '@/types/reinsurance'
import { useCallback, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import type { BankAccountFormData } from '../Components/BankAccountModal'
import type { ContactFormData } from '../Components/ContactModal'
import type {
    BrokerFormData,
    PendingBankAccount,
    PendingContact,
} from '../Components/types'

// Helper to read from grouped metadata with flat fallback for backward compatibility
const readMetadataField = (
    metadata: Record<string, unknown> | undefined,
    groupKey: string,
    fieldKey: string,
    flatKey: string
): string => {
    if (!metadata) return ''
    const group = metadata[groupKey] as Record<string, unknown> | undefined
    if (group && typeof group === 'object' && group[fieldKey]) {
        return (group[fieldKey] as string) || ''
    }
    return (metadata[flatKey] as string) || ''
}

// Initial form state - aligned with API structure
const getInitialFormData = (broker?: Broker | null): BrokerFormData => {
    const metadata = broker?.metadata as Record<string, unknown> | undefined

    return {
        brokerCode: broker?.brokerCode || '',
        brokerName: broker?.brokerName || '',
        brokerType: broker?.brokerType || 'DIRECT',
        licenseNumber: broker?.licenseNumber || '',
        licenseValidFrom: broker?.licenseValidFrom?.split('T')[0] || '',
        licenseValidTo: broker?.licenseValidTo?.split('T')[0] || '',
        remarks: broker?.remarks || '',
        isActive: broker?.isActive ?? true,
        // Tax & Identification from metadata (grouped → flat fallback)
        gstNo: readMetadataField(metadata, 'tax', 'gst', 'gstno'),
        panNo: readMetadataField(metadata, 'tax', 'pan', 'panno'),
        tanNo: readMetadataField(metadata, 'tax', 'tan', 'tanno'),
        taxCountryCode: (metadata?.countrycode as string) || '',
        currency: (metadata?.currency as string) || '',
        // Address fields from metadata (grouped → flat fallback)
        addressLine1: readMetadataField(
            metadata,
            'address',
            'line1',
            'addressline1'
        ),
        addressLine2: readMetadataField(
            metadata,
            'address',
            'line2',
            'addressline2'
        ),
        cityName: readMetadataField(metadata, 'address', 'city', 'cityname'),
        stateName: readMetadataField(metadata, 'address', 'state', 'statename'),
        pinCode: readMetadataField(metadata, 'address', 'pincode', 'pincode'),
        countryCode: readMetadataField(
            metadata,
            'address',
            'countrycode',
            'addresscountrycode'
        ),
        countryName: readMetadataField(
            metadata,
            'address',
            'country',
            'countryname'
        ),
    }
}

// Initial bank account form state
const getInitialBankAccountForm = (
    account?: BrokerBankAccount | null
): BankAccountFormData => ({
    accountType: account?.accountType || 'PRIMARY',
    bankName: account?.bankName || '',
    branchName: account?.branchName || '',
    accountNumber: account?.accountNumber || '',
    accountHolderName: account?.accountHolderName || '',
    ifscCode: account?.ifscCode || '',
    swiftCode: account?.swiftCode || '',
    iban: account?.iban || '',
    currency: account?.currency || 'INR',
    isPrimary: account?.isPrimary ?? false,
    isActive: account?.isActive ?? true,
})

// Initial contact form state
const getInitialContactForm = (
    contact?: BrokerContact | null
): ContactFormData => ({
    contactType: contact?.contactType || 'GENERAL',
    contactPerson: contact?.contactPerson || '',
    email: contact?.email || '',
    phone: contact?.phone || '',
    mobile: contact?.mobile || '',
    fax: contact?.fax || '',
    isPrimary: contact?.isPrimary ?? false,
    isActive: contact?.isActive ?? true,
})

const EMPTY_DATA: PaginatedResponse<Broker> = {
    data: [],
    total: 0,
    page: 1,
    pageSize: 25,
    totalPages: 0,
}

export const useBrokers = () => {
    const { t } = useLanguage()
    const queryClient = useQueryClient()

    // ============================================================================
    // LIST STATE
    // ============================================================================
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(25)
    const [statusFilter, setStatusFilter] = useState<string>('all')

    // ============================================================================
    // BROKER MODAL STATES (for backward compatibility)
    // ============================================================================
    const [viewModalOpen, setViewModalOpen] = useState(false)
    const [editModalOpen, setEditModalOpen] = useState(false)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)
    const [selectedBroker, setSelectedBroker] = useState<Broker | null>(null)
    const [formData, setFormData] =
        useState<BrokerFormData>(getInitialFormData())
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    // ============================================================================
    // EXPANDED ROW STATE
    // ============================================================================
    const [expandedBroker, setExpandedBroker] = useState<string | null>(null)
    const [expandedBrokerName, setExpandedBrokerName] = useState<string>('')

    // Bank Accounts state
    const [bankAccounts, setBankAccounts] = useState<BrokerBankAccount[]>([])
    const [isLoadingBankAccounts, setIsLoadingBankAccounts] = useState(false)
    const [showBankAccountModal, setShowBankAccountModal] = useState(false)
    const [editingBankAccount, setEditingBankAccount] =
        useState<BrokerBankAccount | null>(null)
    const [bankAccountForm, setBankAccountForm] = useState<BankAccountFormData>(
        getInitialBankAccountForm()
    )
    const [bankAccountFormErrors, setBankAccountFormErrors] = useState<
        Record<string, string>
    >({})
    const [isSavingBankAccount, setIsSavingBankAccount] = useState(false)

    // Contacts state
    const [contacts, setContacts] = useState<BrokerContact[]>([])
    const [isLoadingContacts, setIsLoadingContacts] = useState(false)
    const [showContactModal, setShowContactModal] = useState(false)
    const [editingContact, setEditingContact] = useState<BrokerContact | null>(
        null
    )
    const [contactForm, setContactForm] = useState<ContactFormData>(
        getInitialContactForm()
    )
    const [contactFormErrors, setContactFormErrors] = useState<
        Record<string, string>
    >({})
    const [isSavingContact, setIsSavingContact] = useState(false)

    // ============================================================================
    // DATA LOADING
    // ============================================================================
    const { data = EMPTY_DATA, isLoading } = useQuery({
        queryKey: queryKeys.reinsurance.brokers.all,
        queryFn: async (): Promise<Broker[]> => {
            // Use brokerService.list which handles API call and metadata parsing
            const brokerServiceResult = await brokerService.list({
                page: 1,
                pageSize: 1000,
                searchTerm: '',
            })

            // Get partner details to get partnerId for each broker
            const allPartners = await partnerService.getPartners()

            // Merge partner data with broker data
            return brokerServiceResult.data.map((broker) => {
                const partnerDetails = allPartners.find(
                    (p) =>
                        p.partnercode?.toUpperCase() ===
                            broker.brokerCode?.toUpperCase() &&
                        p.metadata?.partnertype === 'BROKER'
                )

                // Merge partner metadata with broker metadata if partner exists
                const mergedMetadata = partnerDetails
                    ? {
                          ...broker.metadata,
                          partnerid: partnerDetails.partnerid,
                          // Use partner metadata for address/tax if broker metadata doesn't have it
                          ...(!broker.metadata?.address &&
                          partnerDetails.metadata?.addressline1
                              ? {
                                    address: {
                                        line1: partnerDetails.metadata
                                            .addressline1,
                                        line2: partnerDetails.metadata
                                            .addressline2,
                                        city: partnerDetails.metadata.cityname,
                                        state: partnerDetails.metadata
                                            .statename,
                                        pincode:
                                            partnerDetails.metadata.pincode,
                                        country:
                                            partnerDetails.metadata.countryname,
                                        countrycode:
                                            partnerDetails.metadata
                                                .addresscountrycode,
                                    },
                                }
                              : {}),
                          ...(!broker.metadata?.tax &&
                          partnerDetails.metadata?.gstno
                              ? {
                                    tax: {
                                        gst: partnerDetails.metadata.gstno,
                                        pan: partnerDetails.metadata.panno,
                                        tan: partnerDetails.metadata.tanno,
                                    },
                                }
                              : {}),
                          ...(partnerDetails.metadata?.countrycode &&
                          !broker.metadata?.countrycode
                              ? {
                                    countrycode:
                                        partnerDetails.metadata.countrycode,
                                }
                              : {}),
                          ...(partnerDetails.metadata?.currency &&
                          !broker.metadata?.currency
                              ? { currency: partnerDetails.metadata.currency }
                              : {}),
                      }
                    : broker.metadata

                return {
                    ...broker,
                    metadata: mergedMetadata,
                } as Broker
            })
        },
        select: (allBrokers) => {
            let brokers = allBrokers
            if (searchTerm) {
                const searchLower = searchTerm.toLowerCase()
                brokers = brokers.filter(
                    (b: Broker) =>
                        b.brokerCode?.toLowerCase().includes(searchLower) ||
                        b.brokerName?.toLowerCase().includes(searchLower)
                )
            }
            if (statusFilter !== 'all') {
                const isActive = statusFilter === 'active'
                brokers = brokers.filter((b: Broker) => b.isActive === isActive)
            }
            const total = brokers.length
            const totalPages = Math.ceil(total / pageSize)
            const startIndex = (page - 1) * pageSize
            return {
                data: brokers.slice(startIndex, startIndex + pageSize),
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
            queryKey: queryKeys.reinsurance.brokers.all,
        })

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

    // ============================================================================
    // EXPANDED ROW HANDLERS
    // ============================================================================

    // Load bank accounts for a broker
    const loadBankAccounts = useCallback(async (brokerCode: string) => {
        setIsLoadingBankAccounts(true)
        try {
            const accounts =
                await brokerBankAccountService.getByBroker(brokerCode)
            setBankAccounts(accounts)
        } catch (error) {
            console.error('Failed to load bank accounts:', error)
            setBankAccounts([])
        } finally {
            setIsLoadingBankAccounts(false)
        }
    }, [])

    // Load contacts for a broker
    const loadContacts = useCallback(async (brokerCode: string) => {
        setIsLoadingContacts(true)
        try {
            const contactsList =
                await brokerContactService.getByBroker(brokerCode)
            setContacts(contactsList)
        } catch (error) {
            console.error('Failed to load contacts:', error)
            setContacts([])
        } finally {
            setIsLoadingContacts(false)
        }
    }, [])

    // Toggle expanded row
    const toggleExpand = useCallback(
        (brokerCode: string, brokerName: string) => {
            if (expandedBroker === brokerCode) {
                // Collapse
                setExpandedBroker(null)
                setExpandedBrokerName('')
                setBankAccounts([])
                setContacts([])
            } else {
                // Expand
                setExpandedBroker(brokerCode)
                setExpandedBrokerName(brokerName)
                loadBankAccounts(brokerCode)
                loadContacts(brokerCode)
            }
        },
        [expandedBroker, loadBankAccounts, loadContacts]
    )

    // ============================================================================
    // BANK ACCOUNT MODAL HANDLERS
    // ============================================================================

    const openBankAccountModal = useCallback((account?: BrokerBankAccount) => {
        if (account) {
            setEditingBankAccount(account)
            setBankAccountForm(getInitialBankAccountForm(account))
        } else {
            setEditingBankAccount(null)
            setBankAccountForm(getInitialBankAccountForm())
        }
        setBankAccountFormErrors({})
        setShowBankAccountModal(true)
    }, [])

    const closeBankAccountModal = useCallback(() => {
        setShowBankAccountModal(false)
        setEditingBankAccount(null)
        setBankAccountForm(getInitialBankAccountForm())
        setBankAccountFormErrors({})
    }, [])

    const updateBankAccountForm = useCallback(
        <K extends keyof BankAccountFormData>(
            field: K,
            value: BankAccountFormData[K]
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
        if (!bankAccountForm.accountHolderName.trim())
            errors.accountHolderName = t(
                'validation.required',
                'This field is required'
            )
        if (!bankAccountForm.currency.trim())
            errors.currency = t('validation.required', 'This field is required')
        setBankAccountFormErrors(errors)
        return Object.keys(errors).length === 0
    }, [bankAccountForm, t])

    const handleSaveBankAccount = useCallback(async () => {
        if (!validateBankAccountForm() || !expandedBroker) return

        setIsSavingBankAccount(true)
        try {
            const accountData = {
                brokerCode: expandedBroker,
                accountType: bankAccountForm.accountType,
                bankName: bankAccountForm.bankName,
                branchName: bankAccountForm.branchName || undefined,
                accountNumber: bankAccountForm.accountNumber,
                accountHolderName: bankAccountForm.accountHolderName,
                ifscCode: bankAccountForm.ifscCode || undefined,
                swiftCode: bankAccountForm.swiftCode || undefined,
                iban: bankAccountForm.iban || undefined,
                currency: bankAccountForm.currency,
                isPrimary: bankAccountForm.isPrimary,
                isActive: bankAccountForm.isActive,
            }

            if (editingBankAccount) {
                await brokerBankAccountService.update(
                    editingBankAccount.accountId,
                    accountData
                )
            } else {
                await brokerBankAccountService.create(accountData)
            }

            closeBankAccountModal()
            loadBankAccounts(expandedBroker)
        } catch (error) {
            console.error('Failed to save bank account:', error)
        } finally {
            setIsSavingBankAccount(false)
        }
    }, [
        validateBankAccountForm,
        expandedBroker,
        bankAccountForm,
        editingBankAccount,
        closeBankAccountModal,
        loadBankAccounts,
    ])

    const handleDeleteBankAccount = useCallback(
        async (account: BrokerBankAccount) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.brokers.confirmDeleteAccount',
                        'Are you sure you want to delete the bank account "{{bank}} - {{number}}"?',
                        {
                            bank: account.bankName,
                            number: account.accountNumber,
                        }
                    )
                )
            ) {
                try {
                    await brokerBankAccountService.delete(account.accountId)
                    if (expandedBroker) {
                        loadBankAccounts(expandedBroker)
                    }
                } catch (error) {
                    console.error('Failed to delete bank account:', error)
                }
            }
        },
        [expandedBroker, loadBankAccounts, t]
    )

    // ============================================================================
    // CONTACT MODAL HANDLERS
    // ============================================================================

    const openContactModal = useCallback((contact?: BrokerContact) => {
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
        <K extends keyof ContactFormData>(
            field: K,
            value: ContactFormData[K]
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
        if (!contactForm.contactPerson.trim()) {
            errors.contactPerson = t(
                'validation.required',
                'Contact person name is required'
            )
        }

        // Contact Type is required
        if (!contactForm.contactType) {
            errors.contactType = t(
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
        if (!validateContactForm() || !expandedBroker) return

        setIsSavingContact(true)
        try {
            const contactData = {
                brokerCode: expandedBroker,
                contactType: contactForm.contactType,
                contactPerson: contactForm.contactPerson,
                email: contactForm.email || undefined,
                phone: contactForm.phone || undefined,
                mobile: contactForm.mobile || undefined,
                fax: contactForm.fax || undefined,
                isPrimary: contactForm.isPrimary,
                isActive: contactForm.isActive,
            }

            if (editingContact) {
                await brokerContactService.update(
                    editingContact.contactId,
                    contactData
                )
            } else {
                await brokerContactService.create(contactData)
            }

            closeContactModal()
            loadContacts(expandedBroker)
        } catch (error) {
            console.error('Failed to save contact:', error)
        } finally {
            setIsSavingContact(false)
        }
    }, [
        validateContactForm,
        expandedBroker,
        contactForm,
        editingContact,
        closeContactModal,
        loadContacts,
    ])

    const handleDeleteContact = useCallback(
        async (contact: BrokerContact) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.brokers.confirmDeleteContact',
                        'Are you sure you want to delete the contact "{{name}}"?',
                        { name: contact.contactPerson }
                    )
                )
            ) {
                try {
                    await brokerContactService.delete(contact.contactId)
                    if (expandedBroker) {
                        loadContacts(expandedBroker)
                    }
                } catch (error) {
                    console.error('Failed to delete contact:', error)
                }
            }
        },
        [expandedBroker, loadContacts, t]
    )

    // ============================================================================
    // INLINE SAVE HANDLERS (for edit modal tabs)
    // ============================================================================

    const handleInlineSaveBankAccount = useCallback(
        async (
            brokerCode: string,
            bankData: {
                accountId?: number
                accountType: string
                bankName: string
                branchName: string
                accountNumber: string
                accountHolderName: string
                ifscCode: string
                swiftCode: string
                iban: string
                isPrimary: boolean
            }
        ): Promise<boolean> => {
            try {
                const { accountId, ...rest } = bankData
                const payload = {
                    brokerCode,
                    accountType:
                        rest.accountType as BrokerBankAccount['accountType'],
                    bankName: rest.bankName,
                    branchName: rest.branchName || undefined,
                    accountNumber: rest.accountNumber,
                    accountHolderName: rest.accountHolderName,
                    ifscCode: rest.ifscCode || undefined,
                    swiftCode: rest.swiftCode || undefined,
                    iban: rest.iban || undefined,
                    currency: 'INR',
                    isPrimary: rest.isPrimary,
                    isActive: true,
                }
                if (accountId) {
                    await brokerBankAccountService.update(accountId, payload)
                } else {
                    await brokerBankAccountService.create(payload)
                }
                loadBankAccounts(brokerCode)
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
            brokerCode: string,
            contactData: {
                contactId?: number
                contactType: string
                contactPerson: string
                email: string
                phone: string
                mobile: string
                fax: string
                isPrimary: boolean
            }
        ): Promise<boolean> => {
            try {
                const { contactId, ...rest } = contactData
                const payload = {
                    brokerCode,
                    contactType:
                        rest.contactType as BrokerContact['contactType'],
                    contactPerson: rest.contactPerson,
                    email: rest.email || undefined,
                    phone: rest.phone || undefined,
                    mobile: rest.mobile || undefined,
                    fax: rest.fax || undefined,
                    isPrimary: rest.isPrimary,
                    isActive: true,
                }
                if (contactId) {
                    await brokerContactService.update(contactId, payload)
                } else {
                    await brokerContactService.create(payload)
                }
                loadContacts(brokerCode)
                return true
            } catch (error) {
                console.error('Failed to save contact:', error)
                return false
            }
        },
        [loadContacts]
    )

    const handleDeleteEditModalBankAccount = useCallback(
        async (account: BrokerBankAccount) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.brokers.confirmDeleteAccount',
                        'Are you sure you want to delete the bank account "{{bank}} - {{number}}"?',
                        {
                            bank: account.bankName,
                            number: account.accountNumber,
                        }
                    )
                )
            ) {
                try {
                    await brokerBankAccountService.delete(account.accountId)
                    if (selectedBroker) {
                        loadBankAccounts(selectedBroker.brokerCode)
                    }
                } catch (error) {
                    console.error('Failed to delete bank account:', error)
                }
            }
        },
        [selectedBroker, loadBankAccounts, t]
    )

    const handleDeleteEditModalContact = useCallback(
        async (contact: BrokerContact) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.brokers.confirmDeleteContact',
                        'Are you sure you want to delete the contact "{{name}}"?',
                        { name: contact.contactPerson }
                    )
                )
            ) {
                try {
                    await brokerContactService.delete(contact.contactId)
                    if (selectedBroker) {
                        loadContacts(selectedBroker.brokerCode)
                    }
                } catch (error) {
                    console.error('Failed to delete contact:', error)
                }
            }
        },
        [selectedBroker, loadContacts, t]
    )

    // ============================================================================
    // VIEW MODAL STATE
    // ============================================================================
    const [viewModalBankAccounts, setViewModalBankAccounts] = useState<
        BrokerBankAccount[]
    >([])
    const [viewModalContacts, setViewModalContacts] = useState<BrokerContact[]>(
        []
    )
    const [isLoadingViewModalBankAccounts, setIsLoadingViewModalBankAccounts] =
        useState(false)
    const [isLoadingViewModalContacts, setIsLoadingViewModalContacts] =
        useState(false)

    // Load bank accounts for view modal
    const loadViewModalBankAccounts = useCallback(
        async (brokerCode: string) => {
            setIsLoadingViewModalBankAccounts(true)
            try {
                const accounts =
                    await brokerBankAccountService.getByBroker(brokerCode)
                setViewModalBankAccounts(accounts)
            } catch (error) {
                console.error('Failed to load bank accounts:', error)
                setViewModalBankAccounts([])
            } finally {
                setIsLoadingViewModalBankAccounts(false)
            }
        },
        []
    )

    // Load contacts for view modal
    const loadViewModalContacts = useCallback(async (brokerCode: string) => {
        setIsLoadingViewModalContacts(true)
        try {
            const contactsList =
                await brokerContactService.getByBroker(brokerCode)
            setViewModalContacts(contactsList)
        } catch (error) {
            console.error('Failed to load contacts:', error)
            setViewModalContacts([])
        } finally {
            setIsLoadingViewModalContacts(false)
        }
    }, [])

    // ============================================================================
    // BROKER MODAL HANDLERS (for backward compatibility)
    // ============================================================================

    const openViewModal = useCallback(
        (broker: Broker) => {
            setSelectedBroker(broker)
            setViewModalOpen(true)
            // Load bank accounts and contacts for the view modal
            loadViewModalBankAccounts(broker.brokerCode)
            loadViewModalContacts(broker.brokerCode)
        },
        [loadViewModalBankAccounts, loadViewModalContacts]
    )

    const closeViewModal = useCallback(() => {
        setViewModalOpen(false)
        setSelectedBroker(null)
        setViewModalBankAccounts([])
        setViewModalContacts([])
    }, [])

    // ============================================================================
    // VIEW MODAL BANK ACCOUNT HANDLERS
    // ============================================================================

    const openViewModalBankAccountModal = useCallback(
        (account?: BrokerBankAccount) => {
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

    const handleSaveViewModalBankAccount = useCallback(async () => {
        if (!validateBankAccountForm() || !selectedBroker) return

        setIsSavingBankAccount(true)
        try {
            const accountData = {
                brokerCode: selectedBroker.brokerCode,
                accountType: bankAccountForm.accountType,
                bankName: bankAccountForm.bankName,
                branchName: bankAccountForm.branchName || undefined,
                accountNumber: bankAccountForm.accountNumber,
                accountHolderName: bankAccountForm.accountHolderName,
                ifscCode: bankAccountForm.ifscCode || undefined,
                swiftCode: bankAccountForm.swiftCode || undefined,
                iban: bankAccountForm.iban || undefined,
                currency: bankAccountForm.currency,
                isPrimary: bankAccountForm.isPrimary,
                isActive: bankAccountForm.isActive,
            }

            if (editingBankAccount) {
                await brokerBankAccountService.update(
                    editingBankAccount.accountId,
                    accountData
                )
            } else {
                await brokerBankAccountService.create(accountData)
            }

            closeBankAccountModal()
            loadViewModalBankAccounts(selectedBroker.brokerCode)
        } catch (error) {
            console.error('Failed to save bank account:', error)
        } finally {
            setIsSavingBankAccount(false)
        }
    }, [
        validateBankAccountForm,
        selectedBroker,
        bankAccountForm,
        editingBankAccount,
        closeBankAccountModal,
        loadViewModalBankAccounts,
    ])

    const handleDeleteViewModalBankAccount = useCallback(
        async (account: BrokerBankAccount) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.brokers.confirmDeleteAccount',
                        'Are you sure you want to delete the bank account "{{bank}} - {{number}}"?',
                        {
                            bank: account.bankName,
                            number: account.accountNumber,
                        }
                    )
                )
            ) {
                try {
                    await brokerBankAccountService.delete(account.accountId)
                    if (selectedBroker) {
                        loadViewModalBankAccounts(selectedBroker.brokerCode)
                    }
                } catch (error) {
                    console.error('Failed to delete bank account:', error)
                }
            }
        },
        [selectedBroker, loadViewModalBankAccounts, t]
    )

    // ============================================================================
    // VIEW MODAL CONTACT HANDLERS
    // ============================================================================

    const openViewModalContactModal = useCallback((contact?: BrokerContact) => {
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

    const handleSaveViewModalContact = useCallback(async () => {
        if (!validateContactForm() || !selectedBroker) return

        setIsSavingContact(true)
        try {
            const contactData = {
                brokerCode: selectedBroker.brokerCode,
                contactType: contactForm.contactType,
                contactPerson: contactForm.contactPerson,
                email: contactForm.email || undefined,
                phone: contactForm.phone || undefined,
                mobile: contactForm.mobile || undefined,
                fax: contactForm.fax || undefined,
                isPrimary: contactForm.isPrimary,
                isActive: contactForm.isActive,
            }

            if (editingContact) {
                await brokerContactService.update(
                    editingContact.contactId,
                    contactData
                )
            } else {
                await brokerContactService.create(contactData)
            }

            closeContactModal()
            loadViewModalContacts(selectedBroker.brokerCode)
        } catch (error) {
            console.error('Failed to save contact:', error)
        } finally {
            setIsSavingContact(false)
        }
    }, [
        validateContactForm,
        selectedBroker,
        contactForm,
        editingContact,
        closeContactModal,
        loadViewModalContacts,
    ])

    const handleDeleteViewModalContact = useCallback(
        async (contact: BrokerContact) => {
            if (
                confirm(
                    t(
                        'reinsurance.pages.brokers.confirmDeleteContact',
                        'Are you sure you want to delete the contact "{{name}}"?',
                        { name: contact.contactPerson }
                    )
                )
            ) {
                try {
                    await brokerContactService.delete(contact.contactId)
                    if (selectedBroker) {
                        loadViewModalContacts(selectedBroker.brokerCode)
                    }
                } catch (error) {
                    console.error('Failed to delete contact:', error)
                }
            }
        },
        [selectedBroker, loadViewModalContacts, t]
    )

    const openEditModal = useCallback(
        (broker?: Broker) => {
            if (broker) {
                setSelectedBroker(broker)
                setFormData(getInitialFormData(broker))
                setEditModalOpen(true)
                loadBankAccounts(broker.brokerCode)
                loadContacts(broker.brokerCode)
            } else {
                setSelectedBroker(null)
                setFormData(getInitialFormData())
                setEditModalOpen(true)
                setBankAccounts([])
                setContacts([])
            }
            setFormErrors({})
        },
        [loadBankAccounts, loadContacts]
    )

    const closeEditModal = useCallback(() => {
        setEditModalOpen(false)
        setSelectedBroker(null)
        setFormData(getInitialFormData())
        setFormErrors({})
    }, [])

    const switchToEditMode = useCallback(() => {
        setViewModalOpen(false)
        if (selectedBroker) {
            setFormData(getInitialFormData(selectedBroker))
            setFormErrors({})
            setEditModalOpen(true)
            loadBankAccounts(selectedBroker.brokerCode)
            loadContacts(selectedBroker.brokerCode)
        }
    }, [selectedBroker, loadBankAccounts, loadContacts])

    const openDeleteModal = useCallback((broker: Broker) => {
        setSelectedBroker(broker)
        setDeleteModalOpen(true)
    }, [])

    const closeDeleteModal = useCallback(() => {
        setDeleteModalOpen(false)
        setSelectedBroker(null)
    }, [])

    const updateFormField = useCallback(
        <K extends keyof BrokerFormData>(
            field: K,
            value: BrokerFormData[K]
        ) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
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

        // Basic Info Validations
        if (!formData.brokerCode.trim()) {
            errors.brokerCode = t(
                'validation.required',
                'This field is required'
            )
        }
        if (!formData.brokerName.trim()) {
            errors.brokerName = t(
                'validation.required',
                'This field is required'
            )
        }
        if (!formData.brokerType) {
            errors.brokerType = t(
                'validation.required',
                'This field is required'
            )
        }

        // Tax & Identification Validations (required)
        if (!formData.gstNo.trim()) {
            errors.gstNo = t('validation.required', 'GST number is required')
        } else if (
            !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(
                formData.gstNo
            )
        ) {
            errors.gstNo = t('validation.invalidGst', 'Invalid GST format')
        }
        if (!formData.panNo.trim()) {
            errors.panNo = t('validation.required', 'PAN number is required')
        } else if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(formData.panNo)) {
            errors.panNo = t(
                'validation.invalidPan',
                'Invalid PAN format (e.g., ABCDE1234F)'
            )
        }
        if (!formData.tanNo.trim()) {
            errors.tanNo = t('validation.required', 'TAN number is required')
        } else if (!/^[A-Z]{4}[0-9]{5}[A-Z]$/.test(formData.tanNo)) {
            errors.tanNo = t(
                'validation.invalidTan',
                'Invalid TAN format (e.g., ABCD12345E)'
            )
        }

        // Tax Country & Currency Validations (required) - Dropdown selected values
        if (!formData.taxCountryCode || !formData.taxCountryCode.trim()) {
            errors.taxCountryCode = t(
                'validation.required',
                'Country for taxation is required'
            )
        }
        if (!formData.currency || !formData.currency.trim()) {
            errors.currency = t('validation.required', 'Currency is required')
        }

        // Address Validations (required fields - same as Reinsurers)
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
        } else if (!/^\d{6}$/.test(formData.pinCode)) {
            errors.pinCode = t(
                'validation.invalidPinCode',
                'PIN code must be exactly 6 digits'
            )
        }
        if (!formData.countryCode || !formData.countryCode.trim()) {
            errors.countryCode = t(
                'validation.required',
                'Address country is required'
            )
        }
        if (!formData.countryName.trim()) {
            errors.countryName = t('validation.required', 'Country is required')
        }

        setFormErrors(errors)
        if (Object.keys(errors).length > 0) {
            console.error('Broker validation errors:', errors)
        }
        return Object.keys(errors).length === 0
    }, [formData, t])

    const handleSave = useCallback(
        async (
            pendingBankList: PendingBankAccount[] = [],
            pendingContactList: PendingContact[] = []
        ) => {
            if (!validateForm()) return

            // Check for duplicate code (only when creating, not editing)
            if (!selectedBroker) {
                const duplicateExists = data.data.some(
                    (broker) =>
                        broker.brokerCode?.toUpperCase() ===
                        formData.brokerCode.toUpperCase()
                )

                if (duplicateExists) {
                    setFormErrors({
                        brokerCode: t(
                            'validation.duplicateCode',
                            'A broker with this code already exists'
                        ),
                    })
                    return
                }
            }

            setIsSaving(true)
            try {
                // Step 1: Save broker (brokerService internally calls SaveBrokerMaster API)
                const brokerData = {
                    brokerCode: formData.brokerCode,
                    brokerName: formData.brokerName,
                    brokerType: formData.brokerType,
                    licenseNumber: formData.licenseNumber || undefined,
                    licenseValidFrom: formData.licenseValidFrom || undefined,
                    licenseValidTo: formData.licenseValidTo || undefined,
                    remarks: formData.remarks || undefined,
                    isActive: true,
                    // Store structured metadata with grouped fields
                    metadata: {
                        partnertype: 'BROKER' as const,
                        address: {
                            line1: formData.addressLine1 || undefined,
                            line2: formData.addressLine2 || undefined,
                            city: formData.cityName || undefined,
                            state: formData.stateName || undefined,
                            pincode: formData.pinCode || undefined,
                            country: formData.countryName || undefined,
                            countrycode: formData.countryCode || undefined,
                        },
                        tax: {
                            gst: formData.gstNo || undefined,
                            pan: formData.panNo || undefined,
                            tan: formData.tanNo || undefined,
                        },
                        countrycode: formData.taxCountryCode || undefined,
                        currency: formData.currency || undefined,
                    },
                }

                let brokerResult
                if (selectedBroker) {
                    brokerResult = await brokerService.update(
                        selectedBroker.id,
                        brokerData
                    )
                } else {
                    brokerResult = await brokerService.create(brokerData)
                }

                // Step 2: Save to Partner (UserManagement) with broker details in metadata
                const partnerMetadata = {
                    partnertype: 'BROKER' as const,
                    brokerid: brokerResult.id,
                    brokercode: formData.brokerCode,
                    brokername: formData.brokerName,
                    brokertype: formData.brokerType,
                    licenseno: formData.licenseNumber || undefined,
                    licensefrom: formData.licenseValidFrom || undefined,
                    licenseto: formData.licenseValidTo || undefined,
                    // Address info
                    addressline1: formData.addressLine1 || undefined,
                    addressline2: formData.addressLine2 || undefined,
                    cityname: formData.cityName || undefined,
                    statename: formData.stateName || undefined,
                    pincode: formData.pinCode || undefined,
                    countryname: formData.countryName || undefined,
                    addresscountrycode: formData.countryCode || undefined,
                    // Tax info
                    gstno: formData.gstNo || undefined,
                    panno: formData.panNo || undefined,
                    tanno: formData.tanNo || undefined,
                    countrycode: formData.taxCountryCode || undefined,
                    currency: formData.currency || undefined,
                }

                await partnerService.savePartner({
                    partnerid:
                        (selectedBroker?.metadata?.partnerid as string) || null,
                    partnercode: formData.brokerCode,
                    partnername: formData.brokerName,
                    metadata: partnerMetadata,
                    isactive: true,
                })

                // Step 3: Create pending bank accounts and contacts (add mode only)
                if (!selectedBroker) {
                    const code = formData.brokerCode
                    await Promise.allSettled([
                        ...pendingBankList.map((bank) =>
                            brokerBankAccountService.create({
                                brokerCode: code,
                                accountType: bank.accountType,
                                bankName: bank.bankName,
                                branchName: bank.branchName || undefined,
                                accountNumber: bank.accountNumber,
                                accountHolderName: bank.accountHolderName,
                                ifscCode: bank.ifscCode || undefined,
                                swiftCode: bank.swiftCode || undefined,
                                iban: bank.iban || undefined,
                                currency: 'INR',
                                isPrimary: bank.isPrimary,
                                isActive: true,
                            })
                        ),
                        ...pendingContactList.map((contact) =>
                            brokerContactService.create({
                                brokerCode: code,
                                contactType: contact.contactType,
                                contactPerson: contact.contactPerson,
                                email: contact.email || undefined,
                                phone: contact.phone || undefined,
                                mobile: contact.mobile || undefined,
                                fax: contact.fax || undefined,
                                isPrimary: contact.isPrimary,
                                isActive: true,
                            })
                        ),
                    ])
                }

                closeEditModal()
                queryClient.invalidateQueries({
                    queryKey: queryKeys.reinsurance.brokers.all,
                })
            } catch (error) {
                console.error('Failed to save broker:', error)
            } finally {
                setIsSaving(false)
            }
        },
        [
            validateForm,
            selectedBroker,
            formData,
            closeEditModal,
            queryClient,
            data,
            t,
        ]
    )

    const handleDelete = useCallback(async () => {
        if (!selectedBroker) return

        setIsDeleting(true)
        try {
            // Delete from broker master
            await brokerService.delete(selectedBroker.id)

            // Delete from partner master if partnerId exists
            if (selectedBroker.metadata?.partnerid) {
                await partnerService.deletePartner(
                    selectedBroker.metadata.partnerid as string
                )
            }

            closeDeleteModal()
            queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.brokers.all,
            })
        } catch (error) {
            console.error('Failed to delete broker:', error)
        } finally {
            setIsDeleting(false)
        }
    }, [selectedBroker, closeDeleteModal, queryClient])

    return {
        // List state
        data,
        page,
        setPage,
        pageSize,
        setPageSize,
        isLoading,
        searchTerm,
        setSearchTerm,
        statusFilter,
        filterOptions,
        setStatusFilter,
        totalPages,
        loadData,

        // Broker modal states (backward compatibility)
        viewModalOpen,
        editModalOpen,
        deleteModalOpen,
        selectedBroker,
        formData,
        formErrors,
        isSaving,
        isDeleting,

        // Broker modal handlers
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

        // View modal state
        viewModalBankAccounts,
        viewModalContacts,
        isLoadingViewModalBankAccounts,
        isLoadingViewModalContacts,

        // View modal bank account handlers
        openViewModalBankAccountModal,
        handleSaveViewModalBankAccount,
        handleDeleteViewModalBankAccount,

        // View modal contact handlers
        openViewModalContactModal,
        handleSaveViewModalContact,
        handleDeleteViewModalContact,

        // Expanded row state
        expandedBroker,
        expandedBrokerName,
        toggleExpand,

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

        // Inline save handlers (for edit modal tabs)
        handleInlineSaveBankAccount,
        handleInlineSaveContact,
        handleDeleteEditModalBankAccount,
        handleDeleteEditModalContact,
    }
}
