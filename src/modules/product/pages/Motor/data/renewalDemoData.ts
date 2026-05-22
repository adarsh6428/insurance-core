/**
 * Motor Renewal — Demo Pre-fill Data
 * Maps policyId → IMotorRenewalPrefill for the renewal wizard demo flow.
 */
import { getTodayApiFormat, formatApiDate } from '@/constants/date'
import type { IMotorRenewalPrefill } from '../types/motor.types'

const today = getTodayApiFormat()
const oneYearFromToday = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() + 1)
    d.setDate(d.getDate() - 1)
    return formatApiDate(d)
})()

export const RENEWAL_PREFILL_MAP: Record<string, IMotorRenewalPrefill> = {
    // POL000000001033 — Toyota Fortuner, Meena Iyer, MH02BC3456 (EXPIRED 2026-01-31)
    POL000000001033: {
        sublob: 'FOURWHEELER',
        vehicleData: {
            registrationNumber: 'MH02BC3456',
            make: 'Toyota',
            makeCode: 'TOYOTA',
            model: 'Fortuner',
            modelCode: 'FORTUNER',
            variant: '2.8 4×4 AT Diesel',
            variantCode: 'FORTUNER284X4AT',
            year: 2020,
            fuelType: 'DIESEL',
            seatingCapacity: 7,
            segment: 'PC',
            isRenewal: true,
            policyStartDate: today,
            policyEndDate: oneYearFromToday,
        },
        coverageType: 'PACKAGE',
        renewalData: {
            previousPolicyNumber: 'POL000000001033',
            previousInsurerName: 'HDFC ERGO General Insurance',
            previousPolicyExpiry: '2026-01-31',
            previousPolicyNCB: 25,
            hasClaimedLastYear: false,
            previousYearIDV: 2200000,
            previousPolicyStartDate: '2025-02-01',
            previousPolicyType: 'PACKAGE',
        },
        idvConfig: {
            selectedIDV: 1870000,
            minIDV: 1650000,
            maxIDV: 2100000,
            recommendedIDV: 1870000,
        },
        ncbConfig: { ncbRate: 25, hasClaimedLastYear: false },
        proposerData: {
            proposerName: 'Meena Iyer',
            dob: '1978-04-12',
            mobile: '9845001234',
            email: 'meena.iyer@email.com',
            pan: 'BQTPI5432N',
            address: '14, Brigade Road',
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400001',
        },
    },

    // POL000000001229 — Toyota Innova Crysta, Vikram Joshi (EXPIRED 2026-03-09)
    POL000000001229: {
        sublob: 'FOURWHEELER',
        vehicleData: {
            registrationNumber: 'TN09EF3456',
            make: 'Toyota',
            makeCode: 'TOYOTA',
            model: 'Innova Crysta',
            modelCode: 'INNOVACRYSTA',
            variant: '2.4 GX MT Diesel',
            variantCode: 'INNOVA24GX',
            year: 2019,
            fuelType: 'DIESEL',
            seatingCapacity: 7,
            segment: 'PC',
            isRenewal: true,
            policyStartDate: today,
            policyEndDate: oneYearFromToday,
        },
        coverageType: 'PACKAGE',
        renewalData: {
            previousPolicyNumber: 'POL000000001229',
            previousInsurerName: 'Bajaj Allianz General Insurance',
            previousPolicyExpiry: '2026-03-09',
            previousPolicyNCB: 35,
            hasClaimedLastYear: false,
            previousYearIDV: 1450000,
            previousPolicyStartDate: '2025-03-10',
            previousPolicyType: 'PACKAGE',
        },
        idvConfig: {
            selectedIDV: 1160000,
            minIDV: 1000000,
            maxIDV: 1320000,
            recommendedIDV: 1160000,
        },
        ncbConfig: { ncbRate: 35, hasClaimedLastYear: false },
        proposerData: {
            proposerName: 'Vikram Joshi',
            dob: '1975-08-22',
            mobile: '9876540011',
            email: 'vikram.joshi@gmail.com',
            pan: 'CJQPV6789K',
            address: '22, Anna Nagar',
            city: 'Chennai',
            state: 'Tamil Nadu',
            pincode: '600040',
        },
    },

    // POL000000001666 — Hyundai Venue, Sunita Reddy (EXPIRED 2025-08-14)
    POL000000001666: {
        sublob: 'FOURWHEELER',
        vehicleData: {
            registrationNumber: 'TS08GH7890',
            make: 'Hyundai',
            makeCode: 'HYUNDAI',
            model: 'Venue',
            modelCode: 'VENUE',
            variant: 'SX 1.0 Turbo DCT',
            variantCode: 'VENUE10TURBODCT',
            year: 2021,
            fuelType: 'PETROL',
            seatingCapacity: 5,
            segment: 'PC',
            isRenewal: true,
            policyStartDate: today,
            policyEndDate: oneYearFromToday,
        },
        coverageType: 'PACKAGE',
        renewalData: {
            previousPolicyNumber: 'POL000000001666',
            previousInsurerName: 'ICICI Lombard General Insurance',
            previousPolicyExpiry: '2025-08-14',
            previousPolicyNCB: 20,
            hasClaimedLastYear: false,
            previousYearIDV: 980000,
            previousPolicyStartDate: '2024-08-15',
            previousPolicyType: 'PACKAGE',
        },
        idvConfig: {
            selectedIDV: 830000,
            minIDV: 730000,
            maxIDV: 930000,
            recommendedIDV: 830000,
        },
        ncbConfig: { ncbRate: 20, hasClaimedLastYear: false },
        proposerData: {
            proposerName: 'Sunita Reddy',
            dob: '1985-11-03',
            mobile: '9900112233',
            email: 'sunita.reddy@outlook.com',
            pan: 'DRQPS7891M',
            address: '7, Banjara Hills',
            city: 'Hyderabad',
            state: 'Telangana',
            pincode: '500034',
        },
    },

    // POL000000001026 — Hyundai Creta, Rahul Sharma (INFORCE, renewal due)
    POL000000001026: {
        sublob: 'FOURWHEELER',
        vehicleData: {
            registrationNumber: 'MH12AB1234',
            make: 'Hyundai',
            makeCode: 'HYUNDAI',
            model: 'Creta',
            modelCode: 'CRETA',
            variant: '1.5 SX(O) Diesel AT',
            variantCode: 'CRETA15SXODIESEL',
            year: 2023,
            fuelType: 'DIESEL',
            seatingCapacity: 5,
            segment: 'PC',
            isRenewal: true,
            policyStartDate: today,
            policyEndDate: oneYearFromToday,
        },
        coverageType: 'PACKAGE',
        renewalData: {
            previousPolicyNumber: 'POL000000001026',
            previousInsurerName: 'United India Insurance',
            previousPolicyExpiry: '2027-01-15',
            previousPolicyNCB: 20,
            hasClaimedLastYear: false,
            previousYearIDV: 1240000,
            previousPolicyStartDate: '2026-01-16',
            previousPolicyType: 'PACKAGE',
        },
        idvConfig: {
            selectedIDV: 1116000,
            minIDV: 990000,
            maxIDV: 1240000,
            recommendedIDV: 1116000,
        },
        ncbConfig: { ncbRate: 20, hasClaimedLastYear: false },
        proposerData: {
            proposerName: 'Rahul Sharma',
            dob: '1985-06-15',
            mobile: '9876543210',
            email: 'rahul.sharma@email.com',
            pan: 'ABCPS1234D',
            address: '101, Andheri West',
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400053',
        },
    },
}
