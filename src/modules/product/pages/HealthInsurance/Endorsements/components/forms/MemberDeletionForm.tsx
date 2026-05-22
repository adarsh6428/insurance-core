import React from 'react'
import { RHFDropdown } from '@/components/ui/form-inputs/rhf'

import { DEMO_CREATE_POLICY } from '../../constants/healthEndorsementCreate.constants'

const MEMBER_OPTIONS = DEMO_CREATE_POLICY.members.map((m) => ({
    label: `${m.name} (${m.relationship}, Age ${m.age})`,
    value: m.name,
}))

const REASON_OPTIONS = [
    {
        label: 'Age limit crossed (above 25 for dependent child)',
        value: 'AGE_LIMIT',
    },
    { label: 'Member obtained separate policy', value: 'SEPARATE_POLICY' },
    { label: 'Divorce / separation', value: 'DIVORCE' },
    { label: 'Other', value: 'OTHER' },
]

export const MemberDeletionForm: React.FC = () => (
    <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Select the member to remove from the policy. Pro-rata refund will be
            calculated.
        </p>
        <RHFDropdown
            name="memberToDelete"
            label="Member to Remove"
            options={MEMBER_OPTIONS}
            required
        />
        <RHFDropdown
            name="deletionReason"
            label="Reason for Deletion"
            options={REASON_OPTIONS}
            required
        />
    </div>
)
