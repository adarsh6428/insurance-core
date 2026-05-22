/**
 * Vehicle Search Card
 * RC number input → API lookup → auto-fill of Make/Model/Variant/Year/Fuel/Seats
 */
import { Loader2, Search } from 'lucide-react'
import React, { useCallback, useEffect, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { AccordionItem } from '@/components/ui/Accordion'

import { useMotorMakeModels } from '../../hooks/queries/useMotorQueries'
import { motorVehicleService } from '../../services/motorVehicleService'
import type { IMotorVehicleData } from '../../types/motor.types'

// Dev-time default RC numbers per segment — used to pre-fill the RC input field
const DEFAULT_RC_BY_SUBLOB: Record<string, string> = {
    FOURWHEELER: 'MH12AB1234',
    TWOWHEELER: 'MH01AC5678',
    PCV: 'MH04CD1234',
    GCV: 'MH09EF5678',
}

interface IVehicleSearchCardProps {
    vehicleData: Partial<IMotorVehicleData>
    lob: string
    sublob: string
    onVehicleFound: (data: Partial<IMotorVehicleData>) => void
}

const VehicleSearchCard: React.FC<IVehicleSearchCardProps> = ({
    vehicleData,
    lob,
    sublob,
    onVehicleFound,
}) => {
    const { t } = useTranslation()

    // RC lookup state
    const [rcInput, setRcInput] = useState(
        vehicleData.registrationNumber ??
            DEFAULT_RC_BY_SUBLOB[sublob] ??
            'MH12AB1234'
    )
    const [isLooking, setIsLooking] = useState(false)
    const [lookupError, setLookupError] = useState<string | null>(null)
    const [showManual, setShowManual] = useState(false)
    const [hasLookupSucceeded, setHasLookupSucceeded] = useState(false)

    // Manual entry state
    const [selectedMakeCode, setSelectedMakeCode] = useState('')
    const [selectedModelCode, setSelectedModelCode] = useState('')
    const [selectedVariantCode, setSelectedVariantCode] = useState('')
    const [vehicleYear, setVehicleYear] = useState('')
    const [isComputingIDV, setIsComputingIDV] = useState(false)

    // Reset RC input and lookup state when the segment (sublob) changes.
    // Also syncs the default RC to parent form so canGoNext works without clicking Find Vehicle.
    useEffect(() => {
        if (!sublob) return
        const newRc = DEFAULT_RC_BY_SUBLOB[sublob] ?? 'MH12AB1234'
        setRcInput(newRc)
        setHasLookupSucceeded(false)
        setLookupError(null)
        onVehicleFound({ registrationNumber: newRc })
    }, [sublob, onVehicleFound])

    const { data: makeModels, isLoading: makeModelsLoading } =
        useMotorMakeModels(lob, sublob, !!lob && !!sublob && showManual)

    const currentYear = new Date().getFullYear()

    const selectedMake = makeModels?.find(
        (m) => m.makeCode === selectedMakeCode
    )
    const models = selectedMake?.models ?? []
    const selectedModel = models.find((m) => m.modelCode === selectedModelCode)
    const variants = selectedModel?.variants ?? []

    const handleManualConfirm = useCallback(async () => {
        const make = makeModels?.find((m) => m.makeCode === selectedMakeCode)
        const model = make?.models.find(
            (m) => m.modelCode === selectedModelCode
        )
        const variant = model?.variants.find(
            (v) => v.variantCode === selectedVariantCode
        )
        if (!make || !model || !variant || !vehicleYear || !lob || !sublob)
            return

        setIsComputingIDV(true)
        try {
            const idvResult = await motorVehicleService.computeIDV({
                makeCode: selectedMakeCode,
                modelCode: selectedModelCode,
                variantCode: selectedVariantCode,
                year: Number(vehicleYear),
                segment: vehicleData.segment!,
            })
            onVehicleFound({
                registrationNumber: rcInput,
                make: make.makeName,
                model: model.modelName,
                variant: variant.variantName,
                fuelType: variant.fuelType,
                seatingCapacity: variant.seatingCapacity,
                year: Number(vehicleYear),
                makeCode: selectedMake?.makeCode,
                modelCode: selectedModel?.modelCode,
                variantCode: variant.variantCode,
                idvMin: idvResult.minIDV,
                idvMax: idvResult.maxIDV,
                idvRecommended: idvResult.recommendedIDV,
            })
        } catch {
            onVehicleFound({
                registrationNumber: rcInput,
                make: make.makeName,
                model: model.modelName,
                variant: variant.variantName,
                fuelType: variant.fuelType,
                seatingCapacity: variant.seatingCapacity,
                year: Number(vehicleYear),
                makeCode: selectedMake?.makeCode,
                modelCode: selectedModel?.modelCode,
                variantCode: variant.variantCode,
            })
        } finally {
            setIsComputingIDV(false)
        }
        setHasLookupSucceeded(true)
        setShowManual(false)
    }, [
        makeModels,
        selectedMakeCode,
        selectedModelCode,
        selectedVariantCode,
        vehicleYear,
        lob,
        sublob,
        rcInput,
        onVehicleFound,
    ])

    const handleLookup = useCallback(async () => {
        if (!rcInput.trim()) return
        setIsLooking(true)
        setLookupError(null)
        try {
            const result = await motorVehicleService.lookupVehicleByRC(
                rcInput.trim().toUpperCase(),
                sublob
            )
            setHasLookupSucceeded(true)
            onVehicleFound({
                registrationNumber: result.registrationNumber,
                segment: result.segment,
                make: result.make,
                model: result.model,
                variant: result.variant,
                year: result.year,
                fuelType: result.fuelType,
                seatingCapacity: result.seatingCapacity,
                chassisNumber: result.chassisNumber,
                engineNumber: result.engineNumber,
                makeCode: result.makeCode,
                modelCode: result.modelCode,
                variantCode: result.variantCode,
                rtoLocationCode: result.rtoLocationCode,
                idvMin: result.idvRange?.min,
                idvMax: result.idvRange?.max,
                idvRecommended: result.idvRange?.recommended,
            })
        } catch {
            setLookupError(
                t(
                    'motor.vehicle.lookupError',
                    'Could not find vehicle. Please enter details manually.'
                )
            )
            setShowManual(true)
        } finally {
            setIsLooking(false)
        }
    }, [rcInput, onVehicleFound, t])

    return (
        <div className="space-y-4">
            {/* RC Number Input */}
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {t('motor.vehicle.rcNumber', 'Registration Number')}
                </label>
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={rcInput}
                        onChange={(e) => {
                            const val = e.target.value.toUpperCase()
                            setRcInput(val)
                            onVehicleFound({ registrationNumber: val })
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
                        placeholder={t(
                            'motor.vehicle.rcPlaceholder',
                            'e.g. MH12AB1234'
                        )}
                        className="flex-1 px-3 py-2.5 rounded-lg border border-gray-300 dark:border-slate-600
                                   bg-white dark:bg-slate-800
                                   text-gray-900 dark:text-gray-100
                                   placeholder-gray-400 dark:placeholder-gray-500
                                   font-mono tracking-wider text-sm
                                   focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                    <button
                        type="button"
                        onClick={handleLookup}
                        disabled={isLooking || !rcInput.trim()}
                        className="px-4 py-2.5 rounded-lg
                                   bg-primary-600 hover:bg-primary-700
                                   dark:bg-primary-500 dark:hover:bg-primary-600
                                   text-white text-sm font-medium
                                   flex items-center gap-2 transition-colors
                                   disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isLooking ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Search className="w-4 h-4" />
                        )}
                        {t('motor.vehicle.findVehicle', 'Find Vehicle')}
                    </button>
                </div>
                {lookupError && (
                    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                        {lookupError}
                    </p>
                )}
            </div>

            {/* Auto-filled vehicle details skeleton / result */}
            {isLooking && (
                <div className="animate-pulse rounded-xl border border-gray-200 dark:border-slate-700 p-4 space-y-3">
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="h-4 bg-gray-200 dark:bg-slate-700 rounded"
                        />
                    ))}
                </div>
            )}

            {hasLookupSucceeded && !isLooking && (
                <div
                    className="rounded-xl border border-green-200 dark:border-green-800
                                bg-green-50 dark:bg-green-900/10 p-4"
                >
                    <p className="text-xs font-semibold text-green-700 dark:text-green-400 mb-3 uppercase tracking-wide">
                        {t(
                            'motor.vehicle.autoFilled',
                            'Vehicle Found — Auto-filled'
                        )}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { label: 'Make', value: vehicleData.make },
                            { label: 'Model', value: vehicleData.model },
                            { label: 'Variant', value: vehicleData.variant },
                            {
                                label: 'Year',
                                value: vehicleData.year?.toString(),
                            },
                            { label: 'Fuel', value: vehicleData.fuelType },
                            {
                                label: 'Seats',
                                value: vehicleData.seatingCapacity?.toString(),
                            },
                        ].map(({ label, value }) => (
                            <div key={label}>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {label}
                                </p>
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                    {value ?? '—'}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Manual entry accordion */}
            <AccordionItem
                id="manual-entry"
                isOpen={showManual}
                onToggle={() => setShowManual((v) => !v)}
                header={
                    <span className="text-sm text-primary-600 dark:text-primary-400 font-medium">
                        {t(
                            'motor.vehicle.enterManually',
                            'Enter vehicle details manually'
                        )}
                    </span>
                }
                bodyClassName="rounded-xl border border-gray-200 dark:border-slate-700 p-4 mt-2"
            >
                {!lob || !sublob ? (
                    <p className="text-sm text-amber-600 dark:text-amber-400">
                        {t(
                            'motor.vehicle.selectSegmentFirst',
                            'Please select a vehicle type above first.'
                        )}
                    </p>
                ) : (
                    <div className="space-y-3">
                        {/* Make */}
                        <select
                            value={selectedMakeCode}
                            onChange={(e) => {
                                setSelectedMakeCode(e.target.value)
                                setSelectedModelCode('')
                                setSelectedVariantCode('')
                            }}
                            disabled={makeModelsLoading || !makeModels?.length}
                            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 dark:border-slate-600
                                       bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100
                                       text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                                       disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <option value="">
                                {makeModelsLoading
                                    ? 'Loading makes...'
                                    : 'Select Make'}
                            </option>
                            {makeModels?.map((m) => (
                                <option key={m.makeCode} value={m.makeCode}>
                                    {m.makeName}
                                </option>
                            ))}
                        </select>

                        {/* Model */}
                        <select
                            value={selectedModelCode}
                            onChange={(e) => {
                                setSelectedModelCode(e.target.value)
                                setSelectedVariantCode('')
                            }}
                            disabled={!selectedMakeCode}
                            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 dark:border-slate-600
                                       bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100
                                       text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                                       disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <option value="">Select Model</option>
                            {models.map((m) => (
                                <option key={m.modelCode} value={m.modelCode}>
                                    {m.modelName}
                                </option>
                            ))}
                        </select>

                        {/* Variant */}
                        <select
                            value={selectedVariantCode}
                            onChange={(e) =>
                                setSelectedVariantCode(e.target.value)
                            }
                            disabled={!selectedModelCode}
                            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 dark:border-slate-600
                                       bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100
                                       text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                                       disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <option value="">Select Variant</option>
                            {variants.map((v) => (
                                <option
                                    key={v.variantCode}
                                    value={v.variantCode}
                                >
                                    {v.variantName} ({v.fuelType})
                                </option>
                            ))}
                        </select>

                        {/* Year */}
                        {selectedVariantCode && (
                            <input
                                type="number"
                                min={1990}
                                max={currentYear}
                                value={vehicleYear}
                                onChange={(e) => setVehicleYear(e.target.value)}
                                placeholder="Manufacturing Year"
                                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 dark:border-slate-600
                                           bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100
                                           text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                        )}

                        {/* Confirm */}
                        {selectedVariantCode && vehicleYear && (
                            <button
                                type="button"
                                onClick={handleManualConfirm}
                                disabled={isComputingIDV}
                                className="w-full px-4 py-2.5 rounded-lg
                                           bg-primary-600 hover:bg-primary-700
                                           dark:bg-primary-500 dark:hover:bg-primary-600
                                           text-white text-sm font-medium
                                           flex items-center justify-center gap-2 transition-colors
                                           disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isComputingIDV && (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                )}
                                {t(
                                    'motor.vehicle.confirmVehicle',
                                    'Confirm Vehicle'
                                )}
                            </button>
                        )}
                    </div>
                )}
            </AccordionItem>
        </div>
    )
}

export { VehicleSearchCard }
