/**
 * CoverageDetailMappingModal - Modal for mapping individual coverages within a coverage group
 * Shows coverages within a selected coverage group with SI Inclusion and PML % configuration
 */
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input, Select, SectionLoader } from '@/components/ui'
import type { RICoverageGroupMappingItem } from '@/services/reinsurance'
import type { RiProduct } from '@/types/reinsurance'
import {
    CheckSquare,
    Layers,
    Loader2,
    Package,
    Square,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'

interface CoverageDetailMappingModalProps {
    isOpen: boolean
    product: RiProduct | null
    coverageGroup: { code: string; name: string } | null
    coverages: RICoverageGroupMappingItem[]
    isLoading: boolean
    onClose: () => void
    onSave: (mappings: Array<{
        coveragegroupcode: string
        coveragecode: string
        siinclusion?: 'INCL' | 'EXCL'
        pmlpercentage?: number
    }>) => Promise<{ success: boolean; errors?: string[] }>
    onSuccess: () => void
}

interface CoverageMapping {
    coveragecode: string
    coveragename: string
    isSelected: boolean
    siinclusion: 'INCL' | 'EXCL'
    pmlpercentage: string
}

const SI_INCLUSION_OPTIONS = [
    { value: 'INCL', label: 'Included' },
    { value: 'EXCL', label: 'Excluded' },
]

export function CoverageDetailMappingModal({
    isOpen,
    product,
    coverageGroup,
    coverages,
    isLoading,
    onClose,
    onSave,
    onSuccess,
}: CoverageDetailMappingModalProps) {
    const { t } = useTranslation()

    const [mappings, setMappings] = useState<CoverageMapping[]>([])
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)

    // Initialize mappings from coverages
    useEffect(() => {
        if (!isOpen || !coverageGroup || coverages.length === 0) return

        const initialMappings: CoverageMapping[] = coverages.map(c => ({
            coveragecode: c.coverageCode,
            coveragename: c.coverageName || c.coverageCode,
            isSelected: false,
            siinclusion: 'INCL' as const,
            pmlpercentage: '100',
        }))

        setMappings(initialMappings)
    }, [isOpen, coverageGroup, coverages])

    // Reset on close
    useEffect(() => {
        if (!isOpen) {
            setMappings([])
            setSubmitError(null)
        }
    }, [isOpen])

    const selectedCount = useMemo(
        () => mappings.filter(m => m.isSelected).length,
        [mappings]
    )

    const isAllSelected = useMemo(
        () => mappings.length > 0 && mappings.every(m => m.isSelected),
        [mappings]
    )

    const handleToggle = useCallback((coveragecode: string) => {
        setMappings(prev =>
            prev.map(m =>
                m.coveragecode === coveragecode
                    ? { ...m, isSelected: !m.isSelected }
                    : m
            )
        )
    }, [])

    const handleToggleAll = useCallback(() => {
        const newSelected = !isAllSelected
        setMappings(prev => prev.map(m => ({ ...m, isSelected: newSelected })))
    }, [isAllSelected])

    const handleSiInclusionChange = useCallback((coveragecode: string, value: string) => {
        setMappings(prev =>
            prev.map(m =>
                m.coveragecode === coveragecode
                    ? { ...m, siinclusion: value as 'INCL' | 'EXCL' }
                    : m
            )
        )
    }, [])

    const handlePmlPercentageChange = useCallback((coveragecode: string, value: string) => {
        setMappings(prev =>
            prev.map(m =>
                m.coveragecode === coveragecode
                    ? { ...m, pmlpercentage: value }
                    : m
            )
        )
    }, [])

    const handleSave = async () => {
        if (!coverageGroup || selectedCount === 0) {
            setSubmitError(
                t('reinsurance.pages.productRiGroupMapping.noMappingsSelected', 'Please select at least one coverage')
            )
            return
        }

        setIsSubmitting(true)
        setSubmitError(null)

        try {
            const mappingsToSave = mappings
                .filter(m => m.isSelected && m.pmlpercentage !== '')
                .map(m => ({
                    coveragegroupcode: coverageGroup.code,
                    coveragecode: m.coveragecode,
                    siinclusion: m.siinclusion,
                    pmlpercentage: Math.min(100, Math.max(0, Number(m.pmlpercentage))) / 100,
                }))

            const result = await onSave(mappingsToSave)

            if (result.success) {
                onSuccess()
            } else {
                setSubmitError(result.errors?.join(', ') || 'Failed to save mappings')
            }
        } catch {
            setSubmitError('An unexpected error occurred')
        } finally {
            setIsSubmitting(false)
        }
    }

    if (!product || !coverageGroup) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('reinsurance.pages.productRiGroupMapping.coverageDetailTitle', 'Coverage Mapping')}
            subtitle={coverageGroup.name}
            icon={<Layers className="w-5 h-5" />}
            size="lg"
            footer={
                <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        {selectedCount} {t('reinsurance.pages.productRiGroupMapping.coveragesSelected', 'coverage(s) selected')}
                    </div>
                    <div className="flex gap-3">
                        <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSave}
                            disabled={isSubmitting || selectedCount === 0}
                        >
                            {isSubmitting ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                t('common.save', 'Save')
                            )}
                        </Button>
                    </div>
                </div>
            }
        >
            <div className="space-y-4">
                {/* Product & Group Info */}
                <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-slate-800 rounded-lg">
                    <div className="p-2 bg-violet-100 dark:bg-violet-900/30 rounded-lg">
                        <Package className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                            {product.productName}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                            {product.productCode} | {product.lobName} | {coverageGroup.name}
                        </div>
                    </div>
                </div>

                {submitError && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
                        {submitError}
                    </div>
                )}

                {isLoading ? (
                    <SectionLoader size="lg" padding="lg" />
                ) : (
                    <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
                        {/* Table Header */}
                        <div className="grid grid-cols-[40px_1fr_140px_120px] gap-2 px-4 py-3 bg-gray-50 dark:bg-slate-700 border-b border-gray-200 dark:border-slate-600 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            <div className="flex items-center justify-center">
                                <button
                                    type="button"
                                    onClick={handleToggleAll}
                                    className="text-gray-400 dark:text-gray-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                >
                                    {isAllSelected ? (
                                        <CheckSquare className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                    ) : (
                                        <Square className="w-4 h-4" />
                                    )}
                                </button>
                            </div>
                            <div>{t('reinsurance.common.coverage', 'Coverage')}</div>
                            <div>{t('reinsurance.common.siInclusion', 'SI Inclusion')}</div>
                            <div>{t('reinsurance.common.pmlPercentage', 'PML %')}</div>
                        </div>

                        {/* Table Body */}
                        <div className="max-h-[400px] overflow-y-auto divide-y divide-gray-100 dark:divide-slate-700">
                            {mappings.length === 0 ? (
                                <div className="p-6 text-center text-gray-500 dark:text-gray-400">
                                    {t('reinsurance.pages.productRiGroupMapping.noCoveragesInGroup', 'No coverages found in this group')}
                                </div>
                            ) : (
                                mappings.map(mapping => (
                                    <div
                                        key={mapping.coveragecode}
                                        className={`grid grid-cols-[40px_1fr_140px_120px] gap-2 px-4 py-3 items-center transition-colors ${
                                            mapping.isSelected
                                                ? 'bg-green-50/50 dark:bg-green-900/10'
                                                : 'hover:bg-gray-50 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        <div className="flex items-center justify-center">
                                            <button
                                                type="button"
                                                onClick={() => handleToggle(mapping.coveragecode)}
                                                className="transition-colors"
                                            >
                                                {mapping.isSelected ? (
                                                    <CheckSquare className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                                ) : (
                                                    <Square className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                                )}
                                            </button>
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                {mapping.coveragename}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {mapping.coveragecode}
                                            </div>
                                        </div>
                                        <div>
                                            <Select
                                                options={SI_INCLUSION_OPTIONS}
                                                value={mapping.siinclusion}
                                                onChange={(value) => handleSiInclusionChange(mapping.coveragecode, value as string)}
                                                disabled={!mapping.isSelected}
                                            />
                                        </div>
                                        <div>
                                            <Input
                                                type="number"
                                                min={0}
                                                max={100}
                                                step="any"
                                                size="sm"
                                                value={mapping.pmlpercentage}
                                                onChange={(e) => handlePmlPercentageChange(mapping.coveragecode, e.target.value)}
                                                placeholder="0 - 100"
                                                disabled={!mapping.isSelected}
                                            />
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    )
}
