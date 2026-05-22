/**
 * Reinsurance Mock Data
 *
 * This file contains mock data for all reinsurance entities.
 * Used for development and testing before actual API integration.
 */
import type {
    Period,
    AlterCession,
    Broker,
    CashCall,
    CashLossAdvice,
    // Claims types
    CatastrophicEvent,
    FacultativePlacement,
    GlEntry,
    Grading,
    LookupOption,
    NonProportionalRiGroup,
    PmlConfiguration,
    PortfolioTransfer,
    PreliminaryLossAdvice,
    ProportionalRiGroup,
    ProportionalTreatyAccounting,
    // Underwriting types
    ProposalOverride,
    RatingAuthority,
    ReinsurerRating,
    RetrocessionArrangement,
    RiClaim,
    RiCountry,
    RiCurrency,
    RiDepartment,
    RiLineOfBusiness,
    RiProduct,
    RiReceipt,
    RiskXlRecovery,
    Settlement,
    StatementOfAccount,
    StopLossXl,
    TreatyOpeningBalance,
} from '@/types/reinsurance'

// ============================================================================
// BASE HELPERS
// ============================================================================

const baseEntity = (id: string) => ({
    id,
    createdAt: '2025-01-01T00:00:00Z',
    createdBy: 'system',
    updatedAt: '2025-01-01T00:00:00Z',
    updatedBy: 'system',
})

// ============================================================================
// COUNTRIES
// ============================================================================

export const mockCountries: RiCountry[] = [
    {
        ...baseEntity('cnt-001'),
        countryCode: 'IN',
        countryName: 'India',
        shortName: 'IND',
        economicStatus: 'developing',
        currencyStability: 'stable',
        insuranceRegulations: 'IRDAI Regulated',
        marketPractice: 'Standard',
        politicalStability: 'stable',
        isActive: true,
    },
    {
        ...baseEntity('cnt-002'),
        countryCode: 'GB',
        countryName: 'United Kingdom',
        shortName: 'UK',
        economicStatus: 'developed',
        currencyStability: 'stable',
        insuranceRegulations: 'PRA/FCA Regulated',
        marketPractice: "Lloyd's Market",
        politicalStability: 'stable',
        isActive: true,
    },
    {
        ...baseEntity('cnt-003'),
        countryCode: 'CH',
        countryName: 'Switzerland',
        shortName: 'CHE',
        economicStatus: 'developed',
        currencyStability: 'stable',
        insuranceRegulations: 'FINMA Regulated',
        marketPractice: 'Standard',
        politicalStability: 'stable',
        isActive: true,
    },
    {
        ...baseEntity('cnt-004'),
        countryCode: 'DE',
        countryName: 'Germany',
        shortName: 'DEU',
        economicStatus: 'developed',
        currencyStability: 'stable',
        insuranceRegulations: 'BaFin Regulated',
        marketPractice: 'Standard',
        politicalStability: 'stable',
        isActive: true,
    },
    {
        ...baseEntity('cnt-005'),
        countryCode: 'US',
        countryName: 'United States',
        shortName: 'USA',
        economicStatus: 'developed',
        currencyStability: 'stable',
        insuranceRegulations: 'State Regulated',
        marketPractice: 'Standard',
        politicalStability: 'stable',
        isActive: true,
    },
    {
        ...baseEntity('cnt-006'),
        countryCode: 'SG',
        countryName: 'Singapore',
        shortName: 'SGP',
        economicStatus: 'developed',
        currencyStability: 'stable',
        insuranceRegulations: 'MAS Regulated',
        marketPractice: 'Standard',
        politicalStability: 'stable',
        isActive: true,
    },
]

// ============================================================================
// CURRENCIES
// ============================================================================

export const mockCurrencies: RiCurrency[] = [
    {
        ...baseEntity('cur-001'),
        currencyCode: 'INR',
        currencyName: 'Indian Rupee',
        currencyShortName: 'INR',
        symbol: '₹',
        countryCode: 'IN',
        countryName: 'India',
        decimalPlaces: 2,
        isBaseCurrency: true,
        isActive: true,
    },
    {
        ...baseEntity('cur-002'),
        currencyCode: 'USD',
        currencyName: 'US Dollar',
        currencyShortName: 'USD',
        symbol: '$',
        countryCode: 'US',
        countryName: 'United States',
        decimalPlaces: 2,
        isBaseCurrency: false,
        isActive: true,
    },
    {
        ...baseEntity('cur-003'),
        currencyCode: 'GBP',
        currencyName: 'British Pound',
        currencyShortName: 'GBP',
        symbol: '£',
        countryCode: 'GB',
        countryName: 'United Kingdom',
        decimalPlaces: 2,
        isBaseCurrency: false,
        isActive: true,
    },
    {
        ...baseEntity('cur-004'),
        currencyCode: 'EUR',
        currencyName: 'Euro',
        currencyShortName: 'EUR',
        symbol: '€',
        countryCode: 'DE',
        countryName: 'Germany',
        decimalPlaces: 2,
        isBaseCurrency: false,
        isActive: true,
    },
    {
        ...baseEntity('cur-005'),
        currencyCode: 'CHF',
        currencyName: 'Swiss Franc',
        currencyShortName: 'CHF',
        symbol: 'CHF',
        countryCode: 'CH',
        countryName: 'Switzerland',
        decimalPlaces: 2,
        isBaseCurrency: false,
        isActive: true,
    },
]

// ============================================================================
// REINSURERS
// ============================================================================

// export const mockReinsurers: Reinsurer[] = [
//   {
//     ...baseEntity("rei-001"),
//     reinsurerCode: "GICINRE",
//     reinsurerName: "GIC Re (General Insurance Corporation of India)",
//     reinsurerShortName: "GIC Re",
//     reinsurerType: "professional",
//     organizationType: "government",
//     countryCode: "IN",
//     countryName: "India",
//     currency: "INR",
//     currentRatingId: "rat-001",
//     currentRating: "A- (Excellent)",
//     creditRatingEffectiveFrom: "2024-01-01",
//     reinsurerInvolvedIn: ["treaty", "facultative"],
//     panNumber: "AAACG1234K",
//     taxIdentificationNumber: "IN1234567890",
//     effectiveFrom: "2000-01-01",
//     creditRatingHistory: [],
//     contactDetails: [
//       {
//         type: "primary",
//         contactPerson: "Mr. Rajesh Kumar",
//         designation: "General Manager - Reinsurance",
//         email: "reinsurance@gicofindia.com",
//         phone: "+91-22-22856000",
//       },
//     ],
//     bankAccounts: [
//       {
//         id: "ba-001",
//         bankName: "State Bank of India",
//         branchName: "Nariman Point",
//         accountNumber: "1234567890",
//         accountType: "current",
//         ifscCode: "SBIN0000001",
//         currency: "INR",
//         isDefault: true,
//       },
//     ],
//     isActive: true,
//   },
//   {
//     ...baseEntity("rei-002"),
//     reinsurerCode: "SWISSRE",
//     reinsurerName: "Swiss Reinsurance Company Ltd",
//     reinsurerShortName: "Swiss Re",
//     reinsurerType: "professional",
//     organizationType: "public",
//     countryCode: "CH",
//     countryName: "Switzerland",
//     currency: "CHF",
//     currentRatingId: "rat-002",
//     currentRating: "AA- (Very Strong)",
//     creditRatingEffectiveFrom: "2024-01-01",
//     reinsurerInvolvedIn: ["treaty", "facultative", "retrocession"],
//     taxIdentificationNumber: "CHE-123.456.789",
//     effectiveFrom: "1990-01-01",
//     creditRatingHistory: [],
//     contactDetails: [
//       {
//         type: "primary",
//         contactPerson: "Mr. Hans Mueller",
//         designation: "Vice President - Asia Pacific",
//         email: "india@swissre.com",
//         phone: "+41-43-285-2121",
//       },
//     ],
//     bankAccounts: [
//       {
//         id: "ba-002",
//         bankName: "UBS AG",
//         branchName: "Zurich Main",
//         accountNumber: "CH93 0076 2011 6238 5295 7",
//         accountType: "current",
//         swiftCode: "UBSWCHZH80A",
//         currency: "CHF",
//         isDefault: true,
//       },
//     ],
//     isActive: true,
//   },
//   {
//     ...baseEntity("rei-003"),
//     reinsurerCode: "MUNICHRE",
//     reinsurerName: "Munich Reinsurance Company",
//     reinsurerShortName: "Munich Re",
//     reinsurerType: "professional",
//     organizationType: "public",
//     countryCode: "DE",
//     countryName: "Germany",
//     currency: "EUR",
//     currentRatingId: "rat-003",
//     currentRating: "AA- (Very Strong)",
//     creditRatingEffectiveFrom: "2024-01-01",
//     reinsurerInvolvedIn: ["treaty", "facultative", "retrocession"],
//     taxIdentificationNumber: "DE123456789",
//     effectiveFrom: "1990-01-01",
//     creditRatingHistory: [],
//     contactDetails: [
//       {
//         type: "primary",
//         contactPerson: "Mr. Stefan Schneider",
//         designation: "Head of South Asia",
//         email: "india@munichre.com",
//         phone: "+49-89-3891-0",
//       },
//     ],
//     bankAccounts: [
//       {
//         id: "ba-003",
//         bankName: "Deutsche Bank",
//         branchName: "Munich Main",
//         accountNumber: "DE89 3704 0044 0532 0130 00",
//         accountType: "current",
//         swiftCode: "DEUTDEMM",
//         currency: "EUR",
//         isDefault: true,
//       },
//     ],
//     isActive: true,
//   },
//   {
//     ...baseEntity("rei-004"),
//     reinsurerCode: "LLOYDS",
//     reinsurerName: "Lloyd's of London",
//     reinsurerShortName: "Lloyd's",
//     reinsurerType: "pool",
//     organizationType: "mutual",
//     countryCode: "GB",
//     countryName: "United Kingdom",
//     currency: "GBP",
//     currentRatingId: "rat-004",
//     currentRating: "A+ (Strong)",
//     creditRatingEffectiveFrom: "2024-01-01",
//     reinsurerInvolvedIn: ["treaty", "facultative"],
//     taxIdentificationNumber: "GB123456789",
//     effectiveFrom: "1990-01-01",
//     creditRatingHistory: [],
//     contactDetails: [
//       {
//         type: "primary",
//         contactPerson: "Mr. James Wilson",
//         designation: "India Desk",
//         email: "india@lloyds.com",
//         phone: "+44-20-7327-1000",
//       },
//     ],
//     bankAccounts: [
//       {
//         id: "ba-004",
//         bankName: "Barclays Bank",
//         branchName: "London Main",
//         accountNumber: "GB82 WEST 1234 5698 7654 32",
//         accountType: "current",
//         swiftCode: "BARCGB22",
//         currency: "GBP",
//         isDefault: true,
//       },
//     ],
//     isActive: true,
//   },
// ];

