/**
 * Reinsurance Treaty Types - Treaty and Program type definitions
 */
import { CommissionOverride } from '@/modules/reinsurance/pages/Arrangements/Programs/types'
import type {
    RiBaseEntity,
    TreatyStatus,
    ProgramStatus,
    AccountingPeriodStatus,
    BankAccount,
    WorkflowInfo,
    EffectivePeriod,
} from './common.types'

// ============================================================================
// TREATY TYPES
// ============================================================================

export type TreatyType = 'proportional' | 'non_proportional'

export type ProportionalTreatyType =
    | 'obligatory'
    | 'quota_share'
    | 'surplus'
    | 'market_surplus'
    | 'igt'
    | 'pool'
    | 'gross_retention'
    | 'fac_obligatory'

export type NonProportionalTreatyType =
    | 'risk_xl'
    | 'catastrophe_xl'
    | 'risk_cum_catastrophe'
    | 'umbrella'
    | 'aad_cover'
    | 'stop_loss'

export type AccountingSystem = 'clean_cut' | 'run_off' | 'portfolio_in_out'
export type AccountingBasis =
    | 'risk_attachment'
    | 'loss_occurring'
    | 'claims_made'
export type AccountingPeriodType =
    | 'monthly'
    | 'quarterly'
    | 'half_yearly'
    | 'annual'

// ============================================================================
// TREATY REINSURER
// ============================================================================

export type CessionLimitBasis = 'si' | 'pml' | 'amount'

export interface TreatyReinsurer {
    id: string
    reinsurerId: string
    reinsurerName: string
    reinsurerCode: string
    sharePercentage: number
    cessionLimit?: number
    cessionLimitBasis?: CessionLimitBasis
    maxCessionAmount?: number
    brokerId?: string
    brokerName?: string
    brokeragePercentage?: number
    isLeader: boolean
    effectiveFrom: string
    effectiveTo?: string
    bankAccounts: BankAccount[]
}

// ============================================================================
// TREATY LAYER (Non-Proportional)
// ============================================================================

export type ReinstatementType = 'free' | 'paid' | 'pro_rata'

export interface LayerRiProductMapping {
    id: string
    riProductId: string
    riProductName: string
    productCode: string
    isIncluded: boolean
}

export interface LayerParticipant {
    id: string
    reinsurerId: string
    reinsurerName: string
    sharePercentage: number
    brokerId?: string
    brokerName?: string
    brokeragePercentage?: number
}

export interface MdpInstallment {
    id: string
    installmentNumber: number
    installmentPercentage: number
    installmentAmount: number
    dueDate: string
    currency: string
}

export interface TreatyLayer {
    id: string
    layerNumber: number
    deductible: number
    coverLimit: number
    aggregateDeductible?: number
    aggregateLimit?: number
    reinstatements: number
    reinstatementPercentage: number
    reinstatementType: ReinstatementType
    depositPremiumPercentage?: number
    depositPremiumAmount?: number
    minPremiumPercentage?: number
    maxPremiumPercentage?: number
    currency: string
    riProductMappings: LayerRiProductMapping[]
    participants: LayerParticipant[]
    mdpInstallments: MdpInstallment[]
}

// ============================================================================
// TREATY COMMISSION
// ============================================================================

export type CommissionType = 'fixed' | 'sliding' | 'provisional'

export interface SlidingCommissionSlab {
    fromRatio: number
    toRatio: number
    commissionRate: number
}

export interface TreatyCommission {
    commissionType: CommissionType
    fixedCommissionRate?: number
    provisionalCommissionRate?: number
    finalCommissionRate?: number
    overridingCommissionApplicable: boolean
    overridingCommissionRate?: number
    slidingCommissionApplicable: boolean
    slidingCommissionSlabs?: SlidingCommissionSlab[]
    epiCommissionApplicable: boolean
    epiCommissionRate?: number
}

export interface DepartmentCommission {
    departmentId: string
    departmentName: string
    commissionRate: number
}

