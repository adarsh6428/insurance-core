/**
 * Functional Guide - Detailed feature guides for Masters
 */
import {
    Building,
    DollarSign,
    Download,
    FileText,
    GitBranch,
    Globe,
    LayoutGrid,
    Loader2,
    Shield,
    Star,
    Users,
} from 'lucide-react'
import type React from 'react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { RiPageHeader } from '../shared'
import { Accordion, InfoBox, ScreenshotGallery } from './components'
import { helpMastersImages } from '@/assets/help/masters'
import { useDocumentation } from './hooks/useDocumentation'
import { usePdfGenerator } from './hooks/usePdfGenerator'

export const FunctionalGuide: React.FC = () => {
    const navigate = useNavigate()
    const { isGenerating, generatePdf, error: pdfError } = usePdfGenerator()

    const sections = useMemo(
        () => [
            {
                id: 'masters-business',
                title: 'Masters - Business',
                icon: LayoutGrid,
            },
            { id: 'countries', title: 'Countries Master', icon: Globe },
            { id: 'currencies', title: 'Currencies Master', icon: DollarSign },
            { id: 'reinsurers', title: 'Reinsurers Master', icon: Building },
            {
                id: 'rating-agencies',
                title: 'Rating Agencies Master',
                icon: Star,
            },
            {
                id: 'reinsurer-ratings',
                title: 'Reinsurer Ratings Master',
                icon: Star,
            },
            { id: 'frn', title: 'FRN Master', icon: FileText },
            { id: 'brokers', title: 'Brokers Master', icon: Users },
            {
                id: 'masters-product',
                title: 'Masters - Product',
                icon: LayoutGrid,
            },
            { id: 'products', title: 'Products Master', icon: LayoutGrid },
            {
                id: 'ri-coverage-group',
                title: 'RI Coverage Group',
                icon: LayoutGrid,
            },
            { id: 'ri-groups', title: 'RI Groups', icon: GitBranch },
            {
                id: 'product-ri-group-mapping',
                title: 'Product RI Group Mapping',
                icon: GitBranch,
            },
        ],
        []
    )

    const { expandedSections, toggleSection, expandAll, collapseAll } =
        useDocumentation({
            sectionIds: sections.map((s) => s.id),
        })

    const handleGeneratePdf = async () => {
        // First, expand all sections to include all content in PDF
        console.log('Expanding all sections...')
        expandAll()

        // Wait for accordions to expand and content to render
        console.log('Waiting for content to render...')
        await new Promise((resolve) => setTimeout(resolve, 2000))

        // Scroll to top to ensure content is visible
        window.scrollTo(0, 0)
        await new Promise((resolve) => setTimeout(resolve, 500))

        console.log('Starting PDF generation...')
        // Generate PDF
        await generatePdf(
            'functional-guide-content',
            'Reinsurance_Masters_User_Manual.pdf'
        )
    }

    return (
        <div className="h-full flex flex-col">
            <RiPageHeader
                title="Functional Guide"
                subtitle="Step-by-step guides for each Master data module"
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
                        <button
                            type="button"
                            onClick={handleGeneratePdf}
                            disabled={isGenerating}
                            className="ml-auto inline-flex items-center gap-2 px-4 py-1.5 text-sm bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-md transition-colors"
                            title="Downloads complete user manual with all sections"
                        >
                            {isGenerating ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Preparing PDF...
                                </>
                            ) : (
                                <>
                                    <Download className="w-4 h-4" />
                                    Download User Manual
                                </>
                            )}
                        </button>
                    </div>

                    {/* PDF Error Message */}
                    {pdfError && (
                        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                            <p className="text-sm text-red-600 dark:text-red-400">
                                <strong>Error generating PDF:</strong>{' '}
                                {pdfError}
                            </p>
                        </div>
                    )}

                    {/* Content for PDF Generation */}
                    <div id="functional-guide-content">
                        {/* Masters - Business Section */}
                        <Accordion
                            title="Masters - Business"
                            isOpen={expandedSections.has('masters-business')}
                            onToggle={() => toggleSection('masters-business')}
                            icon={LayoutGrid}
                            level={1}
                        >
                            <div className="space-y-4 mt-4">
                                {/* 1. Countries Master */}
                                <Accordion
                                    title="Countries Master"
                                    isOpen={expandedSections.has('countries')}
                                    onToggle={() => toggleSection('countries')}
                                    icon={Globe}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Maintain the list of
                                                    countries for reinsurer
                                                    locations, broker offices,
                                                    and treaty operations.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/countries'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to Countries
                                            </button>
                                        </div>

                                        {/* Screenshots */}
                                        <ScreenshotGallery
                                            title="Screen Previews"
                                            screenshots={[
                                                {
                                                    id: 'countries-list',
                                                    label: 'Countries List',
                                                    type: 'list',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'countries-list'
                                                        ],
                                                    description:
                                                        'Card grid layout with search and pagination',
                                                },
                                            ]}
                                        />

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Viewing Countries
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Navigate to{' '}
                                                        <strong>
                                                            Masters → Countries
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        The page displays
                                                        countries in a
                                                        card-based grid layout
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Each card shows: Country
                                                        Code, Country Name, and
                                                        Currency Code
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Features
                                            </h5>
                                            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Search:</strong>{' '}
                                                        Type in the search box
                                                        to filter countries by
                                                        code or name
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            Pagination:
                                                        </strong>{' '}
                                                        Options for 25, 50, 100,
                                                        200 items per page
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            Refresh:
                                                        </strong>{' '}
                                                        Click refresh button to
                                                        reload latest data
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            Responsive:
                                                        </strong>{' '}
                                                        Layout adapts (1 column
                                                        mobile, 2 tablet, 3
                                                        desktop)
                                                    </div>
                                                </li>
                                            </ul>
                                        </div>

                                        <InfoBox
                                            type="note"
                                            title="Read-Only Master"
                                        >
                                            Countries master is read-only for
                                            end users. Contact your system
                                            administrator to add or modify
                                            country records.
                                        </InfoBox>
                                    </div>
                                </Accordion>

                                {/* 2. Currencies Master */}
                                <Accordion
                                    title="Currencies Master"
                                    isOpen={expandedSections.has('currencies')}
                                    onToggle={() => toggleSection('currencies')}
                                    icon={DollarSign}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    View currency master data
                                                    used in multi-currency
                                                    international reinsurance
                                                    transactions.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/currencies'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to Currencies
                                            </button>
                                        </div>

                                        {/* Screenshots */}
                                        <ScreenshotGallery
                                            title="Screen Previews"
                                            screenshots={[
                                                {
                                                    id: 'currencies-list',
                                                    label: 'Currencies List',
                                                    type: 'list',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'currencies-list'
                                                        ],
                                                    description:
                                                        'Card grid layout with search',
                                                },
                                            ]}
                                        />

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Viewing Currencies
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Navigate to{' '}
                                                        <strong>
                                                            Masters → Currencies
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        The page displays
                                                        currencies in a
                                                        card-based grid layout
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Each card shows:
                                                        Currency Code, Currency
                                                        Name
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Features
                                            </h5>
                                            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Search:</strong>{' '}
                                                        Type in the search box
                                                        to filter currencies by
                                                        code or name
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            Pagination:
                                                        </strong>{' '}
                                                        Navigate through
                                                        multiple pages of
                                                        currency records
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            Refresh:
                                                        </strong>{' '}
                                                        Click refresh button to
                                                        reload latest data
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            Responsive:
                                                        </strong>{' '}
                                                        Layout adapts to
                                                        different screen sizes
                                                    </div>
                                                </li>
                                            </ul>
                                        </div>

                                        <InfoBox
                                            type="note"
                                            title="Read-Only Master"
                                        >
                                            Currencies master is read-only for
                                            end users. Contact your system
                                            administrator to add or modify
                                            currency records.
                                        </InfoBox>
                                    </div>
                                </Accordion>

                                {/* 3. Reinsurers Master */}
                                <Accordion
                                    title="Reinsurers Master"
                                    isOpen={expandedSections.has('reinsurers')}
                                    onToggle={() => toggleSection('reinsurers')}
                                    icon={Building}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Maintain comprehensive
                                                    reinsurer master data
                                                    including contact
                                                    information and banking
                                                    details.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/reinsurers'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to Reinsurers
                                            </button>
                                        </div>

                                        {/* Screenshots */}
                                        <ScreenshotGallery
                                            title="Screen Previews"
                                            screenshots={[
                                                {
                                                    id: 'reinsurers-list',
                                                    label: 'Reinsurers List',
                                                    type: 'list',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'reinsurers-list'
                                                        ],
                                                    description:
                                                        'Browse all reinsurers',
                                                },
                                                {
                                                    id: 'reinsurers-view',
                                                    label: 'Reinsurer Profile',
                                                    type: 'view',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'reinsurers-view'
                                                        ],
                                                    description:
                                                        'View reinsurer details',
                                                },
                                                {
                                                    id: 'reinsurers-add',
                                                    label: 'Add Reinsurer',
                                                    type: 'add',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'reinsurers-add'
                                                        ],
                                                    description:
                                                        'Register new reinsurer',
                                                },
                                            ]}
                                        />

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Reinsurer Types
                                            </h5>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                {[
                                                    {
                                                        code: 'IR',
                                                        name: 'Indian Reinsurer',
                                                        desc: 'Domestic reinsurers registered in India',
                                                    },
                                                    {
                                                        code: 'FRB',
                                                        name: 'Foreign Reinsurance Branch',
                                                        desc: 'Foreign reinsurers with Indian branch',
                                                    },
                                                    {
                                                        code: 'IIO',
                                                        name: 'International Insurance Organisation',
                                                        desc: 'Global insurance organizations',
                                                    },
                                                    {
                                                        code: 'CBR',
                                                        name: 'Cross Border Reinsurer',
                                                        desc: 'International cross-border reinsurers',
                                                    },
                                                    {
                                                        code: 'LLO',
                                                        name: "Lloyd's of London",
                                                        desc: "Lloyd's of London syndicates",
                                                    },
                                                    {
                                                        code: 'NLO',
                                                        name: "Non-Lloyd's Reinsurer",
                                                        desc: "International reinsurers excluding Lloyd's",
                                                    },
                                                ].map((type) => (
                                                    <div
                                                        key={type.code}
                                                        className="border border-gray-200 dark:border-gray-700 rounded-lg p-3"
                                                    >
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className="px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-bold rounded">
                                                                {type.code}
                                                            </span>
                                                            <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                                                                {type.name}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-gray-600 dark:text-gray-400">
                                                            {type.desc}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Adding a New Reinsurer
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Reinsurer
                                                        </strong>{' '}
                                                        button
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Fill in the Basic
                                                        Information:
                                                    </span>
                                                </div>
                                                <div className="ml-6 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Reinsurer Code:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Unique identifier
                                                            (required)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Reinsurer Name:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Full legal name
                                                            (required)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Reinsurer Type:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Select from dropdown
                                                            (required)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            City:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            City of headquarters
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Country:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Select from dropdown
                                                            (required)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Currency:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Default currency for
                                                            transactions
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Address:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Complete address
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Status:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Active/Inactive
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Managing Bank Accounts
                                            </h5>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                                Each reinsurer can have multiple
                                                bank accounts for settlements.
                                            </p>
                                            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Open the reinsurer
                                                        record (View or Edit
                                                        mode)
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Navigate to{' '}
                                                        <strong>
                                                            Bank Accounts
                                                        </strong>{' '}
                                                        tab
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Bank Account
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        4.
                                                    </span>
                                                    <span>
                                                        Fill in bank details:
                                                        Bank Name, Account
                                                        Number, IFSC Code, Swift
                                                        Code, Branch, Account
                                                        Type, Currency
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        5.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Managing Contacts
                                            </h5>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                                Track key contacts for each
                                                reinsurer.
                                            </p>
                                            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Open the reinsurer
                                                        record
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Navigate to{' '}
                                                        <strong>
                                                            Contacts
                                                        </strong>{' '}
                                                        tab
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Contact
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        4.
                                                    </span>
                                                    <span>
                                                        Fill in contact details:
                                                        Name, Designation,
                                                        Email, Phone, Mobile, Is
                                                        Primary
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        5.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Filtering Reinsurers
                                            </h5>
                                            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            By Status:
                                                        </strong>{' '}
                                                        Use the status filter
                                                        dropdown to view
                                                        Active/Inactive/All
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            By Type:
                                                        </strong>{' '}
                                                        Filter by reinsurer type
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Search:</strong>{' '}
                                                        Type in search box to
                                                        find by code or name
                                                    </div>
                                                </li>
                                            </ul>
                                        </div>

                                        <InfoBox
                                            type="tip"
                                            title="Best Practice"
                                        >
                                            Always add at least one bank account
                                            and one primary contact when
                                            creating a new reinsurer. This
                                            ensures smooth settlement processing
                                            and communication.
                                        </InfoBox>
                                    </div>
                                </Accordion>

                                {/* 4. Rating Agencies Master */}
                                <Accordion
                                    title="Rating Agencies Master"
                                    isOpen={expandedSections.has(
                                        'rating-agencies'
                                    )}
                                    onToggle={() =>
                                        toggleSection('rating-agencies')
                                    }
                                    icon={Star}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Manage credit rating
                                                    agencies and their rating
                                                    codes for reinsurer
                                                    creditworthiness assessment.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/rating-agencies'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to Rating Agencies
                                            </button>
                                        </div>

                                        {/* Screenshots */}
                                        <ScreenshotGallery
                                            title="Screen Previews"
                                            screenshots={[
                                                {
                                                    id: 'rating-agencies-list',
                                                    label: 'Rating Agencies List',
                                                    type: 'list',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'rating-agencies-list'
                                                        ],
                                                    description:
                                                        'View all rating agencies',
                                                },
                                                {
                                                    id: 'rating-agencies-add',
                                                    label: 'Add Agency',
                                                    type: 'add',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'rating-agencies-add'
                                                        ],
                                                    description:
                                                        'Register new rating agency',
                                                },
                                                {
                                                    id: 'rating-agencies-edit',
                                                    label: 'Edit Agency',
                                                    type: 'edit',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'rating-agencies-edit'
                                                        ],
                                                    description:
                                                        'Update agency details',
                                                },
                                            ]}
                                        />

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Adding a Rating Agency
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Agency
                                                        </strong>{' '}
                                                        button
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Fill in agency details:
                                                    </span>
                                                </div>
                                                <div className="ml-6 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Agency Code:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Unique code (e.g.,
                                                            SNPGLOBAL, MOODY)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Agency Name:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Full name (e.g., S&P
                                                            Global Ratings)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Country:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Agency headquarters
                                                            country
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            IRDAI Recognised:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Yes/No
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Managing Rating Codes
                                            </h5>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                                Each rating agency has its own
                                                rating scale (e.g., AAA, AA+,
                                                BBB-).
                                            </p>
                                            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click the{' '}
                                                        <strong>
                                                            expand arrow (▼)
                                                        </strong>{' '}
                                                        next to the rating
                                                        agency
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        The expandable panel
                                                        shows existing rating
                                                        codes
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Rating Code
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        4.
                                                    </span>
                                                    <span>
                                                        Fill in rating code
                                                        details:
                                                    </span>
                                                </div>
                                                <div className="ml-6 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Rating Code:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Code as per agency
                                                            scale (e.g., AAA,
                                                            AA+)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Description:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Full description of
                                                            the rating
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Rank/Order:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Numerical ranking
                                                            for sorting (1 =
                                                            highest)
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        5.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Common Rating Scales
                                            </h5>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                                    <h6 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                                        S&P Global Ratings
                                                    </h6>
                                                    <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                                                        <div>
                                                            AAA, AA+, AA, AA-
                                                        </div>
                                                        <div>A+, A, A-</div>
                                                        <div>
                                                            BBB+, BBB, BBB-
                                                        </div>
                                                        <div>BB+, BB, BB-</div>
                                                    </div>
                                                </div>
                                                <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                                    <h6 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                                        Moody's
                                                    </h6>
                                                    <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                                                        <div>
                                                            Aaa, Aa1, Aa2, Aa3
                                                        </div>
                                                        <div>A1, A2, A3</div>
                                                        <div>
                                                            Baa1, Baa2, Baa3
                                                        </div>
                                                        <div>Ba1, Ba2, Ba3</div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <InfoBox
                                            type="note"
                                            title="IRDAI Recognition"
                                        >
                                            IRDAI recognition is important for
                                            security deposit calculations.
                                            Ratings from IRDAI-recognised
                                            agencies may have different
                                            treatment in regulatory formulas.
                                        </InfoBox>
                                    </div>
                                </Accordion>

                                {/* 5. Reinsurer Ratings Master */}
                                <Accordion
                                    title="Reinsurer Ratings Master"
                                    isOpen={expandedSections.has(
                                        'reinsurer-ratings'
                                    )}
                                    onToggle={() =>
                                        toggleSection('reinsurer-ratings')
                                    }
                                    icon={Star}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Track historical and current
                                                    credit ratings assigned to
                                                    reinsurers by various rating
                                                    agencies.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/reinsurer-ratings'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to Reinsurer Ratings
                                            </button>
                                        </div>

                                        {/* Screenshots */}
                                        <ScreenshotGallery
                                            title="Screen Previews"
                                            screenshots={[
                                                {
                                                    id: 'reinsurer-ratings-list',
                                                    label: 'Ratings List',
                                                    type: 'list',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'reinsurer-ratings-list'
                                                        ],
                                                    description:
                                                        'View all reinsurer ratings',
                                                },
                                                {
                                                    id: 'reinsurer-ratings-view',
                                                    label: 'Rating Details',
                                                    type: 'view',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'reinsurer-ratings-view'
                                                        ],
                                                    description:
                                                        'View rating information',
                                                },
                                                {
                                                    id: 'reinsurer-ratings-add',
                                                    label: 'Add Rating',
                                                    type: 'add',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'reinsurer-ratings-add'
                                                        ],
                                                    description:
                                                        'Create new rating record',
                                                },
                                            ]}
                                        />

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Adding a Rating Record
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Rating
                                                        </strong>{' '}
                                                        button
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Fill in the rating form:
                                                    </span>
                                                </div>
                                                <div className="ml-6 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Reinsurer:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Select from dropdown
                                                            (required)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Rating Agency:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Select agency
                                                            (required)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Rating Code:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Auto-populated based
                                                            on selected agency
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Effective From:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Start date of rating
                                                            (required)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Effective To:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            End date (optional,
                                                            leave blank for
                                                            current)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Remarks:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Additional notes
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Cascading Dropdowns
                                            </h5>
                                            <InfoBox
                                                type="warning"
                                                title="Important"
                                            >
                                                The Rating Code dropdown
                                                dynamically loads based on the
                                                selected Rating Agency. Always
                                                select the Rating Agency first.
                                            </InfoBox>
                                            <div className="mt-3 space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Select{' '}
                                                        <strong>
                                                            Rating Agency
                                                        </strong>{' '}
                                                        → Rating codes for that
                                                        agency load
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Select{' '}
                                                        <strong>
                                                            Rating Code
                                                        </strong>{' '}
                                                        from the filtered list
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Enter effective dates
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Viewing Rating History
                                            </h5>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                                The table displays rating
                                                history with:
                                            </p>
                                            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>Reinsurer Name</div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>Rating Agency</div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>Rating Code</div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        Effective From Date
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>Effective To Date</div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>Remarks</div>
                                                </li>
                                            </ul>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Filtering Ratings
                                            </h5>
                                            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            By Reinsurer:
                                                        </strong>{' '}
                                                        Use the reinsurer filter
                                                        to view ratings for a
                                                        specific reinsurer
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Search:</strong>{' '}
                                                        Search by reinsurer name
                                                        or agency
                                                    </div>
                                                </li>
                                            </ul>
                                        </div>

                                        <InfoBox
                                            type="tip"
                                            title="Best Practice"
                                        >
                                            When a reinsurer's rating changes,
                                            add a new rating record with the new
                                            effective date rather than editing
                                            the existing one. This preserves the
                                            historical rating record for audit
                                            and reporting purposes.
                                        </InfoBox>
                                    </div>
                                </Accordion>

                                {/* 6. FRN Master */}
                                <Accordion
                                    title="FRN (Filing Reference Number) Master"
                                    isOpen={expandedSections.has('frn')}
                                    onToggle={() => toggleSection('frn')}
                                    icon={FileText}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Manage filing reference
                                                    numbers for regulatory
                                                    submissions and compliance
                                                    tracking.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/frn'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to FRN
                                            </button>
                                        </div>

                                        {/* Screenshots */}
                                        <ScreenshotGallery
                                            title="Screen Previews"
                                            screenshots={[
                                                {
                                                    id: 'frn-list',
                                                    label: 'FRN List',
                                                    type: 'list',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'frn-list'
                                                        ],
                                                    description:
                                                        'View all FRN records',
                                                },
                                            ]}
                                        />

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Adding an FRN
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add FRN
                                                        </strong>{' '}
                                                        button
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Fill in FRN details:
                                                    </span>
                                                </div>
                                                <div className="ml-6 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            FRN Code:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Unique code
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            FRN Name:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Description
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Status:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Active/Inactive
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Managing Filing Details
                                            </h5>
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                                Each FRN can have multiple
                                                filing detail records.
                                            </p>
                                            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click the{' '}
                                                        <strong>
                                                            expand arrow (▼)
                                                        </strong>{' '}
                                                        next to the FRN
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        View existing filing
                                                        details in the panel
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Filing Detail
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        4.
                                                    </span>
                                                    <span>
                                                        Fill in filing
                                                        information:
                                                    </span>
                                                </div>
                                                <div className="ml-6 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Filing Date:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Date of submission
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Filing Type:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Type of filing
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Reference Number:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Official reference
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Remarks:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Additional notes
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        5.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <InfoBox
                                            type="note"
                                            title="Regulatory Compliance"
                                        >
                                            FRN records are essential for
                                            tracking regulatory filings and
                                            maintaining compliance with IRDAI
                                            requirements. Ensure all filings are
                                            recorded with accurate dates and
                                            reference numbers.
                                        </InfoBox>
                                    </div>
                                </Accordion>

                                {/* 7. Brokers Master */}
                                <Accordion
                                    title="Brokers Master"
                                    isOpen={expandedSections.has('brokers')}
                                    onToggle={() => toggleSection('brokers')}
                                    icon={Users}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Maintain broker master data
                                                    including contact details
                                                    and bank accounts for
                                                    commission settlements.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/brokers'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to Brokers
                                            </button>
                                        </div>

                                        {/* Screenshots */}
                                        <ScreenshotGallery
                                            title="Screen Previews"
                                            screenshots={[
                                                {
                                                    id: 'brokers-list',
                                                    label: 'Brokers List',
                                                    type: 'list',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'brokers-list'
                                                        ],
                                                    description:
                                                        'View all brokers',
                                                },
                                                {
                                                    id: 'brokers-add',
                                                    label: 'Add Broker',
                                                    type: 'add',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'brokers-add'
                                                        ],
                                                    description:
                                                        'Register new broker',
                                                },
                                                {
                                                    id: 'brokers-edit',
                                                    label: 'Edit Broker',
                                                    type: 'edit',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'brokers-edit'
                                                        ],
                                                    description:
                                                        'Update broker details',
                                                },
                                            ]}
                                        />

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Adding a New Broker
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Broker
                                                        </strong>{' '}
                                                        button
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Fill in broker
                                                        information:
                                                    </span>
                                                </div>
                                                <div className="ml-6 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-2">
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Broker Code:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Unique identifier
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Broker Name:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Full legal name
                                                            (required)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Broker Type:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Direct
                                                            Broker/Reinsurance
                                                            Broker
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            License Number:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Regulatory license
                                                            number
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Status:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Active/Inactive
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Address:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Office address
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Email:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Primary email
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Phone:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Contact number
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Managing Broker Bank Accounts
                                            </h5>
                                            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click the{' '}
                                                        <strong>
                                                            expand arrow (▼)
                                                        </strong>{' '}
                                                        next to the broker
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Navigate to{' '}
                                                        <strong>
                                                            Bank Accounts
                                                        </strong>{' '}
                                                        section
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Bank Account
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        4.
                                                    </span>
                                                    <span>
                                                        Fill in account details
                                                        (similar to reinsurer
                                                        bank accounts)
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        5.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Managing Broker Contacts
                                            </h5>
                                            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Expand the broker row
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Navigate to{' '}
                                                        <strong>
                                                            Contacts
                                                        </strong>{' '}
                                                        section
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Contact
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        4.
                                                    </span>
                                                    <span>
                                                        Fill in contact person
                                                        details
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        5.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Filtering Brokers
                                            </h5>
                                            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            By Status:
                                                        </strong>{' '}
                                                        Active/Inactive/All
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            By Type:
                                                        </strong>{' '}
                                                        Filter by broker type
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Search:</strong>{' '}
                                                        Search by code or name
                                                    </div>
                                                </li>
                                            </ul>
                                        </div>

                                        <InfoBox
                                            type="tip"
                                            title="Commission Settlements"
                                        >
                                            Broker bank accounts are crucial for
                                            commission settlements. Ensure at
                                            least one active bank account is
                                            configured for each broker to enable
                                            smooth commission processing.
                                        </InfoBox>
                                    </div>
                                </Accordion>
                            </div>
                        </Accordion>

                        {/* Masters - Product Section */}
                        <Accordion
                            title="Masters - Product"
                            isOpen={expandedSections.has('masters-product')}
                            onToggle={() => toggleSection('masters-product')}
                            icon={LayoutGrid}
                            level={1}
                        >
                            <div className="space-y-4 mt-4">
                                {/* 1. Products Master */}
                                <Accordion
                                    title="Products Master"
                                    isOpen={expandedSections.has('products')}
                                    onToggle={() => toggleSection('products')}
                                    icon={LayoutGrid}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    View insurance products that
                                                    are covered under
                                                    reinsurance arrangements.
                                                    Products are organized by
                                                    Line of Business (LOB) and
                                                    Sub-LOB categories.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/products'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to Products
                                            </button>
                                        </div>

                                        {/* Screenshots */}
                                        <ScreenshotGallery
                                            title="Screen Previews"
                                            screenshots={[
                                                {
                                                    id: 'products-list',
                                                    label: 'Products List',
                                                    type: 'list',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'products-list'
                                                        ],
                                                    description:
                                                        'LOB hierarchy with product cards',
                                                },
                                            ]}
                                        />

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Product Hierarchy
                                            </h5>
                                            <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                                <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                    <div className="flex items-start gap-2">
                                                        <span className="font-bold text-primary-600">
                                                            1.
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Line of Business
                                                                (LOB):
                                                            </strong>{' '}
                                                            Top-level category
                                                            (e.g., Motor, Fire,
                                                            Marine)
                                                        </div>
                                                    </div>
                                                    <div className="flex items-start gap-2">
                                                        <span className="font-bold text-primary-600">
                                                            2.
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Sub-LOB:
                                                            </strong>{' '}
                                                            Subcategory under
                                                            each LOB (e.g.,
                                                            Private Car,
                                                            Commercial Vehicle
                                                            under Motor)
                                                        </div>
                                                    </div>
                                                    <div className="flex items-start gap-2">
                                                        <span className="font-bold text-primary-600">
                                                            3.
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Product:
                                                            </strong>{' '}
                                                            Specific insurance
                                                            product under
                                                            Sub-LOB (e.g.,
                                                            Comprehensive Car
                                                            Insurance)
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Viewing Products
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Navigate to{' '}
                                                        <strong>
                                                            Masters → Products
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        The left panel shows{' '}
                                                        <strong>
                                                            LOB categories
                                                        </strong>{' '}
                                                        as expandable items
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click on a LOB to expand
                                                        and see its{' '}
                                                        <strong>
                                                            Sub-LOBs
                                                        </strong>
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        4.
                                                    </span>
                                                    <span>
                                                        Click on a Sub-LOB to
                                                        view its{' '}
                                                        <strong>
                                                            products
                                                        </strong>{' '}
                                                        in the right panel
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        5.
                                                    </span>
                                                    <span>
                                                        The right panel displays
                                                        products as cards with
                                                        product code and name
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Search & Filter
                                            </h5>
                                            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Search:</strong>{' '}
                                                        Type in search box to
                                                        filter products by code
                                                        or name
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            By Status:
                                                        </strong>{' '}
                                                        Filter Active/Inactive
                                                        products
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            By LOB/Sub-LOB:
                                                        </strong>{' '}
                                                        Navigate the left panel
                                                        tree to filter by
                                                        category
                                                    </div>
                                                </li>
                                            </ul>
                                        </div>

                                        <InfoBox
                                            type="note"
                                            title="Read-Only Master"
                                        >
                                            Products master is read-only for end
                                            users. Contact your system
                                            administrator to add or modify
                                            product records. Products are
                                            organized within the LOB → Sub-LOB
                                            hierarchy and can be mapped to
                                            coverage groups and RI groups.
                                        </InfoBox>
                                    </div>
                                </Accordion>

                                {/* 2. RI Coverage Group */}
                                <Accordion
                                    title="RI Coverage Group"
                                    isOpen={expandedSections.has(
                                        'ri-coverage-group'
                                    )}
                                    onToggle={() =>
                                        toggleSection('ri-coverage-group')
                                    }
                                    icon={Shield}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Define coverage groups that
                                                    categorize types of
                                                    insurance coverage for
                                                    reinsurance purposes.
                                                    Coverage groups help
                                                    organize and manage which
                                                    risks are covered under
                                                    reinsurance treaties.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/ri-coverage-group'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to RI Coverage Group
                                            </button>
                                        </div>

                                        {/* Screenshots */}
                                        <ScreenshotGallery
                                            title="Screen Previews"
                                            screenshots={[
                                                {
                                                    id: 'ri-coverage-group-list',
                                                    label: 'Coverage Groups List',
                                                    type: 'list',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'ri-coverage-group-list'
                                                        ],
                                                    description:
                                                        'View all coverage groups',
                                                },
                                                {
                                                    id: 'ri-coverage-group-add',
                                                    label: 'Add Coverage Group',
                                                    type: 'add',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'ri-coverage-group-add'
                                                        ],
                                                    description:
                                                        'Create new coverage group',
                                                },
                                                {
                                                    id: 'ri-coverage-group-edit',
                                                    label: 'Edit Coverage Group',
                                                    type: 'edit',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'ri-coverage-group-edit'
                                                        ],
                                                    description:
                                                        'Modify coverage group details',
                                                },
                                                {
                                                    id: 'ri-coverage-group-mapping',
                                                    label: 'Cover Mapping (SI/PML)',
                                                    type: 'view',
                                                    imagePath:
                                                        helpMastersImages[
                                                            'ri-coverage-group-mapping'
                                                        ],
                                                    description:
                                                        'Map covers with SI and PML values',
                                                },
                                            ]}
                                        />

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Coverage Group Concept
                                            </h5>
                                            <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                                                    Coverage groups categorize
                                                    insurance coverages into
                                                    logical groups for
                                                    reinsurance management:
                                                </p>
                                                <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Property Damage:
                                                            </strong>{' '}
                                                            Buildings, contents,
                                                            equipment damage
                                                            coverage
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Third Party
                                                                Liability:
                                                            </strong>{' '}
                                                            Legal liability,
                                                            bodily injury
                                                            coverage
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Personal
                                                                Accident:
                                                            </strong>{' '}
                                                            Death, disability,
                                                            medical expense
                                                            coverage
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Theft &
                                                                Burglary:
                                                            </strong>{' '}
                                                            Theft, robbery,
                                                            burglary coverage
                                                        </div>
                                                    </li>
                                                </ul>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Adding a Coverage Group
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add Coverage Group
                                                        </strong>{' '}
                                                        button
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Fill in coverage group
                                                        details:
                                                    </span>
                                                </div>
                                                <div className="ml-6 space-y-2 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Coverage Group Code:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Unique identifier
                                                            (required)
                                                        </span>
                                                        <p className="text-xs text-gray-500 mt-1">
                                                            Example: PROP_DMG,
                                                            TPL, PA
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Coverage Group Name:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Descriptive name
                                                            (required)
                                                        </span>
                                                        <p className="text-xs text-gray-500 mt-1">
                                                            Example: Property
                                                            Damage, Third Party
                                                            Liability
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Description:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Detailed description
                                                            (optional)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Status:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Active/Inactive
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Managing Coverage Groups
                                            </h5>
                                            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Edit:</strong>{' '}
                                                        Click edit icon to
                                                        modify coverage group
                                                        details
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            Deactivate:
                                                        </strong>{' '}
                                                        Set status to Inactive
                                                        instead of deleting
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Search:</strong>{' '}
                                                        Filter coverage groups
                                                        by code or name
                                                    </div>
                                                </li>
                                            </ul>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Cover Mapping with SI and PML
                                            </h5>
                                            <div className="space-y-4">
                                                <p className="text-sm text-gray-700 dark:text-gray-300">
                                                    Each coverage group has a{' '}
                                                    <strong>
                                                        Mapping button
                                                    </strong>{' '}
                                                    that allows you to map
                                                    covers to the group and
                                                    define financial limits:
                                                </p>

                                                <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                                    <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                        <div className="flex items-start gap-2">
                                                            <span className="font-bold text-primary-600">
                                                                1.
                                                            </span>
                                                            <span>
                                                                Click the{' '}
                                                                <strong>
                                                                    Mapping
                                                                </strong>{' '}
                                                                button on a
                                                                coverage group
                                                                card
                                                            </span>
                                                        </div>
                                                        <div className="flex items-start gap-2">
                                                            <span className="font-bold text-primary-600">
                                                                2.
                                                            </span>
                                                            <span>
                                                                The mapping
                                                                modal opens
                                                                showing
                                                                available covers
                                                            </span>
                                                        </div>
                                                        <div className="flex items-start gap-2">
                                                            <span className="font-bold text-primary-600">
                                                                3.
                                                            </span>
                                                            <span>
                                                                Select covers to
                                                                map to this
                                                                coverage group
                                                            </span>
                                                        </div>
                                                        <div className="flex items-start gap-2">
                                                            <span className="font-bold text-primary-600">
                                                                4.
                                                            </span>
                                                            <span>
                                                                For each mapped
                                                                cover, enter:
                                                            </span>
                                                        </div>
                                                        <div className="ml-6 space-y-2 bg-white dark:bg-gray-900/50 p-3 rounded border border-gray-300 dark:border-gray-600">
                                                            <div>
                                                                <strong className="text-gray-900 dark:text-gray-100">
                                                                    SI (Sum
                                                                    Insured):
                                                                </strong>{' '}
                                                                <span className="text-gray-600 dark:text-gray-400">
                                                                    Maximum
                                                                    coverage
                                                                    amount for
                                                                    this cover
                                                                </span>
                                                                <p className="text-xs text-gray-500 mt-1">
                                                                    The total
                                                                    insured
                                                                    value for
                                                                    this
                                                                    coverage
                                                                    type
                                                                </p>
                                                            </div>
                                                            <div>
                                                                <strong className="text-gray-900 dark:text-gray-100">
                                                                    PML
                                                                    (Probable
                                                                    Maximum
                                                                    Loss):
                                                                </strong>{' '}
                                                                <span className="text-gray-600 dark:text-gray-400">
                                                                    Estimated
                                                                    maximum loss
                                                                    in
                                                                    worst-case
                                                                    scenario
                                                                </span>
                                                                <p className="text-xs text-gray-500 mt-1">
                                                                    Used for
                                                                    risk
                                                                    assessment
                                                                    and
                                                                    reinsurance
                                                                    planning
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-start gap-2">
                                                            <span className="font-bold text-primary-600">
                                                                5.
                                                            </span>
                                                            <span>
                                                                Click{' '}
                                                                <strong>
                                                                    Save
                                                                </strong>{' '}
                                                                to create the
                                                                cover-to-group
                                                                mapping
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <InfoBox
                                                    type="tip"
                                                    title="SI and PML Values"
                                                >
                                                    SI and PML values are
                                                    critical for reinsurance
                                                    treaty calculations. Ensure
                                                    these values are accurate
                                                    and updated regularly based
                                                    on portfolio analysis and
                                                    actuarial assessments.
                                                </InfoBox>
                                            </div>
                                        </div>

                                        <InfoBox
                                            type="note"
                                            title="Coverage Group Mapping"
                                        >
                                            After creating coverage groups and
                                            mapping covers with SI/PML, use
                                            Product Cover Mapping to link
                                            products to their applicable
                                            coverage groups for treaty
                                            arrangements.
                                        </InfoBox>
                                    </div>
                                </Accordion>

                                {/* 3. RI Groups */}
                                <Accordion
                                    title="RI Groups"
                                    isOpen={expandedSections.has('ri-groups')}
                                    onToggle={() => toggleSection('ri-groups')}
                                    icon={GitBranch}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Define reinsurance groups
                                                    that categorize products for
                                                    reinsurance treaty purposes.
                                                    RI Groups allow grouping
                                                    related products for unified
                                                    reinsurance treatment.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/ri-groups'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to RI Groups
                                            </button>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                RI Group Concept
                                            </h5>
                                            <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                                                    RI Groups organize products
                                                    into logical categories for
                                                    reinsurance purposes:
                                                </p>
                                                <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Motor RI Group:
                                                            </strong>{' '}
                                                            All motor-related
                                                            products under one
                                                            group
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Property RI
                                                                Group:
                                                            </strong>{' '}
                                                            Fire, home,
                                                            commercial property
                                                            products
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Liability RI
                                                                Group:
                                                            </strong>{' '}
                                                            Public liability,
                                                            professional
                                                            indemnity products
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Personal Lines
                                                                RI Group:
                                                            </strong>{' '}
                                                            Travel, personal
                                                            accident products
                                                        </div>
                                                    </li>
                                                </ul>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Adding an RI Group
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>
                                                            + Add RI Group
                                                        </strong>{' '}
                                                        button
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Fill in RI Group
                                                        details:
                                                    </span>
                                                </div>
                                                <div className="ml-6 space-y-2 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            RI Group Code:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Unique identifier
                                                            (required)
                                                        </span>
                                                        <p className="text-xs text-gray-500 mt-1">
                                                            Example: MTR_GRP,
                                                            PROP_GRP, LIAB_GRP
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            RI Group Name:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Descriptive name
                                                            (required)
                                                        </span>
                                                        <p className="text-xs text-gray-500 mt-1">
                                                            Example: Motor RI
                                                            Group, Property RI
                                                            Group
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Description:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Detailed description
                                                            (optional)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Category:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Grouping category
                                                            (optional)
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            Status:
                                                        </strong>{' '}
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            Active/Inactive
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Managing RI Groups
                                            </h5>
                                            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Edit:</strong>{' '}
                                                        Click edit icon to
                                                        modify RI Group details
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            View Products:
                                                        </strong>{' '}
                                                        See which products are
                                                        mapped to each RI Group
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>Search:</strong>{' '}
                                                        Filter RI Groups by
                                                        code, name, or category
                                                    </div>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-primary-600">
                                                        •
                                                    </span>
                                                    <div>
                                                        <strong>
                                                            Filter by Status:
                                                        </strong>{' '}
                                                        View Active or Inactive
                                                        groups
                                                    </div>
                                                </li>
                                            </ul>
                                        </div>

                                        <InfoBox
                                            type="note"
                                            title="RI Group Usage"
                                        >
                                            RI Groups are used when creating
                                            reinsurance treaties. Products in
                                            the same RI Group can be covered
                                            under the same treaty terms.
                                        </InfoBox>
                                    </div>
                                </Accordion>

                                {/* 5. Product RI Group Mapping */}
                                <Accordion
                                    title="Product RI Group Mapping"
                                    isOpen={expandedSections.has(
                                        'product-ri-group-mapping'
                                    )}
                                    onToggle={() =>
                                        toggleSection(
                                            'product-ri-group-mapping'
                                        )
                                    }
                                    icon={GitBranch}
                                    level={2}
                                >
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                                            <div>
                                                <h4 className="text-gray-900 dark:text-gray-100 font-semibold mb-1">
                                                    Purpose
                                                </h4>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    Map insurance products to RI
                                                    Groups. This determines
                                                    which products are included
                                                    in each reinsurance group
                                                    for treaty purposes.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        '/reinsurance/masters/product-ri-group-mapping'
                                                    )
                                                }
                                                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-md transition-colors text-sm font-medium"
                                            >
                                                Go to Product RI Group Mapping
                                            </button>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Mapping Workflow
                                            </h5>
                                            <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                                <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                    <div className="flex items-start gap-2">
                                                        <span className="font-bold text-primary-600">
                                                            Step 1:
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Select LOB &
                                                                Sub-LOB
                                                            </strong>
                                                            <p className="text-xs text-gray-500 mt-1">
                                                                Navigate to
                                                                product category
                                                                in left panel
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-start gap-2">
                                                        <span className="font-bold text-primary-600">
                                                            Step 2:
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Select Products
                                                            </strong>
                                                            <p className="text-xs text-gray-500 mt-1">
                                                                Choose products
                                                                to map to RI
                                                                Groups
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-start gap-2">
                                                        <span className="font-bold text-primary-600">
                                                            Step 3:
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Assign RI Groups
                                                            </strong>
                                                            <p className="text-xs text-gray-500 mt-1">
                                                                Map each product
                                                                to appropriate
                                                                RI Group(s)
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-start gap-2">
                                                        <span className="font-bold text-primary-600">
                                                            Step 4:
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Save Mapping
                                                            </strong>
                                                            <p className="text-xs text-gray-500 mt-1">
                                                                Create
                                                                product-RI Group
                                                                associations
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Creating Mappings
                                            </h5>
                                            <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Select{' '}
                                                        <strong>
                                                            Line of Business
                                                        </strong>{' '}
                                                        from left panel tree
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        Select{' '}
                                                        <strong>Sub-LOB</strong>{' '}
                                                        to display products
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Select one or more{' '}
                                                        <strong>
                                                            products
                                                        </strong>{' '}
                                                        using checkboxes
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        4.
                                                    </span>
                                                    <span>
                                                        For each product, select{' '}
                                                        <strong>
                                                            RI Group
                                                        </strong>{' '}
                                                        from dropdown or
                                                        selection panel
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        5.
                                                    </span>
                                                    <span>
                                                        Products can belong to{' '}
                                                        <strong>
                                                            multiple RI Groups
                                                        </strong>{' '}
                                                        if needed
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        6.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong> to
                                                        create mappings
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Viewing Existing Mappings
                                            </h5>
                                            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <ul className="space-y-2">
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Product View:
                                                            </strong>{' '}
                                                            See which RI Groups
                                                            a product belongs to
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                RI Group View:
                                                            </strong>{' '}
                                                            See all products
                                                            within an RI Group
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Filter:
                                                            </strong>{' '}
                                                            Filter products by
                                                            RI Group assignment
                                                        </div>
                                                    </li>
                                                </ul>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Modifying Mappings
                                            </h5>
                                            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        1.
                                                    </span>
                                                    <span>
                                                        Navigate to the product
                                                        whose mapping you want
                                                        to change
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        2.
                                                    </span>
                                                    <span>
                                                        View current RI Group
                                                        assignments
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        3.
                                                    </span>
                                                    <span>
                                                        Add or remove RI Group
                                                        assignments
                                                    </span>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="font-bold text-primary-600">
                                                        4.
                                                    </span>
                                                    <span>
                                                        Click{' '}
                                                        <strong>Save</strong> to
                                                        update
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                                                Bulk Operations
                                            </h5>
                                            <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                                                <p>
                                                    Map multiple products to RI
                                                    Groups efficiently:
                                                </p>
                                                <ul className="space-y-2 mt-2">
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Select Multiple:
                                                            </strong>{' '}
                                                            Check multiple
                                                            products at once
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Bulk Assign:
                                                            </strong>{' '}
                                                            Assign same RI Group
                                                            to all selected
                                                            products
                                                        </div>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <span className="text-primary-600">
                                                            •
                                                        </span>
                                                        <div>
                                                            <strong>
                                                                Individual
                                                                Assign:
                                                            </strong>{' '}
                                                            Assign different RI
                                                            Groups to each
                                                            product
                                                        </div>
                                                    </li>
                                                </ul>
                                            </div>
                                        </div>

                                        <InfoBox
                                            type="tip"
                                            title="Prerequisites"
                                        >
                                            Ensure both Products and RI Groups
                                            exist before creating mappings.
                                            Create these masters first.
                                        </InfoBox>

                                        <InfoBox
                                            type="warning"
                                            title="Treaty Dependencies"
                                        >
                                            Product-RI Group mappings affect
                                            treaty configurations. When creating
                                            treaties, only products mapped to
                                            the selected RI Group will be
                                            available.
                                        </InfoBox>

                                        <InfoBox
                                            type="note"
                                            title="Multiple Assignments"
                                        >
                                            A product can belong to multiple RI
                                            Groups. This allows flexibility in
                                            treaty structuring where the same
                                            product may be covered under
                                            different reinsurance arrangements.
                                        </InfoBox>
                                    </div>
                                </Accordion>
                            </div>
                        </Accordion>
                    </div>
                </div>
            </div>
        </div>
    )
}
