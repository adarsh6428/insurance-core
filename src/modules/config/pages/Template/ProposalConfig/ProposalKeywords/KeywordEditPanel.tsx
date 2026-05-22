import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import React, { useCallback, useEffect, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { getUser } from '@/store/authStore'
import { apiClient } from '@/utils'
import { toast } from '@/utils/toast'

import type { ProductKeyword } from '../../../../types/inputKeywords/NewKeywordListV1Types'
import type { ITemplateProductInputItem } from '../../../../types/Template/controlEditPanel.types'

// ============ TYPES ============

interface KeywordEditPanelProps {
    isOpen: boolean
    onClose: () => void
    keyword: ProductKeyword | null
    templateId: string
    keywordGroupId: string
    companycode: string
}

interface EditableProperty {
    propertyname: string
    propertyvalue: string
    hasdependency: boolean
    selected: boolean
}

// ============ COMPONENT ============

export const KeywordEditPanel: React.FC<KeywordEditPanelProps> = ({
    isOpen,
    onClose,
    keyword,
    templateId,
    keywordGroupId,
    companycode,
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const user = getUser()

    // ============ API: GetTemplateProductInput ============
    const queryKey = [
        'template-product-input-proposal',
        templateId,
        keyword?.keyword,
        keywordGroupId,
    ]

    const { data: inputProperties, isLoading } = useQuery<
        ITemplateProductInputItem[]
    >({
        queryKey,
        queryFn: async () => {
            const response = await apiClient.post<{
                response: ITemplateProductInputItem[]
            }>(API_ENDPOINTS?.SOURCECONFIG?.GET_TEMPLATE_PRODUCT_INPUT, {
                fktemplateuid: templateId,
                productid: null,
                riderid: null,
                keywordgroupid: keywordGroupId,
                inputkey: keyword?.keyword ?? '',
                module: null,
                moduleformcode: null,
                parentcontrolid: null,
                companycode,
                lob: 'LIFE',
                sublob: null,
                transactioncode: 'ISSU',
                calcstep: 'PROP',
                fieldsToMatch: [
                    'productid',
                    'lob',
                    'sublob',
                    'transactioncode',
                    'calcstep',
                ],
                prodtype: null,
                frombondliquid: null,
                fundstrategycode: null,
            })
            return response?.data?.response ?? []
        },
        enabled: isOpen && !!keyword?.keyword && !!templateId,
    })

    // ============ LOCAL EDITABLE STATE ============
    const [editableProps, setEditableProps] = useState<EditableProperty[]>([])

    useEffect(() => {
        if (!inputProperties) return

        // Map: display name → backend propertyname (for fromProposalListing context)
        const PROPERTY_NAME_MAP: Record<string, string> = {
            'Default Value': 'defaultvalue',
            Editable: 'editable',
            Visible: 'defaultuibehavior',
            Regex: 'regex',
            Mandatory: 'ismandatory',
            Caption: 'keywordcaption',
            Metadata: 'metadata',
            'Hide when value exists': 'hidewhenhasvalue',
            'Show on review page': 'visibleonreviewpage',
            'Disable on review page': 'disabledonreviewpage',
            'Mask field value': 'ismasked',
        }

        const DISPLAY_ORDER = Object.keys(PROPERTY_NAME_MAP)

        const active = inputProperties.filter(
            (p) => !p.isdeleted && p.propertyname?.trim()
        )

        // Build lookup from API data by backend propertyname
        const apiMap = new Map(
            active.map((p) => [p.propertyname.toLowerCase(), p])
        )

        setEditableProps(
            DISPLAY_ORDER.map((displayName) => {
                const backendKey = PROPERTY_NAME_MAP[displayName]
                const existing = apiMap.get(backendKey.toLowerCase())
                return {
                    propertyname: displayName,
                    propertyvalue: existing?.propertyvalue ?? '',
                    hasdependency: existing?.hasdependency ?? false,
                    // Selected if addlcondition is "edited" OR property has a value
                    selected:
                        existing?.addlcondition === 'edited' ||
                        (existing?.propertyvalue != null &&
                            existing.propertyvalue !== ''),
                }
            })
        )
    }, [inputProperties])

    const handleSelectChange = useCallback(
        (index: number, checked: boolean) => {
            setEditableProps((prev) =>
                prev.map((p, i) =>
                    i === index
                        ? {
                              ...p,
                              selected: checked,
                              // Reset dependency when deselecting
                              hasdependency: checked ? p.hasdependency : false,
                          }
                        : p
                )
            )
        },
        []
    )

    const handleValueChange = useCallback((index: number, value: string) => {
        setEditableProps((prev) =>
            prev.map((p, i) =>
                i === index ? { ...p, propertyvalue: value } : p
            )
        )
    }, [])

    const handleDependencyChange = useCallback(
        (index: number, checked: boolean) => {
            setEditableProps((prev) =>
                prev.map((p, i) =>
                    i === index ? { ...p, hasdependency: checked } : p
                )
            )
        },
        []
    )

    // ============ VALIDATION ============
    const validateBeforeSave = useCallback((): boolean => {
        for (const prop of editableProps) {
            if (!prop.selected) continue

            // Regex must be valid
            if (prop.propertyname === 'Regex' && prop.propertyvalue?.trim()) {
                try {
                    new RegExp(prop.propertyvalue)
                } catch {
                    toast.error(`Invalid Regex pattern: ${prop.propertyvalue}`)
                    return false
                }
            }

            // Metadata must be valid JSON
            if (
                prop.propertyname === 'Metadata' &&
                prop.propertyvalue?.trim()
            ) {
                try {
                    JSON.parse(prop.propertyvalue)
                } catch {
                    toast.error(
                        `Invalid JSON format in metadata: ${prop.propertyvalue}`
                    )
                    return false
                }
            }

            // If selected but no dependency, value is mandatory
            if (!prop.hasdependency && !prop.propertyvalue?.trim()) {
                toast.error(`${prop.propertyname} is mandatory`)
                return false
            }
        }
        return true
    }, [editableProps])

    // ============ SAVE MUTATION ============
    const DISPLAY_TO_BACKEND: Record<string, string> = {
        'Default Value': 'defaultvalue',
        Editable: 'editable',
        Visible: 'defaultuibehavior',
        Regex: 'regex',
        Mandatory: 'ismandatory',
        Caption: 'keywordcaption',
        Metadata: 'metadata',
        'Hide when value exists': 'hidewhenhasvalue',
        'Show on review page': 'visibleonreviewpage',
        'Disable on review page': 'disabledonreviewpage',
        'Mask field value': 'ismasked',
    }

    const saveMutation = useMutation({
        mutationFn: async () => {
            const listinputproperties = editableProps
                .filter((p) => p.selected)
                .map((p) => ({
                    propertyname:
                        DISPLAY_TO_BACKEND[p.propertyname] ?? p.propertyname,
                    propertyvalue: p.propertyvalue,
                    hasdependency: p.hasdependency,
                }))

            await apiClient.post(
                API_ENDPOINTS?.SOURCECONFIG?.SAVE_TEMPLATE_PRODUCT_INPUT,
                {
                    fktemplateuid: templateId,
                    productid: null,
                    riderid: null,
                    keywordgroupid: keywordGroupId,
                    inputkey: keyword?.keyword ?? '',
                    listinputproperties,
                    metadata: null,
                    hasaddlcondition: null,
                    addlcondition: null,
                    fromversionid: null,
                    toversionid: null,
                    fromeffectivedate: null,
                    toeffectivedate: null,
                    addedby: user?.email ?? 'System',
                    module: null,
                    moduleformcode: null,
                    parentcontrolid: null,
                    fundstrategycode: null,
                    frombondliquid: null,
                    companycode,
                }
            )
        },
        onSuccess: () => {
            toast.success(
                t('config.template.proposal.saveSuccess', 'Saved successfully')
            )
            queryClient.invalidateQueries({ queryKey })
            onClose()
        },
        onError: () => {
            toast.error(
                t('config.template.proposal.saveError', 'Failed to save')
            )
        },
    })

    const handleSave = useCallback(() => {
        if (!validateBeforeSave()) return
        saveMutation.mutate()
    }, [saveMutation, validateBeforeSave])

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={`${t('config.template.proposal.keywordName', 'Keyword Name')} ${keyword?.keyword ?? ''}`}
            size="xl"
            position="right"
            footer={
                <div className="flex justify-end px-4 py-3">
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleSave}
                        loading={saveMutation.isPending}
                        icon={<Save className="w-3.5 h-3.5" />}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            {isLoading ? (
                <div className="py-16 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
                </div>
            ) : (
                <div className="overflow-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                                <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider w-16">
                                    {t(
                                        'config.template.proposal.select',
                                        'Select'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                                    {t(
                                        'config.template.proposal.propertyName',
                                        'Property Name'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                                    {t(
                                        'config.template.proposal.propertyValue',
                                        'Property Value'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider w-24">
                                    {t(
                                        'config.template.proposal.dependency',
                                        'Dependency'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider w-32">
                                    {t(
                                        'config.template.proposal.action',
                                        'Action'
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {editableProps.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-12 text-center text-sm text-slate-400 dark:text-slate-500"
                                    >
                                        {t(
                                            'config.template.proposal.noProperties',
                                            'No properties found.'
                                        )}
                                    </td>
                                </tr>
                            ) : (
                                editableProps.map((prop, index) => {
                                    const isSelected = prop.selected
                                    const isDependencyEnabled = isSelected
                                    const isAddVariationEnabled =
                                        isSelected && prop.hasdependency

                                    return (
                                        <tr
                                            key={prop.propertyname}
                                            className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                                        >
                                            <td className="px-4 py-3">
                                                <Checkbox
                                                    checked={isSelected}
                                                    onChange={(e) =>
                                                        handleSelectChange(
                                                            index,
                                                            e.target.checked
                                                        )
                                                    }
                                                    size="sm"
                                                />
                                            </td>
                                            <td className="px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                                                {prop.propertyname}
                                            </td>
                                            <td className="px-4 py-3">
                                                <PropertyValueCell
                                                    propertyname={
                                                        prop.propertyname
                                                    }
                                                    value={prop.propertyvalue}
                                                    disabled={!isSelected}
                                                    onChange={(val) =>
                                                        handleValueChange(
                                                            index,
                                                            val
                                                        )
                                                    }
                                                />
                                            </td>
                                            <td className="px-4 py-3">
                                                <Checkbox
                                                    checked={prop.hasdependency}
                                                    onChange={(e) =>
                                                        handleDependencyChange(
                                                            index,
                                                            e.target.checked
                                                        )
                                                    }
                                                    disabled={
                                                        !isDependencyEnabled
                                                    }
                                                    size="sm"
                                                />
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    disabled={
                                                        !isAddVariationEnabled
                                                    }
                                                >
                                                    {t(
                                                        'config.template.proposal.addVariation',
                                                        'Add Variation'
                                                    )}{' '}
                                                    &gt;
                                                </Button>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </SlidePanel>
    )
}

// ============ SUB-COMPONENTS ============

const DROPDOWN_PROPERTIES = new Set([
    'editable',
    'visible',
    'hide when value exists',
    'show on review page',
    'disable on review page',
    'mask field value',
    'mandatory',
])

const BOOLEAN_OPTIONS = [
    { value: 'True', label: 'True' },
    { value: 'False', label: 'False' },
]

const EDITABLE_OPTIONS = [
    { value: 'Enabled', label: 'Enabled' },
    { value: 'Disabled', label: 'Disabled' },
]

const VISIBLE_OPTIONS = [
    { value: 'Show', label: 'Show' },
    { value: 'Hide', label: 'Hide' },
]

function isBooleanValue(val: string): boolean {
    const lower = val.toLowerCase().trim()
    return ['true', 'false', 'enabled', 'disabled', 'show', 'hide'].includes(
        lower
    )
}

function PropertyValueCell({
    propertyname,
    value,
    disabled,
    onChange,
}: {
    propertyname: string
    value: string
    disabled: boolean
    onChange: (val: string) => void
}) {
    const nameMatch = DROPDOWN_PROPERTIES.has(propertyname.toLowerCase())
    const valueMatch = value !== '' && isBooleanValue(value)
    const isDropdown = nameMatch || valueMatch
    const nameLower = propertyname.toLowerCase()
    const options =
        nameLower === 'editable'
            ? EDITABLE_OPTIONS
            : nameLower === 'visible'
              ? VISIBLE_OPTIONS
              : BOOLEAN_OPTIONS

    if (isDropdown) {
        return (
            <Select
                value={value}
                onChange={(val) => onChange(val as string)}
                options={options}
                disabled={disabled}
                size="sm"
            />
        )
    }

    return (
        <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            size="sm"
        />
    )
}
