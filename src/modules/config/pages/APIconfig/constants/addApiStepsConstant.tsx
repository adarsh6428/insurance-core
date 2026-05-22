import type { Step } from '@/types/stepIndicator.types'
import { FileText, Database } from 'lucide-react'

export const ADD_API_STEPS: Step[] = [
    { id: 'general', label: 'General Details' },
    { id: 'datasource', label: 'Data Sources' },
]

export const ADD_API_STEP_ICONS: Record<string, React.ReactNode> = {
    general: <FileText className="w-4 h-4" />,
    datasource: <Database className="w-4 h-4" />,
}
