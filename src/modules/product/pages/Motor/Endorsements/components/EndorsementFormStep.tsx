/**
 * EndorsementFormStep
 * Wizard step 2: split layout with current-values panel (left) and form (right).
 *
 * Pitfall: step2GetValues in parent MUST use useRef, not useState.
 * React treats a function passed to useState as a lazy initializer and calls it
 * immediately — which would invoke getValues() instead of storing the reference.
 *
 * Type cast note: useForm is called with FieldValues (dynamic schema registry pattern).
 * Each child form component uses useFormContext<FieldValues>() through RHF wrappers,
 * which is safe because FieldValues = Record<string, unknown>.
 */
import React, { useEffect } from 'react'
import { FormProvider, useForm, type FieldValues } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Calculator } from 'lucide-react'

import type { MotorEndorsementType } from '../../types/motor.types'
import { ENDORSEMENT_TYPE_CONFIG } from '../constants/endorsement.constants'
import {
    getSchemaForType,
    getDefaultsForType,
} from '../schemas/endorsement.schema'
import type { IEndorsementPremiumResult } from '../hooks/useMotorEndorsement'

import { EndorsementCurrentValues } from './EndorsementCurrentValues'
import { EndorsementPremiumImpactPanel } from './EndorsementPremiumImpactPanel'
import { AddressChangeForm } from './forms/AddressChangeForm'
import { NameChangeForm } from './forms/NameChangeForm'
import { NomineeChangeForm } from './forms/NomineeChangeForm'
import { IDVRevisionForm } from './forms/IDVRevisionForm'
import { NCBCorrectionForm } from './forms/NCBCorrectionForm'
import { AddOnChangeForm } from './forms/AddOnChangeForm'
import { CoverTypeChangeForm } from './forms/CoverTypeChangeForm'
import { HypothecationForm } from './forms/HypothecationForm'
import { VehicleDetailsForm } from './forms/VehicleDetailsForm'
import { CNGKitForm } from './forms/CNGKitForm'
import { GVWRevisionForm } from './forms/GVWRevisionForm'

export interface IEndorsementFormStepProps {
    type: MotorEndorsementType
    premiumResult: IEndorsementPremiumResult | null
    isPremiumCalculating: boolean
    onCalculatePremium: (values: Record<string, unknown>) => void
    onFormChange: (
        isValid: boolean,
        getValues: () => Record<string, unknown>
    ) => void
}

export const EndorsementFormStep: React.FC<IEndorsementFormStepProps> = ({
    type,
    premiumResult,
    isPremiumCalculating,
    onCalculatePremium,
    onFormChange,
}) => {
    // Cast to FieldValues — legitimate at the dynamic schema registry junction.
    // Each form component reads the context via useFormContext<FieldValues>()
    // through RHF wrappers, so all field reads are safe at runtime.
    const form = useForm<FieldValues>({
        resolver: zodResolver(getSchemaForType(type)),
        defaultValues: getDefaultsForType(type) as FieldValues,
        mode: 'onChange',
    })

    const {
        formState: { isValid },
        handleSubmit,
        getValues,
    } = form

    useEffect(() => {
        onFormChange(isValid, () => getValues() as Record<string, unknown>)
    }, [isValid, getValues, onFormChange])

    const typeConfig = ENDORSEMENT_TYPE_CONFIG[type]

    return (
        <FormProvider {...form}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: current policy values */}
                <EndorsementCurrentValues type={type} />

                {/* Right: form + premium */}
                <div className="space-y-5">
                    <div className="space-y-4">{renderForm(type)}</div>

                    {typeConfig.hasPremiumImpact && (
                        <button
                            type="button"
                            onClick={handleSubmit((values) =>
                                onCalculatePremium(
                                    values as Record<string, unknown>
                                )
                            )}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                                       bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600
                                       text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors"
                        >
                            <Calculator className="w-4 h-4" />
                            Calculate Premium Impact
                        </button>
                    )}

                    <EndorsementPremiumImpactPanel
                        result={premiumResult}
                        isCalculating={isPremiumCalculating}
                    />
                </div>
            </div>
        </FormProvider>
    )
}

function renderForm(type: MotorEndorsementType): React.ReactNode {
    switch (type) {
        case 'ADDRESS_CHANGE':
            return <AddressChangeForm />
        case 'NAME_CHANGE':
            return <NameChangeForm />
        case 'NOMINEE_CHANGE':
            return <NomineeChangeForm />
        case 'IDV_REVISION':
            return <IDVRevisionForm />
        case 'NCB_CORRECTION':
            return <NCBCorrectionForm />
        case 'ADD_ON_CHANGE':
            return <AddOnChangeForm />
        case 'COVER_TYPE_CHANGE':
            return <CoverTypeChangeForm />
        case 'HYPOTHECATION_ADD':
            return <HypothecationForm mode="ADD" />
        case 'HYPOTHECATION_CHANGE':
            return <HypothecationForm mode="CHANGE" />
        case 'HYPOTHECATION_REMOVE':
            return <HypothecationForm mode="REMOVE" />
        case 'VEHICLE_DETAILS':
            return <VehicleDetailsForm />
        case 'CNG_KIT_ADDITION':
            return <CNGKitForm />
        case 'GVW_REVISION':
            return <GVWRevisionForm />
    }
}