// ============================================================================
// TREATY PROFIT COMMISSION
// ============================================================================

export type ProfitCommissionMethod =
    | 'flat_rate'
    | 'sliding_scale'
    | 'three_year_average'
    | 'one_third_system'

export interface ProfitCommissionSlab {
    fromRatio: number
    toRatio: number
    rate: number
}

export interface TreatyProfitCommission {
    calculationMethod: ProfitCommissionMethod
    flatRate?: number
    slidingScale?: ProfitCommissionSlab[]
    managementExpensePercentage: number
    portfolioReservePercentage: number
    lossCarryForwardYears: number
    lowClaimRebateApplicable: boolean
    lowClaimRebatePercentage?: number
}

// ============================================================================
// PROPORTIONAL TREATY DETAILS
// ============================================================================

export type CoinsuranceClauseType = 'none' | 'flat' | 'slab_based'

export interface CoinsuranceSlab {
    fromPercentage: number
    toPercentage: number
    rate: number
}

export interface LossRiderDetails {
    applicable: boolean
    minRatio?: number
    maxRatio?: number
    insurerShare?: number
}

export interface ProportionalTreatyDetails {
    approvalRequiredBeforeCession: boolean
    expiryWarningDays: number
    cessionLimitPercentage?: number
    cessionLimitAmount?: number
    numberOfLines?: number
    quotaSharePercentage?: number
    lossRiderApplicable: LossRiderDetails
    coinsuranceClause: CoinsuranceClauseType
    coinsuranceSlabs?: CoinsuranceSlab[]
    lossCarryForwardYears: number
    treatyWiseCommission: DepartmentCommission[]
    pcCarryForwardTreaties: string[]
}

// ============================================================================
// NON-PROPORTIONAL TREATY DETAILS
// ============================================================================

export interface HoursClause {
    applicable: boolean
    hours?: number
    description?: string
}

export interface IndexStability {
    applicable: boolean
    indexType?: string
    threshold?: number
}

export interface NonProportionalTreatyDetails {
    layers: TreatyLayer[]
    hoursClause: HoursClause
    exclusions: string[]
    indexStability: IndexStability
    gnpiPercentage?: number
}

// ============================================================================
// TREATY GENERAL & DURATION
// ============================================================================

export interface TreatyGeneralParticulars {
    leaderReinsurerId?: string
    leaderReinsurerName?: string
    isReciprocal: boolean
    category?: string
    cessionType?: string
    governingLaw?: string
    claimSettlementPeriod: number // days
}

export interface TreatyDuration {
    effectiveFrom: string
    effectiveTo: string
    automaticRenewal: boolean
    cancellationNoticeDays: number
}

export interface TreatyAccountingInfo {
    accountingSystem: AccountingSystem
    accountingBasis: AccountingBasis
    accountingPeriodType: AccountingPeriodType
    unearnedPremiumReservePercentage: number
    outstandingLossReservePercentage: number
    ibnrReservePercentage: number
}

export interface TreatyEstimatedPremium {
    departmentId: string
    departmentName: string
    estimatedPremium: number
    currency: string
}

// ============================================================================
// TREATY MAIN ENTITY
// ============================================================================

export interface Treaty extends RiBaseEntity, WorkflowInfo {
    treatyCode: string
    treatyName: string
    treatyShortName: string
    treatyType: TreatyType
    proportionalType?: ProportionalTreatyType
    nonProportionalType?: NonProportionalTreatyType
    status: TreatyStatus
    financialYearId: string
    financialYear: string
    generalParticulars: TreatyGeneralParticulars
    duration: TreatyDuration
    accountingInfo: TreatyAccountingInfo
    reinsurers: TreatyReinsurer[]
    estimatedPremiums: TreatyEstimatedPremium[]
    territoryCoverage: string[]
    proportionalDetails?: ProportionalTreatyDetails
    nonProportionalDetails?: NonProportionalTreatyDetails
    commissionDetails?: TreatyCommission
    profitCommissionDetails?: TreatyProfitCommission
    effectiveFrom: string
    effectiveTo: string
    uwFrom?: string
    uwTo?: string
}

