/**
 * MotorClaimIntimate
 * 5-step wizard for First Notice of Loss (FNOL) / claim intimation.
 */

import { ArrowLeft, ArrowRight, Check, FileText } from 'lucide-react'
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'
import { overridable } from '@/lib/overridable'
import { toast } from '@/utils/toast'

// ─── Types ────────────────────────────────────────────────────────────────────

interface FnolData {
    policyNumber: string
    dateOfLoss: string
    timeOfLoss: string
    natureOfLoss: string
}

interface IncidentData {
    location: string
    description: string
    policeComplaint: 'yes' | 'no'
    firNumber: string
    anyInjuries: 'yes' | 'no'
}

interface VehicleData {
    isVehicleDriveable: 'yes' | 'no'
    damageDescription: string
    preferredGarage: 'NETWORK' | 'OWN' | ''
    garageName: string
}

interface WizardFormData {
    fnol: FnolData
    incident: IncidentData
    vehicle: VehicleData
}

const INITIAL_FORM: WizardFormData = {
    fnol: {
        policyNumber: '',
        dateOfLoss: '',
        timeOfLoss: '',
        natureOfLoss: '',
    },
    incident: {
        location: '',
        description: '',
        policeComplaint: 'no',
        firNumber: '',
        anyInjuries: 'no',
    },
    vehicle: {
        isVehicleDriveable: 'no',
        damageDescription: '',
        preferredGarage: '',
        garageName: '',
    },
}

const NATURE_OF_LOSS_OPTIONS = [
    { value: 'OD_ACCIDENT', label: 'OD Accident' },
    { value: 'TP_ACCIDENT', label: 'TP Accident' },
    { value: 'THEFT', label: 'Theft' },
    { value: 'FIRE', label: 'Fire' },
    { value: 'FLOOD', label: 'Flood' },
]

const STEP_TITLES = [
    'Policy & Loss Info',
    'Incident Details',
    'Vehicle & Damage',
    'Documents',
    'Review & Submit',
]

// ─── Step Components ──────────────────────────────────────────────────────────

