/**
 * Role Management Page
 * Manage user roles and permissions for reinsurance module
 */
import { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { Users, Shield, Edit2, Trash2, ChevronDown, ChevronRight, Check, X } from 'lucide-react';
import { RiPageHeader } from '../shared';

interface Role {
  id: string;
  name: string;
  description: string;
  userCount: number;
  permissions: string[];
  isSystem: boolean;
  createdAt: string;
}

const permissionCategories = [
  {
    category: 'Treaties & Programs',
    permissions: [
      { id: 'treaty.view', name: 'View Treaties', description: 'View treaty details' },
      { id: 'treaty.create', name: 'Create Treaties', description: 'Create new treaties' },
      { id: 'treaty.edit', name: 'Edit Treaties', description: 'Modify treaty details' },
      { id: 'treaty.approve', name: 'Approve Treaties', description: 'Approve treaty changes' },
      { id: 'program.view', name: 'View Programs', description: 'View program details' },
      { id: 'program.manage', name: 'Manage Programs', description: 'Create/edit programs' },
    ],
  },
  {
    category: 'Underwriting',
    permissions: [
      { id: 'uw.view', name: 'View Cessions', description: 'View cession data' },
      { id: 'uw.override', name: 'Proposal Override', description: 'Override proposals' },
      { id: 'uw.alter', name: 'Alter Cessions', description: 'Modify cession allocations' },
    ],
  },
  {
    category: 'Claims',
    permissions: [
      { id: 'claims.view', name: 'View Claims', description: 'View claim details' },
      { id: 'claims.create', name: 'Create Claims', description: 'Record new claims' },
      { id: 'claims.recover', name: 'Claim Recovery', description: 'Process recoveries' },
      { id: 'claims.catastrophic', name: 'Catastrophic Claims', description: 'Manage cat events' },
    ],
  },
  {
    category: 'Accounting',
    permissions: [
      { id: 'acct.view', name: 'View Accounting', description: 'View accounting data' },
      { id: 'acct.settlements', name: 'Settlements', description: 'Create settlements' },
      { id: 'acct.soa', name: 'SOA Management', description: 'Manage statements' },
      { id: 'acct.gl', name: 'GL Entries', description: 'Create GL entries' },
    ],
  },
  {
    category: 'Reports',
    permissions: [
      { id: 'reports.view', name: 'View Reports', description: 'Access reports' },
      { id: 'reports.generate', name: 'Generate Reports', description: 'Generate new reports' },
      { id: 'reports.irda', name: 'IRDA Reports', description: 'Manage regulatory reports' },
    ],
  },
  {
    category: 'Administration',
    permissions: [
      { id: 'admin.users', name: 'User Management', description: 'Manage users' },
      { id: 'admin.roles', name: 'Role Management', description: 'Manage roles' },
      { id: 'admin.masters', name: 'Master Data', description: 'Manage master data' },
    ],
  },
];

const mockRoles: Role[] = [
  {
    id: 'ROLE001',
    name: 'RI Administrator',
    description: 'Full access to all reinsurance functions',
    userCount: 3,
    permissions: permissionCategories.flatMap(c => c.permissions.map(p => p.id)),
    isSystem: true,
    createdAt: '2024-01-15',
  },
  {
    id: 'ROLE002',
    name: 'Treaty Manager',
    description: 'Manage treaties, programs, and arrangements',
    userCount: 5,
    permissions: ['treaty.view', 'treaty.create', 'treaty.edit', 'treaty.approve', 'program.view', 'program.manage', 'uw.view'],
    isSystem: false,
    createdAt: '2024-02-10',
  },
  {
    id: 'ROLE003',
    name: 'Claims Handler',
    description: 'Process reinsurance claims and recoveries',
    userCount: 8,
    permissions: ['claims.view', 'claims.create', 'claims.recover', 'treaty.view', 'acct.view'],
    isSystem: false,
    createdAt: '2024-03-05',
  },
  {
    id: 'ROLE004',
    name: 'Accounting Officer',
    description: 'Handle settlements, SOA, and GL entries',
    userCount: 6,
    permissions: ['acct.view', 'acct.settlements', 'acct.soa', 'acct.gl', 'treaty.view', 'reports.view'],
    isSystem: false,
    createdAt: '2024-03-20',
  },
  {
    id: 'ROLE005',
    name: 'Report Viewer',
    description: 'View-only access to reports and dashboards',
    userCount: 12,
    permissions: ['treaty.view', 'claims.view', 'acct.view', 'reports.view'],
    isSystem: false,
    createdAt: '2024-04-01',
  },
];

export function RoleManagement() {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const filteredRoles = mockRoles.filter(role =>
    role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    role.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const hasPermission = (permId: string) => {
    return selectedRole?.permissions.includes(permId) ?? false;
  };

  return (
    <div className="p-6">
      <RiPageHeader
        title={t('reinsurance.pages.roleManagement.title', 'Role Management')}
        subtitle={t('reinsurance.pages.roleManagement.subtitle', 'Manage user roles and permissions')}
        icon={Users}
        searchPlaceholder={t('reinsurance.pages.roleManagement.searchPlaceholder', 'Search roles...')}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onAdd={() => {}}
        addLabel={t('reinsurance.pages.roleManagement.newRole', 'New Role')}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Roles List */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-700">
            <h3 className="font-medium text-gray-900 dark:text-white">{t('reinsurance.pages.roleManagement.roles', 'Roles')} ({filteredRoles.length})</h3>
          </div>
          <div className="divide-y divide-gray-100 dark:divide-slate-700 max-h-[600px] overflow-y-auto">
            {filteredRoles.map((role) => (
              <div
                key={role.id}
                onClick={() => setSelectedRole(role)}
                className={`p-4 cursor-pointer transition-colors ${
                  selectedRole?.id === role.id
                    ? 'bg-primary-50 dark:bg-slate-700 border-l-4 border-primary-500'
                    : 'hover:bg-gray-50 dark:hover:bg-slate-700/50'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-white">{role.name}</span>
                      {role.isSystem && (
                        <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                          {t('reinsurance.pages.roleManagement.system', 'System')}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{role.description}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {role.userCount} {t('reinsurance.pages.roleManagement.users', 'users')}
                  </span>
                  <span className="flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    {role.permissions.length} {t('reinsurance.pages.roleManagement.permissions', 'permissions')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Permissions Panel */}
        <div className="lg:col-span-2">
          {selectedRole ? (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
              <div className="p-4 border-b border-gray-200 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white">{selectedRole.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{selectedRole.description}</p>
                  </div>
                  {!selectedRole.isSystem && (
                    <div className="flex items-center gap-2">
                      <button className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700 rounded-lg transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="p-4 max-h-[500px] overflow-y-auto">
                <div className="space-y-4">
                  {permissionCategories.map((category) => (
                    <div key={category.category} className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
                      <button
                        onClick={() => toggleCategory(category.category)}
                        className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-700 hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
                      >
                        <span className="font-medium text-gray-900 dark:text-white">{category.category}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {category.permissions.filter(p => hasPermission(p.id)).length}/{category.permissions.length}
                          </span>
                          {expandedCategories.has(category.category) ? (
                            <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                          )}
                        </div>
                      </button>
                      {expandedCategories.has(category.category) && (
                        <div className="divide-y divide-gray-100 dark:divide-slate-700">
                          {category.permissions.map((perm) => (
                            <div
                              key={perm.id}
                              className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-slate-700/50"
                            >
                              <div>
                                <div className="text-sm font-medium text-gray-900 dark:text-white">{perm.name}</div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">{perm.description}</div>
                              </div>
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                hasPermission(perm.id)
                                  ? 'bg-emerald-100 dark:bg-emerald-900/30'
                                  : 'bg-gray-100 dark:bg-slate-700'
                              }`}>
                                {hasPermission(perm.id) ? (
                                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <X className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-8 text-center">
              <Shield className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">{t('reinsurance.pages.roleManagement.selectRole', 'Select a Role')}</h3>
              <p className="text-gray-500 dark:text-gray-400">
                {t('reinsurance.pages.roleManagement.selectRolePrompt', 'Click on a role from the list to view and manage its permissions')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default RoleManagement;
