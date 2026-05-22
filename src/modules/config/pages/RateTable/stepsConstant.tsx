import type { Step } from '@/types/stepIndicator.types'
import { ArrowUpDown, FileText, Upload } from 'lucide-react'

// steps array
export const STEPS: Step[] = [
    { id: 'select-template', label: 'Select Template / Add Fields' },
    { id: 'sequence-fields', label: 'Sequence Fields' },
    { id: 'upload-data', label: 'Upload Data' },
]

// icon mapping for card view accordion headers
export const STEP_ICONS: Record<string, React.ReactNode> = {
    'select-template': <FileText className="w-4 h-4" />,
    'sequence-fields': <ArrowUpDown className="w-4 h-4" />,
    'upload-data': <Upload className="w-4 h-4" />,
}
