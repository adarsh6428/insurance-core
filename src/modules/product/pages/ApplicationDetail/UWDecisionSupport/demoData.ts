// =============================================================================
// UW Decision Support — Hardcoded Demo Data
// Used only when isDemoUser === true
// =============================================================================

// ─── Types ───────────────────────────────────────────────────────────────────

export type RiskSeverity = 'critical' | 'high' | 'medium' | 'low'
export type ComplexityTier = 'Routine' | 'Moderate' | 'Complex'
export type TestRequirement = 'mandatory' | 'conditional' | 'suggested'
export type TestYieldLevel = 'High' | 'Moderate' | 'Low'
export type DecisionOption =
    | 'standard_acceptance'
    | 'modified_acceptance'
    | 'deferral'
    | 'decline'
    | 'referral'

export interface IRiskFactor {
    id: string
    name: string
    category: string
    severity: RiskSeverity
    description: string
    source: string
    confidence: number
}

export interface ICoverageGap {
    riskFactor: string
    missingEvidence: string[]
    impact: string
}

export interface ITestRecommendation {
    id: string
    testCode: string
    testName: string
    reason: string
    requirement: TestRequirement
    yieldPrediction: TestYieldLevel
    yieldFactors: string[]
    estimatedCost: number
    turnaroundDays: number
}

export interface ITestResult {
    testCode: string
    testName: string
    result: string
    isAbnormal: boolean
    date: string
    lab: string
}

export interface IDecisionOptionData {
    type: DecisionOption
    label: string
    description: string
    isRecommended: boolean
    conditions?: string[]
}

export interface IProductGuidance {
    riskFactor: string
    suggestedLoadingRange: string
    waitingPeriod: string
    exclusionConsideration: string
    advisoryNote: string
}

export interface ICommunication {
    id: string
    type: string
    label: string
    status: 'draft' | 'approved' | 'sent'
    createdAt: string
    preview: string
    sections: ICommunicationSection[]
}

export interface ICommunicationSection {
    title: string
    content: string
    isLocked: boolean
}

export interface ISimilarCase {
    caseId: string
    similarity: number
    outcome: string
    decision: DecisionOption
    overridesApplied: number
    ageAtApplication: number
    sumAssured: number
    conditions: string[]
}

export interface IUWDecisionSupportData {
    complexity: {
        tier: ComplexityTier
        confidence: number
        factors: string[]
    }
    riskFactors: IRiskFactor[]
    coverageGaps: ICoverageGap[]
    testRecommendations: ITestRecommendation[]
    testResults: ITestResult[]
    decisionOptions: IDecisionOptionData[]
    productGuidance: IProductGuidance[]
    communications: ICommunication[]
    similarCases: ISimilarCase[]
    auditLog: IAuditEntry[]
}

export interface IAuditEntry {
    id: number
    action: string
    category: string
    by: string
    at: string
    details: string
}

// ─── Demo Data ───────────────────────────────────────────────────────────────

