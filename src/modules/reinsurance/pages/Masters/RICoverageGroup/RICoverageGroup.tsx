import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import InformationSidebar from '@/components/ui/InformationSidebar'
import type { RICoverageGroupItem } from '@/services/reinsurance'
import { useLanguage } from '@/context/LanguageContext'
import { Briefcase, GitBranch, Layers, Shield } from 'lucide-react'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type { Column } from '../../shared'
import {
    deleteAction,
    editAction,
    RiDataTable,
    RiPageHeader,
} from '../../shared'
import { SaveCoverageGroupModal } from './Components'
import { useRICoverageGroup } from './hooks/useRICoverageGroup'

interface MappedCover {
    coveragecode: string
    coveragename?: string
    siinclusion?: 'INCL' | 'EXCL'
}

interface CoverageMasterItem {
    coveragecode: string
    coveragename?: string
    coveragedescription?: string
}

export function RICoverageGroup() {
    const { t } = useLanguage()
    const navigate = useNavigate()
    const [drawerGroup, setDrawerGroup] = useState<RICoverageGroupItem | null>(
        null
    )
    const { regcode, companycode } = getSelectedConfig()
    const {
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        selectedGroup,
        isEditModalOpen,
        handleEdit,
        handleEditModalClose,
        handleEditSuccess,
        handleDelete,
        isAddModalOpen,
        handleAdd,
        handleAddModalClose,
        handleAddSuccess,
        loadData,
    } = useRICoverageGroup()

    // Batch-fetch mapping counts for all groups on the current page
    const groupCodes = data.data.map((g) => g.coverageGroupCode)
    const { data: allMappings = {} } = useQuery<Record<string, MappedCover[]>>({
        queryKey: ['ri', 'coverage-group-mappings', groupCodes],
        queryFn: async () => {
            const results = await Promise.all(
                groupCodes.map((code) =>
                    apiClient
                        .post(
                            API_ENDPOINTS.REINSURANCE
                                .GET_RI_COVERAGE_GROUP_MAPPING,
                            {
                                coveragegroupcode: code,
                                regcode,
                                companycode,
                            }
                        )
                        .then((res) =>
                            res.data?.statusCode === 200
                                ? (res.data.response as MappedCover[]) || []
                                : []
                        )
                        .catch(() => [] as MappedCover[])
                )
            )
            return Object.fromEntries(
                groupCodes.map((code, i) => [code, results[i]])
            )
        },
        enabled: groupCodes.length > 0,
        staleTime: 0, // Always refetch to get latest mapping counts
    })

    // Fetch coverage names from master when drawer is open
    const { data: coverageNameMap = new Map<string, string>() } = useQuery({
        queryKey: [
            'ri',
            'coverage-master-names',
            drawerGroup?.lineOfBusiness,
            regcode,
            companycode,
        ],
        queryFn: async () => {
            if (!drawerGroup?.lineOfBusiness) return new Map<string, string>()
            const response = await apiClient.post(
                API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_MASTER,
                {
                    lob: drawerGroup.lineOfBusiness,
                    regcode,
                    companycode,
                }
            )
            const map = new Map<string, string>()
            if (response.data?.statusCode === 200) {
                const items: CoverageMasterItem[] = response.data.response || []
                items.forEach((item) => {
                    if (item.coveragecode) {
                        const name =
                            item.coveragename ||
                            item.coveragedescription ||
                            item.coveragecode
                        map.set(item.coveragecode.toUpperCase(), name)
                    }
                })
            }
            return map
        },
        enabled: !!drawerGroup?.lineOfBusiness,
        staleTime: 5 * 60 * 1000,
    })

    // Covers for the currently open drawer with names from master (sorted ascending by coverage name, then by code)
    const drawerCovers: MappedCover[] = drawerGroup
        ? (allMappings[drawerGroup.coverageGroupCode] ?? [])
              .map((cover) => ({
                  ...cover,
                  coveragename:
                      coverageNameMap.get(cover.coveragecode.toUpperCase()) ||
                      cover.coveragename ||
                      cover.coveragecode,
              }))
              .sort((a, b) => {
                  const nameA = (a.coveragename || a.coveragecode).toLowerCase()
                  const nameB = (b.coveragename || b.coveragecode).toLowerCase()
                  const nameCompare = nameA.localeCompare(nameB)
                  if (nameCompare !== 0) return nameCompare
                  return a.coveragecode.localeCompare(b.coveragecode)
              })
        : []

    const columns: Column<RICoverageGroupItem>[] = [
        {
            key: 'coverageGroupCode',
            header: t('reinsurance.tables.headers.riCoverageGroupCode', 'Code'),
            width: '15%',
            sortable: true,
            render: (item) => (
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded">
                    {item.coverageGroupCode}
                </span>
            ),
        },
        {
            key: 'coverageGroupName',
            header: t(
                'reinsurance.tables.headers.riCoverageGroup',
                'Coverage Group Name'
            ),
            width: '30%',
            sortable: true,
            render: (item) => (
                <span className="font-medium text-gray-900 dark:text-white text-sm">
                    {item.coverageGroupName}
                </span>
            ),
        },
        {
            key: 'lineOfBusiness',
            header: t('reinsurance.tables.headers.lob', 'Line of Business'),
            width: '18%',
            sortable: true,
            render: (item) => (
                <div className="flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 shrink-0" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                        {item.lineOfBusinessName || item.lineOfBusiness}
                    </span>
                </div>
            ),
        },
        {
            key: 'mappedCovers',
            header: t(
                'reinsurance.tables.headers.mappedCovers',
                'Mapped Covers'
            ),
            width: '110px',
            render: (item) => {
                const count = (allMappings[item.coverageGroupCode] ?? []).length
                return (
                    <button
                        onClick={() => setDrawerGroup(item)}
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                    >
                        <Shield className="w-3 h-3" />
                        {count} {t('reinsurance.common.covers', 'Covers')}
                    </button>
                )
            },
        },
    ]

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.riCoverageGroup.title',
                    'RI Coverage Group'
                )}
                subtitle={
                    isLoading
                        ? t(
                              'reinsurance.pages.riCoverageGroup.subtitle',
                              'Manage Coverage Groups and Cover Mappings'
                          )
                        : `${data.total} ${t('reinsurance.pages.riCoverageGroup.coverageGroupsCount', 'Coverage Groups')} | ${t('reinsurance.pages.riCoverageGroup.subtitle', 'Manage Coverage Groups and Cover Mappings')}`
                }
                icon={Layers}
                searchPlaceholder={t(
                    'reinsurance.pages.riCoverageGroup.searchPlaceholder',
                    'Search coverage groups...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onRefresh={loadData}
                onAdd={handleAdd}
                addLabel={t(
                    'reinsurance.pages.riCoverageGroup.addButton',
                    'Add Coverage Group'
                )}
            />

            <RiDataTable
                data={data.data}
                columns={columns}
                isLoading={isLoading}
                actionsVariant="inline"
                compact
                page={page}
                pageSize={pageSize}
                total={data.total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                actions={[
                    editAction<RICoverageGroupItem>((item) => handleEdit(item)),
                    {
                        label: t(
                            'reinsurance.pages.riCoverageGroup.mapping',
                            'Mapping'
                        ),
                        icon: GitBranch,
                        onClick: (item) =>
                            navigate(
                                `/reinsurance/masters/ri-coverage-group/${item.coverageGroupCode}/mapping`,
                                { state: { group: item } }
                            ),
                    },
                    deleteAction<RICoverageGroupItem>((item) =>
                        handleDelete(item)
                    ),
                ]}
                emptyMessage={t(
                    'reinsurance.pages.riCoverageGroup.noData',
                    'No RI coverage groups found'
                )}
            />

            <SaveCoverageGroupModal
                isOpen={isAddModalOpen}
                onClose={handleAddModalClose}
                onSuccess={handleAddSuccess}
            />

            <SaveCoverageGroupModal
                isOpen={isEditModalOpen}
                onClose={handleEditModalClose}
                onSuccess={handleEditSuccess}
                editData={selectedGroup}
            />

            {/* Mapped Covers Drawer */}
            <InformationSidebar
                isOpen={!!drawerGroup}
                onClose={() => setDrawerGroup(null)}
                title={drawerGroup?.coverageGroupName ?? ''}
                subtitle={`${drawerCovers.length} ${t('reinsurance.common.covers', 'Covers')}`}
                headerIcon={<Shield size={18} />}
                badgeCount={drawerCovers.length}
            >
                {drawerCovers.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.riCoverageGroup.noMappedCovers',
                            'No covers mapped yet'
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {drawerCovers.map((cover, index) => (
                            <div
                                key={cover.coveragecode}
                                className="flex items-center gap-3 px-5 py-3"
                            >
                                <span className="text-xs text-slate-400 dark:text-slate-500 font-mono w-5 shrink-0">
                                    {index + 1}
                                </span>
                                <Shield className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                        {cover.coveragename ||
                                            cover.coveragecode}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                        {cover.coveragecode}
                                    </div>
                                </div>
                                <span
                                    className={`px-2 py-0.5 rounded text-xs font-medium shrink-0 ${
                                        cover.siinclusion === 'EXCL'
                                            ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                                            : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
                                    }`}
                                >
                                    {cover.siinclusion === 'EXCL'
                                        ? t(
                                              'reinsurance.pages.riCoverageGroup.mappingModal.excluded',
                                              'Excluded'
                                          )
                                        : t(
                                              'reinsurance.pages.riCoverageGroup.mappingModal.included',
                                              'Included'
                                          )}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </InformationSidebar>
        </div>
    )
}

export default RICoverageGroup
