/**
 * API Config Page
 * Two tabs: API List and API Groups
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Plus,
    Settings2,
    FunctionSquare,
    Lock,
    Globe,
    Code,
    MoreVertical,
} from 'lucide-react'
import { Tabs } from '@/components/ui/Tabs'
import { ListingHeader } from '@/components/ui'
import { OverflowActionsMenu } from '@/components/ui/OverflowActionsMenu'
import { ApiListTab } from './components/ApiListTab'
import { ApiGroupsTab } from './components/ApiGroupsTab'
import { EncryptionDetailsSidePanel } from './components/EncryptionDetailsSidePanel'
import { ManageEnvironmentsSidePanel } from './components/ManageEnvironmentsModal'
import { ManageCodeSidePanel } from './components/ManageCodeSidePanel'
import { AddGroupPanel } from './components/AddGroupPanel'
import { useAPIConfig } from './hooks/useAPIConfig'
import { useAuthStore } from '@/store/authStore'
import { fetchGroupDetails } from '../../services/APIconfig/ApiConfigService'
import { toast } from '@/utils/toast'
import type { EditingGroup } from '../../types/apiConfig/apiConfig.types'

export function APIConfig() {
    const navigate = useNavigate()
    const {
        t,
        activeTab,
        setActiveTab,
        searchTerm,
        setSearchTerm,
        filterOpen,
        setFilterOpen,
        filterValues,
        apiParams,
        tabs,
        filters,
        handleAddNewApi,
        handleEditApi,
        handleOpenMapping,
        handleOpenPartnerMapping,
        handleFilterChange,
        handleClearFilters,
    } = useAPIConfig()

    const selectedConfig = useAuthStore((s) => s.selectedConfig)
    const [encryptionPanelOpen, setEncryptionPanelOpen] = useState(false)
    const [manageEnvModalOpen, setManageEnvModalOpen] = useState(false)
    const [addGroupPanelOpen, setAddGroupPanelOpen] = useState(false)
    const [manageCodePanelOpen, setManageCodePanelOpen] = useState(false)
    const [editingGroup, setEditingGroup] = useState<EditingGroup | null>(null)
    const [groupPanelMode, setGroupPanelMode] = useState<
        'add' | 'addApi' | 'edit'
    >('add')

    const handleOpenFunctions = () => {
        navigate('/config/functions', {
            state: { servicecode: 'apiconfig' },
        })
    }

    const handleOpenGroupPanel = (
        group: typeof editingGroup,
        panelMode: 'add' | 'addApi' | 'edit'
    ) => {
        setEditingGroup(group)
        setGroupPanelMode(panelMode)
        setAddGroupPanelOpen(true)

        // Fetch full details in background for addApi/edit
        if (group?.apigroupid) {
            fetchGroupDetails(
                group.apigroupid,
                selectedConfig?.companycode || '',
                selectedConfig?.appcode || 'INSURANCEAPP'
            )
                .then((details) => {
                    if (details) {
                        setEditingGroup({
                            groupname: details.groupname || group.groupname,
                            apigroupid: group.apigroupid,
                            stepcode: details.stepcode,
                            stepname: details.stepname,
                            lob: details.lob,
                            sublob: details.sublob,
                            transactioncode: details.transactioncode,
                            productid: details.productid,
                            stepapimaprequests: details.stepapimaprequests?.map(
                                (api) => ({
                                    apicode: api.apicode,
                                    jsonuploadid: api.jsonuploadid,
                                    apicallsequence: api.apicallsequence,
                                })
                            ),
                        })
                    }
                })
                .catch(() => {
                    toast.error(
                        t(
                            'config.apiConfig.groupDetailsFailed',
                            'Failed to fetch group details'
                        )
                    )
                })
        }
    }

    return (
        <div className="pb-20">
            <div>
                <ListingHeader
                    title={t('config.apiConfig.title', 'API Configuration')}
                    subtitle={t(
                        'config.apiConfig.subtitle',
                        'Manage API endpoints and API groups for this transaction.'
                    )}
                    icon={Settings2}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t(
                        'config.apiConfig.searchPlaceholder',
                        'Search APIs by name or code...'
                    )}
                    filters={filters}
                    filterValues={filterValues}
                    onFilterChange={handleFilterChange}
                    onFilterClear={handleClearFilters}
                    filterMode="inline"
                    filterOpen={filterOpen}
                    onFilterOpenChange={setFilterOpen}
                    hiddenControls={['filter']}
                    actions={[
                        ...(activeTab === 'api-list'
                            ? [
                                  {
                                      key: 'add',
                                      label: t(
                                          'config.apiConfig.addNewApi',
                                          'Add New API'
                                      ),
                                      icon: <Plus className="w-4 h-4" />,
                                      onClick: handleAddNewApi,
                                      variant: 'primary' as const,
                                      iconOnly: false,
                                  },
                              ]
                            : [
                                  {
                                      key: 'add-group',
                                      label: t(
                                          'config.apiConfig.addNewGroup',
                                          'Add New Group'
                                      ),
                                      icon: <Plus className="w-4 h-4" />,
                                      onClick: () =>
                                          handleOpenGroupPanel(null, 'add'),
                                      variant: 'primary' as const,
                                      iconOnly: false,
                                  },
                              ]),
                        {
                            key: 'overflow-menu',
                            label: t(
                                'config.apiConfig.moreActions',
                                'More Actions'
                            ),
                            icon: <MoreVertical className="w-4 h-4" />,
                            onClick: () => void 0,
                            render: () => (
                                <OverflowActionsMenu
                                    icon={MoreVertical}
                                    tooltipLabel={t(
                                        'config.apiConfig.moreActions',
                                        'More Actions'
                                    )}
                                    actions={[
                                        {
                                            key: 'functions',
                                            label: t(
                                                'config.apiConfig.functions',
                                                'Functions'
                                            ),
                                            icon: FunctionSquare,
                                            onClick: handleOpenFunctions,
                                        },
                                        {
                                            key: 'encryption',
                                            label: t(
                                                'config.apiConfig.encryptionDetails',
                                                'Encryption Details'
                                            ),
                                            icon: Lock,
                                            onClick: () =>
                                                setEncryptionPanelOpen(true),
                                        },
                                        {
                                            key: 'manage-env',
                                            label: t(
                                                'config.apiConfig.manageEnvironment',
                                                'Manage Environment'
                                            ),
                                            icon: Globe,
                                            onClick: () =>
                                                setManageEnvModalOpen(true),
                                        },
                                        {
                                            key: 'manage-code',
                                            label: t(
                                                'config.apiConfig.manageCode',
                                                'Manage Code'
                                            ),
                                            icon: Code,
                                            onClick: () =>
                                                setManageCodePanelOpen(true),
                                        },
                                    ]}
                                />
                            ),
                        },
                    ]}
                />

                <div className="flex items-center justify-between mt-4">
                    <Tabs
                        tabs={tabs}
                        activeTab={activeTab}
                        onChange={setActiveTab}
                        variant="boxed"
                        size="sm"
                    />
                    {activeTab === 'api-list' && (
                        <Tabs
                            tabs={[
                                {
                                    id: 'UICONFIG',
                                    label: t(
                                        'config.apiConfig.purpose.uiConfig',
                                        'UI Config'
                                    ),
                                },
                                {
                                    id: 'EXTERNALSEND',
                                    label: t(
                                        'config.apiConfig.purpose.externalSend',
                                        'External Send'
                                    ),
                                },
                                {
                                    id: 'EXTERNALPULL',
                                    label: t(
                                        'config.apiConfig.purpose.externalPull',
                                        'External Pull'
                                    ),
                                },
                            ]}
                            activeTab={filterValues.purpose || ''}
                            onChange={(tabId) =>
                                handleFilterChange('purpose', tabId)
                            }
                            variant="pills"
                            size="sm"
                        />
                    )}
                </div>

                <div className="animate-in fade-in duration-300 mt-2">
                    {activeTab === 'api-list' ? (
                        <ApiListTab
                            apiParams={apiParams}
                            searchTerm={searchTerm}
                            purposeFilter={filterValues.purpose}
                            onOpenMapping={handleOpenMapping}
                            onOpenPartnerMapping={handleOpenPartnerMapping}
                            onEdit={handleEditApi}
                        />
                    ) : (
                        <ApiGroupsTab
                            apiParams={apiParams}
                            onOpenMapping={handleOpenMapping}
                            onOpenPartnerMapping={handleOpenPartnerMapping}
                            onAddApi={(group) =>
                                handleOpenGroupPanel(group, 'addApi')
                            }
                            onEditGroup={(group) =>
                                handleOpenGroupPanel(group, 'edit')
                            }
                        />
                    )}
                </div>
            </div>

            <EncryptionDetailsSidePanel
                isOpen={encryptionPanelOpen}
                onClose={() => setEncryptionPanelOpen(false)}
            />

            <ManageEnvironmentsSidePanel
                isOpen={manageEnvModalOpen}
                onClose={() => setManageEnvModalOpen(false)}
            />

            <ManageCodeSidePanel
                isOpen={manageCodePanelOpen}
                onClose={() => setManageCodePanelOpen(false)}
            />

            <AddGroupPanel
                isOpen={addGroupPanelOpen}
                onClose={() => {
                    setAddGroupPanelOpen(false)
                    setEditingGroup(null)
                    setGroupPanelMode('add')
                }}
                editingGroup={editingGroup}
                mode={groupPanelMode}
            />
        </div>
    )
}
