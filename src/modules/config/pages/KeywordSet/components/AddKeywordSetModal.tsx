/**
 * AddKeywordSetModal — Modal with a single text field to create a new keyword group name.
 * Calls UpsertMasterKeywordValue with keyword = "KEYWORDGROUPNAMES".
 */

import { useState, useEffect, useCallback } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { useTranslation } from '@/context/LanguageContext'
import { PlusCircle } from 'lucide-react'

interface AddKeywordSetModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (name: string) => void
    isSaving: boolean
}

export function AddKeywordSetModal({
    isOpen,
    onClose,
    onSave,
    isSaving,
}: AddKeywordSetModalProps) {
    const { t } = useTranslation()
    const [name, setName] = useState('')

    useEffect(() => {
        if (isOpen) setName('')
    }, [isOpen])

    const handleSave = useCallback(() => {
        const trimmed = name.trim()
        if (!trimmed) return
        onSave(trimmed)
    }, [name, onSave])

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            icon={<PlusCircle className="w-5 h-5" />}
            title={t('config.keywordSet.addSet', 'Add Keyword Set')}
            size="sm"
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        loading={isSaving}
                        disabled={!name.trim()}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            <div className="p-4">
                <Input
                    label={t(
                        'config.keywordSet.keywordSetName',
                        'Keyword Set Name'
                    )}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t(
                        'config.keywordSet.enterName',
                        'Enter keyword set name'
                    )}
                    disabled={isSaving}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSave()
                    }}
                />
            </div>
        </Modal>
    )
}
