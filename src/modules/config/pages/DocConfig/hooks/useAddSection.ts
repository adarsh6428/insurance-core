/**
 * useAddSection Hook
 * Business logic for the full DCAS Add Section sidebar form.
 * Handles: field masters, section type, variations, dependencies, rate table, save.
 */

import { useState, useCallback, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useTranslation } from '@/context/LanguageContext'
import {
    fetchDocConfigFieldMasters,
    saveSectionForm,
    saveVariantDependency,
    fetchVariantDependencies,
} from '../services/docConfigService'
import { getOptionsForCode } from '@modules/config/services/keywordService'
import type { SectionType } from '../types'
import type {
    SectionDependencyFormItem,
    AddSectionFormData,
} from '../schemas/addSection.schema'

// ============================================================================
// Hook
// ============================================================================

export function useAddSection(
    configdocmappingcode: string,
    sectionType: SectionType,
    isOpen: boolean,
    editSectionCode: string | null
) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { selectedConfig, user } = useAuthStore()
    const { showToast } = useUIStore()

    const isEditMode = !!editSectionCode

    // ─── Rate table state
    const [isDependencySaved, setIsDependencySaved] = useState(false)
    const [savedSectionCode, setSavedSectionCode] = useState<string | null>(
        null
    )

    // ─── Fetch field value code masters
    const { data: fieldMasters = [], isLoading: isMastersLoading } = useQuery({
        queryKey: ['docConfig', 'fieldMasters', selectedConfig.companycode],
        queryFn: fetchDocConfigFieldMasters,
        enabled: isOpen,
        staleTime: 60 * 60 * 1000,
    })

    // ─── Fetch existing dependencies when editing
    const { data: existingDependencies = [] } = useQuery({
        queryKey: [
            'docConfig',
            'sectionDeps',
            configdocmappingcode,
            editSectionCode,
        ],
        queryFn: () =>
            fetchVariantDependencies({
                configdocmappingcode,
                sectioncode: editSectionCode,
                companycode: selectedConfig.companycode || null,
            }),
        enabled: isOpen && isEditMode,
        staleTime: 5 * 60 * 1000,
    })

    // ─── Dropdown options
    const sectionSubTypeOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'SECSUBTYPE',
                'keywordvalue',
                'keyworddisplay'
            ),
        [fieldMasters]
    )
    const variationOptions = [
        { value: 'SINGLE', label: 'Single' },
        { value: 'MULTIPLE', label: 'Multiple' },
    ]
    const keywordOptions = useMemo(
        () => getOptionsForCode(fieldMasters, 'RTKD', 'keyword', 'keyword'),
        [fieldMasters]
    )
    const comparerOptions = useMemo(
        () =>
            getOptionsForCode(
                fieldMasters,
                'RTCD',
                'keywordvalue',
                'keyworddisplay'
            ),
        [fieldMasters]
    )
    const ioOptions = useMemo(() => {
        const opts = getOptionsForCode(
            fieldMasters,
            'RTDF',
            'keywordvalue',
            'keyworddisplay'
        )
        return opts.length > 0
            ? opts
            : [
                  { value: 'INPUT', label: 'Input' },
                  { value: 'CUSTOM', label: 'Custom' },
                  { value: 'OUTPUT', label: 'Output' },
              ]
    }, [fieldMasters])

    // ─── Save section mutation
    const saveSectionMutation = useMutation({
        mutationFn: saveSectionForm,
        onSuccess: (data: unknown) => {
            const resp = data as { response?: { sectioncode?: string } } | null
            const sectioncode = resp?.response?.sectioncode || null
            setSavedSectionCode(sectioncode)
            showToast(
                t(
                    'config.docConfig.sectionSaved',
                    'Section saved successfully'
                ),
                'success'
            )
            queryClient.invalidateQueries({
                queryKey: ['docConfigSections', configdocmappingcode],
            })
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.docConfig.sectionSaveError',
                    'Failed to save section: {{error}}',
                    { error: error.message }
                ),
                'error'
            )
        },
    })

    // ─── Save variant dependency mutation
    const saveDependencyMutation = useMutation({
        mutationFn: saveVariantDependency,
        onSuccess: () => {
            showToast(
                t(
                    'config.docConfig.dependencySaved',
                    'Dependencies saved successfully'
                ),
                'success'
            )
            setIsDependencySaved(true)
        },
        onError: (error: Error) => {
            showToast(
                t(
                    'config.docConfig.dependencySaveError',
                    'Failed to save dependencies: {{error}}',
                    { error: error.message }
                ),
                'error'
            )
        },
    })

    // ─── Handlers
    const handleSaveSection = useCallback(
        async (formData: AddSectionFormData) => {
            let finalSectionType = formData.sectiontype
            if (
                formData.sectiontype === 'STANDARD' &&
                formData.sectionsubtype
            ) {
                finalSectionType = formData.sectionsubtype as SectionType
            }

            await saveSectionMutation.mutateAsync({
                configdocmappingcode,
                sectiontype: finalSectionType,
                sectionname: formData.sectionname,
                configdocvariantid: null,
                addedupdatedby: user?.id || 'System',
                sectionvariations: [],
            })
        },
        [configdocmappingcode, user, saveSectionMutation]
    )

    const handleSaveDependencies = useCallback(
        async (dependencies: SectionDependencyFormItem[]) => {
            const sectioncode = savedSectionCode || editSectionCode || ''
            const items = dependencies.map((dep) => ({
                configdocmappingcode,
                sectioncode,
                dependencykeyword: dep.dependencykeyword,
                comparer: dep.comparer,
                inputoroutput: dep.inputoroutput,
                addedupdatedby: user?.id || 'System',
                keywordtype: 'String',
                datatype: 'Text',
                filterorfetch: 'FILTER',
                singleorrange: 'SINGLE',
                datasource: null,
                companycode: selectedConfig.companycode || '',
            }))
            await saveDependencyMutation.mutateAsync(items)
        },
        [
            configdocmappingcode,
            savedSectionCode,
            editSectionCode,
            user,
            selectedConfig,
            saveDependencyMutation,
        ]
    )

    const resetState = useCallback(() => {
        setIsDependencySaved(false)
        setSavedSectionCode(null)
    }, [])

    return {
        isMastersLoading,
        isEditMode,

        // Options
        sectionSubTypeOptions,
        variationOptions,
        keywordOptions,
        comparerOptions,
        ioOptions,

        // Existing deps (for edit mode)
        existingDependencies,

        // Save
        handleSaveSection,
        isSavingSection: saveSectionMutation.isPending,
        savedSectionCode,

        // Dependencies
        handleSaveDependencies,
        isSavingDependency: saveDependencyMutation.isPending,
        isDependencySaved,

        // Reset
        resetState,
    }
}
