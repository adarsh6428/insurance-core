import React, { useState, useEffect } from 'react'
import { Rocket } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/form-inputs/Select'
import type { IDropdownOption } from '@modules/config/types/ADMIN/dbExport.types'

// ============ PROPS ============

interface IDirectDeployModalProps {
    /** Controls modal visibility */
    isOpen: boolean
    /** Called when the modal should close (X button, backdrop click, or Cancel) */
    onClose: () => void
    /** Called with the selected deployment server when the user clicks Deploy */
    onDeploy: (deploymentServer: string) => void
    /** Regcode options fetched from the regcode master (same source used in DataChangesTab) */
    regcodeOptions: IDropdownOption[]
    /** Whether a deploy action is currently in progress — drives the loading state on the Deploy button */
    isDeploying?: boolean
}

// ============ COMPONENT ============

/**
 * DirectDeployModal
 *
 * Shown when the user clicks "Direct Deploy" in the Data Changes tab.
 * Presents a regcode dropdown so the user can pick the target environment,
 * then confirms with the "Deploy" button.
 *
 * Behaviour:
 *  - Closes on backdrop click, X button, or Cancel
 *  - Deploy button is disabled until a regcode is selected
 *  - Resets the selected regcode whenever the modal closes
 *  - Actual API call is delegated to the parent via `onDeploy` (integrated in useDBExport)
 */
const DirectDeployModal: React.FC<IDirectDeployModalProps> = ({
    isOpen,
    onClose,
    onDeploy,
    regcodeOptions,
    isDeploying = false,
}) => {
    // ── Local state: selected regcode ────────────────────────────────────────
    const [selectedRegcode, setSelectedRegcode] = useState<string>('')

    // Reset regcode selection every time the modal closes
    useEffect(() => {
        if (!isOpen) setSelectedRegcode('')
    }, [isOpen])

    // ── Handler: deploy button click ─────────────────────────────────────────
    const handleDeploy = () => {
        onDeploy(selectedRegcode)
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Direct Deploy"
            size="sm"
            // Allow closing by clicking outside the modal
            closeOnBackdropClick
            footer={
                <div className="flex justify-end gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={isDeploying}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleDeploy}
                        loading={isDeploying}
                        // Deploy is only available once a regcode is selected
                        disabled={!selectedRegcode || isDeploying}
                    >
                        <Rocket className="w-3.5 h-3.5 mr-1.5" />
                        Deploy
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                {/* Instruction text */}
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Select the target regcode to deploy the changes to the
                    target environment.
                </p>

                {/*
                 * Regcode dropdown
                 * Options are sourced from the regcode master — same list used
                 * by the Entity Filters section in DataChangesTab.
                 */}
                <Select
                    label="Regcode"
                    value={selectedRegcode}
                    onChange={(v) =>
                        setSelectedRegcode(v != null ? String(v) : '')
                    }
                    options={regcodeOptions}
                    placeholder="Select regcode..."
                    clearable
                />
            </div>
        </Modal>
    )
}

export { DirectDeployModal }
