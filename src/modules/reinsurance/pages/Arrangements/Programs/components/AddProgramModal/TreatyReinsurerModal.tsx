/**
 * TreatyReinsurerModal - Modal for viewing/editing reinsurer details
 * Shows reinsurer participation, sliding scale commissions, and profit commission bands
 */
import { Button, IconButton } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import {
    Users,
    Loader2,
    ChevronRight,
    Edit3,
    Plus,
    Trash2,
    Save,
    Crown,
    UserCheck,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { Input, Select } from '@/components/ui/form-inputs'
import { FormField } from '@/components/ui'
import type {
    TreatyMappingItem,
    TreatyReinsurerDetail,
    SlidingScaleCommissionBand,
    ProfitCommissionBand,
} from '../../types/program.types'

interface TreatyReinsurerModalProps {
    isOpen: boolean
    onClose: () => void
    treaty: TreatyMappingItem | null
    reinsurers: TreatyReinsurerDetail[]
    isLoading: boolean
    onSaveReinsurer: (reinsurer: TreatyReinsurerDetail) => void
}

// Empty band creators
const createEmptyCommissionBand = (): SlidingScaleCommissionBand => ({
    fromLossRatio: 0,
    toLossRatio: 0,
    commissionRate: 0,
    isActive: true,
})

const createEmptyProfitBand = (): ProfitCommissionBand => ({
    fromLossRatio: 0,
    toLossRatio: 0,
    profitSharePercentage: 0,
    isActive: true,
})

// Reinsurer Card Component
function ReinsurerCard({
    reinsurer,
    onSave,
}: {
    reinsurer: TreatyReinsurerDetail
    onSave: (r: TreatyReinsurerDetail) => void
}) {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [localReinsurer, setLocalReinsurer] = useState(reinsurer)

    useEffect(() => {
        setLocalReinsurer(reinsurer)
    }, [reinsurer])

    const handleSave = () => {
        onSave(localReinsurer)
        setIsEditing(false)
    }

    const handleCancel = () => {
        setLocalReinsurer(reinsurer)
        setIsEditing(false)
    }

    // Commission band handlers
    const addCommissionBand = () => {
        setLocalReinsurer((prev) => ({
            ...prev,
            slidingScaleCommissions: [
                ...prev.slidingScaleCommissions,
                createEmptyCommissionBand(),
            ],
        }))
    }

    const updateCommissionBand = (
        index: number,
        field: keyof SlidingScaleCommissionBand,
        value: number | boolean
    ) => {
        setLocalReinsurer((prev) => ({
            ...prev,
            slidingScaleCommissions: prev.slidingScaleCommissions.map(
                (band, i) => (i === index ? { ...band, [field]: value } : band)
            ),
        }))
    }

    const removeCommissionBand = (index: number) => {
        setLocalReinsurer((prev) => ({
            ...prev,
            slidingScaleCommissions: prev.slidingScaleCommissions.filter(
                (_, i) => i !== index
            ),
        }))
    }

    // Profit band handlers
    const addProfitBand = () => {
        setLocalReinsurer((prev) => ({
            ...prev,
            profitCommissionBands: [
                ...prev.profitCommissionBands,
                createEmptyProfitBand(),
            ],
        }))
    }

    const updateProfitBand = (
        index: number,
        field: keyof ProfitCommissionBand,
        value: number | boolean
    ) => {
        setLocalReinsurer((prev) => ({
            ...prev,
            profitCommissionBands: prev.profitCommissionBands.map((band, i) =>
                i === index ? { ...band, [field]: value } : band
            ),
        }))
    }

    const removeProfitBand = (index: number) => {
        setLocalReinsurer((prev) => ({
            ...prev,
            profitCommissionBands: prev.profitCommissionBands.filter(
                (_, i) => i !== index
            ),
        }))
    }

    const isLeader = reinsurer.reinsurerRole === 'LEAD'
    const showSlidingScale = localReinsurer.commissionType === 'SLIDINGSCALE'
    const showProfitSharing = localReinsurer.isProfitCommission

    // Update reinsurer detail field
    const updateField = <K extends keyof TreatyReinsurerDetail>(
        field: K,
        value: TreatyReinsurerDetail[K]
    ) => {
        setLocalReinsurer((prev) => ({ ...prev, [field]: value }))
    }

    const commissionTypeOptions = [
        { value: 'FIXED', label: 'Fixed' },
        { value: 'SLIDINGSCALE', label: 'Sliding Scale' },
    ]

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
            {/* Header */}
            <div
                className="flex items-center gap-3 p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <ChevronRight
                    className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                        isExpanded ? 'rotate-90' : ''
                    }`}
                />

                {/* Role Badge */}
                <div
                    className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                        isLeader
                            ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                >
                    {isLeader ? (
                        <Crown className="w-3 h-3" />
                    ) : (
                        <UserCheck className="w-3 h-3" />
                    )}
                    {isLeader ? 'Leader' : 'Follower'}
                </div>

                {/* Reinsurer Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                            {reinsurer.reinsurerName}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            ({reinsurer.reinsurerCode})
                        </span>
                        {/* Commission Type Badge */}
                        {reinsurer.commissionType === 'SLIDINGSCALE' && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">
                                Sliding Scale
                            </span>
                        )}
                        {/* Profit Commission Badge */}
                        {reinsurer.isProfitCommission && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                                Profit Commission
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-slate-500 dark:text-slate-400">
                        <span>Share: {reinsurer.participationPercent}%</span>
                        <span>
                            Commission: {reinsurer.fixedCommissionRate}%
                        </span>
                        {reinsurer.brokerName && (
                            <span>Broker: {reinsurer.brokerName}</span>
                        )}
                    </div>
                </div>

                {/* Edit Button */}
                <IconButton
                    icon={<Edit3 />}
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                        e.stopPropagation()
                        setIsExpanded(true)
                        setIsEditing(true)
                    }}
                    className="text-slate-400 hover:text-blue-600! hover:bg-blue-50! dark:hover:bg-blue-900/20!"
                    aria-label={t('common.edit', 'Edit')}
                />
            </div>

            {/* Expanded Content */}
            {isExpanded && (
                <div className="border-t border-slate-100 dark:border-slate-700 p-4 space-y-6">
                    {/* Reinsurer Details */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <FormField
                            label={t(
                                'reinsurance.treaty.participationPercent',
                                'Participation %'
                            )}
                        >
                            {isEditing ? (
                                <Input
                                    type="number"
                                    value={
                                        localReinsurer.participationPercent ??
                                        ''
                                    }
                                    onChange={(e) =>
                                        updateField(
                                            'participationPercent',
                                            parseFloat(e.target.value) || 0
                                        )
                                    }
                                    placeholder="0.00"
                                    min={0}
                                    max={100}
                                    step={0.01}
                                />
                            ) : (
                                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 py-2">
                                    {reinsurer.participationPercent}%
                                </div>
                            )}
                        </FormField>

                        <FormField
                            label={t(
                                'reinsurance.treaty.commissionType',
                                'Commission Type'
                            )}
                        >
                            {isEditing ? (
                                <Select
                                    value={localReinsurer.commissionType}
                                    onChange={(value) =>
                                        updateField(
                                            'commissionType',
                                            value as 'FIXED' | 'SLIDINGSCALE'
                                        )
                                    }
                                    options={commissionTypeOptions}
                                    placeholder={t(
                                        'common.select',
                                        'Select...'
                                    )}
                                />
                            ) : (
                                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 py-2">
                                    {reinsurer.commissionType === 'SLIDINGSCALE'
                                        ? 'Sliding Scale'
                                        : 'Fixed'}
                                </div>
                            )}
                        </FormField>

                        <FormField
                            label={t(
                                'reinsurance.treaty.commissionRate',
                                'Fixed Commission Rate %'
                            )}
                        >
                            {isEditing ? (
                                <Input
                                    type="number"
                                    value={
                                        localReinsurer.fixedCommissionRate ?? ''
                                    }
                                    onChange={(e) =>
                                        updateField(
                                            'fixedCommissionRate',
                                            parseFloat(e.target.value) || 0
                                        )
                                    }
                                    placeholder="0.00"
                                    min={0}
                                    max={100}
                                    step={0.01}
                                />
                            ) : (
                                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 py-2">
                                    {reinsurer.fixedCommissionRate}%
                                </div>
                            )}
                        </FormField>

                        <FormField
                            label={t(
                                'reinsurance.treaty.profitCommission',
                                'Profit Commission'
                            )}
                        >
                            {isEditing ? (
                                <Select
                                    value={
                                        localReinsurer.isProfitCommission
                                            ? 'true'
                                            : 'false'
                                    }
                                    onChange={(value) =>
                                        updateField(
                                            'isProfitCommission',
                                            value === 'true'
                                        )
                                    }
                                    options={[
                                        { value: 'true', label: 'Yes' },
                                        { value: 'false', label: 'No' },
                                    ]}
                                    placeholder={t(
                                        'common.select',
                                        'Select...'
                                    )}
                                />
                            ) : (
                                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 py-2">
                                    {reinsurer.isProfitCommission
                                        ? 'Yes'
                                        : 'No'}
                                </div>
                            )}
                        </FormField>
                    </div>

                    {/* Broker Details - Editable */}
                    {(reinsurer.brokerCode || isEditing) && (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            <FormField
                                label={t(
                                    'reinsurance.treaty.brokerCode',
                                    'Broker Code'
                                )}
                            >
                                {isEditing ? (
                                    <Input
                                        type="text"
                                        value={localReinsurer.brokerCode ?? ''}
                                        onChange={(e) =>
                                            updateField(
                                                'brokerCode',
                                                e.target.value
                                            )
                                        }
                                        placeholder="Broker Code"
                                    />
                                ) : (
                                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 py-2">
                                        {reinsurer.brokerCode || '-'}
                                    </div>
                                )}
                            </FormField>

                            <FormField
                                label={t(
                                    'reinsurance.treaty.brokerName',
                                    'Broker Name'
                                )}
                            >
                                {isEditing ? (
                                    <Input
                                        type="text"
                                        value={localReinsurer.brokerName ?? ''}
                                        onChange={(e) =>
                                            updateField(
                                                'brokerName',
                                                e.target.value
                                            )
                                        }
                                        placeholder="Broker Name"
                                    />
                                ) : (
                                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 py-2">
                                        {reinsurer.brokerName || '-'}
                                    </div>
                                )}
                            </FormField>

                            <FormField
                                label={t(
                                    'reinsurance.treaty.brokerPercentage',
                                    'Broker %'
                                )}
                            >
                                {isEditing ? (
                                    <Input
                                        type="number"
                                        value={
                                            localReinsurer.brokerPercentage ??
                                            ''
                                        }
                                        onChange={(e) =>
                                            updateField(
                                                'brokerPercentage',
                                                parseFloat(e.target.value) || 0
                                            )
                                        }
                                        placeholder="0.00"
                                        min={0}
                                        max={100}
                                        step={0.01}
                                    />
                                ) : (
                                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 py-2">
                                        {reinsurer.brokerPercentage}%
                                    </div>
                                )}
                            </FormField>
                        </div>
                    )}

                    {/* Sliding Scale Commission Bands */}
                    {showSlidingScale && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                                    {t(
                                        'reinsurance.treaty.slidingScaleCommission',
                                        'Sliding Scale Commission Bands'
                                    )}
                                </h4>
                                {isEditing && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        icon={<Plus className="w-3 h-3" />}
                                        onClick={addCommissionBand}
                                    >
                                        {t('common.add', 'Add')}
                                    </Button>
                                )}
                            </div>

                            <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-800">
                                            <th className="px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                From Loss Ratio %
                                            </th>
                                            <th className="px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                To Loss Ratio %
                                            </th>
                                            <th className="px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                Commission %
                                            </th>
                                            {isEditing && (
                                                <th className="px-3 py-2 w-12"></th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                        {localReinsurer.slidingScaleCommissions
                                            .length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={isEditing ? 4 : 3}
                                                    className="px-3 py-6 text-center text-slate-500 dark:text-slate-400"
                                                >
                                                    No commission bands
                                                    configured
                                                </td>
                                            </tr>
                                        ) : (
                                            localReinsurer.slidingScaleCommissions.map(
                                                (band, index) => (
                                                    <tr
                                                        key={index}
                                                        className="bg-white dark:bg-slate-900"
                                                    >
                                                        <td className="px-3 py-2">
                                                            {isEditing ? (
                                                                <input
                                                                    type="number"
                                                                    value={
                                                                        band.fromLossRatio ||
                                                                        ''
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateCommissionBand(
                                                                            index,
                                                                            'fromLossRatio',
                                                                            parseFloat(
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            ) ||
                                                                                0
                                                                        )
                                                                    }
                                                                    className="input-base w-20 text-sm"
                                                                    min={0}
                                                                    max={100}
                                                                    step="0.01"
                                                                />
                                                            ) : (
                                                                <span>
                                                                    {
                                                                        band.fromLossRatio
                                                                    }
                                                                    %
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2">
                                                            {isEditing ? (
                                                                <input
                                                                    type="number"
                                                                    value={
                                                                        band.toLossRatio ||
                                                                        ''
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateCommissionBand(
                                                                            index,
                                                                            'toLossRatio',
                                                                            parseFloat(
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            ) ||
                                                                                0
                                                                        )
                                                                    }
                                                                    className="input-base w-20 text-sm"
                                                                    min={0}
                                                                    max={100}
                                                                    step="0.01"
                                                                />
                                                            ) : (
                                                                <span>
                                                                    {
                                                                        band.toLossRatio
                                                                    }
                                                                    %
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2">
                                                            {isEditing ? (
                                                                <input
                                                                    type="number"
                                                                    value={
                                                                        band.commissionRate ||
                                                                        ''
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateCommissionBand(
                                                                            index,
                                                                            'commissionRate',
                                                                            parseFloat(
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            ) ||
                                                                                0
                                                                        )
                                                                    }
                                                                    className="input-base w-20 text-sm"
                                                                    min={0}
                                                                    max={100}
                                                                    step="0.01"
                                                                />
                                                            ) : (
                                                                <span>
                                                                    {
                                                                        band.commissionRate
                                                                    }
                                                                    %
                                                                </span>
                                                            )}
                                                        </td>
                                                        {isEditing && (
                                                            <td className="px-3 py-2">
                                                                <IconButton
                                                                    icon={
                                                                        <Trash2 />
                                                                    }
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() =>
                                                                        removeCommissionBand(
                                                                            index
                                                                        )
                                                                    }
                                                                    className="text-slate-400 hover:text-rose-600!"
                                                                    aria-label="Remove band"
                                                                />
                                                            </td>
                                                        )}
                                                    </tr>
                                                )
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Profit Commission Bands */}
                    {showProfitSharing && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                    {t(
                                        'reinsurance.treaty.profitCommissionBands',
                                        'Profit Commission Bands'
                                    )}
                                </h4>
                                {isEditing && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        icon={<Plus className="w-3 h-3" />}
                                        onClick={addProfitBand}
                                    >
                                        {t('common.add', 'Add')}
                                    </Button>
                                )}
                            </div>

                            <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-slate-50 dark:bg-slate-800">
                                            <th className="px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                From Loss Ratio %
                                            </th>
                                            <th className="px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                To Loss Ratio %
                                            </th>
                                            <th className="px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">
                                                Profit Share %
                                            </th>
                                            {isEditing && (
                                                <th className="px-3 py-2 w-12"></th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                        {localReinsurer.profitCommissionBands
                                            .length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={isEditing ? 4 : 3}
                                                    className="px-3 py-6 text-center text-slate-500 dark:text-slate-400"
                                                >
                                                    No profit commission bands
                                                    configured
                                                </td>
                                            </tr>
                                        ) : (
                                            localReinsurer.profitCommissionBands.map(
                                                (band, index) => (
                                                    <tr
                                                        key={index}
                                                        className="bg-white dark:bg-slate-900"
                                                    >
                                                        <td className="px-3 py-2">
                                                            {isEditing ? (
                                                                <input
                                                                    type="number"
                                                                    value={
                                                                        band.fromLossRatio ||
                                                                        ''
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateProfitBand(
                                                                            index,
                                                                            'fromLossRatio',
                                                                            parseFloat(
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            ) ||
                                                                                0
                                                                        )
                                                                    }
                                                                    className="input-base w-20 text-sm"
                                                                    min={0}
                                                                    max={100}
                                                                    step="0.01"
                                                                />
                                                            ) : (
                                                                <span>
                                                                    {
                                                                        band.fromLossRatio
                                                                    }
                                                                    %
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2">
                                                            {isEditing ? (
                                                                <input
                                                                    type="number"
                                                                    value={
                                                                        band.toLossRatio ||
                                                                        ''
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateProfitBand(
                                                                            index,
                                                                            'toLossRatio',
                                                                            parseFloat(
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            ) ||
                                                                                0
                                                                        )
                                                                    }
                                                                    className="input-base w-20 text-sm"
                                                                    min={0}
                                                                    max={100}
                                                                    step="0.01"
                                                                />
                                                            ) : (
                                                                <span>
                                                                    {
                                                                        band.toLossRatio
                                                                    }
                                                                    %
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2">
                                                            {isEditing ? (
                                                                <input
                                                                    type="number"
                                                                    value={
                                                                        band.profitSharePercentage ||
                                                                        ''
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateProfitBand(
                                                                            index,
                                                                            'profitSharePercentage',
                                                                            parseFloat(
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            ) ||
                                                                                0
                                                                        )
                                                                    }
                                                                    className="input-base w-20 text-sm"
                                                                    min={0}
                                                                    max={100}
                                                                    step="0.01"
                                                                />
                                                            ) : (
                                                                <span>
                                                                    {
                                                                        band.profitSharePercentage
                                                                    }
                                                                    %
                                                                </span>
                                                            )}
                                                        </td>
                                                        {isEditing && (
                                                            <td className="px-3 py-2">
                                                                <IconButton
                                                                    icon={
                                                                        <Trash2 />
                                                                    }
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() =>
                                                                        removeProfitBand(
                                                                            index
                                                                        )
                                                                    }
                                                                    className="text-slate-400 hover:text-rose-600!"
                                                                    aria-label="Remove band"
                                                                />
                                                            </td>
                                                        )}
                                                    </tr>
                                                )
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Edit Actions */}
                    {isEditing && (
                        <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-700">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleCancel}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<Save className="w-4 h-4" />}
                                onClick={handleSave}
                            >
                                {t('common.save', 'Save')}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

// Main Modal Component
export function TreatyReinsurerModal({
    isOpen,
    onClose,
    treaty,
    reinsurers,
    isLoading,
    onSaveReinsurer,
}: TreatyReinsurerModalProps) {
    const { t } = useTranslation()

    if (!treaty) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.programs.reinsurerDetails',
                'Reinsurer Details'
            )}
            subtitle={`${treaty.treatyCode} - ${treaty.treatyName}`}
            icon={<Users className="w-5 h-5" />}
            size="xl"
            closeOnBackdropClick={false}
        >
            <div className="space-y-4">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                        <p className="mt-3 text-sm text-slate-500">
                            {t('common.loading', 'Loading...')}
                        </p>
                    </div>
                ) : reinsurers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12">
                        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-3">
                            <Users className="w-6 h-6 text-slate-400" />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'reinsurance.programs.noReinsurersFound',
                                'No reinsurers found for this treaty'
                            )}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            {t(
                                'reinsurance.programs.reinsurerHint',
                                'Click on a reinsurer to view details. Use the edit icon to modify reinsurer details and commission bands.'
                            )}
                        </p>
                        {reinsurers.map((reinsurer) => (
                            <ReinsurerCard
                                key={reinsurer.participationId}
                                reinsurer={reinsurer}
                                onSave={onSaveReinsurer}
                            />
                        ))}
                    </div>
                )}
            </div>
        </Modal>
    )
}

export default TreatyReinsurerModal
