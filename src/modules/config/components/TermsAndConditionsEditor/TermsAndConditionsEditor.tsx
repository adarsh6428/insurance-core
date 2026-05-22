/**
 * Terms & Conditions Editor Modal
 * Modal for creating and editing term condition master records
 */

import { useState, useEffect } from 'react'
import { Save, FileText } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Tabs } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import { useSaveTermConditionMaster } from '../../hooks/useTermsAndConditionsConfig'
import { useRoleMaster } from '../../hooks/useKeywords'
import type {
    ITermConditionMasterItem,
    TermType,
    ITermsAndConditionsEditorProps,
} from '../../types/termsAndConditions.types'
import {
    termsAndConditionsSchema,
    type TermsAndConditionsFormData,
} from '../../schemas/termsAndConditions.schema'
import { BasicTabSection } from './BasicTabSection'
import { DescriptionsTabSection } from './DescriptionsTabSection'
import { RolesTabSection } from './RolesTabSection'
import { DEFAULT_VALUES } from './constants'

// ============================================================================
// Main Editor Component
// ============================================================================

export function TermsAndConditionsEditor({
    isOpen,
    onClose,
    onSave,
    editItem,
    defaultLob,
    defaultSublob,
    defaultProductId,
    defaultTermType,
}: ITermsAndConditionsEditorProps) {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedbackContext()
    const isEditMode = !!editItem
    const [activeTab, setActiveTab] = useState<
        'basic' | 'descriptions' | 'roles'
    >('basic')

    const form = useForm<TermsAndConditionsFormData>({
        resolver: zodResolver(termsAndConditionsSchema),
        defaultValues: DEFAULT_VALUES,
        mode: 'onBlur',
    })

    const saveMutation = useSaveTermConditionMaster()
    const { data: roleOptions = [] } = useRoleMaster('PLAT')

    useEffect(() => {
        if (!isOpen) return

        if (editItem) {
            form.reset({
                termcode: editItem.termcode || '',
                termtype: (editItem.termtype as TermType) || 'CLAUSE',
                lob: editItem.lob || '',
                sublob: editItem.sublob || '',
                productid: editItem.productid?.toString() || '',
                riderid: editItem.riderid?.toString() || '',
                coveragecode: editItem.coveragecode || '',
                category1: editItem.category1 || '',
                category2: editItem.category2 || '',
                category3: editItem.category3 || '',
                category4: editItem.category4 || '',
                category5: editItem.category5 || '',
                description1: editItem.description1 || '',
                description2: editItem.description2 || '',
                description3: editItem.description3 || '',
                description4: editItem.description4 || '',
                description5: editItem.description5 || '',
                mandatoryflag: editItem.mandatoryflag || '',
                dependenttermcode: editItem.dependenttermcode || '',
                dependenttype: editItem.dependenttype || '',
                rulecondition: editItem.rulecondition || '',
                displayorder: editItem.displayorder?.toString() || '0',
                isvisible: editItem.isvisible ?? true,
                iseditable: editItem.iseditable ?? true,
                isdefaultselected: editItem.isdefaultselected ?? false,
                visibletoroles: editItem.visibletoroles || '',
                editablebyroles: editItem.editablebyroles || '',
                defaultselectedbyroles: editItem.defaultselectedbyroles || '',
                fromeffectivedate: editItem.fromeffectivedate || '',
                toeffectivedate: editItem.toeffectivedate || '',
            })
        } else {
            form.reset({
                ...DEFAULT_VALUES,
                termtype: defaultTermType || DEFAULT_VALUES.termtype,
                lob: defaultLob || '',
                sublob: defaultSublob || '',
                productid: defaultProductId?.toString() || '',
            })
        }

        setActiveTab('basic')
    }, [
        isOpen,
        editItem,
        defaultLob,
        defaultSublob,
        defaultProductId,
        defaultTermType,
        form,
    ])

    const onValid = async (data: TermsAndConditionsFormData) => {
        const item: ITermConditionMasterItem = {
            ...(isEditMode && { termsconditionid: editItem.termsconditionid }),
            termcode: data.termcode,
            termtype: data.termtype,
            lob: data.lob || null,
            sublob: data.sublob || null,
            productid: data.productid ? parseInt(data.productid, 10) : null,
            riderid: data.riderid ? parseInt(data.riderid, 10) : null,
            coveragecode: data.coveragecode || null,
            category1: data.category1 || null,
            category2: data.category2 || null,
            category3: data.category3 || null,
            category4: data.category4 || null,
            category5: data.category5 || null,
            description1: data.description1,
            description2: data.description2 || null,
            description3: data.description3 || null,
            description4: data.description4 || null,
            description5: data.description5 || null,
            mandatoryflag: data.mandatoryflag || null,
            dependenttermcode: data.dependenttermcode || null,
            dependenttype: data.dependenttype || null,
            rulecondition: data.rulecondition || null,
            displayorder: data.displayorder
                ? parseInt(data.displayorder, 10)
                : 0,
            isvisible: data.isvisible,
            iseditable: data.iseditable,
            isdefaultselected: data.isdefaultselected,
            visibletoroles: data.visibletoroles || null,
            editablebyroles: data.editablebyroles || null,
            defaultselectedbyroles: data.defaultselectedbyroles || null,
            fromeffectivedate: data.fromeffectivedate || null,
            toeffectivedate: data.toeffectivedate || null,
        }

        try {
            await saveMutation.mutateAsync({ termconditionlist: [item] })
            showSuccess(
                isEditMode
                    ? t(
                          'config.termsConditions.updateSuccess',
                          'Term & condition updated successfully'
                      )
                    : t(
                          'config.termsConditions.createSuccess',
                          'Term & condition created successfully'
                      )
            )
            onSave()
            onClose()
        } catch {
            showError(
                t(
                    'config.termsConditions.saveError',
                    'Failed to save term & condition'
                )
            )
        }
    }

    const onInvalid = () => {
        setActiveTab('basic')
    }

    const tabs = [
        {
            id: 'basic' as const,
            label: t('config.termsConditions.tabBasic', 'Basic Details'),
        },
        {
            id: 'descriptions' as const,
            label: t(
                'config.termsConditions.tabDescriptions',
                'Descriptions & Categories'
            ),
        },
        {
            id: 'roles' as const,
            label: t('config.termsConditions.tabRoles', 'Role Access'),
        },
    ]

    const footer = (
        <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
                {t('common.cancel', 'Cancel')}
            </Button>
            {activeTab !== 'roles' ? (
                <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={(e: React.MouseEvent) => {
                        e.preventDefault()
                        setActiveTab(
                            activeTab === 'basic' ? 'descriptions' : 'roles'
                        )
                    }}
                >
                    {t('common.next', 'Next')}
                </Button>
            ) : (
                <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    icon={<Save className="w-4 h-4" />}
                    disabled={saveMutation.isPending}
                    loading={saveMutation.isPending}
                    onClick={form.handleSubmit(onValid, onInvalid)}
                >
                    {isEditMode
                        ? t('common.update', 'Update')
                        : t('common.create', 'Create')}
                </Button>
            )}
        </div>
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'config.termsConditions.editTitle',
                          'Edit Term & Condition'
                      )
                    : t(
                          'config.termsConditions.addTitle',
                          'Add Term & Condition'
                      )
            }
            icon={<FileText className="w-4 h-4" />}
            headerVariant="gradient"
            size="lg"
            footer={footer}
            stickyFooter
        >
            {/* Tabs */}
            <div className="-mx-5 px-5 -mt-3">
                <Tabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={(id) => setActiveTab(id as typeof activeTab)}
                    variant="underline"
                    size="sm"
                />
            </div>

            {/* Content */}
            <FormProvider {...form}>
                <div className="pt-4">
                    {activeTab === 'basic' && (
                        <BasicTabSection isEditMode={isEditMode} />
                    )}
                    {activeTab === 'descriptions' && <DescriptionsTabSection />}
                    {activeTab === 'roles' && (
                        <RolesTabSection roleOptions={roleOptions} />
                    )}
                </div>
            </FormProvider>
        </Modal>
    )
}
