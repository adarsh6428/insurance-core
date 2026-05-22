import React from 'react'
import {
    RHFTextInput,
    RHFDateInput,
    RHFTextarea,
    RHFCheckbox,
} from '@/components/ui/form-inputs/rhf'

interface IHypothecationFormProps {
    mode: 'ADD' | 'CHANGE' | 'REMOVE'
}

const AddChangeFields: React.FC = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <RHFTextInput
            name="bankName"
            label="Bank Name"
            required
            placeholder="e.g. HDFC Bank Ltd"
        />
        <RHFTextInput
            name="branchName"
            label="Branch Name"
            required
            placeholder="Branch name"
        />
        <RHFTextInput
            name="loanAccountNo"
            label="Loan Account No"
            required
            placeholder="Loan account number"
        />
        <RHFDateInput
            name="agreementDate"
            label="Agreement Date"
            storeAsString
            required
        />
        <RHFTextInput
            name="financeCity"
            label="Finance City"
            required
            placeholder="City where loan originated"
        />
    </div>
)

const RemoveFields: React.FC = () => (
    <div className="space-y-4">
        <RHFTextarea
            name="removalReason"
            label="Reason for Removal"
            rows={3}
            required
            placeholder="e.g. Loan fully repaid — NOC received from bank"
        />
        <RHFCheckbox
            name="nocAcknowledged"
            label="I confirm that the No-Objection Certificate (NOC) from the financier has been received and verified."
        />
    </div>
)

export const HypothecationForm: React.FC<IHypothecationFormProps> = ({
    mode,
}) => {
    if (mode === 'REMOVE') return <RemoveFields />
    return <AddChangeFields />
}
