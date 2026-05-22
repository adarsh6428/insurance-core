/**
 * DocConfigEditor
 * Right drawer (SlidePanel) form for creating/editing a document configuration.
 * Includes: Document Level, Type (with add-new), conditional LOB/SubLOB/Transaction/Product,
 * Variation type, Variant Dependencies repeater, Rate Table, and Save & Next.
 */

import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FileText, Loader2, Plus, Check } from 'lucide-react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { RHFSearchableSelect, RHFRadio } from '@/components/ui/form-inputs/rhf'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IDocConfigEditorProps,
    IDocumentLevelTypeSectionProps,
    IConditionalFieldsSectionProps,
} from '../types'
import {
    docConfigEditorSchema,
    DEFAULT_EDITOR_VALUES,
    type DocConfigEditorFormData,
} from '../schemas/docConfigEditor.schema'
import { useDocConfigEditor } from '../hooks/useDocConfigEditor'
import { VariantDependencySection } from './VariantDependencySection'
import { RateTableSection } from './RateTableSection'

// ============================================================================
// Component
// ============================================================================

export function DocConfigEditor({
    isOpen,
    onClose,
    editItem,
    isSaving,
}: IDocConfigEditorProps) {
    const { t } = useTranslation()
    const isEditMode = !!editItem

    // ─── Form
    const form = useForm<DocConfigEditorFormData>({
        resolver: zodResolver(docConfigEditorSchema),
        defaultValues: DEFAULT_EDITOR_VALUES,
    })

    // ─── useWatch for conditional fields (targeted re-renders only)
    const documentLevel = useWatch({
        control: form.control,
        name: 'documentLevel',
    })
    const variationtype = useWatch({
        control: form.control,
        name: 'variationtype',
    })
    // ─── Watch LOB/Product/Transaction for RTKD keyword re-fetch
    const [watchedLob, watchedSublob, watchedTransaction, watchedProduct] =
        useWatch({
            control: form.control,
            name: ['lob', 'sublob', 'transactioncode', 'productid'],
        })

    // ─── Hook
    const {
        isMastersLoading,
        levelOptions,
        typeOptions,
        lobOptions,
        sublobOptions,
        transactionOptions,
        productOptions,
        keywordOptions,
        comparerOptions,
        handleAddDocType,
        isAddingType,
        handleSaveDependencies,
        isSavingDependency,
        isDependencySaved,
        existingDependencies,
        rateTableRows,
        rateTableColumns,
        handleAddRateTableRow,
        handleRemoveRateTableRow,
        handleUpdateRateTableCell,
        handleSaveAndNext,

        // Dynamic options
        variationOptions,
        ioOptions,

        resetState,
    } = useDocConfigEditor(editItem, isOpen, {
        lob: watchedLob || '',
        sublob: watchedSublob || '',
        transactioncode: watchedTransaction || '',
        productid: watchedProduct || '',
        variationtype: variationtype || '',
    })

    // ─── Add New Type inline state
    const [showAddType, setShowAddType] = useState(false)
    const [newTypeName, setNewTypeName] = useState('')

    // ─── Map fetched dependencies to form shape
    const mappedExistingDeps = useMemo(() => {
        if (!existingDependencies || existingDependencies.length === 0)
            return null
        return existingDependencies.map((dep) => ({
            id: String(dep.id),
            inputoroutput:
                (dep.inputoroutput as 'INPUT' | 'CUSTOM' | 'OUTPUT') || 'INPUT',
            dependencykeyword: dep.dependencykeyword || '',
            comparer: dep.comparer || '',
        }))
    }, [existingDependencies])

    // ─── Track whether we already reset for this open session
    const hasResetRef = useRef(false)

    // ─── Reset form + hook state once when drawer opens
    useEffect(() => {
        if (isOpen && !hasResetRef.current) {
            hasResetRef.current = true
            if (editItem) {
                form.reset({
                    documentLevel: '', // will be set by levelOptions effect below
                    configdoctype: editItem.configdoctype || '',
                    lob: editItem.lob || '',
                    sublob: editItem.sublob || '',
                    transactioncode: editItem.transactioncode || '',
                    productid: editItem.productid
                        ? String(editItem.productid)
                        : '',
                    variationtype:
                        (editItem.variationtype as 'SINGLE' | 'MULTIPLE') ||
                        'SINGLE',
                    dependencies: DEFAULT_EDITOR_VALUES.dependencies,
                })
            } else {
                form.reset(DEFAULT_EDITOR_VALUES)
            }
            resetState()
            setShowAddType(false)
            setNewTypeName('')
        }
        if (!isOpen) {
            hasResetRef.current = false
        }
    }, [isOpen, editItem, form, resetState])

    // ─── Set document level once levelOptions are available
    useEffect(() => {
        if (!isOpen || !editItem || levelOptions.length === 0) return

        let detectedLevel = ''
        if (editItem.productid) detectedLevel = 'productid'
        else if (editItem.transactioncode) detectedLevel = 'transaction'
        else if (editItem.sublob) detectedLevel = 'sublob'
        else if (editItem.lob) detectedLevel = 'lob'

        if (detectedLevel) {
            const match = levelOptions.find(
                (o) => o.value.toUpperCase() === detectedLevel.toUpperCase()
            )
            if (match) {
                form.setValue('documentLevel', match.value)
            }
        }
    }, [isOpen, editItem, levelOptions, form])

    // ─── Populate dependencies into form when fetched
    useEffect(() => {
        if (
            isOpen &&
            editItem &&
            mappedExistingDeps &&
            mappedExistingDeps.length > 0
        ) {
            form.setValue('dependencies', mappedExistingDeps)
        }
    }, [isOpen, editItem, mappedExistingDeps, form])

    // ─── Conditional field visibility
    const level = documentLevel?.toUpperCase()
    const showLob = level === 'LOB' || level === 'TRANSACTION'
    const showSublob = level === 'SUBLOB' || level === 'TRANSACTION'
    const showTransaction = level === 'TRANSACTION' || level === 'PRODUCTID'
    const showProduct = level === 'PRODUCTID'
    const showConditionalFields =
        showLob || showSublob || showTransaction || showProduct
    const showMultipleSection = variationtype === 'MULTIPLE'

    // ─── Clear conditional fields when level changes
    useEffect(() => {
        if (!showLob) form.setValue('lob', '')
        if (!showSublob) form.setValue('sublob', '')
        if (!showTransaction) form.setValue('transactioncode', '')
        if (!showProduct) form.setValue('productid', '')
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [level])

    // ─── Add new type handler
    const handleAddNewType = useCallback(async () => {
        if (!newTypeName.trim()) return
        await handleAddDocType(newTypeName.trim())
        form.setValue('configdoctype', newTypeName.trim().toUpperCase())
        setNewTypeName('')
        setShowAddType(false)
    }, [newTypeName, handleAddDocType, form])

    // ─── Save dependencies (reads from form)
    const onSaveDependencies = useCallback(() => {
        const configdocmappingcode = editItem?.configdocmappingcode || ''
        if (!configdocmappingcode) return
        const dependencies = form.getValues('dependencies')
        handleSaveDependencies(configdocmappingcode, dependencies)
    }, [editItem, handleSaveDependencies, form])

    // ─── Save & Next
    const onValid = async (data: DocConfigEditorFormData) => {
        await handleSaveAndNext(data)
    }

    const onInvalid = (errors: Record<string, unknown>) => {
        console.error('DocConfigEditor validation errors:', errors)
    }

    const isBusy = isSaving || isSavingDependency || isAddingType

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? `${t('config.docConfig.editDoc', 'Edit Document')} — ${editItem?.configdocname || ''}`
                    : t('config.docConfig.addDoc', 'Add Document')
            }
            headerIcon={<FileText className="w-5 h-5" />}
            size="xl"
            position="right"
            showCloseButton={!isBusy}
            footer={
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isBusy}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={form.handleSubmit(onValid, onInvalid)}
                        loading={isSaving}
                        icon={
                            isSaving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : undefined
                        }
                    >
                        {t('config.docConfig.saveAndNext', 'Save & Next')}
                    </Button>
                </div>
            }
        >
            {isMastersLoading ? (
                <SectionLoader />
            ) : (
                <FormProvider {...form}>
                    <div className="space-y-6 p-5">
                        {/* ─── Document Level & Type ─── */}
                        <DocumentLevelTypeSection
                            levelOptions={levelOptions}
                            typeOptions={typeOptions}
                            showAddType={showAddType}
                            setShowAddType={setShowAddType}
                            newTypeName={newTypeName}
                            setNewTypeName={setNewTypeName}
                            onAddNewType={handleAddNewType}
                            isAddingType={isAddingType}
                        />

                        {/* ─── Conditional Dropdowns ─── */}
                        {showConditionalFields ? (
                            <ConditionalFieldsSection
                                showLob={showLob}
                                showSublob={showSublob}
                                showTransaction={showTransaction}
                                showProduct={showProduct}
                                lobOptions={lobOptions}
                                sublobOptions={sublobOptions}
                                transactionOptions={transactionOptions}
                                productOptions={productOptions}
                            />
                        ) : null}

                        {/* ─── Variation Type ─── */}
                        <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                            <RHFRadio
                                name="variationtype"
                                label={t(
                                    'config.docConfig.variationType',
                                    'Variation Type'
                                )}
                                options={variationOptions}
                                orientation="horizontal"
                                required
                            />
                        </div>

                        {/* ─── Multiple: Variant Dependencies ─── */}
                        {showMultipleSection ? (
                            <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                                <VariantDependencySection
                                    keywordOptions={keywordOptions}
                                    comparerOptions={comparerOptions}
                                    onSave={onSaveDependencies}
                                    isSaving={isSavingDependency}
                                    isSaved={isDependencySaved}
                                    configdocmappingcode={
                                        editItem?.configdocmappingcode || ''
                                    }
                                    ioOptions={ioOptions}
                                />
                            </div>
                        ) : null}

                        {/* ─── Rate Table (after dependencies saved) ─── */}
                        {showMultipleSection && isDependencySaved ? (
                            <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                                <RateTableSection
                                    columns={rateTableColumns}
                                    rows={rateTableRows}
                                    onAddRow={handleAddRateTableRow}
                                    onRemoveRow={handleRemoveRateTableRow}
                                    onUpdateCell={handleUpdateRateTableCell}
                                />
                            </div>
                        ) : null}
                    </div>
                </FormProvider>
            )}
        </SlidePanel>
    )
}