// ============================================================================
// BROKERS (Note: Now using real API - this mock data kept for reference only)
// ============================================================================

export const mockBrokers: Broker[] = [
    {
        ...baseEntity('brk-001'),
        brokerCode: 'GUYCAR',
        brokerName: 'Guy Carpenter & Company',
        brokerType: 'COMPOSITE',
        licenseNumber: 'BROKER/US/12345',
        licenseValidFrom: '2024-01-01',
        licenseValidTo: '2026-12-31',
        remarks: 'Global reinsurance broker',
        sortOrder: 1,
        isActive: true,
    },
    {
        ...baseEntity('brk-002'),
        brokerCode: 'AONBEN',
        brokerName: 'Aon Reinsurance Solutions',
        brokerType: 'COMPOSITE',
        licenseNumber: 'BROKER/US/12346',
        licenseValidFrom: '2024-01-01',
        licenseValidTo: '2026-12-31',
        remarks: 'Leading reinsurance broker',
        sortOrder: 2,
        isActive: true,
    },
    {
        ...baseEntity('brk-003'),
        brokerCode: 'WILLIS',
        brokerName: 'Willis Re',
        brokerType: 'COMPOSITE',
        licenseNumber: 'BROKER/US/12347',
        licenseValidFrom: '2024-01-01',
        licenseValidTo: '2026-12-31',
        sortOrder: 3,
        isActive: true,
    },
]

// ============================================================================
// LOB & DEPARTMENTS
// ============================================================================

export const mockLobs: RiLineOfBusiness[] = [
    {
        ...baseEntity('lob-001'),
        lobCode: 'FIRE',
        lobName: 'Fire',
        lobShortName: 'Fire',
        description: 'Fire and Allied Perils Insurance',
        sortOrder: 1,
        isActive: true,
    },
    {
        ...baseEntity('lob-002'),
        lobCode: 'MARINE',
        lobName: 'Marine',
        lobShortName: 'Marine',
        description: 'Marine Cargo and Hull Insurance',
        sortOrder: 2,
        isActive: true,
    },
    {
        ...baseEntity('lob-003'),
        lobCode: 'MOTOR',
        lobName: 'Motor',
        lobShortName: 'Motor',
        description: 'Motor Vehicle Insurance',
        sortOrder: 3,
        isActive: true,
    },
    {
        ...baseEntity('lob-004'),
        lobCode: 'ENGINEERING',
        lobName: 'Engineering',
        lobShortName: 'Engr',
        description: 'Engineering and Construction Insurance',
        sortOrder: 4,
        isActive: true,
    },
    {
        ...baseEntity('lob-005'),
        lobCode: 'MISC',
        lobName: 'Miscellaneous',
        lobShortName: 'Misc',
        description: 'Miscellaneous Insurance Lines',
        sortOrder: 5,
        isActive: true,
    },
]

export const mockDepartments: RiDepartment[] = [
    {
        ...baseEntity('dep-001'),
        departmentCode: 'FIRE_IND',
        departmentName: 'Fire - Industrial',
        lobId: 'lob-001',
        lobName: 'Fire',
        description: 'Industrial Fire Insurance',
        isActive: true,
    },
    {
        ...baseEntity('dep-002'),
        departmentCode: 'FIRE_NON_IND',
        departmentName: 'Fire - Non-Industrial',
        lobId: 'lob-001',
        lobName: 'Fire',
        description: 'Non-Industrial Fire Insurance',
        isActive: true,
    },
    {
        ...baseEntity('dep-003'),
        departmentCode: 'MARINE_CARGO',
        departmentName: 'Marine Cargo',
        lobId: 'lob-002',
        lobName: 'Marine',
        description: 'Marine Cargo Insurance',
        isActive: true,
    },
    {
        ...baseEntity('dep-004'),
        departmentCode: 'MARINE_HULL',
        departmentName: 'Marine Hull',
        lobId: 'lob-002',
        lobName: 'Marine',
        description: 'Marine Hull Insurance',
        isActive: true,
    },
    {
        ...baseEntity('dep-005'),
        departmentCode: 'MOTOR_OD',
        departmentName: 'Motor OD',
        lobId: 'lob-003',
        lobName: 'Motor',
        description: 'Motor Own Damage',
        isActive: true,
    },
    {
        ...baseEntity('dep-006'),
        departmentCode: 'MOTOR_TP',
        departmentName: 'Motor TP',
        lobId: 'lob-003',
        lobName: 'Motor',
        description: 'Motor Third Party',
        isActive: true,
    },
    {
        ...baseEntity('dep-007'),
        departmentCode: 'ENGR_CAR',
        departmentName: 'Engineering CAR/EAR',
        lobId: 'lob-004',
        lobName: 'Engineering',
        description: 'Contractors All Risk / Erection All Risk',
        isActive: true,
    },
]

// ============================================================================
// PRODUCTS
// ============================================================================

