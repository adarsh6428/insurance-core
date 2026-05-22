import React from 'react'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'

export const ContactUpdateForm: React.FC = () => (
    <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Current mobile: 9876543210, email: arjun.mehta@email.com. Enter
            updated contact details.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <RHFTextInput
                name="newMobile"
                label="New Mobile Number"
                required
                transform={(v) => v.replace(/\D/g, '').slice(0, 10)}
            />
            <RHFTextInput name="newEmail" label="New Email Address" required />
        </div>
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-xs text-blue-700 dark:text-blue-400">
            OTP verification will be sent to both new mobile and email for
            confirmation.
        </div>
    </div>
)
