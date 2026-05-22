import { useEffect, useMemo, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Settings, Calendar, FileText } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { GradientSection } from '@/components/ui/GradientSection'
import {
    RHFTextInput,
    RHFTextarea,
    RHFDropdown,
    RHFDateInput,
} from '@/components/ui/form-inputs/rhf'
import { useProductList } from '../../hooks/useProducts'
import { useLobSubLobMaster } from '../../hooks/useSuggestion'
import type { TermsAndConditionsFormData } from '../../schemas/termsAndConditions.schema'
import { TERM_TYPES } from './constants'

export function BasicTabSection({ isEditMode }: { isEditMode: boolean }) {
    const { t } = useTranslation()
    const { setValue } = useFormContext<TermsAndConditionsFormData>()

    // useWatch in a child component — only re-renders this section, not the whole form
    const lob = useWatch<TermsAndConditionsFormData, 'lob'>({ name: 'lob' })
    const sublob = useWatch<TermsAndConditionsFormData, 'sublob'>({
        name: 'sublob',
    })

    const prevLobRef = useRef(lob)
    const prevSublobRef = useRef(sublob)

    useEffect(() => {
        if (prevLobRef.current !== lob) {
            setValue('sublob', '')
            setValue('productid', '')
            prevLobRef.current = lob
        }
    }, [lob, setValue])

    useEffect(() => {
        if (prevSublobRef.current !== sublob) {
            setValue('productid', '')
            prevSublobRef.current = sublob
        }
    }, [sublob, setValue])

    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const { data: productsData } = useProductList({
        page: 1,
        pageSize: 100,
        status: 'ACTV',
    })

    const noneOption = useMemo(
        () => ({ value: '', label: t('common.none', 'None') }),
        [t]
    )

    const productOptions = useMemo(() => {
        const products = productsData?.data || []
        const filtered = products
            .filter((p) => {
                if (lob && p.lobcode !== lob) return false
                if (sublob && p.sublobcode !== sublob) return false
                return true
            })
            .map((p) => ({
                value: String(p.productid),
                label: `${p.productname} (${p.productid})`,
            }))
        return [noneOption, ...filtered]
    }, [productsData, lob, sublob, noneOption])

    const lobOptions = useMemo(() => {
        const unique = new Map<string, string>()
        lobSubLobData.forEach((item) => {
            if (item.lobvalue && !unique.has(item.lobvalue)) {
                unique.set(item.lobvalue, item.lobdisplay || item.lobvalue)
            }
        })
        return [
            noneOption,
            ...Array.from(unique, ([value, label]) => ({ value, label })),
        ]
    }, [lobSubLobData, noneOption])

    const subLobOptions = useMemo(() => {
        if (!lob) return []
        const unique = new Map<string, string>()
        lobSubLobData.forEach((item) => {
            if (
                item.lobvalue === lob &&
                item.sublobvalue &&
                !unique.has(item.sublobvalue)
            ) {
                unique.set(
                    item.sublobvalue,
                    item.sublobdisplay || item.sublobvalue
                )
            }
        })
        return [
            noneOption,
            ...Array.from(unique, ([value, label]) => ({ value, label })),
        ]
    }, [lobSubLobData, lob, noneOption])

    const mandatoryOptions = [
        {
            value: '',
            label: t('config.termsConditions.selectOption', 'Select...'),
        },
        { value: 'Y', label: t('common.yes', 'Yes') },
        { value: 'N', label: t('common.no', 'No') },
    ]

    return (
        <div className="space-y-4">
            {/* Term Configuration Section */}
            <GradientSection
                icon={Settings}
                color="primary"
                title={t(
                    'config.termsConditions.termConfig',
                    'Term Configuration'
                )}
            >
                <div className="grid grid-cols-2 gap-4">
                    <RHFTextInput<TermsAndConditionsFormData>
                        name="termcode"
                        label={t(
                            'config.termsConditions.termCode',
                            'Term Code'
                        )}
                        required
                        placeholder="e.g. TC001"
                        disabled={isEditMode}
                        size="sm"
                    />
                    <RHFDropdown<TermsAndConditionsFormData>
                        name="termtype"
                        label={t(
                            'config.termsConditions.termType',
                            'Term Type'
                        )}
                        required
                        options={TERM_TYPES.map((tt) => ({
                            value: tt.value,
                            label: t(tt.labelKey, tt.fallback),
                        }))}
                        size="sm"
                    />
                    <RHFDropdown<TermsAndConditionsFormData>
                        name="lob"
                        label={t('config.termsConditions.lob', 'LOB')}
                        options={lobOptions}
                        placeholder={t('common.select', '-- Select --')}
                        size="sm"
                    />
                    <RHFDropdown<TermsAndConditionsFormData>
                        name="sublob"
                        label={t('config.termsConditions.sublob', 'Sub LOB')}
                        options={subLobOptions}
                        placeholder={t('common.none', 'None')}
                        disabled={!lob}
                        size="sm"
                    />
                    <RHFDropdown<TermsAndConditionsFormData>
                        name="productid"
                        label={t(
                            'config.termsConditions.productId',
                            'Product ID'
                        )}
                        options={productOptions}
                        placeholder={t('common.select', 'Select...')}
                        size="sm"
                    />
                    <RHFTextInput<TermsAndConditionsFormData>
                        name="riderid"
                        label={t('config.termsConditions.riderId', 'Rider ID')}
                        fieldType="number"
                        placeholder={t(
                            'config.termsConditions.riderId',
                            'Rider ID'
                        )}
                        size="sm"
                    />
                    <RHFTextInput<TermsAndConditionsFormData>
                        name="coveragecode"
                        label={t(
                            'config.termsConditions.coverageCode',
                            'Coverage Code'
                        )}
                        placeholder="e.g. OD, TP"
                        size="sm"
                    />
                    <RHFDropdown<TermsAndConditionsFormData>
                        name="mandatoryflag"
                        label={t(
                            'config.termsConditions.mandatory',
                            'Mandatory'
                        )}
                        options={mandatoryOptions}
                        size="sm"
                    />
                    <RHFTextInput<TermsAndConditionsFormData>
                        name="displayorder"
                        label={t(
                            'config.termsConditions.displayOrder',
                            'Display Order'
                        )}
                        fieldType="number"
                        size="sm"
                    />
                    <RHFTextInput<TermsAndConditionsFormData>
                        name="dependenttermcode"
                        label={t(
                            'config.termsConditions.dependentTermCode',
                            'Dependent Term Code'
                        )}
                        placeholder={t(
                            'config.termsConditions.dependentTermCode',
                            'Dependent term code'
                        )}
                        size="sm"
                    />
                    <RHFTextInput<TermsAndConditionsFormData>
                        name="dependenttype"
                        label={t(
                            'config.termsConditions.dependentType',
                            'Dependent Type'
                        )}
                        placeholder={t(
                            'config.termsConditions.dependentType',
                            'Dependent type'
                        )}
                        size="sm"
                    />
                </div>
            </GradientSection>

            {/* Dates Section */}
            <GradientSection
                icon={Calendar}
                color="emerald"
                title={t(
                    'config.termsConditions.effectiveDates',
                    'Effective Dates'
                )}
            >
                <div className="grid grid-cols-2 gap-4">
                    <RHFDateInput<TermsAndConditionsFormData>
                        name="fromeffectivedate"
                        label={t(
                            'config.termsConditions.fromDate',
                            'From Effective Date'
                        )}
                        storeAsString
                        size="sm"
                    />
                    <RHFDateInput<TermsAndConditionsFormData>
                        name="toeffectivedate"
                        label={t(
                            'config.termsConditions.toDate',
                            'To Effective Date'
                        )}
                        storeAsString
                        size="sm"
                    />
                </div>
            </GradientSection>

            {/* Description & Rule Section */}
            <GradientSection
                icon={FileText}
                color="violet"
                title={t(
                    'config.termsConditions.descriptionRule',
                    'Description & Rule'
                )}
                contentClassName="space-y-4"
            >
                <RHFTextarea<TermsAndConditionsFormData>
                    name="description1"
                    label={t(
                        'config.termsConditions.description',
                        'Description'
                    )}
                    required
                    rows={3}
                    placeholder={t(
                        'config.termsConditions.descriptionPlaceholder',
                        'Main description of the term/condition'
                    )}
                />
                <RHFTextarea<TermsAndConditionsFormData>
                    name="rulecondition"
                    label={t(
                        'config.termsConditions.ruleCondition',
                        'Rule Condition'
                    )}
                    rows={2}
                    placeholder={t(
                        'config.termsConditions.ruleConditionPlaceholder',
                        'Rule condition expression'
                    )}
                />
            </GradientSection>
        </div>
    )
}
