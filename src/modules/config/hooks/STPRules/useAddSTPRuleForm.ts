import { useMemo, useCallback, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { useAuthStore } from '@/store'
import { getSelectedConfig } from '@/utils/apiClient'

import {
    addSTPRuleSchema,
    type AddSTPRuleFormData,
} from '../../schemas/stpRule.schema'
import type { IValidationRuleRaw } from '../../types/Validations/ValidationRule.types'
import type { ISaveNewCustomRuleItem } from '../../types/Validations/ValidationRuleMaster.types'
import type { FieldValueCodeOption } from '../../services/keywordService'
import {
    useFieldValueCodeOptions,
    buildFieldValueCodeSelectOptions,
} from '../useKeywords'

import { useSTPRuleMasters, useSaveNewSTPRule } from './useSTPRules'

const DEFAULT_VALUES: AddSTPRuleFormData = {
    ruleCode: '',
    ruleSettingType: 'input',
    keyword: '',
    keywordCaption: '',
    comparer: '',
    version: '',
    saveAsTemplate: false,
}

export function useAddSTPRuleForm(
    lob: string,
    isOpen: boolean,
    onClose: () => void,
    onRuleCreated?: (rule: IValidationRuleRaw) => void
) {
    const { selectedConfig } = useAuthStore()

    const config = getSelectedConfig()
    const { data: masters = [] } = useSTPRuleMasters(isOpen)
    const saveNewRuleMutation = useSaveNewSTPRule(lob)

    // Fetch version options (FPVL master) with STP-specific params
    const validVersionFilters = useMemo(
        () => ({
            productid: config.productid ?? null,
            fieldsToMatch: null,
            riderid: config.riderid ?? null,
            lob: config.lob || null,
            transactioncode: '',
            calcstep: '',
            sublob: config.sublob || null,
            prodtype: config.prodtype || 'PRODUCT',
            companycode: config.companycode,
            versionid: null,
            keywordsection: null,
            keywordgroupid: null,
            isdependacy: false,
            keyword: null,
        }),
        [config]
    )
    const { data: rawVersionOptions = [] } = useFieldValueCodeOptions(
        'FPVL',
        validVersionFilters,
        undefined,
        isOpen
    )

    const form = useForm<AddSTPRuleFormData>({
        resolver: zodResolver(addSTPRuleSchema),
        defaultValues: DEFAULT_VALUES,
    })

    const { handleSubmit, reset } = form

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) reset(DEFAULT_VALUES)
    }, [isOpen, reset])

    // Parse master data
    const { comparerOptions, keywordOptions, settingTypeOptions } =
        useMemo(() => {
            const findMaster = (code: string) =>
                masters.find((m) => m.mastertypecode === code)?.validoptions ||
                []

            return {
                comparerOptions: buildFieldValueCodeSelectOptions(
                    findMaster('RTCD') as FieldValueCodeOption[],
                    'keywordvalue',
                    'keyworddisplay'
                ),
                keywordOptions: buildFieldValueCodeSelectOptions(
                    findMaster('RTKD') as FieldValueCodeOption[],
                    'keyword',
                    'description'
                ),
                settingTypeOptions: (
                    findMaster('INPUTTYPE') as {
                        code?: string
                        display?: string
                    }[]
                ).map((o) => ({
                    value: String(o.code ?? '').toLowerCase(),
                    label: String(o.display ?? ''),
                })),
            }
        }, [masters])

    const keywordSelectOptions = useMemo(
        () =>
            keywordOptions.map((k) => ({
                value: k.value,
                label: `${k.value}`,
            })),
        [keywordOptions]
    )

    const versionOptions = useMemo(
        () =>
            buildFieldValueCodeSelectOptions(
                rawVersionOptions,
                'versionid',
                'versionid'
            ),
        [rawVersionOptions]
    )

    // Auto-fill keywordCaption when keyword changes (for input/output types)
    useEffect(() => {
        const subscription = form.watch((value, { name }) => {
            if (
                name === 'keyword' &&
                (value.ruleSettingType === 'input' ||
                    value.ruleSettingType === 'output')
            ) {
                const selected = keywordOptions.find(
                    (k) => k.value === value.keyword
                )
                if (selected) {
                    form.setValue('keywordCaption', selected.label)
                }
            }
        })
        return () => subscription.unsubscribe()
    }, [form, keywordOptions])

    const onSubmit = useCallback(
        async (data: AddSTPRuleFormData) => {
            const config = selectedConfig
            const validationkeywordtype =
                data.ruleSettingType === 'input' ||
                data.ruleSettingType === 'output'
                    ? 'SINGLE'
                    : 'CUSTOM'

            const ruleItem: ISaveNewCustomRuleItem = {
                lob: config?.lob || lob || '',
                sublob: null,
                transactioncode: null,
                calcstep: null,
                prodtype: 'PRODUCT',
                rulecategory: 'CUSTOM',
                validationruletypename: 'STP',
                validationkeywordtype,
                ruleseq: 1,
                validationcode: data.ruleCode,
                validationkeyword:
                    data.ruleSettingType === 'custom' ? '' : data.keyword,
                comparer:
                    data.ruleSettingType === 'custom' ? '' : data.comparer,
                productid: null,
                riderid: null,
                companycode: config?.companycode || '',
                fromversionid: data.version || null,
                toversionid: data.version || null,
                validationkeywordinputoutputtype: data.ruleSettingType,
                isrefferedfrommaster: false,
                onerror: 'CONTINUE',
                validationkeywordcaption:
                    data.ruleSettingType === 'custom'
                        ? ''
                        : data.keywordCaption,
                templateuid: null,
            }

            const createdRules = await saveNewRuleMutation.mutateAsync([
                ruleItem,
            ])
            reset(DEFAULT_VALUES)
            onClose()

            if (onRuleCreated && createdRules.length > 0) {
                onRuleCreated(createdRules[0])
            }
        },
        [
            selectedConfig,
            lob,
            saveNewRuleMutation,
            reset,
            onClose,
            onRuleCreated,
        ]
    )

    const handleClose = useCallback(() => {
        reset(DEFAULT_VALUES)
        onClose()
    }, [onClose, reset])

    return {
        // Form
        form,
        handleSubmit: handleSubmit(onSubmit),
        handleClose,
        isSaving: saveNewRuleMutation.isPending,

        // Options
        comparerOptions,
        settingTypeOptions,
        keywordSelectOptions,
        versionOptions,
    }
}