export const mockProducts: RiProduct[] = [
    {
        ...baseEntity('prd-001'),
        productCode: 'SFSP',
        productName: 'Standard Fire & Special Perils',
        productShortName: 'SFSP',
        lobId: 'lob-001',
        lobName: 'Fire',
        departmentId: 'dep-001',
        departmentName: 'Fire - Industrial',
        policyType: 'Package',
        isPolicyCessionRequired: true,
        isClaimCessionRequired: true,
        description: 'Standard Fire and Special Perils Policy',
        isActive: true,
        groupCode: 'FIRE_PROP',
        groupName: 'Fire Proportional Group',
        lob: 'Fire',
        productid: 'prd-001',
        productname: 'Standard Fire & Special Perils',
        shortform: 'SFSP',
    },
    {
        ...baseEntity('prd-002'),
        productCode: 'IAR',
        productName: 'Industrial All Risk',
        productShortName: 'IAR',
        lobId: 'lob-001',
        lobName: 'Fire',
        departmentId: 'dep-001',
        departmentName: 'Fire - Industrial',
        policyType: 'All Risk',
        isPolicyCessionRequired: true,
        isClaimCessionRequired: true,
        description: 'Industrial All Risk Policy',
        isActive: true,
        groupCode: 'FIRE_PROP',
        groupName: 'Fire Proportional Group',
        lob: 'Fire',
        productid: 'prd-002',
        productname: 'Industrial All Risk',
        shortform: 'IAR',
    },
    {
        ...baseEntity('prd-003'),
        productCode: 'CPIP',
        productName: 'Commercial Package Insurance',
        productShortName: 'CPIP',
        lobId: 'lob-001',
        lobName: 'Fire',
        departmentId: 'dep-002',
        departmentName: 'Fire - Non-Industrial',
        policyType: 'Package',
        isPolicyCessionRequired: true,
        isClaimCessionRequired: true,
        description: 'Commercial Package Insurance Policy',
        isActive: true,
        groupCode: 'FIRE_PROP',
        groupName: 'Fire Proportional Group',
        lob: 'Fire',
        productid: 'prd-003',
        productname: 'Commercial Package Insurance',
        shortform: 'CPIP',
    },
    {
        ...baseEntity('prd-004'),
        productCode: 'MC',
        productName: 'Marine Cargo Open Policy',
        productShortName: 'MC',
        lobId: 'lob-002',
        lobName: 'Marine',
        departmentId: 'dep-003',
        departmentName: 'Marine Cargo',
        policyType: 'Open',
        isPolicyCessionRequired: true,
        isClaimCessionRequired: true,
        description: 'Marine Cargo Insurance',
        isActive: true,
        groupCode: 'MARINE_PROP',
        groupName: 'Marine Proportional Group',
        lob: 'Marine',
        productid: 'prd-004',
        productname: 'Marine Cargo Open Policy',
        shortform: 'MC',
    },
    {
        ...baseEntity('prd-005'),
        productCode: 'CAR',
        productName: 'Contractors All Risk',
        productShortName: 'CAR',
        lobId: 'lob-004',
        lobName: 'Engineering',
        departmentId: 'dep-007',
        departmentName: 'Engineering CAR/EAR',
        policyType: 'Project',
        isPolicyCessionRequired: true,
        isClaimCessionRequired: true,
        description: 'Contractors All Risk Policy',
        isActive: true,
        groupCode: 'ENG_PROP',
        groupName: 'Engineering Proportional Group',
        lob: 'Engineering',
        productid: 'prd-005',
        productname: 'Contractors All Risk',
        shortform: 'CAR',
    },
]

// ============================================================================
// RI GROUPS
// ============================================================================