// ============================================================================
// TREATY OPENING BALANCE
// ============================================================================

export interface TreatyOpeningBalance extends RiBaseEntity {
    treatyId: string
    treatyName: string
    financialYearId: string
    financialYear: string
    reinsurerId: string
    reinsurerName: string
    openingPremium: number
    openingClaims: number
    openingCommission: number
    openingBalance: number
    currency: string
    remarks?: string
}

// ============================================================================
// TREATY TIMETABLE
// ============================================================================

export interface TreatyTimeTable extends RiBaseEntity {
    treatyId: string
    financialYearId: string
    accountingPeriodType: AccountingPeriodType
    accountingPeriodDescription: string
    accountingFromDate: string
    accountingToDate: string
    earlyAppropriationDate: string
    lastAppropriationDate: string
    status: AccountingPeriodStatus
}

// ============================================================================
// REINSURANCE PROGRAM
// ============================================================================

export interface SiPmlBand {
    basis: 'si' | 'pml'
    fromAmount: number
    toAmount: number
    currency: string
}

export type RetentionType = 'percentage' | 'amount' | 'graded'

export interface RetentionPattern {
    type: RetentionType
    percentage?: number
    amount?: number
    gradedValues?: { gradeCode: string; value: number }[]
}

export type CessionType =
    | 'quota_share'
    | 'first_surplus'
    | 'second_surplus'
    | 'market_surplus'
    | 'fac_obligatory'
    | 'facultative'

export interface CessionSequenceItem {
    id: string
    cessionType: CessionType
    sequenceNumber: number
    manualSequence?: number
    cessionPercentage?: number
    cessionAmount?: number
    numberOfLines?: number
    isActive: boolean
}

export interface CessionTreatyMapping {
    id: string
    cessionPatternId: string
    cessionType: CessionType
    cessionSequence: number
    treatyId: string
    treatyCode: string
    treatyName: string
    treatySequence: number
    manualSequence?: number
    sharePercentage: number
    cessionLimit?: number
    isActive: boolean
}

export interface ProductGradedRetention {
    id: string
    cessionPatternId: string
    riProductId: string
    riProductName: string
    gradeCode: string
    gradeName: string
    retentionPercentage?: number
    retentionAmount?: number
    siRetention?: number
    pmlRetention?: number
    currency: string
}

export interface ProductSiPmlRetention {
    id: string
    cessionPatternId: string
    riProductId: string
    riProductName: string
    siFrom: number
    siTo: number
    pmlFrom: number
    pmlTo: number
    retentionPercentage: number
    retentionAmount: number
    currency: string
}

export interface GrossRetentionDetails {
    grossRetentionPercentage: number
    grossRetentionAmount: number
    quotaSharePercentage: number
    surplusLines: number
    currency: string
}

export interface CessionPattern {
    id: string
    programId: string
    patternNumber: number
    riGroupId: string
    riGroupName: string
    siPmlBand: SiPmlBand
    retentionPattern: RetentionPattern
    cessionSequence: CessionSequenceItem[]
    treatyMappings: CessionTreatyMapping[]
    productGradedRetention: ProductGradedRetention[]
    productSiPmlRetention: ProductSiPmlRetention[]
    grossRetentionDetails?: GrossRetentionDetails
}

export type XlArrangementType =
    | 'risk'
    | 'catastrophe'
    | 'risk_cum_catastrophe'
    | 'stop_loss'

export interface XlArrangement {
    id: string
    programId: string
    xlGroupId: string
    xlGroupName: string
    xlType: XlArrangementType
    treatyId: string
    treatyCode: string
    treatyName: string
    effectiveFrom: string
    effectiveTo: string
    isActive: boolean
}

