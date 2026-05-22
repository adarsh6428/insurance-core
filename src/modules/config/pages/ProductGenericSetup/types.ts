export type ProductSetupTabType =
    | 'basic'
    | 'input'
    | 'ptppt'
    | 'fund'
    | 'risk'
    | 'addon'

export interface ITabProps {
    onSave: (data: unknown) => void
}

export interface IBasicFormData {
    productType: string
    productId: string
    productName: string
    version: string
    uin: string
    lob: string
    subLob: string
    launchDate: string
    description: string
    isProductLocked: boolean
}

export interface IInputField {
    id: string
    name: string
    type: string
    mode: 'frequency' | 'multiple'
    required: boolean
    validation: string
    defaultValue: string
    description: string
}

export interface IPaymentTerm {
    id: string
    name: string
    frequency: string
    mode: string
    gracePeriod: number
    lateFee: number
    description: string
    isActive: boolean
}

export interface IFundMapping {
    id: string
    fundName: string
    fundCode: string
    fundType: string
    allocationPercentage: number
    riskLevel: string
    minInvestment: number
    description: string
    isActive: boolean
}

export interface IRiskCoverage {
    id: string
    riskCategory: string
    coverageType: string
    minCoverage: number
    maxCoverage: number
    deductible: number
    premiumRate: number
    description: string
    isActive: boolean
    mandatory: boolean
}

export interface IAddOn {
    id: string
    name: string
    code: string
    type: string
    category: string
    premiumRate: number
    maxCoverage: number
    minAge: number
    maxAge: number
    description: string
    benefits: string[]
    isActive: boolean
    isPopular: boolean
}
