/**
 * Motor Vehicle Tag
 * Registration number + Make/Model badge component
 */
import { Car } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

import { useMotorAttribute } from '../hooks/queries/useMotorQueries'
import { MOTOR_ATTRIBUTE_TYPES, MOTOR_SEGMENT_CONFIG } from '../constants/motor'
import type { IMotorVehicleData, MotorSegment } from '../types/motor.types'

interface IMotorVehicleTagProps {
    quotationId: string
}

const MotorVehicleTag: React.FC<IMotorVehicleTagProps> = ({ quotationId }) => {
    const { t } = useTranslation()
    const { data, isLoading } = useMotorAttribute(
        quotationId,
        MOTOR_ATTRIBUTE_TYPES.VEHICLE_DATA
    )

    if (isLoading) {
        return (
            <div className="animate-pulse flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-200 dark:bg-slate-700 rounded-lg" />
                <div className="space-y-2">
                    <div className="h-4 w-32 bg-gray-200 dark:bg-slate-700 rounded" />
                    <div className="h-3 w-48 bg-gray-200 dark:bg-slate-700 rounded" />
                </div>
            </div>
        )
    }

    const vehicle = data as IMotorVehicleData | undefined
    const segmentConfig = vehicle?.segment
        ? MOTOR_SEGMENT_CONFIG[vehicle.segment as MotorSegment]
        : null

    return (
        <div className="flex items-start gap-4">
            {/* Segment icon */}
            <div className="p-2.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg shrink-0">
                <Car className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>

            <div className="min-w-0 flex-1">
                {/* Registration badge */}
                <div className="flex items-center gap-2 flex-wrap">
                    <span
                        className="inline-flex items-center px-3 py-1 rounded-md
                                     border-2 border-yellow-400 dark:border-yellow-500
                                     bg-yellow-50 dark:bg-yellow-900/20
                                     text-sm font-bold text-gray-900 dark:text-gray-100
                                     font-mono tracking-wider"
                    >
                        {vehicle?.registrationNumber ||
                            t('motor.vehicle.noReg', 'N/A')}
                    </span>
                    {segmentConfig && (
                        <span
                            className="text-xs font-medium text-gray-500 dark:text-gray-400 px-2 py-0.5
                                         bg-gray-100 dark:bg-slate-700 rounded-full"
                        >
                            {segmentConfig.label}
                        </span>
                    )}
                </div>

                {/* Make/Model */}
                <p className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                    {vehicle
                        ? `${vehicle.make} ${vehicle.model} ${vehicle.variant}`
                        : t(
                              'motor.vehicle.notFound',
                              'Vehicle details not available'
                          )}
                </p>

                {/* Year + Fuel */}
                {vehicle && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {vehicle.year} &bull; {vehicle.fuelType}
                        {vehicle.seatingCapacity
                            ? ` • ${vehicle.seatingCapacity} seats`
                            : ''}
                    </p>
                )}
            </div>
        </div>
    )
}

export { MotorVehicleTag }