export const DEMO_UW_DATA: IUWDecisionSupportData = {
    complexity: {
        tier: 'Moderate',
        confidence: 78,
        factors: [
            'Multiple medical conditions disclosed',
            'Sum assured exceeds standard threshold',
            'Age-based risk elevation',
            'Previous claim history detected',
        ],
    },

    riskFactors: [
        {
            id: 'RF001',
            name: 'Type 2 Diabetes',
            category: 'Medical - Metabolic',
            severity: 'high',
            description:
                'Applicant disclosed Type 2 Diabetes Mellitus diagnosed 3 years ago. Currently on Metformin 500mg BD. HbA1c reported at 7.2% (last check 2 months ago).',
            source: 'Medical Disclosure',
            confidence: 95,
        },
        {
            id: 'RF002',
            name: 'Hypertension - Stage 1',
            category: 'Medical - Cardiovascular',
            severity: 'medium',
            description:
                'Blood pressure reported as 142/92 mmHg. On Amlodipine 5mg OD. No history of end-organ damage.',
            source: 'Medical Disclosure',
            confidence: 90,
        },
        {
            id: 'RF003',
            name: 'Elevated BMI',
            category: 'Lifestyle',
            severity: 'medium',
            description:
                'BMI calculated at 31.2 (Obese Class I). Height: 170cm, Weight: 90kg.',
            source: 'Application Data',
            confidence: 100,
        },
        {
            id: 'RF004',
            name: 'Family History - Cardiac',
            category: 'Family History',
            severity: 'low',
            description:
                'Father had MI at age 58. No maternal cardiac history. Applicant age 42.',
            source: 'Medical Disclosure',
            confidence: 85,
        },
        {
            id: 'RF005',
            name: 'High Sum Assured',
            category: 'Financial',
            severity: 'medium',
            description:
                'Sum assured of INR 50,00,000 exceeds 10x annual income threshold for age group. Income verification recommended.',
            source: 'Application Data',
            confidence: 100,
        },
    ],

    coverageGaps: [
        {
            riskFactor: 'Type 2 Diabetes',
            missingEvidence: [
                'Recent HbA1c lab report (within 3 months)',
                'Fasting blood sugar report',
                'Renal function test (creatinine)',
            ],
            impact: 'Cannot assess diabetic control without recent labs. May lead to conservative loading.',
        },
        {
            riskFactor: 'Hypertension - Stage 1',
            missingEvidence: [
                'ECG report',
                '2D Echo if age > 40 with hypertension',
            ],
            impact: 'Cardiac risk assessment incomplete. Required for sum assured > 25L.',
        },
    ],

    testRecommendations: [
        {
            id: 'TR001',
            testCode: 'HBA1C',
            testName: 'Glycated Hemoglobin (HbA1c)',
            reason: 'Mandatory for disclosed diabetes. Last reported value 7.2% — needs verification within 3 months.',
            requirement: 'mandatory',
            yieldPrediction: 'High',
            yieldFactors: [
                'Known diabetic',
                'Currently on medication',
                'Last value borderline',
            ],
            estimatedCost: 450,
            turnaroundDays: 1,
        },
        {
            id: 'TR002',
            testCode: 'FBS_PPBS',
            testName: 'Fasting & Post-Prandial Blood Sugar',
            reason: 'Complementary test for diabetes assessment. Provides current glycemic status.',
            requirement: 'mandatory',
            yieldPrediction: 'High',
            yieldFactors: ['Active diabetes', 'On oral hypoglycemic'],
            estimatedCost: 300,
            turnaroundDays: 1,
        },
        {
            id: 'TR003',
            testCode: 'LIPID',
            testName: 'Lipid Profile',
            reason: 'Required for metabolic syndrome assessment with diabetes + obesity + hypertension.',
            requirement: 'mandatory',
            yieldPrediction: 'Moderate',
            yieldFactors: ['Multi-morbidity', 'BMI > 30', 'Age > 40'],
            estimatedCost: 500,
            turnaroundDays: 1,
        },
        {
            id: 'TR004',
            testCode: 'ECG',
            testName: 'Electrocardiogram (12-lead)',
            reason: 'Hypertension + family history of cardiac disease + age > 40. Standard cardiac screen.',
            requirement: 'mandatory',
            yieldPrediction: 'Moderate',
            yieldFactors: [
                'Hypertensive',
                'Family cardiac history',
                'Age > 40',
            ],
            estimatedCost: 350,
            turnaroundDays: 1,
        },
        {
            id: 'TR005',
            testCode: 'KFT',
            testName: 'Kidney Function Test (Creatinine, BUN)',
            reason: 'Diabetes + Hypertension — both conditions carry renal complication risk.',
            requirement: 'conditional',
            yieldPrediction: 'Moderate',
            yieldFactors: [
                'Diabetic nephropathy risk',
                'Hypertensive nephropathy risk',
            ],
            estimatedCost: 400,
            turnaroundDays: 1,
        },
        {
            id: 'TR006',
            testCode: 'TMT',
            testName: 'Treadmill Test (Stress Test)',
            reason: 'Sum assured > 25L with cardiac risk factors. IRDAI guideline for high SA policies.',
            requirement: 'suggested',
            yieldPrediction: 'Low',
            yieldFactors: ['Precautionary — no active cardiac symptoms'],
            estimatedCost: 2500,
            turnaroundDays: 2,
        },
    ],

    testResults: [
        {
            testCode: 'HBA1C',
            testName: 'Glycated Hemoglobin',
            result: '7.4%',
            isAbnormal: true,
            date: '2026-03-10',
            lab: 'SRL Diagnostics',
        },
        {
            testCode: 'FBS_PPBS',
            testName: 'Fasting Blood Sugar',
            result: '148 mg/dL (Fasting), 212 mg/dL (PP)',
            isAbnormal: true,
            date: '2026-03-10',
            lab: 'SRL Diagnostics',
        },
        {
            testCode: 'LIPID',
            testName: 'Lipid Profile',
            result: 'TC: 228, LDL: 142, HDL: 38, TG: 240',
            isAbnormal: true,
            date: '2026-03-10',
            lab: 'SRL Diagnostics',
        },
        {
            testCode: 'ECG',
            testName: 'Electrocardiogram',
            result: 'Normal sinus rhythm. No ST-T changes.',
            isAbnormal: false,
            date: '2026-03-11',
            lab: 'Apollo Diagnostics',
        },
    ],

    decisionOptions: [
        {
            type: 'standard_acceptance',
            label: 'Standard Acceptance',
            description: 'Accept at standard rates with no modifications.',
            isRecommended: false,
            conditions: [
                'All test results within normal range',
                'No significant risk factors',
            ],
        },
        {
            type: 'modified_acceptance',
            label: 'Modified Acceptance',
            description:
                'Accept with premium loading and/or specific exclusions/waiting periods.',
            isRecommended: true,
            conditions: [
                'Apply 25-35% loading for diabetes + hypertension',
                '2-year waiting period for diabetes-related claims',
                'Permanent exclusion for pre-existing diabetic complications if HbA1c > 8%',
            ],
        },
        {
            type: 'deferral',
            label: 'Deferral',
            description:
                'Defer decision pending better control of existing conditions.',
            isRecommended: false,
            conditions: [
                'Request re-application after 6 months of controlled HbA1c < 7%',
                'Weight management to BMI < 30',
            ],
        },
        {
            type: 'decline',
            label: 'Decline',
            description: 'Decline the application.',
            isRecommended: false,
            conditions: [
                'Severe uncontrolled conditions',
                'Misrepresentation detected',
            ],
        },
        {
            type: 'referral',
            label: 'Refer to Medical Director',
            description: 'Refer to Medical Director for specialist opinion.',
            isRecommended: false,
            conditions: [
                'Complex multi-morbidity',
                'Borderline test results needing clinical interpretation',
            ],
        },
    ],

    productGuidance: [
        {
            riskFactor: 'Type 2 Diabetes (HbA1c 7.4%)',
            suggestedLoadingRange: '20-30%',
            waitingPeriod: '24 months for diabetes-related claims',
            exclusionConsideration:
                'Consider permanent exclusion for diabetic retinopathy, neuropathy if HbA1c > 8%',
            advisoryNote:
                'Current HbA1c of 7.4% indicates fair control. Loading at 25% recommended. Review annually.',
        },
        {
            riskFactor: 'Hypertension Stage 1',
            suggestedLoadingRange: '10-15%',
            waitingPeriod: '12 months for hypertension-related complications',
            exclusionConsideration:
                'No exclusion needed — ECG normal, no end-organ damage.',
            advisoryNote:
                'Stage 1 with normal ECG. Minimal additional loading. Monitor BP at renewal.',
        },
        {
            riskFactor: 'Elevated BMI (31.2)',
            suggestedLoadingRange: '5-10%',
            waitingPeriod: 'None',
            exclusionConsideration:
                'No exclusion — BMI-related loading captures the risk.',
            advisoryNote:
                'Obese Class I. Combined with diabetes, incremental risk already captured in diabetes loading.',
        },
        {
            riskFactor: 'Dyslipidemia (LDL 142, TG 240)',
            suggestedLoadingRange: '5-10%',
            waitingPeriod: 'None',
            exclusionConsideration:
                'Monitor lipid panel at renewal. Consider exclusion if statin non-compliance.',
            advisoryNote:
                'Elevated LDL + TG with low HDL. Atherosclerotic risk factor. Statin therapy should be verified.',
        },
    ],

    communications: [
        {
            id: 'COMM001',
            type: 'requirements_letter',
            label: 'Medical Requirements Letter',
            status: 'sent',
            createdAt: '2026-03-08',
            preview:
                'Dear Applicant, following our review of your application, we require the following medical tests...',
            sections: [
                {
                    title: 'IRDAI Disclosure',
                    content:
                        'As per IRDAI (Health Insurance) Regulations 2024, Regulation 31(2), the insurer may request additional medical information to assess the risk profile of the applicant.',
                    isLocked: true,
                },
                {
                    title: 'Required Tests',
                    content:
                        'Please undergo the following tests at an empanelled diagnostic center:\n1. HbA1c (Glycated Hemoglobin)\n2. Fasting & Post-Prandial Blood Sugar\n3. Lipid Profile\n4. ECG (12-lead)\n5. Kidney Function Test',
                    isLocked: false,
                },
                {
                    title: 'Compliance Notice',
                    content:
                        'The test reports must be submitted within 30 days of this letter. Failure to comply may result in the application being processed with available information, which may affect the terms of acceptance.',
                    isLocked: true,
                },
            ],
        },
        {
            id: 'COMM002',
            type: 'modified_acceptance',
            label: 'Modified Acceptance Letter',
            status: 'draft',
            createdAt: '2026-03-14',
            preview:
                'Dear Applicant, we are pleased to offer coverage under modified terms...',
            sections: [
                {
                    title: 'IRDAI Disclosure',
                    content:
                        'As per IRDAI (Health Insurance) Regulations 2024, this communication details the terms under which your application has been assessed.',
                    isLocked: true,
                },
                {
                    title: 'Decision Summary',
                    content:
                        'Your application for Health Insurance Policy with Sum Assured of INR 50,00,000 has been reviewed. Based on the medical assessment, we are offering coverage with the following modifications:\n\n- Premium Loading: 30% on base premium\n- Waiting Period: 24 months for diabetes-related claims\n- Waiting Period: 12 months for hypertension-related complications\n\nThese terms reflect the assessed risk profile based on disclosed conditions and medical test results.',
                    isLocked: false,
                },
                {
                    title: 'Acceptance Instructions',
                    content:
                        'Please confirm your acceptance of these modified terms within 15 days by signing the enclosed endorsement. If you wish to discuss these terms, please contact your relationship manager or call our customer service at 1800-XXX-XXXX.',
                    isLocked: false,
                },
                {
                    title: 'Grievance Redressal',
                    content:
                        'If you are dissatisfied with this decision, you may escalate your concern through the IRDAI Integrated Grievance Management System (IGMS) at igms.irda.gov.in or contact our Grievance Redressal Officer.',
                    isLocked: true,
                },
            ],
        },
    ],

    similarCases: [
        {
            caseId: 'UW-2025-04821',
            similarity: 87,
            outcome: 'Accepted with loading',
            decision: 'modified_acceptance',
            overridesApplied: 1,
            ageAtApplication: 44,
            sumAssured: 4000000,
            conditions: ['Type 2 Diabetes', 'Hypertension'],
        },
        {
            caseId: 'UW-2025-03156',
            similarity: 79,
            outcome: 'Accepted with loading',
            decision: 'modified_acceptance',
            overridesApplied: 0,
            ageAtApplication: 39,
            sumAssured: 5000000,
            conditions: ['Type 2 Diabetes', 'Elevated BMI'],
        },
        {
            caseId: 'UW-2024-09842',
            similarity: 72,
            outcome: 'Deferred',
            decision: 'deferral',
            overridesApplied: 0,
            ageAtApplication: 47,
            sumAssured: 7500000,
            conditions: [
                'Type 2 Diabetes (HbA1c 9.1%)',
                'Hypertension Stage 2',
                'Obesity Class II',
            ],
        },
    ],

    auditLog: [
        {
            id: 1,
            action: 'Risk Assessment Initiated',
            category: 'risk_assessment',
            by: 'System',
            at: '2026-03-08 09:30',
            details:
                'Automated risk assessment triggered. 5 risk factors identified.',
        },
        {
            id: 2,
            action: 'Complexity Classified',
            category: 'risk_assessment',
            by: 'System',
            at: '2026-03-08 09:30',
            details: 'Case classified as Moderate complexity (78% confidence).',
        },
        {
            id: 3,
            action: 'Tests Recommended',
            category: 'test_management',
            by: 'System',
            at: '2026-03-08 09:31',
            details:
                '6 tests recommended: 4 mandatory, 1 conditional, 1 suggested.',
        },
        {
            id: 4,
            action: 'Requirements Letter Sent',
            category: 'communication',
            by: 'Ravi Krishnan',
            at: '2026-03-08 10:15',
            details: 'Medical requirements letter sent to applicant.',
        },
        {
            id: 5,
            action: 'Test Results Received',
            category: 'test_management',
            by: 'System',
            at: '2026-03-12 14:22',
            details:
                '4 of 6 test results received. HbA1c: 7.4% (abnormal), ECG: Normal.',
        },
        {
            id: 6,
            action: 'Decision Options Generated',
            category: 'decision_making',
            by: 'System',
            at: '2026-03-12 14:23',
            details: 'Modified Acceptance recommended with 30% loading.',
        },
        {
            id: 7,
            action: 'Product Guidance Applied',
            category: 'decision_making',
            by: 'System',
            at: '2026-03-12 14:23',
            details:
                'Loading guidelines applied for diabetes (20-30%), hypertension (10-15%), BMI (5-10%).',
        },
    ],
}
