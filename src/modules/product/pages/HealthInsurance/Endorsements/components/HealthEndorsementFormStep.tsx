/**
 * HealthEndorsementFormStep
 * Wizard step 2: split layout with current-values panel (left) and form (right).
 */
import React, { useEffect } from 'react'
import { FormProvider, useForm, type FieldValues } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Calculator } from 'lucide-react'

import type { HealthEndorsementType } from '../../types/health.types'
import { HEALTH_ENDORSEMENT_TYPE_CONFIG } from '../constants/healthEndorsementCreate.constants'
import {
    getSchemaForType,
    getDefaultsForType,
} from '../schemas/healthEndorsement.schema'
import type { IHealthEndorsementPremiumResult } from '../hooks/useHealthEndorsementCreate'

import { HealthCurrentValues } from './HealthCurrentValues'
import { HealthPremiumImpactPanel } from './HealthPremiumImpactPanel'
import { MemberAdditionForm } from './forms/MemberAdditionForm'
import { MemberDeletionForm } from './forms/MemberDeletionForm'
import {
    SumInsuredEnhancementForm,
    SumInsuredReductionForm,
} from './forms/SumInsuredForm'
import { PlanUpgradeForm, PlanDowngradeForm } from './forms/PlanChangeForm'
import { RoomCategoryForm } from './forms/RoomCategoryForm'
import { ZoneChangeForm } from './forms/ZoneChangeForm'
import { AddressChangeForm } from './forms/AddressChangeForm'
import { NameCorrectionForm } from './forms/NameCorrectionForm'
import { NomineeChangeForm } from './forms/NomineeChangeForm'
import { ContactUpdateForm } from './forms/ContactUpdateForm'

export interface IHealthEndorsementFormStepProps {
    type: HealthEndorsementType
    premiumResult: IHealthEndorsementPremiumResult | null
    isPremiumCalculating: boolean
    onCalculatePremium: (values: Record<string, unknown>) => void
    onFormChange: (
        isValid: boolean,
        getValues: () => Record<string, unknown>
    ) => void
}

export const HealthEndorsementFormStep: React.FC<
    IHealthEndorsementFormStepProps
> = ({
    type,
    premiumResult,
    isPremiumCalculating,
    onCalculatePremium,
    onFormChange,
}) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const form = useForm<FieldValues>({
        resolver: zodResolver(getSchemaForType(type) as any) as any,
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

    const typeConfig = HEALTH_ENDORSEMENT_TYPE_CONFIG[type]

    return (
        <FormProvider {...form}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: current policy values */}
                <HealthCurrentValues type={type} />

                {/* Right: form + premium */}
                <div className="space-y-5">
                    <div className="space-y-4">{renderForm(type)}</div>

                    {typeConfig.hasPremiumImpact && (
                        <div className="space-y-1.5">
                            <button
                                type="button"
                                onClick={handleSubmit((values) =>
                                    onCalculatePremium(
                                        values as Record<string, unknown>
                                    )
                                )}
                                disabled={isPremiumCalculating}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                                           bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600
                                           text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors
                                           disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Calculator className="w-4 h-4" />
                                {isPremiumCalculating
                                    ? 'Calculating…'
                                    : 'Calculate Premium Impact'}
                            </button>
                            {!premiumResult && (
                                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                                    Premium will be auto-calculated when
                                    proceeding to review if not calculated here.
                                </p>
                            )}
                        </div>
                    )}

                    <HealthPremiumImpactPanel
                        result={premiumResult}
                        isCalculating={isPremiumCalculating}
                    />
                </div>
            </div>
        </FormProvider>
    )
}

function renderForm(type: HealthEndorsementType): React.ReactNode {
    switch (type) {
        case 'MEMBER_ADDITION':
            return <MemberAdditionForm />
        case 'MEMBER_DELETION':
            return <MemberDeletionForm />
        case 'SUM_INSURED_ENHANCEMENT':
            return <SumInsuredEnhancementForm />
        case 'SUM_INSURED_REDUCTION':
            return <SumInsuredReductionForm />
        case 'PLAN_UPGRADE':
            return <PlanUpgradeForm />
        case 'PLAN_DOWNGRADE':
            return <PlanDowngradeForm />
        case 'ROOM_CATEGORY_CHANGE':
            return <RoomCategoryForm />
        case 'ZONE_CHANGE':
            return <ZoneChangeForm />
        case 'ADDRESS_CHANGE':
            return <AddressChangeForm />
        case 'NAME_CORRECTION':
            return <NameCorrectionForm />
        case 'NOMINEE_CHANGE':
            return <NomineeChangeForm />
        case 'CONTACT_UPDATE':
            return <ContactUpdateForm />
    }
}
