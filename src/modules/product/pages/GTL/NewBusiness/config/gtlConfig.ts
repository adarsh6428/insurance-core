/**
 * GTL Wizard Step Configuration
 * Defines the 6-step wizard flow for Group Term Life quotations
 */
import type { TFunction } from 'i18next'

export interface IGTLWizardStep {
    key: string
    label: string
    description?: string
    subSteps?: string[]
    subStepSections?: Record<string, string[]>
}

export function getGTLWizardSteps(t: TFunction): IGTLWizardStep[] {
    return [
        {
            key: 'proposer',
            label: t('gtl.wizard.steps.proposer', 'Proposer Details'),
            description: t(
                'gtl.wizard.steps.proposerDesc',
                'Company & contact information'
            ),
            subSteps: [
                'rmDetail',
                'imdDetail',
                'clientDetail',
                'gstDetail',
                'bankingDetail',
            ],
            subStepSections: {
                rmDetail: ['RMDETAIL'],
                imdDetail: ['IMDDETAIL'],
                clientDetail: ['CLIENTDETAIL'],
                gstDetail: ['GSTDETAIL'],
                bankingDetail: ['BANKINGDETAIL'],
            },
        },
        {
            key: 'history',
            label: t('gtl.wizard.steps.history', 'Previous Policy'),
            description: t(
                'gtl.wizard.steps.historyDesc',
                'Previous policy & claims history'
            ),
        },
        {
            key: 'plansManager',
            label: t('gtl.wizard.steps.plansManager', 'Plans & Coverage'),
            description: t(
                'gtl.wizard.steps.plansManagerDesc',
                'Configure plans, SA, riders & members'
            ),
        },
        {
            key: 'review',
            label: t('gtl.wizard.steps.review', 'Review & Submit'),
            description: t(
                'gtl.wizard.steps.reviewDesc',
                'Review premium breakdown & submit'
            ),
        },
        {
            key: 'results',
            label: t('gtl.wizard.steps.results', 'Results'),
            description: t(
                'gtl.wizard.steps.resultsDesc',
                'STP evaluation & quotation summary'
            ),
        },
        {
            key: 'payment',
            label: t('gtl.wizard.steps.payment', 'Payment'),
            description: t(
                'gtl.wizard.steps.paymentDesc',
                'Payment processing'
            ),
        },
        {
            key: 'policyIssued',
            label: t('gtl.wizard.steps.policyIssued', 'Policy Issued'),
            description: t(
                'gtl.wizard.steps.policyIssuedDesc',
                'Policy schedule & documents'
            ),
        },
    ]
}
