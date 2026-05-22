import React from 'react'
import { RHFDropdown } from '@/components/ui/form-inputs/rhf'

const ROOM_OPTIONS = [
    { label: 'General Ward', value: 'GENERAL_WARD' },
    { label: 'Shared Room', value: 'SHARED_ROOM' },
    { label: 'Single AC Room', value: 'SINGLE_AC' },
    { label: 'Deluxe Room', value: 'DELUXE' },
    { label: 'Suite', value: 'SUITE' },
]

export const RoomCategoryForm: React.FC = () => (
    <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            Current room category: Single AC Room. Select the new room
            entitlement.
        </p>
        <RHFDropdown
            name="newRoomCategory"
            label="New Room Category"
            options={ROOM_OPTIONS}
            required
        />
    </div>
)