export interface ReinsuranceProgram extends RiBaseEntity, WorkflowInfo {
    programType: string
    programCode: string
    programName: string
    financialYearId: string
    financialYear: string
    status: ProgramStatus
    description?: string
    programPeriod: EffectivePeriod
    cessionPatterns: CessionPattern[]
    xlArrangements: XlArrangement[]
    lob?: string
    fromEffectiveDate?: string
    toEffectiveDate?: string
    fromUwDate?: string
    toUwDate?: string
    fromIssuanceDate?: string
    toIssuanceDate?: string
    riProportionalGroupCode?: string
    riNonProportionalGroupCode?: string
    approvalStatus?: string
    isActive?: boolean
    commissionOverrides?: CommissionOverride[]
}

// ============================================================================
// FACULTATIVE PLACEMENT
// ============================================================================

export type FacultativeStatus =
    | 'draft'
    | 'pending'
    | 'pending_placement'
    | 'placed'
    | 'placed_active'
    | 'confirmed'
    | 'cancelled'
    | 'expired'

export type FacultativeTransactionType =
    | 'new_business'
    | 'renewal'
    | 'endorsement'
    | 'product_launch'
    | 'market_research'
    | 'customer_feedback'
    | 'sales_strategy'
    | 'brand_partnership'
    | 'social_media_campaign'
    | 'website_redesign'
    | 'quarterly_review'

export interface FacultativeParticipant {
    id: string
    reinsurerId: string
    reinsurerName: string
    sharePercentage: number
    shareAmount: number
    brokerId?: string
    brokerName?: string
    brokeragePercentage?: number
    commissionPercentage: number
    status: 'offered' | 'accepted' | 'declined'
    // Reinsurer-wise split details
    si?: number
    ogrPremium?: number
    premiumType?: 'OGR' | 'ONR' | 'NET'
    finalPremium?: number
    netEarning?: number
}

export interface FacultativePlacement extends RiBaseEntity, WorkflowInfo {
    placementCode: string
    policyNumber: string
    policyId: string
    insuredName: string
    productId: string
    productName: string
    lobName?: string
    departmentId: string
    departmentName: string
    sumInsured: number
    originalRetention: number
    facultativeAmount: number
    premium: number
    facultativePremium: number
    currency: string
    riskDescription?: string
    status: FacultativeStatus
    transactionType?: FacultativeTransactionType
    transactionDate?: string
    placementDate?: string
    expiryDate: string
    dueDate?: string
    participants: FacultativeParticipant[]
    // Proportionate details
    treatyName?: string
    treatyId?: string
    siCeded?: number
    cessionPercentage?: number
    treatyPremium?: number
}

// ============================================================================
// FAC ARRANGEMENT LIST API TYPES
// ============================================================================

export type FacArrangementStatus =
    | 'PENDING'
    | 'PLACED'
    | 'DRAFT'
    | 'PLCD'
    | 'PNDG'
export type FacPlacementType = 'PROP' | 'NONPROP' | 'MIXED'

export interface IFacCaseItem {
    facarrangementid: number
    quotationid: string | null
    proposalid: string | null
    policyid: string | null
    programcode: string | null
    ricessionbreakdownid: number | null
    customername: string | null
    transactioncode: string | null
    totalsi: number | null
    facplacementtype: FacPlacementType | null
    totalfacsi: number | null
    totalogrpremium: number | null
    cessionname: string | null
    status: FacArrangementStatus
    addeddate: string
}

export interface IGetFacArrangementListRequest {
    status?: FacArrangementStatus
    policyid?: string
    proposalid?: string
    quotationid?: string
    programcode?: string
}

// ============================================================================
// PROCESS FAC PLACEMENT REQUEST TYPES
// ============================================================================

