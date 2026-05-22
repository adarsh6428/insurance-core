/**
 * useMemberCensus Hook (GTL)
 *
 * Loads GTL member census with search, filters, and pagination.
 * Uses mock data with 12 members for development.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IGTLMemberCensusRow {
    employeeId: string
    name: string
    dateOfBirth: string
    age: number
    gender: string
    designation: string
    department: string
    location: string
    sumAssured: number
    saType: string
    occupationClass: string
    status: 'ACTIVE' | 'INACTIVE' | 'PENDING'
    dateOfJoining: string
    nomineeCount: number
}

interface IGTLMemberCensusFilters {
    search: string
    department: string
    status: string
    occupationClass: string
}

interface IGTLMemberCensusSummary {
    total: number
    active: number
    inactive: number
    avgAge: number
    totalSumAssured: number
}

interface IUseMemberCensusReturn {
    members: IGTLMemberCensusRow[]
    filteredMembers: IGTLMemberCensusRow[]
    filters: IGTLMemberCensusFilters
    setFilters: (filters: Partial<IGTLMemberCensusFilters>) => void
    summary: IGTLMemberCensusSummary
    isLoading: boolean
    error: string | null
    departmentOptions: string[]
    page: number
    setPage: (page: number) => void
    pageSize: number
    totalPages: number
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_MEMBERS: IGTLMemberCensusRow[] = [
    {
        employeeId: 'EMP-10042',
        name: 'Rajesh Kumar Sharma',
        dateOfBirth: '1988-06-15',
        age: 37,
        gender: 'Male',
        designation: 'Senior Software Engineer',
        department: 'Engineering',
        location: 'Mumbai',
        sumAssured: 5000000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'ACTIVE',
        dateOfJoining: '2019-04-15',
        nomineeCount: 3,
    },
    {
        employeeId: 'EMP-10043',
        name: 'Sneha Gupta',
        dateOfBirth: '1985-04-20',
        age: 40,
        gender: 'Female',
        designation: 'Finance Manager',
        department: 'Finance',
        location: 'Delhi',
        sumAssured: 6000000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'ACTIVE',
        dateOfJoining: '2017-08-01',
        nomineeCount: 2,
    },
    {
        employeeId: 'EMP-10044',
        name: 'Vikram Singh',
        dateOfBirth: '1992-01-30',
        age: 34,
        gender: 'Male',
        designation: 'Sales Executive',
        department: 'Sales',
        location: 'Bangalore',
        sumAssured: 3000000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'ACTIVE',
        dateOfJoining: '2021-01-10',
        nomineeCount: 1,
    },
    {
        employeeId: 'EMP-10045',
        name: 'Deepa Menon',
        dateOfBirth: '1990-12-05',
        age: 35,
        gender: 'Female',
        designation: 'Marketing Lead',
        department: 'Marketing',
        location: 'Chennai',
        sumAssured: 4500000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'ACTIVE',
        dateOfJoining: '2020-03-20',
        nomineeCount: 2,
    },
    {
        employeeId: 'EMP-10046',
        name: 'Suresh Rao',
        dateOfBirth: '1978-09-25',
        age: 47,
        gender: 'Male',
        designation: 'VP Operations',
        department: 'Operations',
        location: 'Hyderabad',
        sumAssured: 10000000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'ACTIVE',
        dateOfJoining: '2014-06-01',
        nomineeCount: 3,
    },
    {
        employeeId: 'EMP-10047',
        name: 'Anita Joshi',
        dateOfBirth: '1995-05-18',
        age: 30,
        gender: 'Female',
        designation: 'HR Executive',
        department: 'HR',
        location: 'Pune',
        sumAssured: 2400000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'ACTIVE',
        dateOfJoining: '2022-07-15',
        nomineeCount: 1,
    },
    {
        employeeId: 'EMP-10048',
        name: 'Manoj Tiwari',
        dateOfBirth: '1975-11-30',
        age: 50,
        gender: 'Male',
        designation: 'Senior Accountant',
        department: 'Finance',
        location: 'Delhi',
        sumAssured: 4000000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'INACTIVE',
        dateOfJoining: '2012-02-01',
        nomineeCount: 2,
    },
    {
        employeeId: 'EMP-10049',
        name: 'Kavita Nair',
        dateOfBirth: '1987-02-14',
        age: 39,
        gender: 'Female',
        designation: 'Tech Lead',
        department: 'Engineering',
        location: 'Bangalore',
        sumAssured: 5500000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'ACTIVE',
        dateOfJoining: '2018-11-01',
        nomineeCount: 2,
    },
    {
        employeeId: 'EMP-10050',
        name: 'Prakash Desai',
        dateOfBirth: '1982-07-08',
        age: 43,
        gender: 'Male',
        designation: 'Warehouse Manager',
        department: 'Operations',
        location: 'Mumbai',
        sumAssured: 3500000,
        saType: '3x CTC',
        occupationClass: 'Class II',
        status: 'ACTIVE',
        dateOfJoining: '2016-09-10',
        nomineeCount: 3,
    },
    {
        employeeId: 'EMP-10051',
        name: 'Ritu Agarwal',
        dateOfBirth: '1993-03-22',
        age: 32,
        gender: 'Female',
        designation: 'Product Manager',
        department: 'Engineering',
        location: 'Pune',
        sumAssured: 4800000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'ACTIVE',
        dateOfJoining: '2020-10-05',
        nomineeCount: 1,
    },
    {
        employeeId: 'EMP-10052',
        name: 'Sandeep Kulkarni',
        dateOfBirth: '1980-05-12',
        age: 45,
        gender: 'Male',
        designation: 'Plant Supervisor',
        department: 'Manufacturing',
        location: 'Mumbai',
        sumAssured: 3000000,
        saType: '3x CTC',
        occupationClass: 'Class III',
        status: 'ACTIVE',
        dateOfJoining: '2015-04-01',
        nomineeCount: 2,
    },
    {
        employeeId: 'EMP-10053',
        name: 'Meera Krishnan',
        dateOfBirth: '1991-08-15',
        age: 34,
        gender: 'Female',
        designation: 'Data Analyst',
        department: 'Engineering',
        location: 'Chennai',
        sumAssured: 3600000,
        saType: '3x CTC',
        occupationClass: 'Class I',
        status: 'ACTIVE',
        dateOfJoining: '2021-06-01',
        nomineeCount: 1,
    },
]

const PAGE_SIZE = 10

// ============================================================================
// Hook
// ============================================================================

export function useMemberCensus(): IUseMemberCensusReturn {
    const [members, setMembers] = useState<IGTLMemberCensusRow[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [filters, setFiltersState] = useState<IGTLMemberCensusFilters>({
        search: '',
        department: '',
        status: '',
        occupationClass: '',
    })
    const [page, setPage] = useState(1)

    useEffect(() => {
        let cancelled = false

        async function loadMembers() {
            setIsLoading(true)
            setError(null)

            try {
                await new Promise((resolve) => setTimeout(resolve, 600))

                if (!cancelled) {
                    logger.info(
                        'useMemberCensus [GTL]',
                        'Using mock member census data for development'
                    )
                    setMembers(MOCK_MEMBERS)
                }
            } catch (err) {
                if (!cancelled) {
                    logger.warn(
                        'useMemberCensus [GTL]',
                        'Failed to load member census, using mock',
                        err
                    )
                    setMembers(MOCK_MEMBERS)
                    setError(null)
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadMembers()
        return () => {
            cancelled = true
        }
    }, [])

    const filteredMembers = useMemo(() => {
        const query = filters.search.toLowerCase().trim()
        return members.filter((m) => {
            const matchesSearch =
                !query ||
                m.name.toLowerCase().includes(query) ||
                m.employeeId.toLowerCase().includes(query)
            const matchesDept =
                !filters.department || m.department === filters.department
            const matchesStatus = !filters.status || m.status === filters.status
            const matchesOccClass =
                !filters.occupationClass ||
                m.occupationClass === filters.occupationClass
            return (
                matchesSearch && matchesDept && matchesStatus && matchesOccClass
            )
        })
    }, [members, filters])

    const totalPages = Math.max(
        1,
        Math.ceil(filteredMembers.length / PAGE_SIZE)
    )

    const paginatedMembers = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE
        return filteredMembers.slice(start, start + PAGE_SIZE)
    }, [filteredMembers, page])

    const summary = useMemo<IGTLMemberCensusSummary>(() => {
        const ages = members.map((m) => m.age)
        return {
            total: members.length,
            active: members.filter((m) => m.status === 'ACTIVE').length,
            inactive: members.filter((m) => m.status === 'INACTIVE').length,
            avgAge: ages.length
                ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length)
                : 0,
            totalSumAssured: members.reduce((sum, m) => sum + m.sumAssured, 0),
        }
    }, [members])

    const departmentOptions = useMemo(() => {
        const depts = new Set<string>()
        members.forEach((m) => depts.add(m.department))
        return Array.from(depts).sort()
    }, [members])

    const setFilters = useCallback(
        (update: Partial<IGTLMemberCensusFilters>) => {
            setFiltersState((prev) => ({ ...prev, ...update }))
            setPage(1)
        },
        []
    )

    return {
        members,
        filteredMembers: paginatedMembers,
        filters,
        setFilters,
        summary,
        isLoading,
        error,
        departmentOptions,
        page,
        setPage,
        pageSize: PAGE_SIZE,
        totalPages,
    }
}

export type {
    IGTLMemberCensusRow,
    IGTLMemberCensusFilters,
    IGTLMemberCensusSummary,
}
