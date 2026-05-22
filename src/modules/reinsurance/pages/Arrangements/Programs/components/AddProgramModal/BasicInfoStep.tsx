/**
 * BasicInfoStep - Step 1 of Add Program Modal
 * Migrated to React Hook Form (Phase 4B)
 */
import {
    RHFDateInput,
    RHFMultiSelect,
    RHFSelect,
    RHFTextInput,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { useMasterKeyword } from '@/hooks/queries/useMasterKeywords'
import { useQuery } from '@tanstack/react-query'
import {
    riGroupService as riProgramGroupService,
    programService,
} from '@/services/reinsurance'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { useEffect, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import type { ProgramFormData } from '../../types'

export function BasicInfoStep() {
    const { t } = useTranslation()
    const { watch, setValue } = useFormContext<ProgramFormData>()

    // Watch LOB (comma-separated string) and current riGroupCode for conditional filtering
    const selectedLobString = watch('basicInfo.lob') || ''
    const currentRiGroupCode = watch('basicInfo.riGroupCode')

    // Convert comma-separated string to array for filtering
    const selectedLobs = useMemo(
        () => selectedLobString.split(',').filter(Boolean),
        [selectedLobString]
    )

    const { data: rawLobOptions = [], isLoading: isLoadingLOB } =
        useMasterKeyword('LOB')

    // Filter out "ALL" and map to only value/label (remove description)
    const lobOptions = useMemo(
        () =>
            rawLobOptions
                .filter(
                    (lob) =>
                        lob.value !== 'ALL' &&
                        lob.value !== 'all' &&
                        lob.value !== 'All'
                )
                .map((lob) => ({
                    value: lob.value,
                    label: lob.label,
                })),
        [rawLobOptions]
    )

    const { data: allRiGroups = [], isLoading: isLoadingRiProgramGroups } =
        useQuery({
            queryKey: ['riProgramGroups'],
            queryFn: async () => {
                const result = await riProgramGroupService.list({
                    page: 1,
                    pageSize: 100,
                })
                return result.data
            },
            staleTime: 0,
            refetchOnMount: 'always', // Always refetch when modal opens to get latest program groups
        })

    // Fetch all programs to determine which group codes are already mapped
    const { data: allPrograms = [] } = useQuery({
        queryKey: queryKeys.reinsurance.programs.list({ all: true }),
        queryFn: async () => {
            const result = await programService.list({
                page: 1,
                pageSize: 1000,
                searchTerm: '',
            })
            return result.data
        },
        ...CACHE_TIMES.STANDARD,
    })

    // Build set of already-mapped group codes (excluding this program's own group in edit mode)
    const mappedGroupCodes = useMemo(() => {
        const codes = new Set<string>()
        allPrograms.forEach((p) => {
            if (
                p.riProportionalGroupCode &&
                p.riProportionalGroupCode !== currentRiGroupCode
            ) {
                codes.add(p.riProportionalGroupCode)
            }
        })
        return codes
    }, [allPrograms, currentRiGroupCode])

    // Filter Program Groups: matching any of the selected LOBs and not yet mapped to another program
    const riProgramGroupOptions = useMemo(() => {
        if (selectedLobs.length === 0) return []
        const lobSet = new Set(selectedLobs)
        return allRiGroups
            .filter(
                (group) =>
                    ((group.lobCode && lobSet.has(group.lobCode)) ||
                        (group.lob && lobSet.has(group.lob))) &&
                    !mappedGroupCodes.has(group.groupCode)
            )
            .map((group) => ({
                value: group.groupCode,
                label: `${group.groupName} (${group.groupCode})`,
            }))
    }, [allRiGroups, selectedLobs, mappedGroupCodes])

    // Reset Program Group when LOB changes
    useEffect(() => {
        const { unsubscribe } = watch((_, { name }) => {
            if (name === 'basicInfo.lob') {
                setValue('basicInfo.riGroupCode', '')
            }
        })
        return unsubscribe
    }, [watch, setValue])

    const programGroupPlaceholder = isLoadingRiProgramGroups
        ? 'Loading...'
        : selectedLobs.length === 0
          ? 'Select Line of Business first'
          : riProgramGroupOptions.length === 0
            ? 'No groups available for selected LOB(s)'
            : 'Select Program Group'

    return (
        <div className="space-y-4">
            {/* Row 1: Program Name & LOB (multi-select) */}
            <div className="grid grid-cols-2 gap-4">
                <RHFTextInput
                    name="basicInfo.programName"
                    label={t(
                        'reinsurance.programs.form.programName',
                        'Program Name'
                    )}
                    required
                    placeholder="Enter program name"
                />

                <RHFMultiSelect
                    name="basicInfo.lob"
                    label={t(
                        'reinsurance.programs.form.lob',
                        'Line of Business'
                    )}
                    options={lobOptions}
                    required
                    placeholder={
                        isLoadingLOB
                            ? 'Loading...'
                            : 'Select Line(s) of Business'
                    }
                    disabled={isLoadingLOB}
                />
            </div>

            {/* Row 2: Program Group (filtered by selected LOBs) */}
            <div className="grid grid-cols-2 gap-4">
                <RHFSelect
                    name="basicInfo.riGroupCode"
                    label={t(
                        'reinsurance.programs.form.riGroupCode',
                        'Program Group'
                    )}
                    options={riProgramGroupOptions}
                    required
                    placeholder={programGroupPlaceholder}
                    disabled={
                        isLoadingRiProgramGroups || selectedLobs.length === 0
                    }
                />
            </div>

            {/* Effective Period */}
            <div className="grid grid-cols-2 gap-4">
                <RHFDateInput
                    name="basicInfo.fromEffectiveDate"
                    label={t(
                        'reinsurance.programs.form.fromEffectiveDate',
                        'From Effective Date'
                    )}
                    required
                    storeAsString
                    placeholder="Select from date"
                />

                <RHFDateInput
                    name="basicInfo.toEffectiveDate"
                    label={t(
                        'reinsurance.programs.form.toEffectiveDate',
                        'To Effective Date'
                    )}
                    storeAsString
                    placeholder="Select to date"
                />
            </div>

            {/* Underwriting Period */}
            <div className="grid grid-cols-2 gap-4">
                <RHFDateInput
                    name="basicInfo.fromUwDate"
                    label={t(
                        'reinsurance.programs.form.fromUwDate',
                        'From Underwriting Date'
                    )}
                    storeAsString
                    placeholder="Select from date"
                />

                <RHFDateInput
                    name="basicInfo.toUwDate"
                    label={t(
                        'reinsurance.programs.form.toUwDate',
                        'To Underwriting Date'
                    )}
                    storeAsString
                    placeholder="Select to date"
                />
            </div>

            {/* Remarks */}
            <RHFTextarea
                name="basicInfo.remarks"
                label={t('reinsurance.programs.form.remarks', 'Remarks')}
                placeholder="Enter program remarks or description"
                rows={3}
            />
        </div>
    )
}

export default BasicInfoStep
