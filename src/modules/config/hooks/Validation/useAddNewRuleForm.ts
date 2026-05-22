import { useMemo, useCallback, useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { useTranslation } from '@/context/LanguageContext'

import type {
    IValidationRuleMasterOption,
    IAddNewRuleFormData,
} from '../../types'
import { useValidationRuleMasters } from './useValidationRules'

const DEFAULT_VALUES: IAddNewRuleFormData = {
    ruleCode: '',
    ruleSettingType: 'input',
    keyword: '',
    keywordCaption: '',
    comparer: '',
    version: '',
    saveAsTemplate: false,
    isEditableByUW: false,
}

export function useAddNewRuleForm(
    isOpen: boolean,
    onClose: () => void,
    onInitiateSetup: (data: IAddNewRuleFormData) => void
) {
    const { t } = useTranslation()

    const { data: masters = [] } = useValidationRuleMasters(isOpen)

    const form = useForm<IAddNewRuleFormData>({
        defaultValues: DEFAULT_VALUES,
    })

    const { handleSubmit, setError, reset } = form

    // Reset form when popup opens
    useEffect(() => {
        if (isOpen) reset(DEFAULT_VALUES)
    }, [isOpen, reset])

    // Parse master data
    const { comparerOptions, keywordOptions, settingTypeOptions } =
        useMemo(() => {
            const findMaster = (code: string) =>
                masters.find((m) => m.mastertypecode === code)?.validoptions ||
                []

            const rtcdOptions = findMaster('RTCD')
            const comparerOpts = rtcdOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.keywordvalue ?? ''),
                    label: String(o.keyworddisplay ?? ''),
                })
            )

            const rtkdOptions = findMaster('RTKD')
            const keywordOpts = rtkdOptions.map(
                (o: IValidationRuleMasterOption) => ({
                    value: String(o.keyword ?? ''),
                    label: String(o.description || o.keyword || ''),
                    type: String(o.keywordtype ?? '').toLowerCase(),
                })
            )

            return {
                comparerOptions: comparerOpts,
                keywordOptions: keywordOpts,
                settingTypeOptions: [
                    { value: 'input', label: 'Input' },
                    { value: 'custom', label: 'Custom' },
                    { value: 'output', label: 'Output' },
                    { value: 'expression', label: 'Expression' },
                ],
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
        (data: IAddNewRuleFormData) => {
            let hasError = false
            if (!data.ruleCode) {
                setError('ruleCode', {
                    message: t(
                        'config.validations.addNewRule.ruleCodeRequired',
                        'Rule Code is required'
                    ),
                })
                hasError = true
            }
            if (data.ruleSettingType !== 'custom') {
                if (!data.keyword) {
                    setError('keyword', {
                        message: t(
                            'config.validations.addNewRule.keywordRequired',
                            'Keyword is required'
                        ),
                    })
                    hasError = true
                }
                if (!data.comparer) {
                    setError('comparer', {
                        message: t(
                            'config.validations.addNewRule.comparerRequired',
                            'Boundary Condition is required'
                        ),
                    })
                    hasError = true
                }
            }
            if (hasError) return
            onInitiateSetup(data)
        },
        [onInitiateSetup, setError, t]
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

        // Options
        comparerOptions,
        settingTypeOptions,
        keywordSelectOptions,
    }
}