export const mockProportionalGroups: ProportionalRiGroup[] = [
    {
        ...baseEntity('prg-001'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        groupCode: 'FIRE_PROP',
        groupName: 'Fire Proportional Group',
        description: 'Proportional treaty group for Fire LOB',
        effectiveFrom: '2024-04-01',
        effectiveTo: '2025-03-31',
        isActive: true,
    },
    {
        ...baseEntity('prg-002'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        groupCode: 'MARINE_PROP',
        groupName: 'Marine Proportional Group',
        description: 'Proportional treaty group for Marine LOB',
        effectiveFrom: '2024-04-01',
        effectiveTo: '2025-03-31',
        isActive: true,
    },
    {
        ...baseEntity('prg-003'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        groupCode: 'ENGR_PROP',
        groupName: 'Engineering Proportional Group',
        description: 'Proportional treaty group for Engineering LOB',
        effectiveFrom: '2024-04-01',
        effectiveTo: '2025-03-31',
        isActive: true,
    },
]

export const mockNonProportionalGroups: NonProportionalRiGroup[] = [
    {
        ...baseEntity('npg-001'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        xlGroupCode: 'FIRE_RISK_XL',
        xlGroupName: 'Fire Risk XL Group',
        xlType: 'risk',
        aggregateCover: 500000000,
        description: 'Risk XL group for Fire LOB',
        isActive: true,
    },
    {
        ...baseEntity('npg-002'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        xlGroupCode: 'FIRE_CAT_XL',
        xlGroupName: 'Fire Catastrophe XL Group',
        xlType: 'catastrophe',
        aggregateCover: 2000000000,
        description: 'Catastrophe XL group for Fire LOB',
        isActive: true,
    },
    {
        ...baseEntity('npg-003'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        xlGroupCode: 'FIRE_STOP_LOSS',
        xlGroupName: 'Fire Stop Loss Group',
        xlType: 'stop_loss',
        aggregateCover: 1000000000,
        description: 'Stop Loss group for Fire LOB',
        isActive: true,
    },
]

// ============================================================================
// ACCOUNTING YEARS (Mock data - now using real API)
// ============================================================================

export const mockAccountingYears: Period[] = [
    {
        ...baseEntity('fy-001'),
        periodCode: 'FY2024-25',
        periodName: 'Financial Year 2024-25',
        periodTypeCode: 'accountingyear',
        startDate: '2024-04-01',
        endDate: '2025-03-31',
        isCurrent: true,
        isClosed: false,
        sortOrder: 1,
        isActive: true,
    },
    {
        ...baseEntity('fy-002'),
        periodCode: 'FY2023-24',
        periodName: 'Financial Year 2023-24',
        periodTypeCode: 'accountingyear',
        startDate: '2023-04-01',
        endDate: '2024-03-31',
        isCurrent: false,
        isClosed: true,
        closedDate: '2024-06-30',
        closedBy: 'admin',
        sortOrder: 2,
        isActive: true,
    },
    {
        ...baseEntity('fy-003'),
        periodCode: 'FY2025-26',
        periodName: 'Financial Year 2025-26',
        periodTypeCode: 'accountingyear',
        startDate: '2025-04-01',
        endDate: '2026-03-31',
        isCurrent: false,
        isClosed: false,
        sortOrder: 3,
        isActive: true,
    },
]

// ============================================================================
// RATING AUTHORITIES
// ============================================================================

export const mockRatingAuthorities: RatingAuthority[] = [
    {
        ...baseEntity('rauth-001'),
        authorityCode: 'AM_BEST',
        authorityName: 'A.M. Best Company',
        authorityShortName: 'AM Best',
        countryCode: 'US',
        countryName: 'United States',
        website: 'https://www.ambest.com',
        description:
            'Global credit rating agency focused on insurance industry',
        isActive: true,
    },
    {
        ...baseEntity('rauth-002'),
        authorityCode: 'SP',
        authorityName: "Standard & Poor's",
        authorityShortName: 'S&P',
        countryCode: 'US',
        countryName: 'United States',
        website: 'https://www.spglobal.com',
        description: 'Global credit rating and research firm',
        isActive: true,
    },
    {
        ...baseEntity('rauth-003'),
        authorityCode: 'MOODYS',
        authorityName: "Moody's Investors Service",
        authorityShortName: "Moody's",
        countryCode: 'US',
        countryName: 'United States',
        website: 'https://www.moodys.com',
        description: 'Global credit rating, research and risk analysis firm',
        isActive: true,
    },
    {
        ...baseEntity('rauth-004'),
        authorityCode: 'FITCH',
        authorityName: 'Fitch Ratings',
        authorityShortName: 'Fitch',
        countryCode: 'US',
        countryName: 'United States',
        website: 'https://www.fitchratings.com',
        description: 'Global credit rating agency',
        isActive: true,
    },
]

// ============================================================================
// REINSURER RATINGS (Credit History - Mock data, now using real API)
// ============================================================================

export const mockReinsurerRatings: ReinsurerRating[] = [
    {
        ...baseEntity('rrat-001'),
        reinsurerCode: 'SWISSRE',
        reinsurerName: 'Swiss Re',
        ratingCode: 'A++',
        ratingDescription: 'Superior',
        agencyCode: 'AM_BEST',
        agencyName: 'A.M. Best Company',
        effectiveFrom: '2020-01-01',
        remarks: 'Excellent financial strength',
    },
    {
        ...baseEntity('rrat-002'),
        reinsurerCode: 'MUNICHRE',
        reinsurerName: 'Munich Re',
        ratingCode: 'A+',
        ratingDescription: 'Superior',
        agencyCode: 'AM_BEST',
        agencyName: 'A.M. Best Company',
        effectiveFrom: '2020-01-01',
    },
    {
        ...baseEntity('rrat-003'),
        reinsurerCode: 'SWISSRE',
        reinsurerName: 'Swiss Re',
        ratingCode: 'AA-',
        ratingDescription: 'Very Strong',
        agencyCode: 'SP',
        agencyName: "Standard & Poor's",
        effectiveFrom: '2020-01-01',
    },
    {
        ...baseEntity('rrat-004'),
        reinsurerCode: 'MUNICHRE',
        reinsurerName: 'Munich Re',
        ratingCode: 'AA-',
        ratingDescription: 'Very Strong',
        agencyCode: 'SP',
        agencyName: "Standard & Poor's",
        effectiveFrom: '2020-01-01',
    },
]

// ============================================================================
// GRADING
// ============================================================================

export const mockGradings: Grading[] = [
    {
        ...baseEntity('grd-001'),
        departmentId: 'dep-001',
        departmentName: 'Fire - Industrial',
        productId: 'prd-001',
        productName: 'Standard Fire & Special Perils',
        effectiveFrom: '2024-04-01',
        effectiveTo: '2025-03-31',
        grades: [
            {
                code: 'A',
                name: 'Grade A',
                description: 'Excellent risk profile',
                retentionPercentage: 30,
                riskLevel: 'low',
                sortOrder: 1,
                isConfirmed: true,
            },
            {
                code: 'B',
                name: 'Grade B',
                description: 'Good risk profile',
                retentionPercentage: 25,
                riskLevel: 'medium',
                sortOrder: 2,
                isConfirmed: true,
            },
            {
                code: 'C',
                name: 'Grade C',
                description: 'Average risk profile',
                retentionPercentage: 20,
                riskLevel: 'high',
                sortOrder: 3,
                isConfirmed: true,
            },
            {
                code: 'D',
                name: 'Grade D',
                description: 'High risk profile',
                retentionPercentage: 15,
                riskLevel: 'very_high',
                sortOrder: 4,
                isConfirmed: false,
            },
        ],
    },
    {
        ...baseEntity('grd-002'),
        departmentId: 'dep-003',
        departmentName: 'Marine Cargo',
        productId: 'prd-004',
        productName: 'Marine Cargo Open Policy',
        effectiveFrom: '2024-04-01',
        grades: [
            {
                code: 'A',
                name: 'Grade A',
                description: 'Low risk cargo',
                retentionPercentage: 35,
                riskLevel: 'low',
                sortOrder: 1,
                isConfirmed: true,
            },
            {
                code: 'B',
                name: 'Grade B',
                description: 'Standard cargo',
                retentionPercentage: 25,
                riskLevel: 'medium',
                sortOrder: 2,
                isConfirmed: true,
            },
        ],
    },
]

// ============================================================================
// PML CONFIGURATION
// ============================================================================

export const mockPmlConfigurations: PmlConfiguration[] = [
    {
        ...baseEntity('pml-001'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        lobId: 'lob-001',
        lobCode: 'FIRE',
        lobName: 'Fire',
        productId: 'prd-001',
        productCode: 'SFSP',
        productName: 'Standard Fire & Special Perils',
        sectionCode: 'BUILDING',
        sectionName: 'Building Section',
        pmlSiPercentage: 60,
        effectiveFrom: '2024-04-01',
        effectiveTo: '2025-03-31',
    },
    {
        ...baseEntity('pml-002'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        lobId: 'lob-001',
        lobCode: 'FIRE',
        lobName: 'Fire',
        productId: 'prd-001',
        productCode: 'SFSP',
        productName: 'Standard Fire & Special Perils',
        sectionCode: 'STOCK',
        sectionName: 'Stock Section',
        pmlSiPercentage: 100,
        effectiveFrom: '2024-04-01',
        effectiveTo: '2025-03-31',
    },
    {
        ...baseEntity('pml-003'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        lobId: 'lob-001',
        lobCode: 'FIRE',
        lobName: 'Fire',
        productId: 'prd-002',
        productCode: 'IAR',
        productName: 'Industrial All Risk',
        pmlSiPercentage: 50,
        effectiveFrom: '2024-04-01',
        effectiveTo: '2025-03-31',
    },
    {
        ...baseEntity('pml-004'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        lobId: 'lob-004',
        lobCode: 'ENGINEERING',
        lobName: 'Engineering',
        productId: 'prd-005',
        productCode: 'CAR',
        productName: 'Contractors All Risk',
        pmlSiPercentage: 40,
        effectiveFrom: '2024-04-01',
    },
]

// ============================================================================
// LOOKUP HELPERS
// ============================================================================

export const getLookupOptions = <T extends { id: string }>(
    items: T[],
    labelField: keyof T,
    valueField: keyof T = 'id' as keyof T
): LookupOption[] => {
    return items.map((item) => ({
        value: String(item[valueField]),
        label: String(item[labelField]),
    }))
}

export const mockCountryLookup: LookupOption[] = getLookupOptions(
    mockCountries,
    'countryName',
    'countryCode'
)
export const mockCurrencyLookup: LookupOption[] = getLookupOptions(
    mockCurrencies,
    'currencyName',
    'currencyCode'
)

export const mockBrokerLookup: LookupOption[] = getLookupOptions(
    mockBrokers,
    'brokerName'
)
export const mockLobLookup: LookupOption[] = getLookupOptions(
    mockLobs,
    'lobName'
)
export const mockDepartmentLookup: LookupOption[] = getLookupOptions(
    mockDepartments,
    'departmentName'
)
export const mockProductLookup: LookupOption[] = getLookupOptions(
    mockProducts,
    'productName'
)
export const mockAccountingYearLookup: LookupOption[] = getLookupOptions(
    mockAccountingYears,
    'periodName'
)
export const mockProportionalGroupLookup: LookupOption[] = getLookupOptions(
    mockProportionalGroups,
    'groupName'
)
export const mockNonProportionalGroupLookup: LookupOption[] = getLookupOptions(
    mockNonProportionalGroups,
    'xlGroupName'
)

// ============================================================================
// FACULTATIVE PLACEMENTS
// ============================================================================

export const mockFacultativePlacements: FacultativePlacement[] = [
    {
        ...baseEntity('fac-001'),
        placementCode: 'FAC-2024-001',
        policyNumber: 'POL-FIRE-2024-00123',
        policyId: 'pol-001',
        insuredName: 'ABC Industries Pvt Ltd',
        productId: 'prd-001',
        productName: 'Standard Fire & Special Perils',
        departmentId: 'dep-001',
        departmentName: 'Fire - Industrial',
        sumInsured: 2000000000,
        originalRetention: 500000000,
        facultativeAmount: 1500000000,
        premium: 20000000,
        facultativePremium: 15000000,
        currency: 'INR',
        riskDescription:
            'Large industrial complex - Chemical manufacturing facility',
        status: 'placed',
        placementDate: '2024-05-15',
        expiryDate: '2025-05-14',
        participants: [
            {
                id: 'fp-001',
                reinsurerId: 'rei-002',
                reinsurerName: 'Swiss Re',
                sharePercentage: 40,
                shareAmount: 600000000,
                brokerId: 'brk-002',
                brokerName: 'Aon Benfield',
                brokeragePercentage: 5,
                commissionPercentage: 25,
                status: 'accepted',
            },
            {
                id: 'fp-002',
                reinsurerId: 'rei-003',
                reinsurerName: 'Munich Re',
                sharePercentage: 35,
                shareAmount: 525000000,
                brokerId: 'brk-003',
                brokerName: 'Willis',
                brokeragePercentage: 5,
                commissionPercentage: 25,
                status: 'accepted',
            },
            {
                id: 'fp-003',
                reinsurerId: 'rei-004',
                reinsurerName: "Lloyd's",
                sharePercentage: 25,
                shareAmount: 375000000,
                brokerId: 'brk-001',
                brokerName: 'GJ Consultants',
                brokeragePercentage: 5,
                commissionPercentage: 25,
                status: 'accepted',
            },
        ],
    },
    {
        ...baseEntity('fac-002'),
        placementCode: 'FAC-2024-002',
        policyNumber: 'POL-ENGR-2024-00045',
        policyId: 'pol-002',
        insuredName: 'XYZ Construction Ltd',
        productId: 'prd-005',
        productName: 'Contractors All Risk',
        departmentId: 'dep-007',
        departmentName: 'Engineering CAR/EAR',
        sumInsured: 5000000000,
        originalRetention: 1000000000,
        facultativeAmount: 4000000000,
        premium: 50000000,
        facultativePremium: 40000000,
        currency: 'INR',
        riskDescription: 'Metro rail construction project - Phase 3',
        status: 'pending_placement',
        expiryDate: '2027-12-31',
        participants: [
            {
                id: 'fp-004',
                reinsurerId: 'rei-002',
                reinsurerName: 'Swiss Re',
                sharePercentage: 50,
                shareAmount: 2000000000,
                brokerId: 'brk-002',
                brokerName: 'Aon Benfield',
                brokeragePercentage: 5,
                commissionPercentage: 20,
                status: 'offered',
            },
        ],
    },
]

// ============================================================================
// RETROCESSION ARRANGEMENTS
// ============================================================================

export const mockRetrocessions: RetrocessionArrangement[] = [
    {
        ...baseEntity('retro-001'),
        arrangementCode: 'RETRO-QS-2024',
        arrangementName: 'Quota Share Retrocession 2024-25',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        arrangementType: 'quota_share',
        originalTreatyId: 'trt-001',
        originalTreatyName: 'Fire Quota Share Treaty 2024-25',
        retrocessionPercentage: 20,
        retrocessionAmount: 160000000,
        currency: 'INR',
        status: 'approved',
        effectiveFrom: '2024-04-01',
        effectiveTo: '2025-03-31',
        retrocessionaires: [
            {
                id: 'rc-001',
                reinsurerId: 'rei-002',
                reinsurerName: 'Swiss Re',
                reinsurerCode: 'SWISSRE',
                sharePercentage: 100,
                brokerId: 'brk-002',
                brokerName: 'Aon Benfield',
                brokeragePercentage: 2.5,
                isLeader: true,
                effectiveFrom: '2024-04-01',
                bankAccounts: [],
            },
        ],
    },
]

// ============================================================================
// TREATY OPENING BALANCES
// ============================================================================

export const mockTreatyOpeningBalances: TreatyOpeningBalance[] = [
    {
        ...baseEntity('tob-001'),
        treatyId: 'trt-001',
        treatyName: 'Fire Quota Share Treaty 2024-25',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        reinsurerId: 'rei-001',
        reinsurerName: 'GIC Re',
        openingPremium: 25000000,
        openingClaims: 5000000,
        openingCommission: 7500000,
        openingBalance: 12500000,
        currency: 'INR',
        remarks: 'Carried forward from FY 2023-24',
    },
    {
        ...baseEntity('tob-002'),
        treatyId: 'trt-001',
        treatyName: 'Fire Quota Share Treaty 2024-25',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        reinsurerId: 'rei-002',
        reinsurerName: 'Swiss Re',
        openingPremium: 15000000,
        openingClaims: 3000000,
        openingCommission: 4500000,
        openingBalance: 7500000,
        currency: 'INR',
        remarks: 'Carried forward from FY 2023-24',
    },
]

// ============================================================================
// PROPOSAL OVERRIDES
// ============================================================================

export const mockProposalOverrides: ProposalOverride[] = [
    {
        ...baseEntity('po-001'),
        overrideCode: 'OVR-2024-001',
        proposalNumber: 'PROP-FIRE-2024-00456',
        insuredName: 'Large Industrial Corp Ltd',
        productId: 'prd-001',
        productName: 'Standard Fire & Special Perils',
        departmentId: 'dep-001',
        departmentName: 'Fire - Industrial',
        sumInsured: 5000000000,
        premium: 50000000,
        originalRetention: 500000000,
        overrideRetention: 300000000,
        retentionBasis: 'amount',
        overrideReason: 'large_si',
        reasonDescription: 'Sum insured exceeds normal treaty limits',
        requestedBy: 'UW001',
        requestedDate: '2024-06-15',
        status: 'approved',
        approvedBy: 'HOUW001',
        approvedDate: '2024-06-16',
        currency: 'INR',
        cessionDetails: [
            {
                id: 'pcd-001',
                arrangementType: 'quota_share',
                treatyId: 'trt-001',
                treatyCode: 'FIRE-QS-2024',
                treatyName: 'Fire Quota Share Treaty 2024-25',
                originalCessionPercent: 70,
                overrideCessionPercent: 80,
                originalCessionAmount: 3500000000,
                overrideCessionAmount: 4000000000,
                currency: 'INR',
            },
            {
                id: 'pcd-002',
                arrangementType: 'surplus',
                treatyId: 'trt-002',
                treatyCode: 'FIRE-SUR-2024',
                treatyName: 'Fire First Surplus Treaty 2024-25',
                originalCessionPercent: 0,
                overrideCessionPercent: 14,
                originalCessionAmount: 0,
                overrideCessionAmount: 700000000,
                currency: 'INR',
            },
        ],
    },
    {
        ...baseEntity('po-002'),
        overrideCode: 'OVR-2024-002',
        proposalNumber: 'PROP-FIRE-2024-00789',
        insuredName: 'Petrochem Industries Pvt Ltd',
        productId: 'prd-002',
        productName: 'Industrial All Risk',
        departmentId: 'dep-001',
        departmentName: 'Fire - Industrial',
        sumInsured: 3000000000,
        premium: 45000000,
        originalRetention: 300000000,
        overrideRetention: 200000000,
        retentionBasis: 'amount',
        overrideReason: 'high_risk',
        reasonDescription: 'Petrochemical facility - high hazard risk',
        requestedBy: 'UW002',
        requestedDate: '2024-07-01',
        status: 'pending',
        currency: 'INR',
        cessionDetails: [
            {
                id: 'pcd-003',
                arrangementType: 'quota_share',
                treatyId: 'trt-001',
                treatyCode: 'FIRE-QS-2024',
                treatyName: 'Fire Quota Share Treaty 2024-25',
                originalCessionPercent: 70,
                overrideCessionPercent: 75,
                originalCessionAmount: 2100000000,
                overrideCessionAmount: 2250000000,
                currency: 'INR',
            },
        ],
    },
]

// ============================================================================
// ALTER CESSIONS
// ============================================================================

export const mockAlterCessions: AlterCession[] = [
    {
        ...baseEntity('ac-001'),
        alterCode: 'ALT-2024-001',
        policyNumber: 'POL-FIRE-2024-00123',
        policyId: 'pol-001',
        endorsementNumber: 'END-001',
        insuredName: 'ABC Industries Pvt Ltd',
        productId: 'prd-001',
        productName: 'Standard Fire & Special Perils',
        departmentId: 'dep-001',
        departmentName: 'Fire - Industrial',
        sumInsured: 2500000000,
        previousSumInsured: 2000000000,
        previousRetention: 200000000,
        newRetention: 250000000,
        alterReason: 'manual',
        reasonDescription: 'Sum insured increase due to new machinery addition',
        effectiveFrom: '2024-07-15',
        requestedBy: 'UW001',
        requestedDate: '2024-07-10',
        status: 'approved',
        approvedBy: 'HOUW001',
        approvedDate: '2024-07-12',
        currency: 'INR',
        cessionDetails: [
            {
                id: 'acd-001',
                arrangementType: 'quota_share',
                treatyId: 'trt-001',
                treatyCode: 'FIRE-QS-2024',
                treatyName: 'Fire Quota Share Treaty 2024-25',
                previousCessionPercent: 70,
                newCessionPercent: 70,
                previousCessionAmount: 1260000000,
                newCessionAmount: 1575000000,
                currency: 'INR',
            },
        ],
    },
    {
        ...baseEntity('ac-002'),
        alterCode: 'ALT-2024-002',
        policyNumber: 'POL-ENGR-2024-00045',
        policyId: 'pol-002',
        insuredName: 'XYZ Construction Ltd',
        productId: 'prd-005',
        productName: 'Contractors All Risk',
        departmentId: 'dep-007',
        departmentName: 'Engineering CAR/EAR',
        sumInsured: 6000000000,
        previousSumInsured: 5000000000,
        previousRetention: 1000000000,
        newRetention: 1200000000,
        alterReason: 'accumulation',
        reasonDescription: 'Project scope extension - additional civil works',
        effectiveFrom: '2024-08-01',
        requestedBy: 'UW003',
        requestedDate: '2024-07-25',
        status: 'pending',
        currency: 'INR',
        cessionDetails: [],
    },
]

// ============================================================================
// CATASTROPHIC EVENTS
// ============================================================================

export const mockCatastrophicEvents: CatastrophicEvent[] = [
    {
        ...baseEntity('cat-001'),
        eventCode: 'CAT-2024-001',
        eventName: 'Chennai Floods 2024',
        eventType: 'flood',
        eventDate: '2024-12-01',
        eventFromDate: '2024-12-01',
        eventToDate: '2024-12-05',
        description:
            'Heavy rainfall causing widespread flooding in Chennai metropolitan area',
        affectedTerritories: ['ter-004', 'ter-005'],
        treatyId: 'trt-003',
        treatyName: 'Fire Risk XL Treaty 2024-25',
        status: 'open',
        totalClaimsCount: 45,
        totalClaimAmount: 250000000,
        totalRecoveryAmount: 150000000,
        claims: [
            {
                id: 'ccd-001',
                claimId: 'clm-001',
                claimNumber: 'CLM-FIRE-2024-00456',
                policyNumber: 'POL-FIRE-2024-00123',
                insuredName: 'ABC Industries Pvt Ltd',
                claimAmount: 50000000,
                recoveryAmount: 30000000,
                status: 'in_progress',
            },
            {
                id: 'ccd-002',
                claimId: 'clm-002',
                claimNumber: 'CLM-FIRE-2024-00457',
                policyNumber: 'POL-FIRE-2024-00124',
                insuredName: 'XYZ Manufacturing Ltd',
                claimAmount: 75000000,
                recoveryAmount: 45000000,
                status: 'in_progress',
            },
        ],
    },
    {
        ...baseEntity('cat-002'),
        eventCode: 'CAT-2024-002',
        eventName: 'Gujarat Earthquake 2024',
        eventType: 'earthquake',
        eventDate: '2024-10-15',
        eventFromDate: '2024-10-15',
        eventToDate: '2024-10-15',
        description: 'Earthquake of magnitude 5.8 in Kutch region',
        affectedTerritories: ['ter-003'],
        status: 'confirmed',
        totalClaimsCount: 12,
        totalClaimAmount: 80000000,
        totalRecoveryAmount: 60000000,
        claims: [],
    },
]

// ============================================================================
// RI CLAIMS
// ============================================================================

export const mockRiClaims: RiClaim[] = [
    {
        ...baseEntity('clm-001'),
        claimNumber: 'CLM-FIRE-2024-00456',
        policyNumber: 'POL-FIRE-2024-00123',
        policyId: 'pol-001',
        proposalNumber: 'PROP-FIRE-2024-00123',
        insuredName: 'ABC Industries Pvt Ltd',
        insuredAddress: 'Plot No. 45, Industrial Area, Chennai',
        productId: 'prd-001',
        productName: 'Standard Fire & Special Perils',
        lobId: 'lob-001',
        lobName: 'Fire',
        departmentId: 'dep-001',
        departmentName: 'Fire - Industrial',
        underwritingYear: '2024-25',
        dateOfLoss: '2024-12-02',
        dateOfIntimation: '2024-12-03',
        natureOfLoss: 'Flood Damage',
        causeOfLoss: 'Heavy rainfall causing factory flooding',
        locationOfLoss: 'Chennai',
        description:
            'Factory premises flooded due to heavy rains, machinery damaged',
        sumInsured: 2000000000,
        claimedAmount: 60000000,
        assessedAmount: 55000000,
        settledAmount: 50000000,
        outstandingAmount: 5000000,
        currency: 'INR',
        status: 'in_progress',
        cessionDetails: [
            {
                id: 'ccd-001',
                claimId: 'clm-001',
                updateNumber: 1,
                arrangementType: 'quota_share',
                treatyId: 'trt-001',
                treatyName: 'Fire Quota Share Treaty 2024-25',
                sumInsured: 1400000000,
                cessionPercentage: 70,
                claimPaidAmount: 35000000,
                outstandingAmount: 3500000,
                currency: 'INR',
            },
        ],
        reinsurerDetails: [
            {
                id: 'crd-001',
                claimId: 'clm-001',
                cessionDetailId: 'ccd-001',
                reinsurerId: 'rei-001',
                reinsurerName: 'GIC Re',
                sharePercentage: 50,
                claimPaidAmount: 17500000,
                outstandingAmount: 1750000,
                currency: 'INR',
            },
            {
                id: 'crd-002',
                claimId: 'clm-001',
                cessionDetailId: 'ccd-001',
                reinsurerId: 'rei-002',
                reinsurerName: 'Swiss Re',
                brokerId: 'brk-002',
                brokerName: 'Aon Benfield',
                sharePercentage: 30,
                claimPaidAmount: 10500000,
                outstandingAmount: 1050000,
                currency: 'INR',
            },
        ],
        recoveryDetails: [],
    },
    {
        ...baseEntity('clm-002'),
        claimNumber: 'CLM-FIRE-2024-00457',
        policyNumber: 'POL-FIRE-2024-00124',
        policyId: 'pol-002',
        insuredName: 'XYZ Manufacturing Ltd',
        productId: 'prd-001',
        productName: 'Standard Fire & Special Perils',
        lobId: 'lob-001',
        lobName: 'Fire',
        departmentId: 'dep-001',
        departmentName: 'Fire - Industrial',
        underwritingYear: '2024-25',
        dateOfLoss: '2024-12-01',
        dateOfIntimation: '2024-12-02',
        natureOfLoss: 'Flood Damage',
        causeOfLoss: 'Factory basement flooded',
        locationOfLoss: 'Chennai',
        sumInsured: 1500000000,
        claimedAmount: 80000000,
        assessedAmount: 75000000,
        outstandingAmount: 75000000,
        currency: 'INR',
        status: 'open',
        cessionDetails: [],
        reinsurerDetails: [],
        recoveryDetails: [],
    },
]

// ============================================================================
// RISK XL RECOVERIES
// ============================================================================

export const mockRiskXlRecoveries: RiskXlRecovery[] = [
    {
        ...baseEntity('rxl-001'),
        eventCode: 'CAT-2024-001',
        riProductId: 'prd-001',
        riProductName: 'Standard Fire & Special Perils',
        treatyId: 'trt-003',
        treatyName: 'Fire Risk XL Treaty 2024-25',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        netAmount: 180000000,
        deductible: 50000000,
        recoveryAmount: 100000000,
        currency: 'INR',
        status: 'pending',
        claimDetails: [
            {
                claimId: 'clm-001',
                claimNumber: 'CLM-FIRE-2024-00456',
                claimAmount: 50000000,
                cededAmount: 35000000,
            },
            {
                claimId: 'clm-002',
                claimNumber: 'CLM-FIRE-2024-00457',
                claimAmount: 75000000,
                cededAmount: 52500000,
            },
        ],
        layerDetails: [
            {
                layerNumber: 1,
                deductible: 50000000,
                coverLimit: 100000000,
                recoveryAmount: 100000000,
            },
        ],
        reinsurerDetails: [
            {
                reinsurerId: 'rei-003',
                reinsurerName: 'Munich Re',
                sharePercentage: 100,
                recoveryAmount: 100000000,
                status: 'pending',
            },
        ],
    },
]

// ============================================================================
// STOP LOSS XL
// ============================================================================

export const mockStopLossXl: StopLossXl[] = [
    {
        ...baseEntity('slx-001'),
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        treatyId: 'trt-003',
        treatyName: 'Fire Risk XL Treaty 2024-25',
        riGroupId: 'npg-003',
        riGroupName: 'Fire Stop Loss Group',
        riProductId: 'prd-001',
        riProductName: 'Standard Fire & Special Perils',
        totalPremium: 800000000,
        totalLoss: 560000000,
        claimRatio: 70,
        lossRatioThreshold: 80,
        excessAmount: 0,
        recoveryAmount: 0,
        currency: 'INR',
        status: 'pending',
        recoveryDetails: [],
    },
]

// ============================================================================
// PRELIMINARY LOSS ADVICE (PLA)
// ============================================================================

export const mockPla: PreliminaryLossAdvice[] = [
    {
        ...baseEntity('pla-001'),
        plaNumber: 'PLA-2024-001',
        claimId: 'clm-001',
        claimNumber: 'CLM-FIRE-2024-00456',
        policyNumber: 'POL-FIRE-2024-00123',
        insuredName: 'ABC Industries Pvt Ltd',
        treatyId: 'trt-001',
        treatyName: 'Fire Quota Share Treaty 2024-25',
        dateOfLoss: '2024-12-02',
        intimationDate: '2024-12-03',
        estimatedLoss: 60000000,
        attachmentPoint: 50000000,
        currency: 'INR',
        status: 'sent',
        sentDate: '2024-12-04',
        remarks: 'Initial loss estimate pending surveyor report',
        recipients: [
            {
                id: 'pr-001',
                reinsurerId: 'rei-001',
                reinsurerName: 'GIC Re',
                email: 'reinsurance@gicofindia.com',
                sentDate: '2024-12-04',
                acknowledgedDate: '2024-12-05',
                status: 'acknowledged',
            },
            {
                id: 'pr-002',
                reinsurerId: 'rei-002',
                reinsurerName: 'Swiss Re',
                email: 'india@swissre.com',
                sentDate: '2024-12-04',
                status: 'sent',
            },
        ],
    },
]

// ============================================================================
// CASH LOSS ADVICE (CLA)
// ============================================================================

export const mockCla: CashLossAdvice[] = [
    {
        ...baseEntity('cla-001'),
        claNumber: 'CLA-2024-001',
        claimId: 'clm-001',
        claimNumber: 'CLM-FIRE-2024-00456',
        policyNumber: 'POL-FIRE-2024-00123',
        insuredName: 'ABC Industries Pvt Ltd',
        treatyId: 'trt-001',
        treatyName: 'Fire Quota Share Treaty 2024-25',
        settlementDate: '2024-12-15',
        settlementAmount: 50000000,
        attachmentPoint: 50000000,
        currency: 'INR',
        status: 'sent',
        sentDate: '2024-12-16',
        remarks: 'Final settlement - partial payment',
        recipients: [
            {
                id: 'cr-001',
                reinsurerId: 'rei-001',
                reinsurerName: 'GIC Re',
                email: 'reinsurance@gicofindia.com',
                recoveryAmount: 17500000,
                sentDate: '2024-12-16',
                recoveredDate: '2024-12-20',
                status: 'recovered',
            },
            {
                id: 'cr-002',
                reinsurerId: 'rei-002',
                reinsurerName: 'Swiss Re',
                email: 'india@swissre.com',
                recoveryAmount: 10500000,
                sentDate: '2024-12-16',
                status: 'sent',
            },
        ],
    },
]

// ============================================================================
// ACCOUNTING TYPES IMPORTS
// ============================================================================

// ============================================================================
// PROPORTIONAL TREATY ACCOUNTING
// ============================================================================

export const mockProportionalAccounting: ProportionalTreatyAccounting[] = [
    {
        ...baseEntity('pta-001'),
        treatyId: 'trt-001',
        treatyCode: 'QS-FIRE-2024',
        treatyName: 'Fire Quota Share Treaty 2024-25',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        accountingPeriodId: 'ap-q1-2024',
        accountingFromDate: '2024-04-01',
        accountingToDate: '2024-06-30',
        status: 'completed',
        grossPremium: 150000000,
        cededPremium: 52500000,
        commission: 7875000,
        brokerage: 787500,
        taxes: 2625000,
        claims: 18375000,
        portfolioIn: 0,
        portfolioOut: 0,
        profitCommission: 0,
        netBalance: 22837500,
        currency: 'INR',
        reinsurerAccounts: [
            {
                id: 'ra-001',
                reinsurerId: 'rei-001',
                reinsurerName: 'GIC Re',
                sharePercentage: 25,
                grossPremium: 37500000,
                cededPremium: 13125000,
                commission: 1968750,
                brokerage: 196875,
                taxes: 656250,
                claims: 4593750,
                netBalance: 5709375,
                currency: 'INR',
            },
            {
                id: 'ra-002',
                reinsurerId: 'rei-002',
                reinsurerName: 'Swiss Re',
                sharePercentage: 10,
                grossPremium: 15000000,
                cededPremium: 5250000,
                commission: 787500,
                brokerage: 78750,
                taxes: 262500,
                claims: 1837500,
                netBalance: 2283750,
                currency: 'INR',
            },
        ],
        processedAt: '2024-07-10T10:30:00Z',
    },
    {
        ...baseEntity('pta-002'),
        treatyId: 'trt-002',
        treatyCode: 'SURPLUS-ENGR-2024',
        treatyName: 'Engineering Surplus Treaty 2024-25',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        accountingPeriodId: 'ap-q1-2024',
        accountingFromDate: '2024-04-01',
        accountingToDate: '2024-06-30',
        status: 'appropriated',
        grossPremium: 200000000,
        cededPremium: 100000000,
        commission: 20000000,
        brokerage: 2000000,
        taxes: 5000000,
        claims: 35000000,
        portfolioIn: 5000000,
        portfolioOut: 0,
        profitCommission: 2000000,
        netBalance: 41000000,
        currency: 'INR',
        reinsurerAccounts: [
            {
                id: 'ra-003',
                reinsurerId: 'rei-003',
                reinsurerName: 'Munich Re',
                sharePercentage: 40,
                grossPremium: 80000000,
                cededPremium: 40000000,
                commission: 8000000,
                brokerage: 800000,
                taxes: 2000000,
                claims: 14000000,
                portfolioIn: 2000000,
                profitCommission: 800000,
                netBalance: 16400000,
                currency: 'INR',
            },
        ],
        processedAt: '2024-07-10T10:30:00Z',
        appropriatedAt: '2024-07-15T14:00:00Z',
    },
]

// ============================================================================
// SETTLEMENTS
// ============================================================================

export const mockSettlements: Settlement[] = [
    {
        ...baseEntity('stl-001'),
        settlementNumber: 'STL-2024-001',
        settlementType: 'payment',
        partyType: 'reinsurer',
        partyId: 'rei-001',
        partyName: 'GIC Re',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        settlementDate: '2024-07-20',
        valueDate: '2024-07-22',
        amount: 5709375,
        currency: 'INR',
        exchangeRate: 1,
        localAmount: 5709375,
        localCurrency: 'INR',
        paymentMode: 'rtgs',
        referenceNumber: 'RTGS/2024/07/001',
        bankName: 'State Bank of India',
        accountNumber: 'XXXXXX1234',
        status: 'completed',
        remarks: 'Q1 2024-25 settlement for Fire QS',
        settlementDetails: [
            {
                id: 'std-001',
                treatyId: 'trt-001',
                treatyName: 'Fire Quota Share Treaty 2024-25',
                accountingPeriodId: 'ap-q1-2024',
                periodDescription: 'Q1 2024-25',
                amount: 5709375,
                currency: 'INR',
            },
        ],
    },
    {
        ...baseEntity('stl-002'),
        settlementNumber: 'STL-2024-002',
        settlementType: 'receipt',
        partyType: 'reinsurer',
        partyId: 'rei-002',
        partyName: 'Swiss Re',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        settlementDate: '2024-08-10',
        valueDate: '2024-08-12',
        amount: 15000000,
        currency: 'INR',
        exchangeRate: 1,
        localAmount: 15000000,
        localCurrency: 'INR',
        paymentMode: 'wire',
        referenceNumber: 'WIRE/SR/2024/08/001',
        bankName: 'HDFC Bank',
        accountNumber: 'XXXXXX5678',
        status: 'pending',
        remarks: 'Claim recovery for large loss',
        settlementDetails: [
            {
                id: 'std-002',
                treatyId: 'trt-001',
                treatyName: 'Fire Quota Share Treaty 2024-25',
                accountingPeriodId: 'ap-q2-2024',
                periodDescription: 'Q2 2024-25',
                amount: 15000000,
                currency: 'INR',
            },
        ],
    },
]

// ============================================================================
// GL ENTRIES
// ============================================================================

export const mockGlEntries: GlEntry[] = [
    {
        ...baseEntity('gle-001'),
        voucherNumber: 'JV-RI-2024-001',
        voucherDate: '2024-07-10',
        voucherType: 'JV',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        accountingPeriodId: 'ap-q1-2024',
        description: 'Q1 2024-25 RI Premium Cession - Fire QS',
        referenceNumber: 'RI-STMT-001',
        referenceDate: '2024-07-01',
        treatyId: 'trt-001',
        treatyName: 'Fire Quota Share Treaty 2024-25',
        status: 'posted',
        totalDebit: 52500000,
        totalCredit: 52500000,
        lineItems: [
            {
                id: 'gli-001',
                glEntryId: 'gle-001',
                lineNumber: 1,
                accountCode: '3100',
                accountName: 'RI Premium Ceded',
                debitAmount: 52500000,
                creditAmount: 0,
                currency: 'INR',
                narration: 'Premium cession Q1 2024-25',
            },
            {
                id: 'gli-002',
                glEntryId: 'gle-001',
                lineNumber: 2,
                accountCode: '2100',
                accountName: 'Due to Reinsurers',
                debitAmount: 0,
                creditAmount: 52500000,
                currency: 'INR',
                narration: 'Premium cession Q1 2024-25',
                reinsurerId: 'rei-001',
                reinsurerName: 'GIC Re',
            },
        ],
        postedAt: '2024-07-10T15:30:00Z',
        postedBy: 'admin',
    },
    {
        ...baseEntity('gle-002'),
        voucherNumber: 'PV-RI-2024-001',
        voucherDate: '2024-07-20',
        voucherType: 'PV',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        accountingPeriodId: 'ap-q1-2024',
        description: 'Q1 2024-25 RI Settlement - GIC Re',
        referenceNumber: 'STL-2024-001',
        referenceDate: '2024-07-20',
        treatyId: 'trt-001',
        treatyName: 'Fire Quota Share Treaty 2024-25',
        status: 'posted',
        totalDebit: 5709375,
        totalCredit: 5709375,
        lineItems: [
            {
                id: 'gli-003',
                glEntryId: 'gle-002',
                lineNumber: 1,
                accountCode: '2100',
                accountName: 'Due to Reinsurers',
                debitAmount: 5709375,
                creditAmount: 0,
                currency: 'INR',
                narration: 'Settlement payment',
                reinsurerId: 'rei-001',
                reinsurerName: 'GIC Re',
            },
            {
                id: 'gli-004',
                glEntryId: 'gle-002',
                lineNumber: 2,
                accountCode: '1001',
                accountName: 'Bank - SBI',
                debitAmount: 0,
                creditAmount: 5709375,
                currency: 'INR',
                narration: 'RTGS Payment',
            },
        ],
        postedAt: '2024-07-20T16:00:00Z',
        postedBy: 'admin',
    },
]

// ============================================================================
// PORTFOLIO TRANSFERS
// ============================================================================

export const mockPortfolioTransfers: PortfolioTransfer[] = [
    {
        ...baseEntity('pt-001'),
        transferNumber: 'PT-2024-001',
        transferType: 'treaty_cancellation',
        outgoingTreatyId: 'trt-old-001',
        outgoingTreatyName: 'Fire QS Treaty 2023-24',
        incomingTreatyId: 'trt-001',
        incomingTreatyName: 'Fire Quota Share Treaty 2024-25',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        effectiveDate: '2024-04-01',
        status: 'completed',
        unearnedPremiumReserve: 25000000,
        outstandingLossReserve: 8000000,
        ibnrReserve: 2000000,
        totalTransferAmount: 35000000,
        currency: 'INR',
        remarks: 'Annual treaty renewal portfolio transfer',
        transferDetails: [
            {
                id: 'ptd-001',
                reinsurerId: 'rei-001',
                reinsurerName: 'GIC Re',
                sharePercentage: 25,
                unearnedPremiumReserve: 6250000,
                outstandingLossReserve: 2000000,
                ibnrReserve: 500000,
                totalAmount: 8750000,
                currency: 'INR',
            },
            {
                id: 'ptd-002',
                reinsurerId: 'rei-002',
                reinsurerName: 'Swiss Re',
                sharePercentage: 10,
                unearnedPremiumReserve: 2500000,
                outstandingLossReserve: 800000,
                ibnrReserve: 200000,
                totalAmount: 3500000,
                currency: 'INR',
            },
        ],
    },
]

// ============================================================================
// STATEMENT OF ACCOUNT
// ============================================================================

export const mockStatementsOfAccount: StatementOfAccount[] = [
    {
        ...baseEntity('soa-001'),
        statementNumber: 'SOA-2024-001',
        partyType: 'reinsurer',
        partyId: 'rei-001',
        partyName: 'GIC Re',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        periodFrom: '2024-04-01',
        periodTo: '2024-09-30',
        openingBalance: 5000000,
        totalDebits: 75000000,
        totalCredits: 65000000,
        closingBalance: 15000000,
        currency: 'INR',
        status: 'sent',
        transactions: [
            {
                id: 'st-001',
                transactionDate: '2024-04-15',
                transactionType: 'Premium Cession',
                description: 'Q1 Premium - Fire QS',
                referenceNumber: 'RI-STMT-001',
                debitAmount: 0,
                creditAmount: 13125000,
                balance: -8125000,
                currency: 'INR',
            },
            {
                id: 'st-002',
                transactionDate: '2024-05-10',
                transactionType: 'Claim Recovery',
                description: 'Claim CLM-001 Recovery',
                referenceNumber: 'CLM-REC-001',
                debitAmount: 5000000,
                creditAmount: 0,
                balance: -3125000,
                currency: 'INR',
            },
            {
                id: 'st-003',
                transactionDate: '2024-06-30',
                transactionType: 'Commission',
                description: 'Q1 Ceding Commission',
                referenceNumber: 'COMM-001',
                debitAmount: 1968750,
                creditAmount: 0,
                balance: -1156250,
                currency: 'INR',
            },
        ],
        generatedAt: '2024-10-01T10:00:00Z',
        generatedBy: 'admin',
        sentAt: '2024-10-02T09:00:00Z',
    },
    {
        ...baseEntity('soa-002'),
        statementNumber: 'SOA-2024-002',
        partyType: 'reinsurer',
        partyId: 'rei-002',
        partyName: 'Swiss Re',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        periodFrom: '2024-04-01',
        periodTo: '2024-09-30',
        openingBalance: 2000000,
        totalDebits: 30000000,
        totalCredits: 25000000,
        closingBalance: 7000000,
        currency: 'INR',
        status: 'confirmed',
        transactions: [
            {
                id: 'st-004',
                transactionDate: '2024-04-15',
                transactionType: 'Premium Cession',
                description: 'Q1 Premium - Fire QS',
                referenceNumber: 'RI-STMT-001',
                debitAmount: 0,
                creditAmount: 5250000,
                balance: -3250000,
                currency: 'INR',
            },
        ],
        generatedAt: '2024-10-01T10:00:00Z',
        generatedBy: 'admin',
        sentAt: '2024-10-02T09:00:00Z',
        confirmedAt: '2024-10-05T14:30:00Z',
    },
]

// ============================================================================
// CASH CALLS
// ============================================================================

export const mockCashCalls: CashCall[] = [
    {
        ...baseEntity('cc-001'),
        cashCallNumber: 'CC-2024-001',
        treatyId: 'trt-003',
        treatyName: 'Fire XL Treaty 2024-25',
        claimId: 'clm-001',
        claimNumber: 'CLM-FIRE-2024-00456',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        callDate: '2024-10-01',
        dueDate: '2024-10-31',
        callAmount: 50000000,
        receivedAmount: 25000000,
        currency: 'INR',
        status: 'partially_received',
        remarks: 'Large fire loss - urgent recovery required',
        recipients: [
            {
                id: 'ccr-001',
                reinsurerId: 'rei-001',
                reinsurerName: 'GIC Re',
                sharePercentage: 40,
                callAmount: 20000000,
                receivedAmount: 20000000,
                currency: 'INR',
                status: 'received',
                receivedDate: '2024-10-15',
            },
            {
                id: 'ccr-002',
                reinsurerId: 'rei-003',
                reinsurerName: 'Munich Re',
                sharePercentage: 35,
                callAmount: 17500000,
                receivedAmount: 5000000,
                currency: 'INR',
                status: 'partially_received',
            },
            {
                id: 'ccr-003',
                reinsurerId: 'rei-002',
                reinsurerName: 'Swiss Re',
                sharePercentage: 25,
                callAmount: 12500000,
                receivedAmount: 0,
                currency: 'INR',
                status: 'sent',
            },
        ],
    },
]

// ============================================================================
// RI RECEIPTS
// ============================================================================

export const mockRiReceipts: RiReceipt[] = [
    {
        ...baseEntity('rr-001'),
        receiptNumber: 'RR-2024-001',
        receiptType: 'claim_recovery',
        partyType: 'reinsurer',
        partyId: 'rei-001',
        partyName: 'GIC Re',
        treatyId: 'trt-003',
        treatyName: 'Fire XL Treaty 2024-25',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        receiptDate: '2024-10-15',
        valueDate: '2024-10-17',
        amount: 20000000,
        currency: 'INR',
        exchangeRate: 1,
        localAmount: 20000000,
        localCurrency: 'INR',
        paymentMode: 'rtgs',
        referenceNumber: 'RTGS/GIC/2024/10/001',
        bankName: 'State Bank of India',
        status: 'received',
        remarks: 'Cash call recovery - CLM-FIRE-2024-00456',
    },
    {
        ...baseEntity('rr-002'),
        receiptNumber: 'RR-2024-002',
        receiptType: 'premium',
        partyType: 'reinsurer',
        partyId: 'rei-002',
        partyName: 'Swiss Re',
        treatyId: 'trt-004',
        treatyName: 'Engineering XL Treaty 2024-25',
        financialYearId: 'fy-001',
        financialYear: '2024-25',
        receiptDate: '2024-10-20',
        valueDate: '2024-10-22',
        amount: 5000000,
        currency: 'USD',
        exchangeRate: 84.5,
        localAmount: 422500000,
        localCurrency: 'INR',
        paymentMode: 'wire',
        referenceNumber: 'WIRE/SR/2024/10/002',
        bankName: 'HDFC Bank',
        status: 'pending',
        remarks: 'Return premium on cancelled risk',
    },
]
