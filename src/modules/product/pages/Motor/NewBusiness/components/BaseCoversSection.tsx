/**
 * BaseCoversSection
 * OD/TP tab layout for base covers in the Customise step.
 * - OD tab: Own Damage covers
 * - TP tab: Third Party (mandatory locked) + optional TP/PA/LL covers
 * Tab visibility is driven by coverageType.
 */
import { Lock, Shield } from 'lucide-react'
import React, { useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import type { ProductConfig } from '@/services/productConfig/types'

import {
    ADDON_CARD_GRID_CLASS,
    MOTOR_COVERAGE_TYPES,
} from '../../constants/motor'
import type { IMotorAddOn, MotorCoverageType } from '../../types/motor.types'
import { AddOnCard } from './AddOnCard'

interface IBaseCoversProps {
    odCovers: IMotorAddOn[]
    tpCovers: IMotorAddOn[]
    coverageType: MotorCoverageType | null
    selectedAddOns: string[]
    onToggle: (code: string) => void
    addOnInputValues: Record<string, Record<string, string>>
    onAddOnInputChange: (
        addOnCode: string,
        keyword: string,
        value: string
    ) => void
    productConfig?: ProductConfig | null
    formValues?: Record<string, string>
}

function TabPill({
    label,
    active,
    onClick,
}: {
    label: string
    active: boolean
    onClick: () => void
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`
                px-4 py-2 text-sm font-medium rounded-lg transition-colors
                ${
                    active
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700'
                }
            `}
        >
            {label}
        </button>
    )
}

