import { useState } from 'react'

import {
    DEMO_HEALTH_POLICY,
    DEMO_HEALTH_CLAIMS_KPI,
} from '../../data/policyDetailDemoData'
import type { IHealthPolicy, IHealthClaimsKPI } from '../../types/health.types'
import type { HealthPolicyDetailTab } from '../types'

export function useHealthPolicyDetail(_policyId: string) {
    const [activeTab, setActiveTab] =
        useState<HealthPolicyDetailTab>('overview')

    const policy: IHealthPolicy = DEMO_HEALTH_POLICY
    const claimsKPI: IHealthClaimsKPI = DEMO_HEALTH_CLAIMS_KPI
    const isLoading = false

    return { policy, claimsKPI, isLoading, activeTab, setActiveTab }
}
