/**
 * GTL History Step
 * Previous policy details and claims history for ROLLOVER/RENEWAL business types
 */
import React from 'react'

import { useTranslation } from '@/i18n'

export const HistoryStep: React.FC = () => {
    const { t } = useTranslation()

    return (
        <div className="p-6 space-y-6">
            <h2 className="text-lg font-semibold">
                {t(
                    'gtl.wizard.history.title',
                    'Previous Policy & Claims History'
                )}
            </h2>

            {/* Previous Policy Section */}
            <div className="rounded-lg border bg-card p-6 space-y-4">
                <h3 className="text-sm font-medium text-foreground">
                    {t(
                        'gtl.wizard.history.previousPolicy',
                        'Previous Policy Details'
                    )}
                </h3>
                <div className="text-center text-muted-foreground py-8">
                    <p className="text-sm">
                        {t(
                            'gtl.wizard.history.prevPolicyFields',
                            'Previous policy fields rendered from PREVIOUSPOLICYSECTION'
                        )}
                    </p>
                </div>
            </div>

            {/* Claims Upload Section */}
            <div className="rounded-lg border bg-card p-6 space-y-4">
                <h3 className="text-sm font-medium text-foreground">
                    {t('gtl.wizard.history.claimsUpload', 'Claims Data Upload')}
                </h3>
                <div className="text-center text-muted-foreground py-8">
                    <p className="text-sm">
                        {t(
                            'gtl.wizard.history.claimsUploadDesc',
                            'Upload previous claims data for experience rating'
                        )}
                    </p>
                </div>
            </div>

            {/* Claims Analytics Preview */}
            <div className="rounded-lg border bg-card p-6 space-y-4">
                <h3 className="text-sm font-medium text-foreground">
                    {t(
                        'gtl.wizard.history.claimsAnalytics',
                        'Claims Analytics Preview'
                    )}
                </h3>
                <div className="grid grid-cols-4 gap-4">
                    {[
                        { label: 'ICR', value: '--' },
                        { label: 'Mortality Rate', value: '--' },
                        { label: 'Claim Count', value: '--' },
                        { label: 'Avg Claim Size', value: '--' },
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="rounded-lg bg-muted/50 p-4 text-center"
                        >
                            <p className="text-xs text-muted-foreground">
                                {item.label}
                            </p>
                            <p className="text-xl font-semibold mt-1">
                                {item.value}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