export const BaseCoversSection: React.FC<IBaseCoversProps> = ({
    odCovers,
    tpCovers,
    coverageType,
    selectedAddOns,
    onToggle,
    addOnInputValues,
    onAddOnInputChange,
    productConfig,
    formValues,
}) => {
    const { t } = useTranslation()

    // Determine which tabs are visible based on coverageType
    const showOD =
        coverageType !== MOTOR_COVERAGE_TYPES.LIABILITY && odCovers.length > 0
    const showTP =
        coverageType !== MOTOR_COVERAGE_TYPES.SAOD && tpCovers.length > 0

    // Default active tab
    const defaultTab = showOD ? 'OD' : 'TP'
    const [activeTab, setActiveTab] = useState<'OD' | 'TP'>(defaultTab)

    if (!showOD && !showTP) return null

    // TP covers split: mandatory locked vs optional
    const mandatoryTP = tpCovers.filter((a) => a.isSysMandatory)
    const optionalTP = tpCovers.filter((a) => !a.isSysMandatory)

    // Group optional TP by coveragegroup for sub-labels
    const tpOptional = optionalTP.filter((a) => a.coveragegroup === 'CVGRP_TP')
    const paCovers = optionalTP.filter((a) => a.coveragegroup === 'CVGRP_PA')
    const llCovers = optionalTP.filter((a) => a.coveragegroup === 'CVGRP_LL')
    const tpOther = optionalTP.filter(
        (a) =>
            a.coveragegroup !== 'CVGRP_TP' &&
            a.coveragegroup !== 'CVGRP_PA' &&
            a.coveragegroup !== 'CVGRP_LL'
    )

    const selectedCount = [...odCovers, ...tpCovers].filter((a) =>
        selectedAddOns.includes(a.addOnCode)
    ).length

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-slate-700">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                    <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                        {t('motor.covers.baseCoverage', 'Base Coverage')}
                    </p>
                </div>
                {selectedCount > 0 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                        {selectedCount} {t('motor.addons.selected', 'selected')}
                    </span>
                )}
            </div>

            <div className="p-5">
                {/* Tab pills — only render if both tabs have content */}
                {showOD && showTP && (
                    <div className="flex gap-2 mb-5 bg-gray-100 dark:bg-slate-700 rounded-xl p-1 w-fit">
                        <TabPill
                            label={t('motor.covers.ownDamage', '🚗 Own Damage')}
                            active={activeTab === 'OD'}
                            onClick={() => setActiveTab('OD')}
                        />
                        <TabPill
                            label={t(
                                'motor.covers.thirdParty',
                                '🛡️ Third Party'
                            )}
                            active={activeTab === 'TP'}
                            onClick={() => setActiveTab('TP')}
                        />
                    </div>
                )}

                {/* OD Tab Content */}
                {(activeTab === 'OD' || !showTP) && showOD && (
                    <div className={ADDON_CARD_GRID_CLASS}>
                        {odCovers.map((addOn) => (
                            <AddOnCard
                                key={addOn.addOnCode}
                                addOn={addOn}
                                isSelected={selectedAddOns.includes(
                                    addOn.addOnCode
                                )}
                                onToggle={onToggle}
                                colorClass="blue"
                                inputValues={
                                    addOnInputValues[addOn.addOnCode] ?? {}
                                }
                                onInputChange={(kw, val) =>
                                    onAddOnInputChange(addOn.addOnCode, kw, val)
                                }
                                productConfig={productConfig}
                                formValues={formValues}
                            />
                        ))}
                    </div>
                )}

                {/* TP Tab Content */}
                {(activeTab === 'TP' || !showOD) && showTP && (
                    <div className="space-y-4">
                        {/* Mandatory / locked covers */}
                        {mandatoryTP.length > 0 && (
                            <div>
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-1">
                                    <Lock className="w-3 h-3" />
                                    {t(
                                        'motor.covers.includedByDefault',
                                        'Included by default'
                                    )}
                                </p>
                                <div className={ADDON_CARD_GRID_CLASS}>
                                    {mandatoryTP.map((addOn) => (
                                        <AddOnCard
                                            key={addOn.addOnCode}
                                            addOn={addOn}
                                            isSelected={true}
                                            onToggle={onToggle}
                                            colorClass="green"
                                            inputValues={
                                                addOnInputValues[
                                                    addOn.addOnCode
                                                ] ?? {}
                                            }
                                            onInputChange={(kw, val) =>
                                                onAddOnInputChange(
                                                    addOn.addOnCode,
                                                    kw,
                                                    val
                                                )
                                            }
                                            productConfig={productConfig}
                                            formValues={formValues}
                                            locked={true}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Optional TP covers */}
                        {tpOptional.length > 0 && (
                            <CoverSubGroup
                                label={t(
                                    'motor.covers.tpCovers',
                                    'Third Party Covers'
                                )}
                                addOns={tpOptional}
                                selectedAddOns={selectedAddOns}
                                onToggle={onToggle}
                                addOnInputValues={addOnInputValues}
                                onAddOnInputChange={onAddOnInputChange}
                                productConfig={productConfig}
                                formValues={formValues}
                            />
                        )}

                        {/* Other optional (not categorised) */}
                        {tpOther.length > 0 && (
                            <div className={ADDON_CARD_GRID_CLASS}>
                                {tpOther.map((addOn) => (
                                    <AddOnCard
                                        key={addOn.addOnCode}
                                        addOn={addOn}
                                        isSelected={selectedAddOns.includes(
                                            addOn.addOnCode
                                        )}
                                        onToggle={onToggle}
                                        colorClass="indigo"
                                        inputValues={
                                            addOnInputValues[addOn.addOnCode] ??
                                            {}
                                        }
                                        onInputChange={(kw, val) =>
                                            onAddOnInputChange(
                                                addOn.addOnCode,
                                                kw,
                                                val
                                            )
                                        }
                                        productConfig={productConfig}
                                        formValues={formValues}
                                    />
                                ))}
                            </div>
                        )}

                        {/* PA Covers */}
                        {paCovers.length > 0 && (
                            <CoverSubGroup
                                label={t(
                                    'motor.covers.paCovers',
                                    'Personal Accident Covers'
                                )}
                                addOns={paCovers}
                                selectedAddOns={selectedAddOns}
                                onToggle={onToggle}
                                addOnInputValues={addOnInputValues}
                                onAddOnInputChange={onAddOnInputChange}
                                productConfig={productConfig}
                                formValues={formValues}
                            />
                        )}

                        {/* Legal Liability Covers */}
                        {llCovers.length > 0 && (
                            <CoverSubGroup
                                label={t(
                                    'motor.covers.llCovers',
                                    'Legal Liability Covers'
                                )}
                                addOns={llCovers}
                                selectedAddOns={selectedAddOns}
                                onToggle={onToggle}
                                addOnInputValues={addOnInputValues}
                                onAddOnInputChange={onAddOnInputChange}
                                productConfig={productConfig}
                                formValues={formValues}
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

// ─── Sub-group helper ─────────────────────────────────────────────────────────

interface ICoverSubGroupProps {
    label: string
    addOns: IMotorAddOn[]
    selectedAddOns: string[]
    onToggle: (code: string) => void
    addOnInputValues: Record<string, Record<string, string>>
    onAddOnInputChange: (
        addOnCode: string,
        keyword: string,
        value: string
    ) => void
    productConfig?: ProductConfig | null
    formValues?: Record<string, string>
}

const CoverSubGroup: React.FC<ICoverSubGroupProps> = ({
    label,
    addOns,
    selectedAddOns,
    onToggle,
    addOnInputValues,
    onAddOnInputChange,
    productConfig,
    formValues,
}) => (
    <div>
        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
            {label}
        </p>
        <div className={ADDON_CARD_GRID_CLASS}>
            {addOns.map((addOn) => (
                <AddOnCard
                    key={addOn.addOnCode}
                    addOn={addOn}
                    isSelected={selectedAddOns.includes(addOn.addOnCode)}
                    onToggle={onToggle}
                    colorClass="indigo"
                    inputValues={addOnInputValues[addOn.addOnCode] ?? {}}
                    onInputChange={(kw, val) =>
                        onAddOnInputChange(addOn.addOnCode, kw, val)
                    }
                    productConfig={productConfig}
                    formValues={formValues}
                />
            ))}
        </div>
    </div>
)
