/**
 * Database Schema - Data Model Reference
 */
import { Database, Key, Link, Table } from 'lucide-react'
import type React from 'react'
import { RiPageHeader } from '../shared'
import { Accordion, CodeBlock, InfoBox } from './components'
import { useDocumentation } from './hooks/useDocumentation'

export const DatabaseSchema: React.FC = () => {
  const { expandedSections, toggleSection, expandAll, collapseAll } = useDocumentation()

  

  return (
    <div className="h-full flex flex-col">
      <RiPageHeader
        title="Database Schema"
        subtitle="Data model and table structures for Reinsurance Masters"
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

          {/* Schema Overview */}
          <Accordion
            title="Schema Overview"
            isOpen={expandedSections.has('overview')}
            onToggle={() => toggleSection('overview')}
            icon={Database}
          >
            <div className="space-y-6">
              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Entity Relationship Diagram</h5>
                <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-lg border border-gray-200 dark:border-gray-700 overflow-x-auto">
                  <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre font-mono">
{`┌─────────────────────┐
│     Countries       │
│ ─────────────────── │
│ PK  id              │
│     countryCode     │
│     countryName     │
│     shortName       │
│ FK  currencyCode    │
└──────────┬──────────┘
           │ (1:N)
           │
┌──────────▼──────────────┐          ┌──────────────────────┐
│     Reinsurers          │◄─────────┤  ReinsurerRatings    │
│ ─────────────────────── │  (1:N)   │ ──────────────────── │
│ PK  id                  │          │ PK  id               │
│     code                │          │ FK  reinsurerId      │
│     name                │          │ FK  ratingAgencyId   │
│     reinsurerType       │          │ FK  ratingCodeId     │
│     city                │          │     effectiveFrom    │
│ FK  countryCode         │          │     effectiveTo      │
│ FK  currencyCode        │          │     remarks          │
│     address             │          └──────────┬───────────┘
│     status              │                     │ (N:1)
└────┬────────────────────┘                     │
     │ (1:N)                      ┌─────────────▼───────────┐
     │                            │   RatingAgencies        │
┌────▼────────────────┐           │ ─────────────────────── │
│  BankAccounts       │           │ PK  id                  │
│ ──────────────────  │           │     code                │
│ PK  id              │           │     name                │
│ FK  reinsurerId     │           │ FK  countryCode         │
│     bankName        │           │     irdaiRecognised     │
│     accountNumber   │           └────┬────────────────────┘
│     ifscCode        │                │ (1:N)
│     swiftCode       │                │
│     branch          │      ┌─────────▼─────────────┐
│     accountType     │      │   RatingCodes         │
│ FK  currencyCode    │      │ ───────────────────── │
└─────────────────────┘      │ PK  id                │
                             │ FK  ratingAgencyId    │
┌─────────────────────┐      │     code              │
│  Contacts           │      │     description       │
│ ──────────────────  │      │     rank              │
│ PK  id              │      └───────────────────────┘
│ FK  reinsurerId     │
│     name            │
│     designation     │      ┌─────────────────────────┐
│     email           │      │     FRN                 │
│     phone           │      │ ─────────────────────── │
│     mobile          │      │ PK  id                  │
│     isPrimary       │      │     code                │
└─────────────────────┘      │     name                │
                             │     status              │
┌─────────────────────┐      └────┬────────────────────┘
│     Brokers         │           │ (1:N)
│ ──────────────────  │           │
│ PK  id              │      ┌────▼────────────────────┐
│     code            │      │   FRNFilings            │
│     name            │      │ ─────────────────────── │
│     brokerType      │      │ PK  id                  │
│     licenseNumber   │      │ FK  frnId               │
│     status          │      │     filingDate          │
│     address         │      │     filingType          │
│     email           │      │     referenceNumber     │
│     phone           │      │     remarks             │
└────┬────────────────┘      └─────────────────────────┘
     │ (1:N)
     │
┌────▼────────────────┐
│  BrokerBankAccounts │
│ ──────────────────  │
│ PK  id              │
│ FK  brokerId        │
│     bankName        │
│     accountNumber   │
│     ifscCode        │
│     swiftCode       │
│     branch          │
│ FK  currencyCode    │
└─────────────────────┘

┌─────────────────────┐
│  BrokerContacts     │
│ ──────────────────  │
│ PK  id              │
│ FK  brokerId        │
│     name            │
│     designation     │
│     email           │
│     phone           │
│     mobile          │
│     isPrimary       │
└─────────────────────┘`}
                  </pre>
                </div>
              </div>

              <InfoBox type="note" title="Naming Conventions">
                • <strong>PK</strong> = Primary Key<br />
                • <strong>FK</strong> = Foreign Key<br />
                • All IDs use UUID format<br />
                • Timestamps: createdAt, updatedAt (ISO 8601)
              </InfoBox>
            </div>
          </Accordion>

          {/* Master Tables */}
          <Accordion
            title="Master Tables"
            isOpen={expandedSections.has('masters')}
            onToggle={() => toggleSection('masters')}
            icon={Table}
          >
            <div className="space-y-6">
              {/* Countries */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">countries</span>
                </h5>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Column</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Type</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Constraints</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">id</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">UUID</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded">PK</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Primary key</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">countryCode</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(2)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs rounded">UNIQUE, NOT NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">ISO 2-letter country code</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">countryName</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(200)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs rounded">NOT NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Full country name</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">shortName</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(50)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Short/abbreviated name</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">currencyCode</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(3)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs rounded">FK</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Default currency for country</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Currencies */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">currencies</span>
                </h5>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Column</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Type</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Constraints</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">id</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">UUID</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded">PK</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Primary key</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">code</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(3)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs rounded">UNIQUE, NOT NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">ISO 4217 currency code</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">name</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(100)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs rounded">NOT NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Currency name</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">createdAt</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">TIMESTAMP</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">DEFAULT NOW()</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Record creation timestamp</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">updatedAt</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">TIMESTAMP</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">DEFAULT NOW()</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Last update timestamp</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Reinsurers */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5">
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <span className="text-primary-600">reinsurers</span>
                </h5>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Column</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Type</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Constraints</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-700 dark:text-gray-300">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">id</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">UUID</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded">PK</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Primary key</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">code</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(20)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs rounded">UNIQUE, NOT NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Reinsurer code</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">name</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(200)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs rounded">NOT NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Reinsurer name</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">reinsurerType</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">ENUM</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs rounded">NOT NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">IR, FRB, IIO, CBR, LLO, NLO</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">city</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(100)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">City of headquarters</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">countryCode</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(2)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs rounded">FK, NOT NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Foreign key to countries</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">currencyCode</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">VARCHAR(3)</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs rounded">FK</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Default currency</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">address</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">TEXT</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">NULL</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">Full address</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2 text-gray-900 dark:text-gray-100 font-mono">status</td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">ENUM</td>
                        <td className="px-4 py-2"><span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs rounded">DEFAULT 'active'</span></td>
                        <td className="px-4 py-2 text-gray-600 dark:text-gray-400">active, inactive</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <InfoBox type="tip" title="Table Naming">
                All table names use snake_case (lowercase with underscores). Foreign keys follow the pattern: {`{table}_id`}
              </InfoBox>
            </div>
          </Accordion>

          {/* Relationships */}
          <Accordion
            title="Relationships"
            isOpen={expandedSections.has('relationships')}
            onToggle={() => toggleSection('relationships')}
            icon={Link}
          >
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    from: 'countries',
                    to: 'reinsurers',
                    type: '1:N',
                    fk: 'countryCode',
                    desc: 'One country can have many reinsurers',
                  },
                  {
                    from: 'currencies',
                    to: 'reinsurers',
                    type: '1:N',
                    fk: 'currencyCode',
                    desc: 'One currency can be used by many reinsurers',
                  },
                  {
                    from: 'reinsurers',
                    to: 'bank_accounts',
                    type: '1:N',
                    fk: 'reinsurerId',
                    desc: 'One reinsurer can have many bank accounts',
                  },
                  {
                    from: 'reinsurers',
                    to: 'contacts',
                    type: '1:N',
                    fk: 'reinsurerId',
                    desc: 'One reinsurer can have many contacts',
                  },
                  {
                    from: 'reinsurers',
                    to: 'reinsurer_ratings',
                    type: '1:N',
                    fk: 'reinsurerId',
                    desc: 'One reinsurer can have many rating records',
                  },
                  {
                    from: 'rating_agencies',
                    to: 'rating_codes',
                    type: '1:N',
                    fk: 'ratingAgencyId',
                    desc: 'One agency has many rating codes',
                  },
                  {
                    from: 'rating_agencies',
                    to: 'reinsurer_ratings',
                    type: '1:N',
                    fk: 'ratingAgencyId',
                    desc: 'One agency used in many rating records',
                  },
                  {
                    from: 'brokers',
                    to: 'broker_bank_accounts',
                    type: '1:N',
                    fk: 'brokerId',
                    desc: 'One broker can have many bank accounts',
                  },
                  {
                    from: 'brokers',
                    to: 'broker_contacts',
                    type: '1:N',
                    fk: 'brokerId',
                    desc: 'One broker can have many contacts',
                  },
                  {
                    from: 'frn',
                    to: 'frn_filings',
                    type: '1:N',
                    fk: 'frnId',
                    desc: 'One FRN can have many filing records',
                  },
                ].map((rel, index) => (
                  <div
                    key={index}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <code className="text-sm text-primary-600 dark:text-primary-400">{rel.from}</code>
                      <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 text-xs font-bold rounded">
                        {rel.type}
                      </span>
                      <code className="text-sm text-primary-600 dark:text-primary-400">{rel.to}</code>
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                      <strong>FK:</strong> {rel.fk}
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">{rel.desc}</div>
                  </div>
                ))}
              </div>

              <InfoBox type="info" title="Cascade Rules">
                • <strong>ON DELETE CASCADE:</strong> Deleting a reinsurer deletes all associated bank accounts and contacts<br />
                • <strong>ON DELETE RESTRICT:</strong> Cannot delete currency if used by any reinsurer<br />
                • <strong>ON UPDATE CASCADE:</strong> Updating codes propagates to referencing tables
              </InfoBox>
            </div>
          </Accordion>

          {/* Indexes & Keys */}
          <Accordion
            title="Indexes & Keys"
            isOpen={expandedSections.has('indexes')}
            onToggle={() => toggleSection('indexes')}
            icon={Key}
          >
            <div className="space-y-6">
              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Primary Keys</h5>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  All tables use UUID as primary key for better distributed system support and security.
                </p>
                <CodeBlock
                  code={`-- Example Primary Key Definition
id UUID PRIMARY KEY DEFAULT gen_random_uuid()`}
                  language="sql"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Unique Indexes</h5>
                <div className="space-y-3">
                  {[
                    { table: 'countries', column: 'countryCode', desc: 'Ensures unique country codes' },
                    { table: 'currencies', column: 'code', desc: 'Ensures unique currency codes' },
                    { table: 'reinsurers', column: 'code', desc: 'Ensures unique reinsurer codes' },
                    { table: 'rating_agencies', column: 'code', desc: 'Ensures unique agency codes' },
                    { table: 'brokers', column: 'code', desc: 'Ensures unique broker codes' },
                    { table: 'frn', column: 'code', desc: 'Ensures unique FRN codes' },
                  ].map((idx, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700"
                    >
                      <code className="text-sm text-primary-600 dark:text-primary-400">{idx.table}.{idx.column}</code>
                      <span className="text-xs text-gray-600 dark:text-gray-400 flex-1">{idx.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Foreign Key Indexes</h5>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Indexes on foreign keys improve query performance for joins and lookups.
                </p>
                <CodeBlock
                  code={`-- Example Foreign Key Indexes
CREATE INDEX idx_reinsurers_country ON reinsurers(countryCode);
CREATE INDEX idx_reinsurers_currency ON reinsurers(currencyCode);
CREATE INDEX idx_bank_accounts_reinsurer ON bank_accounts(reinsurerId);
CREATE INDEX idx_contacts_reinsurer ON contacts(reinsurerId);
CREATE INDEX idx_reinsurer_ratings_reinsurer ON reinsurer_ratings(reinsurerId);
CREATE INDEX idx_reinsurer_ratings_agency ON reinsurer_ratings(ratingAgencyId);`}
                  language="sql"
                />
              </div>

              <div>
                <h5 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Composite Indexes</h5>
                <CodeBlock
                  code={`-- Composite indexes for common query patterns
CREATE INDEX idx_reinsurers_status_type ON reinsurers(status, reinsurerType);
CREATE INDEX idx_reinsurer_ratings_effective ON reinsurer_ratings(reinsurerId, effectiveFrom, effectiveTo);
CREATE INDEX idx_rating_codes_agency_rank ON rating_codes(ratingAgencyId, rank);`}
                  language="sql"
                />
              </div>

              <InfoBox type="tip" title="Performance Tip">
                Composite indexes are used for queries that filter by multiple columns. The order of columns in the index matters - most selective column should come first.
              </InfoBox>
            </div>
          </Accordion>
        </div>
      </div>
    </div>
  )
}