const StepFnol: React.FC<{
    data: FnolData
    onChange: (d: Partial<FnolData>) => void
}> = ({ data, onChange }) => (
    <div className="space-y-4">
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Policy Number <span className="text-red-500">*</span>
            </label>
            <input
                type="text"
                value={data.policyNumber}
                onChange={(e) => onChange({ policyNumber: e.target.value })}
                placeholder="e.g. POL000000001026"
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                           bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                           focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Date of Loss <span className="text-red-500">*</span>
                </label>
                <input
                    type="date"
                    value={data.dateOfLoss}
                    onChange={(e) => onChange({ dateOfLoss: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                               bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                               focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Time of Loss
                </label>
                <input
                    type="time"
                    value={data.timeOfLoss}
                    onChange={(e) => onChange({ timeOfLoss: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                               bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                               focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
            </div>
        </div>
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nature of Loss <span className="text-red-500">*</span>
            </label>
            <select
                value={data.natureOfLoss}
                onChange={(e) => onChange({ natureOfLoss: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                           bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                           focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
                <option value="">Select nature of loss</option>
                {NATURE_OF_LOSS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
        </div>
    </div>
)

const StepIncident: React.FC<{
    data: IncidentData
    onChange: (d: Partial<IncidentData>) => void
}> = ({ data, onChange }) => (
    <div className="space-y-4">
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Location of Incident <span className="text-red-500">*</span>
            </label>
            <input
                type="text"
                value={data.location}
                onChange={(e) => onChange({ location: e.target.value })}
                placeholder="e.g. Marine Lines, Mumbai"
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                           bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                           focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
        </div>
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description of Incident <span className="text-red-500">*</span>
            </label>
            <textarea
                rows={4}
                value={data.description}
                onChange={(e) => onChange({ description: e.target.value })}
                placeholder="Describe what happened..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                           bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                           focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
            />
        </div>
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Police Complaint Filed?
            </label>
            <div className="flex gap-4">
                {(['yes', 'no'] as const).map((v) => (
                    <label
                        key={v}
                        className="flex items-center gap-2 cursor-pointer"
                    >
                        <input
                            type="radio"
                            name="policeComplaint"
                            value={v}
                            checked={data.policeComplaint === v}
                            onChange={() => onChange({ policeComplaint: v })}
                            className="text-primary-600"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                            {v}
                        </span>
                    </label>
                ))}
            </div>
        </div>
        {data.policeComplaint === 'yes' && (
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    FIR Number
                </label>
                <input
                    type="text"
                    value={data.firNumber}
                    onChange={(e) => onChange({ firNumber: e.target.value })}
                    placeholder="Enter FIR number"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                               bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                               focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
            </div>
        )}
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Any Injuries?
            </label>
            <div className="flex gap-4">
                {(['yes', 'no'] as const).map((v) => (
                    <label
                        key={v}
                        className="flex items-center gap-2 cursor-pointer"
                    >
                        <input
                            type="radio"
                            name="anyInjuries"
                            value={v}
                            checked={data.anyInjuries === v}
                            onChange={() => onChange({ anyInjuries: v })}
                            className="text-primary-600"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                            {v}
                        </span>
                    </label>
                ))}
            </div>
        </div>
    </div>
)

const StepVehicle: React.FC<{
    data: VehicleData
    onChange: (d: Partial<VehicleData>) => void
}> = ({ data, onChange }) => (
    <div className="space-y-4">
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Is the vehicle driveable?
            </label>
            <div className="flex gap-4">
                {(['yes', 'no'] as const).map((v) => (
                    <label
                        key={v}
                        className="flex items-center gap-2 cursor-pointer"
                    >
                        <input
                            type="radio"
                            name="isVehicleDriveable"
                            value={v}
                            checked={data.isVehicleDriveable === v}
                            onChange={() => onChange({ isVehicleDriveable: v })}
                            className="text-primary-600"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                            {v}
                        </span>
                    </label>
                ))}
            </div>
        </div>
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Damage Description
            </label>
            <textarea
                rows={3}
                value={data.damageDescription}
                onChange={(e) =>
                    onChange({ damageDescription: e.target.value })
                }
                placeholder="Describe visible damage..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                           bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                           focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
            />
        </div>
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Preferred Garage Type
            </label>
            <select
                value={data.preferredGarage}
                onChange={(e) =>
                    onChange({
                        preferredGarage: e.target
                            .value as VehicleData['preferredGarage'],
                    })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                           bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                           focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
                <option value="">Select garage type</option>
                <option value="NETWORK">Network Garage</option>
                <option value="OWN">Own Garage</option>
            </select>
        </div>
        {data.preferredGarage && (
            <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Garage Name
                </label>
                <input
                    type="text"
                    value={data.garageName}
                    onChange={(e) => onChange({ garageName: e.target.value })}
                    placeholder="Enter garage name"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-slate-600
                               bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100
                               focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
            </div>
        )}
    </div>
)

const UPLOAD_DOCS = [
    'FIR Copy',
    'RC Copy',
    'Driving Licence Copy',
    'Damage Photos (1–5)',
]

const StepDocuments: React.FC = () => (
    <div className="space-y-3">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Please upload the following documents to support your claim.
        </p>
        {UPLOAD_DOCS.map((docLabel) => (
            <div
                key={docLabel}
                className="flex items-center gap-3 p-4 rounded-lg border-2 border-dashed
                           border-gray-200 dark:border-slate-600
                           hover:border-primary-400 dark:hover:border-primary-500
                           transition-colors cursor-pointer"
            >
                <div className="p-2 bg-gray-100 dark:bg-slate-700 rounded-lg shrink-0">
                    <FileText className="w-5 h-5 text-gray-400 dark:text-slate-500" />
                </div>
                <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {docLabel}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                        Click to upload or drag & drop
                    </p>
                </div>
            </div>
        ))}
    </div>
)

const StepReview: React.FC<{ data: WizardFormData }> = ({ data }) => {
    const rows: Array<{ label: string; value: string }> = [
        { label: 'Policy Number', value: data.fnol.policyNumber || '—' },
        { label: 'Date of Loss', value: data.fnol.dateOfLoss || '—' },
        { label: 'Time of Loss', value: data.fnol.timeOfLoss || '—' },
        {
            label: 'Nature of Loss',
            value: data.fnol.natureOfLoss?.replace(/_/g, ' ') || '—',
        },
        { label: 'Location', value: data.incident.location || '—' },
        {
            label: 'Police Complaint',
            value: data.incident.policeComplaint === 'yes' ? 'Yes' : 'No',
        },
        ...(data.incident.policeComplaint === 'yes'
            ? [{ label: 'FIR Number', value: data.incident.firNumber || '—' }]
            : []),
        {
            label: 'Any Injuries',
            value: data.incident.anyInjuries === 'yes' ? 'Yes' : 'No',
        },
        {
            label: 'Vehicle Driveable',
            value: data.vehicle.isVehicleDriveable === 'yes' ? 'Yes' : 'No',
        },
        { label: 'Garage Type', value: data.vehicle.preferredGarage || '—' },
        { label: 'Garage Name', value: data.vehicle.garageName || '—' },
    ]

    return (
        <div className="space-y-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">
                Please review all details before submitting.
            </p>
            <div className="bg-gray-50 dark:bg-slate-700/50 rounded-lg divide-y divide-gray-200 dark:divide-slate-600">
                {rows.map((row) => (
                    <div
                        key={row.label}
                        className="flex justify-between items-start px-4 py-3 gap-4"
                    >
                        <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0 w-36">
                            {row.label}
                        </span>
                        <span className="text-sm text-gray-900 dark:text-gray-100 text-right">
                            {row.value}
                        </span>
                    </div>
                ))}
            </div>
            {data.incident.description && (
                <div className="bg-gray-50 dark:bg-slate-700/50 rounded-lg p-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                        Incident Description
                    </p>
                    <p className="text-sm text-gray-900 dark:text-gray-100 leading-relaxed">
                        {data.incident.description}
                    </p>
                </div>
            )}
        </div>
    )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export const MotorClaimIntimate = overridable('MotorClaimIntimate', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const [step, setStep] = useState(1)
    const [formData, setFormData] = useState<WizardFormData>(INITIAL_FORM)

    const totalSteps = 5
    const progressPercent = (step / totalSteps) * 100

    const updateFnol = (d: Partial<FnolData>) =>
        setFormData((prev) => ({ ...prev, fnol: { ...prev.fnol, ...d } }))

    const updateIncident = (d: Partial<IncidentData>) =>
        setFormData((prev) => ({
            ...prev,
            incident: { ...prev.incident, ...d },
        }))

    const updateVehicle = (d: Partial<VehicleData>) =>
        setFormData((prev) => ({ ...prev, vehicle: { ...prev.vehicle, ...d } }))

    const handleNext = () => {
        if (step < totalSteps) setStep((s) => s + 1)
    }

    const handleBack = () => {
        if (step > 1) setStep((s) => s - 1)
    }

    const handleSubmit = () => {
        const claimRef = `CLM-2026-${String(Math.floor(10000 + Math.random() * 90000))}`
        toast.success(
            `${t('motor.claims.intimate.success', 'Claim reference')} ${claimRef} ${t('motor.claims.intimate.generated', 'generated successfully')}`
        )
        navigate('/product/motor/claims')
    }

    return (
        <ErrorBoundary label="Motor Claim Intimate">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Back navigation */}
                <button
                    type="button"
                    onClick={() => navigate('/product/motor/claims')}
                    className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400
                               hover:text-gray-900 dark:hover:text-gray-100 mb-4 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('motor.claims.intimate.backToClaims', 'Back to Claims')}
                </button>

                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                        {t('motor.claims.intimate.title', 'Intimate New Claim')}
                    </h1>
                    <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                        {t(
                            'motor.claims.intimate.stepIndicator',
                            `Step ${step} of ${totalSteps}:`
                        )}{' '}
                        {STEP_TITLES[step - 1]}
                    </p>
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 bg-gray-200 dark:bg-slate-700 rounded-full mb-8 overflow-hidden">
                    <div
                        className="h-full bg-primary-600 dark:bg-primary-500 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>

                {/* Step Content */}
                <div className="max-w-2xl">
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 mb-6">
                        <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-5">
                            {STEP_TITLES[step - 1]}
                        </h2>

                        {step === 1 && (
                            <StepFnol
                                data={formData.fnol}
                                onChange={updateFnol}
                            />
                        )}
                        {step === 2 && (
                            <StepIncident
                                data={formData.incident}
                                onChange={updateIncident}
                            />
                        )}
                        {step === 3 && (
                            <StepVehicle
                                data={formData.vehicle}
                                onChange={updateVehicle}
                            />
                        )}
                        {step === 4 && <StepDocuments />}
                        {step === 5 && <StepReview data={formData} />}
                    </div>

                    {/* Navigation */}
                    <div className="flex justify-between items-center">
                        <button
                            type="button"
                            onClick={handleBack}
                            disabled={step === 1}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                                       bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600
                                       text-gray-700 dark:text-gray-300
                                       hover:bg-gray-50 dark:hover:bg-slate-700
                                       disabled:opacity-40 disabled:cursor-not-allowed
                                       transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            {t('motor.claims.intimate.back', 'Back')}
                        </button>

                        {step < totalSteps ? (
                            <button
                                type="button"
                                onClick={handleNext}
                                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium
                                           bg-primary-600 hover:bg-primary-700
                                           dark:bg-primary-500 dark:hover:bg-primary-600
                                           text-white transition-colors"
                            >
                                {t('motor.claims.intimate.next', 'Next')}
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSubmit}
                                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium
                                           bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                            >
                                <Check className="w-4 h-4" />
                                {t(
                                    'motor.claims.intimate.submit',
                                    'Submit Claim'
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </ErrorBoundary>
    )
})
