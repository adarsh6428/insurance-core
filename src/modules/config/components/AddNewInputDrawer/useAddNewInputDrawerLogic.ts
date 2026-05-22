import { useQueryClient } from '@tanstack/react-query'
import { useState, useCallback, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import {
    keywordQueryKeys,
    useFieldValueCodeOptions,
} from '../../hooks/useKeywords'
import { createNewInputFormSchema } from '../../schemas/newInputForm.schema'
import type {
    IProductKeywordFilter,
    ProductKeyword,
    NewInputFormData,
} from '../../types'

export type DrawerMainTab = 'existing' | 'new'
export type NewInputSubTab =
    | 'basicInfo'
    | 'listValues'
    | 'dependencies'
    | 'dependencyListValues'
    | 'customProperties'
    | 'validations'

export const INITIAL_FORM_DATA: NewInputFormData = {
    keyword: '',
    keywordcaption: '',
    keywordsection: '',
    keywordtype: '',
    keyworddatatype: '',
    listvaluedatatype: '',
    parentkeyword: '',
    keysequence: '',
    ismandatory: false,
    regex: '',
    minvalue: '',
    maxvalue: '',
    minlength: '',
    maxlength: '',
    defaultvalue: '',
    defaultvisibility: '',
    defaultaccess: '',
    fromversionid: '',
    toversionid: '',
    fromeffectivedate: '',
    toeffectivedate: '',
    inputoroutput: '',
    keywordsectiondropdown: '',
    coveragecode: '',
    riskitemcode: '',
    coverageriskcategory: '',
    chkfieldsource: false,
    addonstype: '',
    defaultvalueadditionstep: '',
    fieldSourceRows: [],
}

interface UseAddNewInputDrawerLogicProps {
    apiFilter: IProductKeywordFilter
    existingKeywords: ProductKeyword[]
    onClose: () => void
    isOpen: boolean
    isLobFlow?: boolean
}

export function useAddNewInputDrawerLogic({
    apiFilter,
    existingKeywords,
    onClose,
    isOpen,
    isLobFlow = false,
}: UseAddNewInputDrawerLogicProps) {
    const queryClient = useQueryClient()
    const { data: rawFpvlOpts = [] } = useFieldValueCodeOptions(
        'FPVL',
        apiFilter,
        undefined,
        isOpen
    )
    const hasVersionOptions = rawFpvlOpts.length > 0
    const schema = useMemo(
        () => createNewInputFormSchema(hasVersionOptions),
        [hasVersionOptions]
    )
    const form = useForm<NewInputFormData>({
        resolver: zodResolver(schema),
        defaultValues: INITIAL_FORM_DATA,
    })

    const [mainTab, setMainTab] = useState<DrawerMainTab>('existing')
    const [activeSubTab, setActiveSubTab] =
        useState<NewInputSubTab>('basicInfo')
    const [selectedExistingKeys, setSelectedExistingKeys] = useState<
        Set<string | number>
    >(new Set())

    const keywordtype = form.watch('keywordtype')
    const isListDataType = keywordtype === 'List'

    const visibleSubTabs = useMemo(() => {
        const tabs: { id: NewInputSubTab; label: string }[] = [
            { id: 'basicInfo', label: 'Basic Info' },
        ]
        if (isListDataType) {
            tabs.push({ id: 'listValues', label: 'List Values' })
        }
        if (!isLobFlow) {
            tabs.push({ id: 'dependencies', label: 'Dependencies' })
            if (isListDataType) {
                tabs.push({
                    id: 'dependencyListValues',
                    label: 'Dependency List Values',
                })
            }
        }
        tabs.push({ id: 'customProperties', label: 'Custom Properties' })
        tabs.push({ id: 'validations', label: 'Validations' })
        return tabs
    }, [isListDataType, isLobFlow])

    const { reset } = form
    const resetForm = useCallback(() => {
        reset(INITIAL_FORM_DATA)
        setActiveSubTab('basicInfo')
        setSelectedExistingKeys(new Set())
    }, [reset])

    const handleClose = useCallback(() => {
        resetForm()
        setMainTab('existing')
        onClose()
    }, [resetForm, onClose])

    const refreshParentList = useCallback(() => {
        queryClient.invalidateQueries({
            queryKey: keywordQueryKeys.all,
        })
    }, [queryClient])

    return {
        mainTab,
        setMainTab,
        activeSubTab,
        setActiveSubTab,
        form,
        isListDataType,
        visibleSubTabs,
        selectedExistingKeys,
        setSelectedExistingKeys,
        resetForm,
        handleClose,
        refreshParentList,
        apiFilter,
        existingKeywords,
    }
}
