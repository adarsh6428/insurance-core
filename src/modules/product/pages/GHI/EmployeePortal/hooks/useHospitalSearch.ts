/**
 * useHospitalSearch Hook
 *
 * Manages hospital search with city/specialty filters.
 * Uses mock data with 10 hospitals across major Indian cities.
 */
import { useState, useMemo, useCallback } from 'react'

import type { IHospitalSearchResult } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface IUseHospitalSearchReturn {
    results: IHospitalSearchResult[]
    searchQuery: string
    setSearchQuery: (query: string) => void
    selectedSpecialty: string
    setSelectedSpecialty: (specialty: string) => void
    specialtyOptions: string[]
    cityOptions: string[]
    totalResults: number
    isSearching: boolean
    error: string | null
    clearFilters: () => void
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_HOSPITALS: IHospitalSearchResult[] = [
    {
        hospitalId: 'HOSP-001',
        name: 'Apollo Hospitals',
        address: 'Plot No. 13, Parsik Hill Road, Off Uran Road, CBD Belapur',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400614',
        phone: '+91 22 6789 0000',
        specialties: [
            'Cardiology',
            'Orthopedics',
            'Neurology',
            'Oncology',
            'Gastroenterology',
        ],
        isCashless: true,
        distance: 3.2,
    },
    {
        hospitalId: 'HOSP-002',
        name: 'Fortis Hospital',
        address: 'Sector 62, Phase VIII, Mohali',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110025',
        phone: '+91 11 4277 6222',
        specialties: [
            'Cardiac Sciences',
            'Orthopedics',
            'Neurosciences',
            'Renal Sciences',
        ],
        isCashless: true,
        distance: 5.8,
    },
    {
        hospitalId: 'HOSP-003',
        name: 'Manipal Hospital',
        address: '98, HAL Old Airport Road, Kodihalli',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560017',
        phone: '+91 80 2502 4444',
        specialties: [
            'Oncology',
            'Transplant',
            'Cardiology',
            'Neurology',
            'Urology',
        ],
        isCashless: true,
        distance: 7.1,
    },
    {
        hospitalId: 'HOSP-004',
        name: 'MIOT International',
        address: '4/112, Mount Poonamallee Road, Manapakkam',
        city: 'Chennai',
        state: 'Tamil Nadu',
        pincode: '600089',
        phone: '+91 44 4200 2288',
        specialties: [
            'Orthopedics',
            'Joint Replacement',
            'Spine Surgery',
            'Sports Medicine',
        ],
        isCashless: true,
        distance: 4.5,
    },
    {
        hospitalId: 'HOSP-005',
        name: 'KIMS Hospital',
        address: '1-8-31/1, Minister Road, Secunderabad',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500003',
        phone: '+91 40 4488 5000',
        specialties: [
            'Cardiology',
            'Gastroenterology',
            'Nephrology',
            'Pulmonology',
        ],
        isCashless: true,
        distance: 6.3,
    },
    {
        hospitalId: 'HOSP-006',
        name: 'Kokilaben Dhirubhai Ambani Hospital',
        address: 'Rao Saheb Achutrao Patwardhan Marg, Four Bungalows',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400053',
        phone: '+91 22 3066 6666',
        specialties: [
            'Oncology',
            'Cardiology',
            'Neurology',
            'Robotic Surgery',
            'Transplant',
        ],
        isCashless: true,
        distance: 2.1,
    },
    {
        hospitalId: 'HOSP-007',
        name: 'Medanta - The Medicity',
        address: 'CH Baktawar Singh Road, Sector 38',
        city: 'Delhi',
        state: 'Haryana',
        pincode: '122001',
        phone: '+91 124 414 1414',
        specialties: [
            'Heart Institute',
            'Neurosciences',
            'Cancer Institute',
            'Kidney & Urology',
        ],
        isCashless: true,
        distance: 12.5,
    },
    {
        hospitalId: 'HOSP-008',
        name: 'Narayana Health City',
        address: '258/A, Bommasandra Industrial Area, Hosur Road',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560099',
        phone: '+91 80 7122 2222',
        specialties: [
            'Cardiac Surgery',
            'Pediatrics',
            'Nephrology',
            'Orthopedics',
        ],
        isCashless: true,
        distance: 15.0,
    },
    {
        hospitalId: 'HOSP-009',
        name: 'Max Super Speciality Hospital',
        address: '1, 2, Press Enclave Road, Saket',
        city: 'Delhi',
        state: 'Delhi',
        pincode: '110017',
        phone: '+91 11 2651 5050',
        specialties: [
            'Oncology',
            'Orthopedics',
            'Neurology',
            'Urology',
            'Ophthalmology',
        ],
        isCashless: true,
        distance: 8.2,
    },
    {
        hospitalId: 'HOSP-010',
        name: 'Sahyadri Super Speciality Hospital',
        address: '30-C, Erandwane, Karve Road',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411004',
        phone: '+91 20 6721 4000',
        specialties: [
            'Cardiology',
            'Neurology',
            'Orthopedics',
            'Gastroenterology',
        ],
        isCashless: false,
        distance: undefined,
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useHospitalSearch(): IUseHospitalSearchReturn {
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedSpecialty, setSelectedSpecialty] = useState('')

    // Source data: mock hospitals (real API not yet available)
    const hospitalData = MOCK_HOSPITALS

    // Derive unique specialty options from available hospitals
    const specialtyOptions = useMemo(() => {
        const allSpecialties = new Set<string>()
        hospitalData.forEach((h) => {
            h.specialties.forEach((s) => allSpecialties.add(s))
        })
        return Array.from(allSpecialties).sort()
    }, [hospitalData])

    // Derive unique city options
    const cityOptions = useMemo(() => {
        const cities = new Set<string>()
        hospitalData.forEach((h) => cities.add(h.city))
        return Array.from(cities).sort()
    }, [hospitalData])

    // Filter results based on search query and specialty
    const results = useMemo(() => {
        const query = searchQuery.toLowerCase().trim()

        return hospitalData.filter((hospital) => {
            // Match search query against city, pincode, or hospital name
            const matchesQuery =
                !query ||
                hospital.city.toLowerCase().includes(query) ||
                hospital.pincode.includes(query) ||
                hospital.name.toLowerCase().includes(query) ||
                hospital.address.toLowerCase().includes(query)

            // Match specialty filter
            const matchesSpecialty =
                !selectedSpecialty ||
                hospital.specialties.some(
                    (s) => s.toLowerCase() === selectedSpecialty.toLowerCase()
                )

            return matchesQuery && matchesSpecialty
        })
    }, [searchQuery, selectedSpecialty, hospitalData])

    const error = null

    const clearFilters = useCallback(() => {
        setSearchQuery('')
        setSelectedSpecialty('')
    }, [])

    return {
        results,
        searchQuery,
        setSearchQuery,
        selectedSpecialty,
        setSelectedSpecialty,
        specialtyOptions,
        cityOptions,
        totalResults: results.length,
        isSearching: false,
        error,
        clearFilters,
    }
}