// ============================================================================
// Document Level & Type Section
// ============================================================================

function DocumentLevelTypeSection({
    levelOptions,
    typeOptions,
    showAddType,
    setShowAddType,
    newTypeName,
    setNewTypeName,
    onAddNewType,
    isAddingType,
}: IDocumentLevelTypeSectionProps) {
    const { t } = useTranslation()

    return (
        <div className="space-y-4">
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">
                {t('config.docConfig.basicInfo', 'Basic Information')}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RHFSearchableSelect
                    name="documentLevel"
                    label={t(
                        'config.docConfig.documentLevel',
                        'Document Level'
                    )}
                    options={levelOptions}
                    placeholder={t(
                        'config.docConfig.selectLevel',
                        'Select document level'
                    )}
                    required
                />
                <div>
                    <div className="flex items-end gap-2">
                        <div className="flex-1">
                            <RHFSearchableSelect
                                name="configdoctype"
                                label={t(
                                    'config.docConfig.documentType',
                                    'Document Type'
                                )}
                                options={typeOptions}
                                placeholder={t(
                                    'config.docConfig.selectType',
                                    'Select document type'
                                )}
                                required
                            />
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowAddType(!showAddType)}
                            className="mb-0.5 shrink-0"
                            title={t(
                                'config.docConfig.addNewType',
                                'Add new type'
                            )}
                        >
                            <Plus className="w-3.5 h-3.5" />
                        </Button>
                    </div>

                    {/* Inline add-new-type */}
                    {showAddType ? (
                        <div className="flex items-center gap-2 mt-2">
                            <Input
                                value={newTypeName}
                                onChange={(e) => setNewTypeName(e.target.value)}
                                placeholder={t(
                                    'config.docConfig.newTypeName',
                                    'New type name'
                                )}
                                size="sm"
                                disabled={isAddingType}
                            />
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={onAddNewType}
                                disabled={!newTypeName.trim() || isAddingType}
                                loading={isAddingType}
                            >
                                {isAddingType ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <Check className="w-3.5 h-3.5" />
                                )}
                            </Button>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Conditional Fields Section (LOB, SubLOB, Transaction, Product)
// ============================================================================

function ConditionalFieldsSection({
    showLob,
    showSublob,
    showTransaction,
    showProduct,
    lobOptions,
    sublobOptions,
    transactionOptions,
    productOptions,
}: IConditionalFieldsSectionProps) {
    const { t } = useTranslation()

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {showLob ? (
                <RHFSearchableSelect
                    name="lob"
                    label={t('config.docConfig.lob', 'LOB')}
                    options={lobOptions}
                    placeholder={t('config.docConfig.selectLob', 'Select LOB')}
                    required
                />
            ) : null}
            {showSublob ? (
                <RHFSearchableSelect
                    name="sublob"
                    label={t('config.docConfig.sublob', 'Sub LOB')}
                    options={sublobOptions}
                    placeholder={t(
                        'config.docConfig.selectSublob',
                        'Select Sub LOB'
                    )}
                    required
                />
            ) : null}
            {showTransaction ? (
                <RHFSearchableSelect
                    name="transactioncode"
                    label={t('config.docConfig.transaction', 'Transaction')}
                    options={transactionOptions}
                    placeholder={t(
                        'config.docConfig.selectTransaction',
                        'Select transaction'
                    )}
                    required
                />
            ) : null}
            {showProduct ? (
                <RHFSearchableSelect
                    name="productid"
                    label={t('config.docConfig.product', 'Product')}
                    options={productOptions}
                    placeholder={t(
                        'config.docConfig.selectProduct',
                        'Select product'
                    )}
                    required
                />
            ) : null}
        </div>
    )
}
