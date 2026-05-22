import React, { useState, useMemo, useEffect } from 'react'
import { Package, Tag, Copy, PlusCircle, Search } from 'lucide-react'
import { clsx } from 'clsx'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Modal, Button, Tabs, TabPanel } from '@/components/ui'
import { Input } from '@/components/ui/form-inputs/Input'
import {
    RHFTextInput,
    RHFDropdown,
    RHFToggle,
    RHFDateInput,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import {
    useProductList,
    useLobSubLobFieldMasters,
    useProductMutation,
} from '../../hooks'
import { useCompanyMasterNew } from '../../hooks/useConfigDashboard'
import {
    createProductSchema,
    copyProductSchema,
    type CreateProductFormData,
    type CopyProductFormData,
} from './schemas/addProduct.schema'
import type {
    ProductListParams,
    AddNewProductModalProps,
    AddNewProductModalTab,
} from '../../types/ProductSetup/ProductSetup.types'

// ── Default values ─────────────────────────────────────────────────────────

const CREATE_DEFAULTS: CreateProductFormData = {
    productname: '',
    productid: '',
    lob: '',
    sublob: '',
    description: '',
    effectivefromdate: '',
    effectivetilldate: '',
    imageurl: '',
    url: '',
    islocked: false,
    status: 'ACTV',
    metadata: '',
}

const COPY_DEFAULTS: CopyProductFormData = {
    copyNewName: '',
    copyNewId: '',
}

// ── Status options (stable reference) ──────────────────────────────────────

const STATUS_OPTIONS = [
    { value: 'ACTV', label: 'Active' },
    { value: 'INACTV', label: 'Inactive' },
]

// Main Component
export function AddNewProductModal({
    isOpen,
    onClose,
    productType = 'PRODUCT',
}: AddNewProductModalProps) {
    const { t } = useTranslation()
    const { selectedConfig, user } = useAuthStore()

    // ── Labels that react to the active product type tab ──────────────────
    const typeLabel = useMemo(() => {
        if (productType === 'RIDER')
            return t('config.products.type.rider', 'Rider')
        if (productType === 'COMBO')
            return t('config.products.type.combo', 'Combo')
        return t('config.products.type.product', 'Product')
    }, [productType, t])

    const TypeIcon = productType === 'RIDER' ? Tag : Package

    // ── Active tab ─────────────────────────────────────────────────────────
    const [activeTab, setActiveTab] = useState<AddNewProductModalTab>('create')

    // ── [Tab 1] Create form ────────────────────────────────────────────────
    const createForm = useForm<CreateProductFormData>({
        resolver: zodResolver(createProductSchema),
        defaultValues: CREATE_DEFAULTS,
    })

    // Watch lob to drive SubLOB options + reset sublob on LOB change
    const watchedLob = createForm.watch('lob')

    useEffect(() => {
        createForm.setValue('sublob', '')
    }, [watchedLob, createForm])

    // ── LOB / SubLOB fetch via GetFieldValueCodeMasters API ────────────────
    const { lobOptions, sublobOptions, lobsLoading } = useLobSubLobFieldMasters(
        {
            selectedConfig,
            selectedLob: watchedLob || null,
        }
    )

    // ── [Tab 2] Copy form ──────────────────────────────────────────────────
    const copyForm = useForm<CopyProductFormData>({
        resolver: zodResolver(copyProductSchema),
        defaultValues: COPY_DEFAULTS,
    })

    const [copySearch, setCopySearch] = useState('')
    const [selectedSourceId, setSelectedSourceId] = useState<number | null>(
        null
    )
    const [copyError, setCopyError] = useState('')

    // Fetch all products to populate the source list
    const allProductParams: ProductListParams = useMemo(
        () => ({
            page: 1,
            pageSize: 1000,
            sortBy: 'updateddate',
            sortDirection: 'DESC',
        }),
        []
    )
    const { data: productsData, isLoading: productsLoading } =
        useProductList(allProductParams)

    const allProducts = productsData?.data || []

    // ── Fetch companyid from companymaster ────────────────────────────────
    const { data: companyMasterData } = useCompanyMasterNew(
        selectedConfig.companycode,
        !!selectedConfig.companycode
    )

    const companyId = useMemo(() => {
        if (!companyMasterData?.length) return 0
        const match = companyMasterData.find(
            (item: Record<string, string>) =>
                item?.companycode === selectedConfig.companycode
        )
        return Number(match?.companyid) || 0
    }, [companyMasterData, selectedConfig.companycode])

    // ── Auto-generate next Product/Rider ID ────────────────────────────────
    const nextProductId = useMemo(() => {
        if (!companyId) return ''

        const isRider = productType === 'RIDER'
        const multiplier = isRider ? 1000000 : 1000
        const base = companyId * multiplier
        const rangeStart = base + 1
        const rangeEnd = (companyId + 1) * multiplier

        const existingIds = allProducts
            .filter(
                (p) =>
                    p.producttype === productType &&
                    p.productid >= rangeStart &&
                    p.productid < rangeEnd
            )
            .map((p) => p.productid)

        const nextId =
            existingIds.length > 0 ? Math.max(...existingIds) + 1 : rangeStart

        return String(nextId)
    }, [allProducts, productType, companyId])

    const filteredSourceProducts = useMemo(() => {
        const filtered = allProducts.filter(
            (p) => p.producttype === productType
        )
        if (!copySearch) return filtered
        const q = copySearch.toLowerCase()
        return filtered.filter(
            (p) =>
                p.productname.toLowerCase().includes(q) ||
                String(p.productid).includes(q)
        )
    }, [allProducts, productType, copySearch])

    // ── Mutations ──────────────────────────────────────────────────────────
    const { saveProduct, copyProduct, isPending } = useProductMutation()

    // ── Reset on open ──────────────────────────────────────────────────────
    useEffect(() => {
        if (isOpen) {
            createForm.reset({
                ...CREATE_DEFAULTS,
                productid: nextProductId,
            })
            copyForm.reset({
                ...COPY_DEFAULTS,
                copyNewId: nextProductId,
            })
            setCopySearch('')
            setSelectedSourceId(null)
            setCopyError('')
            setActiveTab('create')
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen])

    // Set auto-generated ID once available (without resetting entire form)
    useEffect(() => {
        if (isOpen && nextProductId) {
            const currentProductId = createForm.getValues('productid')
            const currentCopyId = copyForm.getValues('copyNewId')
            if (!currentProductId) {
                createForm.setValue('productid', nextProductId)
            }
            if (!currentCopyId) {
                copyForm.setValue('copyNewId', nextProductId)
            }
        }
    }, [isOpen, nextProductId, createForm, copyForm])

    // ── Handlers ───────────────────────────────────────────────────────────

    const onValidCreate = async (data: CreateProductFormData) => {
        try {
            await saveProduct.mutateAsync({
                productid: data.productid || null,
                riderid: null,
                productname: data.productname.trim() || null,
                ridername: null,
                lob: data.lob,
                sublob: data.sublob,
                companycode: selectedConfig.companycode,
                regcode: selectedConfig.regcode,
                prodtype: productType,
                shortform: null,
                description: data.description || null,
                effectivefromdate: data.effectivefromdate || null,
                effectivetilldate: data.effectivetilldate || null,
                imageurl: data.imageurl || null,
                url: data.url || null,
                islocked: data.islocked,
                status: data.status || null,
                metadata: data.metadata || null,
                appcode: selectedConfig.appcode || 'INSURANCEAPP',
            })
            onClose()
        } catch {
            // Error handled by hook toasts
        }
    }

    const handleCopySave = copyForm.handleSubmit(async (data) => {
        if (!selectedSourceId) {
            setCopyError(
                t('validation.required', 'Please select a source product')
            )
            return
        }
        try {
            await copyProduct.mutateAsync({
                productid: selectedSourceId,
                newproductid: data.copyNewId.trim(),
                copyuserid: user?.email || '',
            })
            onClose()
        } catch {
            // Error toast handled by mutation
        }
    })

    // ── Render ─────────────────────────────────────────────────────────────

    const tabs: {
        id: AddNewProductModalTab
        label: string
        icon: React.ReactNode
    }[] = [
        {
            id: 'create',
            label: t(
                'config.products.modal.createNew',
                `Create New ${typeLabel}`
            ),
            icon: <PlusCircle className="w-4 h-4" />,
        },
        {
            id: 'copy',
            label: t(
                'config.products.modal.copyExisting',
                `Copy Existing ${typeLabel}`
            ),
            icon: <Copy className="w-4 h-4" />,
        },
    ]

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            closeOnBackdropClick
            gradientHeader={{
                icon: <TypeIcon className="w-6 h-6 text-white" />,
                title:
                    activeTab === 'create'
                        ? t(
                              'config.products.modal.addTitle',
                              `Add New ${typeLabel}`
                          )
                        : t(
                              'config.products.modal.copyTitle',
                              `Copy ${typeLabel}`
                          ),
                subtitle: t(
                    'config.products.modal.subtitle',
                    'Configure the product details and save to continue'
                ),
                gradient: 'from-primary-600 via-primary-500 to-violet-600',
            }}
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isPending}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={
                            activeTab === 'create'
                                ? createForm.handleSubmit(onValidCreate)
                                : handleCopySave
                        }
                        loading={isPending}
                        disabled={isPending}
                        className="px-8"
                    >
                        {activeTab === 'create'
                            ? t('common.save', 'Save')
                            : t('common.copy', 'Copy & Save')}
                    </Button>
                </div>
            }
        >
            {/* ── Tab Switcher */}
            <div className="mb-6">
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={(id) => setActiveTab(id as AddNewProductModalTab)}
                    variant="pills"
                    fullWidth
                />
            </div>

            {/* ── [Tab 1] Create New */}
            <TabPanel tabId="create" activeTab={activeTab}>
                <FormProvider {...createForm}>
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
                        {/* Product Name */}
                        <RHFTextInput
                            name="productname"
                            label={t(
                                'config.products.modal.productName',
                                `${typeLabel} Name`
                            )}
                            required
                            placeholder={t(
                                'config.products.modal.productNamePlaceholder',
                                `Enter ${typeLabel.toLowerCase()} name`
                            )}
                        />

                        {/* ID Field */}
                        <RHFTextInput
                            name="productid"
                            label={t(
                                'config.products.modal.productId',
                                `${typeLabel} ID`
                            )}
                            required
                            transform={(v) => v.toUpperCase()}
                            placeholder={t(
                                'config.products.modal.productIdPlaceholder',
                                `Enter ${typeLabel.toLowerCase()} ID`
                            )}
                        />

                        {/* LOB + SubLOB in a 2-col grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <RHFDropdown
                                name="lob"
                                label={t(
                                    'config.products.table.lob',
                                    'Line of Business'
                                )}
                                required
                                options={lobOptions}
                                placeholder={
                                    lobsLoading
                                        ? 'Loading…'
                                        : t(
                                              'config.wizard.basicInfo.selectLob',
                                              'Select LOB'
                                          )
                                }
                                disabled={lobsLoading}
                            />

                            <RHFDropdown
                                name="sublob"
                                label={t(
                                    'config.products.table.subLob',
                                    'Sub-LOB'
                                )}
                                required
                                options={sublobOptions}
                                placeholder={
                                    !watchedLob
                                        ? t(
                                              'config.products.modal.selectLobFirst',
                                              'Select LOB first'
                                          )
                                        : t(
                                              'config.wizard.basicInfo.selectSubLob',
                                              'Select Sub-LOB'
                                          )
                                }
                                disabled={!watchedLob || lobsLoading}
                            />
                        </div>

                        {/* Effective Dates */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <RHFDateInput
                                name="effectivefromdate"
                                label={t(
                                    'config.products.modal.effectiveFrom',
                                    'Effective From'
                                )}
                                storeAsString
                                placeholder="YYYY-MM-DD"
                                required
                            />
                            <RHFDateInput
                                name="effectivetilldate"
                                label={t(
                                    'config.products.modal.effectiveTo',
                                    'Effective To'
                                )}
                                storeAsString
                                placeholder="YYYY-MM-DD"
                            />
                        </div>

                        {/* Description */}
                        <RHFTextarea
                            name="description"
                            label={t(
                                'config.products.modal.description',
                                'Description'
                            )}
                            placeholder={t(
                                'config.products.modal.descriptionPlaceholder',
                                'Enter product description...'
                            )}
                            rows={3}
                        />

                        {/* Images & URLs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <RHFTextInput
                                name="imageurl"
                                label={t(
                                    'config.products.modal.imageUrl',
                                    'Image URL'
                                )}
                                placeholder={t(
                                    'config.products.modal.imageUrlPlaceholder',
                                    'https://example.com/image.png'
                                )}
                            />
                            <RHFTextInput
                                name="url"
                                label={t(
                                    'config.products.modal.moreInfoUrl',
                                    'More Info URL'
                                )}
                                placeholder={t(
                                    'config.products.modal.urlPlaceholder',
                                    'https://example.com/product'
                                )}
                            />
                        </div>

                        {/* Status & Locking */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-end">
                            <RHFDropdown
                                name="status"
                                label={t(
                                    'config.products.modal.status',
                                    'Status'
                                )}
                                options={STATUS_OPTIONS}
                            />
                            <div className="pb-2">
                                <RHFToggle
                                    name="islocked"
                                    label={t(
                                        'config.products.modal.isLocked',
                                        'Lock Configuration'
                                    )}
                                    description={t(
                                        'config.products.modal.lockDescription',
                                        'Prevent further changes to this product'
                                    )}
                                />
                            </div>
                        </div>

                        {/* Metadata */}
                        <RHFTextarea
                            name="metadata"
                            label={t(
                                'config.products.modal.metadata',
                                'Metadata (JSON)'
                            )}
                            placeholder={t(
                                'config.products.modal.metadataPlaceholder',
                                '{ "key": "value" }'
                            )}
                            rows={3}
                        />
                    </div>
                </FormProvider>
            </TabPanel>

            {/* ── [Tab 2] Copy Existing ─────────────────────── */}
            <TabPanel tabId="copy" activeTab={activeTab}>
                <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-200">
                    <FormProvider {...copyForm}>
                        {/* New name */}
                        <RHFTextInput
                            name="copyNewName"
                            label={t(
                                'config.products.modal.newProductName',
                                `New ${typeLabel} Name`
                            )}
                            required
                            placeholder={t(
                                'config.products.modal.newProductNamePlaceholder',
                                `Enter a name for the new ${typeLabel.toLowerCase()}`
                            )}
                        />

                        {/* New ID */}
                        <RHFTextInput
                            name="copyNewId"
                            label={t(
                                'config.products.modal.newProductId',
                                `New ${typeLabel} ID`
                            )}
                            required
                            transform={(v) => v.toUpperCase()}
                            placeholder={t(
                                'config.products.modal.newProductIdPlaceholder',
                                `Enter a unique ID for the new ${typeLabel.toLowerCase()}`
                            )}
                        />
                    </FormProvider>

                    {/* Search — filter, not a form field */}
                    <div className="flex flex-col gap-1.5">
                        <Input
                            label={t(
                                'config.products.modal.sourceProduct',
                                `Source ${typeLabel}`
                            )}
                            required
                            leftIcon={<Search />}
                            value={copySearch}
                            onChange={(e) => setCopySearch(e.target.value)}
                            placeholder={t(
                                'config.products.modal.searchSourcePlaceholder',
                                `Search ${typeLabel.toLowerCase()} by name or ID…`
                            )}
                            error={copyError || undefined}
                        />
                    </div>

                    {/* Product list */}
                    <div
                        className={clsx(
                            'max-h-64 overflow-y-auto rounded-xl border divide-y',
                            copyError
                                ? 'border-rose-300 dark:border-rose-700 divide-rose-100 dark:divide-rose-900'
                                : 'border-slate-200 dark:border-slate-700 divide-slate-100 dark:divide-slate-800'
                        )}
                    >
                        {productsLoading ? (
                            <div className="flex items-center justify-center py-12 text-sm text-slate-400">
                                <svg
                                    className="w-5 h-5 animate-spin mr-2 text-primary-500"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <circle
                                        className="opacity-25"
                                        cx="12"
                                        cy="12"
                                        r="10"
                                        stroke="currentColor"
                                        strokeWidth="4"
                                    />
                                    <path
                                        className="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8v8z"
                                    />
                                </svg>
                                {t('common.loading', 'Loading…')}
                            </div>
                        ) : filteredSourceProducts.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-10 text-slate-400 text-sm">
                                <Package className="w-8 h-8 mb-2 opacity-40" />
                                <p>
                                    {t('common.noResults', 'No results found')}
                                </p>
                            </div>
                        ) : (
                            filteredSourceProducts.map((product) => {
                                const isSelected =
                                    selectedSourceId === product?.productid
                                return (
                                    <button
                                        key={product?.productid}
                                        type="button"
                                        onClick={() => {
                                            setSelectedSourceId(
                                                product.productid
                                            )
                                            setCopyError('')
                                        }}
                                        className={clsx(
                                            'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors duration-150',
                                            isSelected
                                                ? 'bg-primary-50 dark:bg-primary-900/20'
                                                : 'bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800'
                                        )}
                                    >
                                        {/* Selection ring */}
                                        <div
                                            className={clsx(
                                                'w-4 h-4 rounded-full border-2 shrink-0 transition-colors',
                                                isSelected
                                                    ? 'border-primary-500 bg-primary-500'
                                                    : 'border-slate-300 dark:border-slate-600'
                                            )}
                                        >
                                            {isSelected ? (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <div className="w-1.5 h-1.5 bg-white rounded-full" />
                                                </div>
                                            ) : null}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div
                                                className={clsx(
                                                    'text-sm font-semibold truncate',
                                                    isSelected
                                                        ? 'text-primary-700 dark:text-primary-300'
                                                        : 'text-slate-800 dark:text-slate-100'
                                                )}
                                            >
                                                {product?.productname}
                                            </div>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                                                    ID: {product?.productid}
                                                </span>
                                                <span className="text-slate-300 dark:text-slate-600">
                                                    ·
                                                </span>
                                                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                                    {product?.lobname}
                                                    {product?.sublobname
                                                        ? ` / ${product?.sublobname}`
                                                        : ''}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Status chip */}
                                        <span
                                            className={clsx(
                                                'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0',
                                                product.status === 'ACTV'
                                                    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                            )}
                                        >
                                            {product.status}
                                        </span>
                                    </button>
                                )
                            })
                        )}
                    </div>

                    {selectedSourceId ? (
                        <p className="text-xs text-primary-600 dark:text-primary-400 font-medium flex items-center gap-1.5">
                            <Copy className="w-3.5 h-3.5" />
                            {t(
                                'config.products.modal.copyingFrom',
                                'Copying from product ID:'
                            )}{' '}
                            <span className="font-bold">
                                {selectedSourceId}
                            </span>
                        </p>
                    ) : null}
                </div>
            </TabPanel>
        </Modal>
    )
}

export default AddNewProductModal
