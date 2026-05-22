/**
 * Application Guide - Overview and Getting Started
 */
import {
    BookOpen,
    Building,
    DollarSign,
    FileText,
    Globe,
    Home,
    LayoutGrid,
    Map,
    Settings,
    Star,
    Tag,
    TrendingUp,
    Users,
} from 'lucide-react'
import type React from 'react'
import { RiPageHeader } from '../shared'
import { Accordion, InfoBox } from './components'
import { useDocumentation } from './hooks/useDocumentation'

export const ApplicationGuide: React.FC = () => {
    const { expandedSections, toggleSection, expandAll, collapseAll } =
        useDocumentation()

    return (
        <div className="h-full flex flex-col">
            <RiPageHeader
                title="Application Guide"
                subtitle="Overview and getting started with Reinsurance Masters"
            />

            <div className="flex-1 overflow-auto">
                <div className="max-w-5xl mx-auto px-6 py-6">
                    {/* Actions */}
                    <div className="flex gap-2 mb-6">
                        <button
                            type="button"
                            onClick={expandAll}
                            className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                        >
                            Expand All
                        </button>
                        <button
                            type="button"
                            onClick={collapseAll}
                            className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                        >
                            Collapse All
                        </button>
                    </div>

                    {/* Module Overview */}
                    <Accordion
                        title="Module Overview"
                        isOpen={expandedSections.has('overview')}
                        onToggle={() => toggleSection('overview')}
                        icon={Home}
                    >
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                                The <strong>Reinsurance Masters</strong> module
                                is the foundation of the reinsurance management
                                system. It provides centralized master data
                                management for all reinsurance operations
                                including reinsurer information, rating
                                agencies, product configurations, and group
                                mappings.
                            </p>

                            <h4 className="text-gray-900 dark:text-gray-100 font-semibold mt-6 mb-3">
                                Purpose
                            </h4>
                            <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                                <li className="flex items-start gap-2">
                                    <span className="text-primary-600">•</span>
                                    <span>
                                        Maintain master data for reinsurance
                                        operations
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-primary-600">•</span>
                                    <span>
                                        Configure product and coverage mappings
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-primary-600">•</span>
                                    <span>
                                        Manage reinsurer and broker information
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-primary-600">•</span>
                                    <span>
                                        Set up rating agencies and track
                                        reinsurer ratings
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-primary-600">•</span>
                                    <span>Configure financial parameters</span>
                                </li>
                            </ul>

                            <h4 className="text-gray-900 dark:text-gray-100 font-semibold mt-6 mb-3">
                                Master Data Categories
                            </h4>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                {/* Business Environment */}
                                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <Globe className="w-5 h-5 text-primary-600" />
                                        <h5 className="font-semibold text-gray-900 dark:text-gray-100">
                                            Business Environment
                                        </h5>
                                    </div>
                                    <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-400">
                                        <li>• Countries</li>
                                        <li>• Currencies</li>
                                        <li>• Reinsurers</li>
                                        <li>• Rating Agencies</li>
                                        <li>• Reinsurer Ratings</li>
                                        <li>• FRN (Filing Reference Number)</li>
                                        <li>• Brokers</li>
                                    </ul>
                                </div>

                                {/* Configuration */}
                                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <Settings className="w-5 h-5 text-primary-600" />
                                        <h5 className="font-semibold text-gray-900 dark:text-gray-100">
                                            Configuration
                                        </h5>
                                    </div>
                                    <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-400">
                                        <li>• Accounting Years</li>
                                        <li>• PI/GNPI Configuration</li>
                                        <li>• Products</li>
                                        <li>• RI Groups</li>
                                        <li>• RI Coverage Groups</li>
                                        <li>• Product RI Group Mapping</li>
                                        <li>• PML Configuration</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </Accordion>

                    {/* Key Concepts */}
                    <Accordion
                        title="Key Concepts"
                        isOpen={expandedSections.has('concepts')}
                        onToggle={() => toggleSection('concepts')}
                        icon={BookOpen}
                    >
                        <div className="space-y-6">
                            <div>
                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-3 flex items-center gap-2">
                                    <DollarSign className="w-5 h-5 text-primary-600" />
                                    Reinsurance Overview
                                </h4>
                                <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
                                    <strong>Reinsurance</strong> is insurance
                                    that an insurance company purchases from
                                    another insurance company to insulate itself
                                    from the risk of a major claims event. It
                                    allows insurers to remain solvent after
                                    major claims events and spread risk.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Proportional Reinsurance */}
                                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-linear-to-br from-blue-50 to-white dark:from-blue-900/10 dark:to-gray-900">
                                    <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                        Proportional Reinsurance
                                    </h5>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                        Premiums and losses are shared
                                        proportionally between insurer and
                                        reinsurer
                                    </p>
                                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                        <div className="flex items-start gap-2">
                                            <span className="text-primary-600 font-bold">
                                                •
                                            </span>
                                            <span>
                                                <strong>Quota Share:</strong>{' '}
                                                Fixed percentage shared
                                            </span>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-primary-600 font-bold">
                                                •
                                            </span>
                                            <span>
                                                <strong>Surplus:</strong> Based
                                                on sum insured
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Non-Proportional Reinsurance */}
                                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-linear-to-br from-purple-50 to-white dark:from-purple-900/10 dark:to-gray-900">
                                    <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                        Non-Proportional Reinsurance
                                    </h5>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                        Reinsurer pays when loss exceeds a
                                        specified amount
                                    </p>
                                    <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                        <div className="flex items-start gap-2">
                                            <span className="text-primary-600 font-bold">
                                                •
                                            </span>
                                            <span>
                                                <strong>
                                                    Excess of Loss (XL):
                                                </strong>{' '}
                                                Claims above threshold
                                            </span>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-primary-600 font-bold">
                                                •
                                            </span>
                                            <span>
                                                <strong>Stop Loss:</strong>{' '}
                                                Aggregate protection
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <InfoBox type="tip" title="Understanding Cessions">
                                A <strong>cession</strong> is the portion of
                                risk that an insurer transfers to a reinsurer.
                                In proportional treaties, cessions are
                                calculated as a percentage of the premium. In
                                non-proportional treaties, cessions apply when
                                claims exceed the retention limit.
                            </InfoBox>
                        </div>
                    </Accordion>

                    {/* Getting Started */}
                    <Accordion
                        title="Getting Started"
                        isOpen={expandedSections.has('getting-started')}
                        onToggle={() => toggleSection('getting-started')}
                        icon={TrendingUp}
                    >
                        <div className="space-y-6">
                            <div>
                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-4">
                                    Setup Checklist
                                </h4>
                                <div className="space-y-3">
                                    {[
                                        {
                                            step: 1,
                                            icon: Globe,
                                            title: 'Configure Countries & Currencies',
                                            desc: 'Review and add countries and currencies for international reinsurance',
                                            path: '/reinsurance/masters/countries',
                                        },
                                        {
                                            step: 2,
                                            icon: Building,
                                            title: 'Add Reinsurers',
                                            desc: 'Create reinsurer records with bank accounts and contacts',
                                            path: '/reinsurance/masters/reinsurers',
                                        },
                                        {
                                            step: 3,
                                            icon: Star,
                                            title: 'Setup Rating Agencies',
                                            desc: 'Configure rating agencies and their rating scales',
                                            path: '/reinsurance/masters/rating-agencies',
                                        },
                                        {
                                            step: 4,
                                            icon: Tag,
                                            title: 'Record Reinsurer Ratings',
                                            desc: 'Track current and historical reinsurer credit ratings',
                                            path: '/reinsurance/masters/reinsurer-ratings',
                                        },
                                        {
                                            step: 5,
                                            icon: FileText,
                                            title: 'Manage FRN Records',
                                            desc: 'Set up filing reference numbers for regulatory compliance',
                                            path: '/reinsurance/masters/frn',
                                        },
                                        {
                                            step: 6,
                                            icon: Users,
                                            title: 'Configure Brokers',
                                            desc: 'Add reinsurance brokers with commission settlement details',
                                            path: '/reinsurance/masters/brokers',
                                        },
                                        {
                                            step: 7,
                                            icon: LayoutGrid,
                                            title: 'Create RI Groups',
                                            desc: 'Organize reinsurance into proportional and non-proportional groups',
                                            path: '/reinsurance/masters/ri-groups',
                                        },
                                    ].map((item) => (
                                        <div
                                            key={item.step}
                                            className="flex items-start gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
                                        >
                                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 font-bold text-sm shrink-0">
                                                {item.step}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <item.icon className="w-4 h-4 text-primary-600" />
                                                    <h5 className="font-semibold text-gray-900 dark:text-gray-100">
                                                        {item.title}
                                                    </h5>
                                                </div>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    {item.desc}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <InfoBox type="note" title="Important">
                                Complete the setup steps in order. Many masters
                                depend on data from previous steps (e.g.,
                                Reinsurer Ratings requires Rating Agencies to be
                                configured first).
                            </InfoBox>
                        </div>
                    </Accordion>

                    {/* Common Workflows */}
                    <Accordion
                        title="Common Workflows"
                        isOpen={expandedSections.has('workflows')}
                        onToggle={() => toggleSection('workflows')}
                        icon={Map}
                    >
                        <div className="space-y-6">
                            <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-4">
                                Typical User Journeys
                            </h4>

                            {/* Workflow 1 */}
                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5 bg-gray-50 dark:bg-gray-800/50">
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                                    <span className="text-primary-600">1.</span>
                                    Onboarding a New Reinsurer
                                </h5>
                                <div className="space-y-3 text-sm">
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Add Reinsurer
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Navigate to Reinsurers master,
                                                add basic details (code, name,
                                                type, country, currency)
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Add Bank Accounts
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Configure multiple bank accounts
                                                for settlement processing
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Add Contacts
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Add key contact persons with
                                                designation and contact details
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Record Rating
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Add current credit rating from
                                                recognized rating agency
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Workflow 2 */}
                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5 bg-gray-50 dark:bg-gray-800/50">
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                                    <span className="text-primary-600">2.</span>
                                    Product Coverage Configuration
                                </h5>
                                <div className="space-y-3 text-sm">
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Create RI Coverage Groups
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Group related product coverages
                                                together for reinsurance
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Map Products to Coverage Groups
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Select which product coverages
                                                belong to each RI Coverage Group
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Review Unmapped Coverages
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Check for any coverages not
                                                included in reinsurance scope
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Workflow 3 */}
                            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5 bg-gray-50 dark:bg-gray-800/50">
                                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                                    <span className="text-primary-600">3.</span>
                                    Regulatory Compliance Setup
                                </h5>
                                <div className="space-y-3 text-sm">
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Configure Rating Agencies
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Set up IRDAI-recognized and
                                                other rating agencies with their
                                                rating scales
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Maintain FRN Records
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Track filing reference numbers
                                                for regulatory submissions
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary-600 font-bold mt-0.5">
                                            →
                                        </span>
                                        <div>
                                            <strong className="text-gray-900 dark:text-gray-100">
                                                Monitor Reinsurer Ratings
                                            </strong>
                                            <p className="text-gray-600 dark:text-gray-400">
                                                Keep track of rating changes
                                                that may affect security deposit
                                                calculations
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Accordion>

                    {/* Glossary */}
                    <Accordion
                        title="Glossary of Terms"
                        isOpen={expandedSections.has('glossary')}
                        onToggle={() => toggleSection('glossary')}
                        icon={FileText}
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[
                                {
                                    term: 'Cession',
                                    def: 'The portion of risk that an insurer transfers to a reinsurer under a reinsurance treaty.',
                                },
                                {
                                    term: 'Retention',
                                    def: 'The amount of risk that the ceding company keeps for its own account and does not reinsure.',
                                },
                                {
                                    term: 'Treaty',
                                    def: 'A standing agreement between an insurer and reinsurer for automatic reinsurance coverage.',
                                },
                                {
                                    term: 'Facultative',
                                    def: 'Reinsurance arranged on a case-by-case basis for individual risks.',
                                },
                                {
                                    term: 'PML',
                                    def: 'Probable Maximum Loss - the largest loss expected from a single event.',
                                },
                                {
                                    term: 'PI/GNPI',
                                    def: 'Premium Income / Gross Net Premium Income - key metrics for treaty structuring.',
                                },
                                {
                                    term: 'Security Deposit',
                                    def: 'Collateral required from reinsurers based on their credit rating.',
                                },
                                {
                                    term: 'Commission',
                                    def: 'Fee paid to the ceding company or broker for placing reinsurance business.',
                                },
                                {
                                    term: 'Bordereaux',
                                    def: 'Detailed statement of policies, premiums, and claims under a reinsurance treaty.',
                                },
                                {
                                    term: 'IRDAI',
                                    def: 'Insurance Regulatory and Development Authority of India - the regulatory body.',
                                },
                                {
                                    term: 'FRN',
                                    def: 'Filing Reference Number - identifier for regulatory filings and submissions.',
                                },
                                {
                                    term: 'RI Group',
                                    def: 'Reinsurance Group - logical grouping of products for treaty application.',
                                },
                            ].map((item) => (
                                <div
                                    key={item.term}
                                    className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
                                >
                                    <h5 className="font-semibold text-primary-700 dark:text-primary-300 mb-2">
                                        {item.term}
                                    </h5>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        {item.def}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </Accordion>
                </div>
            </div>
        </div>
    )
}
