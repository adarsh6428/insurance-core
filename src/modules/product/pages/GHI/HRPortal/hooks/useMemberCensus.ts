/**
 * useMemberCensus Hook
 *
 * Loads all members with filters, search, and pagination.
 * Falls back to mock data with 15 members for development.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { getQuotationAttribute } from '../../services/ghiQuotationService'
import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IMemberCensusRow {
    employeeId: string
    name: string
    relationship: string
    dateOfBirth: string
    age: number
    gender: string
    sumInsured: number
    status: 'ACTIVE' | 'INACTIVE' | 'PENDING'
    department?: string
    location?: string
}

interface IMemberCensusFilters {
    search: string
    relationship: string
    status: string
}

interface IMemberCensusSummary {
    total: number
    employees: number
    spouses: number
    children: number
    parents: number
    active: number
    inactive: number
}

interface IUseMemberCensusReturn {
    members: IMemberCensusRow[]
    filteredMembers: IMemberCensusRow[]
    filters: IMemberCensusFilters
    setFilters: (filters: Partial<IMemberCensusFilters>) => void
    summary: IMemberCensusSummary
    isLoading: boolean
    error: string | null
    relationshipOptions: string[]
    page: number
    setPage: (page: number) => void
    pageSize: number
    totalPages: number
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_MEMBERS: IMemberCensusRow[] = [
    {
        employeeId: 'EMP-001',
        name: 'Rajesh Kumar Sharma',
        relationship: 'SELF',
        dateOfBirth: '1988-06-15',
        age: 37,
        gender: 'MALE',
        sumInsured: 500000,
        status: 'ACTIVE',
        department: 'Engineering',
        location: 'Mumbai',
    },
    {
        employeeId: 'EMP-001',
        name: 'Priya Sharma',
        relationship: 'SPOUSE',
        dateOfBirth: '1990-11-22',
        age: 35,
        gender: 'FEMALE',
        sumInsured: 500000,
        status: 'ACTIVE',
        department: 'Engineering',
        location: 'Mumbai',
    },
    {
        employeeId: 'EMP-001',
        name: 'Arjun Sharma',
        relationship: 'CHILD',
        dateOfBirth: '2015-03-10',
        age: 10,
        gender: 'MALE',
        sumInsured: 500000,
        status: 'ACTIVE',
        department: 'Engineering',
        location: 'Mumbai',
    },
    {
        employeeId: 'EMP-002',
        name: 'Sneha Gupta',
        relationship: 'SELF',
        dateOfBirth: '1985-04-20',
        age: 40,
        gender: 'FEMALE',
        sumInsured: 500000,
        status: 'ACTIVE',
        department: 'Finance',
        location: 'Delhi',
    },
    {
        employeeId: 'EMP-002',
        name: 'Amit Gupta',
        relationship: 'SPOUSE',
        dateOfBirth: '1983-08-12',
        age: 42,
        gender: 'MALE',
        sumInsured: 500000,
        status: 'ACTIVE',
        department: 'Finance',
        location: 'Delhi',
    },
    {
        employeeId: 'EMP-003',
        name: 'Vikram Singh',
        relationship: 'SELF',
        dateOfBirth: '1992-01-30',
        age: 34,
        gender: 'MALE',
        sumInsured: 1000000,
        status: 'ACTIVE',
        department: 'Sales',
        location: 'Bangalore',
    },
    {
        employeeId: 'EMP-003',
        name: 'Neha Singh',
        relationship: 'SPOUSE',
        dateOfBirth: '1994-07-18',
        age: 31,
        gender: 'FEMALE',
        sumInsured: 1000000,
        status: 'ACTIVE',
        department: 'Sales',
        location: 'Bangalore',
    },
    {
        employeeId: 'EMP-004',
        name: 'Deepa Menon',
        relationship: 'SELF',
        dateOfBirth: '1990-12-05',
        age: 35,
        gender: 'FEMALE',
        sumInsured: 500000,
        status: 'ACTIVE',
        department: 'Marketing',
        location: 'Chennai',
    },
    {
        employeeId: 'EMP-005',
        name: 'Suresh Rao',
        relationship: 'SELF',
        dateOfBirth: '1978-09-25',
        age: 47,
        gender: 'MALE',
        sumInsured: 1000000,
        status: 'ACTIVE',
        department: 'Operations',
        location: 'Hyderabad',
    },
    {
        employeeId: 'EMP-005',
        name: 'Lakshmi Rao',
        relationship: 'SPOUSE',
        dateOfBirth: '1980-03-14',
        age: 45,
        gender: 'FEMALE',
        sumInsured: 1000000,
        status: 'ACTIVE',
        department: 'Operations',
        location: 'Hyderabad',
    },
    {
        employeeId: 'EMP-005',
        name: 'Kiran Rao',
        relationship: 'CHILD',
        dateOfBirth: '2010-06-22',
        age: 15,
        gender: 'MALE',
        sumInsured: 1000000,
        status: 'ACTIVE',
        department: 'Operations',
        location: 'Hyderabad',
    },
    {
        employeeId: 'EMP-006',
        name: 'Anita Joshi',
        relationship: 'SELF',
        dateOfBirth: '1995-05-18',
        age: 30,
        gender: 'FEMALE',
        sumInsured: 500000,
        status: 'ACTIVE',
        department: 'HR',
        location: 'Pune',
    },
    {
        employeeId: 'EMP-007',
        name: 'Manoj Tiwari',
        relationship: 'SELF',
        dateOfBirth: '1975-11-30',
        age: 50,
        gender: 'MALE',
        sumInsured: 500000,
        status: 'INACTIVE',
        department: 'Finance',
        location: 'Delhi',
    },
    {
        employeeId: 'EMP-008',
        name: 'Kavita Nair',
        relationship: 'SELF',
        dateOfBirth: '1987-02-14',
        age: 39,
        gender: 'FEMALE',
        sumInsured: 500000,
        status: 'ACTIVE',
        department: 'Engineering',
        location: 'Bangalore',
    },
    {
        employeeId: 'EMP-008',
        name: 'Ravi Nair',
        relationship: 'SPOUSE',
        dateOfBirth: '1985-10-08',
        age: 40,
        gender: 'MALE',
        sumInsured: 500000,
        status: 'ACTIVE',
        department: 'Engineering',
        location: 'Bangalore',
    },
]

const PAGE_SIZE = 10

// ============================================================================
// Hook
// ============================================================================

export function useMemberCensus(
    groupId: string | undefined
): IUseMemberCensusReturn {
    const [members, setMembers] = useState<IMemberCensusRow[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [filters, setFiltersState] = useState<IMemberCensusFilters>({
        search: '',
        relationship: '',
        status: '',
    })
    const [page, setPage] = useState(1)

    // Load member data
    useEffect(() => {
        let cancelled = false

        async function loadMembers() {
            setIsLoading(true)
            setError(null)

            try {
                if (groupId) {
                    const response = await getQuotationAttribute(groupId, [
                        'MEMBERDATA',
                    ])
                    const responseData = response?.data?.response
                    const attrs = Array.isArray(responseData)
                        ? responseData
                        : responseData &&
                            'quotationattributelist' in responseData
                          ? responseData.quotationattributelist
                          : []

                    if (attrs?.length) {
                        const memberAttr = attrs.find(
                            (a) => a.attributetype === 'MEMBERDATA'
                        )
                        if (memberAttr) {
                            const rawData = memberAttr.quotationdata
                            const parsed =
                                typeof rawData === 'string'
                                    ? JSON.parse(rawData)
                                    : rawData
                            if (
                                !cancelled &&
                                Array.isArray(parsed) &&
                                parsed.length > 0
                            ) {
                                setMembers(parsed as IMemberCensusRow[])
                                setIsLoading(false)
                                return
                            }
                        }
                    }
                }

                // Fall back to mock data
                if (!cancelled) {
                    logger.info(
                        'useMemberCensus',
                        'Using mock member census data for development'
                    )
                    setMembers(MOCK_MEMBERS)
                }
            } catch (err) {
                if (!cancelled) {
                    logger.warn(
                        'useMemberCensus',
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
    }, [groupId])

    // Filter members
    const filteredMembers = useMemo(() => {
        const query = filters.search.toLowerCase().trim()
        return members.filter((m) => {
            const matchesSearch =
                !query ||
                m.name.toLowerCase().includes(query) ||
                m.employeeId.toLowerCase().includes(query)
            const matchesRelationship =
                !filters.relationship || m.relationship === filters.relationship
            const matchesStatus = !filters.status || m.status === filters.status
            return matchesSearch && matchesRelationship && matchesStatus
        })
    }, [members, filters])

    // Paginated slice
    const totalPages = Math.max(
        1,
        Math.ceil(filteredMembers.length / PAGE_SIZE)
    )
    const paginatedMembers = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE
        return filteredMembers.slice(start, start + PAGE_SIZE)
    }, [filteredMembers, page])

    // Summary
    const summary = useMemo<IMemberCensusSummary>(
        () => ({
            total: members.length,
            employees: members.filter((m) => m.relationship === 'SELF').length,
            spouses: members.filter((m) => m.relationship === 'SPOUSE').length,
            children: members.filter((m) => m.relationship === 'CHILD').length,
            parents: members.filter(
                (m) =>
                    m.relationship === 'PARENT' ||
                    m.relationship === 'PARENT_IN_LAW'
            ).length,
            active: members.filter((m) => m.status === 'ACTIVE').length,
            inactive: members.filter((m) => m.status === 'INACTIVE').length,
        }),
        [members]
    )

    // Relationship options
    const relationshipOptions = useMemo(() => {
        const rels = new Set<string>()
        members.forEach((m) => rels.add(m.relationship))
        return Array.from(rels).sort()
    }, [members])

    const setFilters = useCallback((update: Partial<IMemberCensusFilters>) => {
        setFiltersState((prev) => ({ ...prev, ...update }))
        setPage(1) // Reset to first page on filter change
    }, [])

    return {
        members,
        filteredMembers: paginatedMembers,
        filters,
        setFilters,
        summary,
        isLoading,
        error,
        relationshipOptions,
        page,
        setPage,
        pageSize: PAGE_SIZE,
        totalPages,
    }
}

export type { IMemberCensusRow, IMemberCensusFilters, IMemberCensusSummary }
