/**
 * GHI Wizard Configuration
 * Defines wizard steps, sections, and sub-step tabs
 */
import { Users, History, Layers, CheckCircle, CreditCard, Award } from 'lucide-react'
import type { StepDefinition } from '@nvest-solutions/common-react-components'
import { GHI_WIZARD_STEPS } from '../../constants/ghi'

/**
 * Build GHI wizard step definitions
 * SubSteps are string labels displayed as tabs by BaseQuoteWizard.
 */
export function getGHIWizardSteps(
    t: (key: string, defaultValue: string) => string
): StepDefinition[] {
    return [
        // Step 1: Proposer (RM/IMD, Client, GST, MultiBroker, Documents)
        {
            id: 1,
            key: GHI_WIZARD_STEPS.PROPOSER,
            name: t('ghi.steps.proposer', 'Proposer'),
            icon: Users,
            category: 'data',
            sections: [
                'RMDETAIL',
                'IMDDETAIL',
                'CLIENTDETAIL',
                'GSTDETAIL',
                'ADDRESSDETAIL',
                'CONTACTDETAIL',
                'BANKINGDETAIL',
                'DOCUMENTSECTION',
            ],
            subSteps: [
                t('ghi.steps.rmImd', 'RM / IMD'),
                t('ghi.steps.client', 'Client Details'),
                t('ghi.steps.documents', 'Documents'),
            ],
            subStepSections: {
                [t('ghi.steps.rmImd', 'RM / IMD')]: ['RMDETAIL', 'IMDDETAIL'],
                [t('ghi.steps.client', 'Client Details')]: [
                    'CLIENTDETAIL',
                    'GSTDETAIL',
                    'ADDRESSDETAIL',
                    'CONTACTDETAIL',
                    'BANKINGDETAIL',
                ],
                [t('ghi.steps.documents', 'Documents')]: ['DOCUMENTSECTION'],
            },
        },
        // Step 2: History (Previous Policy, Claims, Lives Config, SI Config)
        {
            id: 2,
            key: GHI_WIZARD_STEPS.HISTORY,
            name: t('ghi.steps.history', 'History'),
            icon: History,
            category: 'data',
            sections: ['PREVIOUSPOLICYSECTION', 'CLAIMSHISTORY', 'LIVESCONFIG'],
        },
        // Step 3: Plans Manager (multi-plan with coverage config per plan)
        // sections: [] — coverage data is saved per-plan by PlansManagerStep internally,
        // not by the wizard's saveStepAttributes (prevents overwriting wrong plan)
        {
            id: 3,
            key: GHI_WIZARD_STEPS.PLANS_MANAGER,
            name: t('ghi.steps.plans', 'Plans'),
            icon: Layers,
            category: 'data',
            sections: [],
        },
        // Step 4: Review & Premium Calculation
        {
            id: 4,
            key: GHI_WIZARD_STEPS.REVIEW,
            name: t('ghi.steps.review', 'Review'),
            icon: CheckCircle,
            category: 'process',
            sections: [],
        },
        // Step 5: Payment
        {
            id: 5,
            key: GHI_WIZARD_STEPS.PAYMENT,
            name: t('ghi.steps.payment', 'Payment'),
            icon: CreditCard,
            category: 'process',
            sections: [],
        },
        // Step 6: Policy Issued
        {
            id: 6,
            key: GHI_WIZARD_STEPS.POLICY_ISSUED,
            name: t('ghi.steps.policyIssued', 'Policy Issued'),
            icon: Award,
            category: 'completion',
            sections: [],
        },
    ]
}
