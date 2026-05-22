import React, { useState, useCallback, useMemo } from 'react'
import { useClaimActions } from '../hooks/useClaimActions'
import { SettlementHistory } from './SettlementHistory'
import { SettlementForm } from './SettlementForm'
import type { ClaimItem } from '@/services/claimService'

interface IClaimSettlementTabProps {
    claim: ClaimItem
    onSettlementSubmit?: () => void
}

const ClaimSettlementTab: React.FC<IClaimSettlementTabProps> = ({
    claim,
    onSettlementSubmit,
}) => {
    const { handleSaveSettlement, isProcessing } = useClaimActions()
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [settlementAmount, setSettlementAmount] = useState('')
    const [deductions, setDeductions] = useState('')
    const [payeeName, setPayeeName] = useState(
        claim.claimantdetails?.claimantname || ''
    )
    const [paymentMode, setPaymentMode] = useState('NEFT')
    const [accountNumber, setAccountNumber] = useState(
        claim.claimantdetails?.bankdetails?.accountnumber || ''
    )
    const [bankName, setBankName] = useState(
        claim.claimantdetails?.bankdetails?.bankname || ''
    )
    const [ifscCode, setIfscCode] = useState(
        claim.claimantdetails?.bankdetails?.ifsccode || ''
    )
    const [remarks, setRemarks] = useState('')

    const settlements = claim.settlements || []

    const netPayable = useMemo(() => {
        const amt = parseFloat(settlementAmount) || 0
        const ded = parseFloat(deductions) || 0
        return Math.max(amt - ded, 0)
    }, [settlementAmount, deductions])

    const handleSubmit = useCallback(async () => {
        if (
            !settlementAmount ||
            parseFloat(settlementAmount) <= 0 ||
            !payeeName ||
            !paymentMode
        )
            return
        const success = await handleSaveSettlement({
            claimId: claim.claimid,
            settlementAmount: parseFloat(settlementAmount),
            deductions: parseFloat(deductions) || 0,
            payeeName,
            paymentMode,
            bankDetails: { accountNumber, bankName, ifscCode },
            remarks,
        })
        if (success) {
            setIsFormOpen(false)
            setSettlementAmount('')
            setDeductions('')
            setRemarks('')
            onSettlementSubmit?.()
        }
    }, [
        claim.claimid,
        settlementAmount,
        deductions,
        payeeName,
        paymentMode,
        accountNumber,
        bankName,
        ifscCode,
        remarks,
        handleSaveSettlement,
        onSettlementSubmit,
    ])

    return (
        <div className="space-y-6">
            <SettlementHistory
                settlements={settlements}
                onNewSettlement={() => setIsFormOpen(!isFormOpen)}
            />

            {isFormOpen && (
                <SettlementForm
                    settlementAmount={settlementAmount}
                    deductions={deductions}
                    netPayable={netPayable}
                    payeeName={payeeName}
                    paymentMode={paymentMode}
                    accountNumber={accountNumber}
                    bankName={bankName}
                    ifscCode={ifscCode}
                    remarks={remarks}
                    isProcessing={isProcessing}
                    onSettlementAmountChange={setSettlementAmount}
                    onDeductionsChange={setDeductions}
                    onPayeeNameChange={setPayeeName}
                    onPaymentModeChange={setPaymentMode}
                    onAccountNumberChange={setAccountNumber}
                    onBankNameChange={setBankName}
                    onIfscCodeChange={setIfscCode}
                    onRemarksChange={setRemarks}
                    onCancel={() => setIsFormOpen(false)}
                    onSubmit={handleSubmit}
                />
            )}
        </div>
    )
}

export { ClaimSettlementTab }