export interface IFacReinsurerDistribution {
    reinsurercode: string
    reinsurerrole: 'leader' | 'follower'
    participationpercent: number
    risharesi?: number
    ogrpremium?: number
    facpremium: number
    commissiontype: string
    commissionpercentage?: number
    commissionamount?: number
    brokeragepaidby: string
    brokercode?: string
    brokerpercentage?: number
    settlementwith: string
    ppwdate: string
}

export interface IFacPropPayload {
    facsuminsured: number
    reinsurerdistribution: IFacReinsurerDistribution[]
}

export interface IFacTreatyPayload {
    sequence: number
    treatytype: string
    cessionpercentage?: number
    maxcessionlimit?: number
    surpluslinesize?: number
    nooflines?: number
    surplustotalcapacity?: number
    reinsurerdistribution: IFacReinsurerDistribution[]
}

export interface IFacLayerDetailPayload {
    layersequence: number
    deductible: number
    layerlimit: number
    premiumtype?: string
    rateonline?: number
    layerpremium?: number
    treaty: IFacTreatyPayload[]
}

export interface IFacNonPropPayload {
    facsuminsured: number
    faclayerdetail: IFacLayerDetailPayload[]
}

export interface IProcessFacPlacementRequest {
    facarrangementid?: number
    policyid?: string
    quotationid?: string
    proposalid?: string
    programcode?: string
    transactioncode?: string
    effectivedate?: string
    companycode?: string
    status: 'PLACED' | 'DRAFT'
    facprop?: IFacPropPayload
    facnonprop?: IFacNonPropPayload
}

// ============================================================================
// GET FAC ARRANGEMENT DETAIL
// ============================================================================

export interface IGetFacArrangementDetailRequest {
    facarrangementid: number
    companycode: string
}

export interface IFacDetailReinsurerDistribution {
    facnonpropparticipationid?: number
    reinsurercode: string
    reinsurerrole: 'leader' | 'follower'
    brokercode: string | null
    brokeragepaidby: string | null
    settlementwith: string
    participationpercent: number
    suminsured: number | null
    ogrpremium: number | null
    facpremium: number
    commissiontype: string
    commissioncalculatedon: string | null
    fixedcommissionrate: number | null
    fixedcommissionamount: number | null
    brokerpercentage: number | null
    ppwdate: string
}

export interface IFacDetailProp {
    facpropsi: number
    reinsurerdistribution: IFacDetailReinsurerDistribution[]
}

export interface IFacDetailNonPropTreaty {
    sequence: number
    treatytype: string
    cessionpercentage?: number
    maxcessionlimit?: number
    reinsurerdistribution: IFacDetailReinsurerDistribution[]
}

export interface IFacDetailLayer {
    layersequence: number
    deductible: number
    layerlimit: number
    premiumtype?: string
    rateonline?: number
    layerpremium?: number
    treaty: IFacDetailNonPropTreaty[]
}

export interface IFacDetailNonProp {
    facsuminsured: number
    faclayerdetail: IFacDetailLayer[]
}

export interface IFacArrangementDetail {
    facarrangementid: number
    quotationid: string | null
    proposalid: string | null
    policyid: string | null
    programcode: string | null
    facplacementtype: FacPlacementType | null
    facpropsi: number | null
    facnonpropsi: number | null
    totalfacsi: number | null
    totalogrpremium: number | null
    status: FacArrangementStatus
    transactioncode: string | null
    effectivedate: string | null
    facprop: IFacDetailProp | null
    facnonprop: IFacDetailNonProp | null
}

// ============================================================================
// RETROCESSION
// ============================================================================

export interface RetrocessionArrangement extends RiBaseEntity, WorkflowInfo {
    arrangementCode: string
    arrangementName: string
    financialYearId: string
    financialYear: string
    arrangementType: 'quota_share' | 'surplus' | 'xl'
    originalTreatyId?: string
    originalTreatyName?: string
    retrocessionPercentage: number
    retrocessionAmount: number
    currency: string
    status: TreatyStatus
    effectiveFrom: string
    effectiveTo: string
    retrocessionaires: TreatyReinsurer[]
}
