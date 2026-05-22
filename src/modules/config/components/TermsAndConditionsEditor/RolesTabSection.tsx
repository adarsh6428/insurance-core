import { AlertCircle, Shield, Users } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { GradientSection } from '@/components/ui/GradientSection'
import { RHFCheckbox, RHFMultiSelect } from '@/components/ui/form-inputs/rhf'
import type { TermsAndConditionsFormData } from '../../schemas/termsAndConditions.schema'

export function RolesTabSection({
    roleOptions,
}: {
    roleOptions: Array<{ value: string; label: string }>
}) {
    const { t } = useTranslation()

    return (
        <div className="space-y-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                <p className="text-xs text-blue-700 dark:text-blue-300">
                    {t(
                        'config.termsConditions.rolesHint',
                        'Default flags apply when no role-specific override is set. Select roles to override per role.'
                    )}
                </p>
            </div>

            {/* Default Flags Section */}
            <GradientSection
                icon={Shield}
                color="primary"
                title={t(
                    'config.termsConditions.defaultFlags',
                    'Default Flags (fallback when no roles specified)'
                )}
            >
                <div className="flex flex-wrap gap-4">
                    <RHFCheckbox<TermsAndConditionsFormData>
                        name="isvisible"
                        label={t('config.termsConditions.isVisible', 'Visible')}
                        size="sm"
                    />
                    <RHFCheckbox<TermsAndConditionsFormData>
                        name="iseditable"
                        label={t(
                            'config.termsConditions.isEditable',
                            'Editable'
                        )}
                        size="sm"
                    />
                    <RHFCheckbox<TermsAndConditionsFormData>
                        name="isdefaultselected"
                        label={t(
                            'config.termsConditions.isDefaultSelected',
                            'Default Selected'
                        )}
                        size="sm"
                    />
                </div>
            </GradientSection>

            {/* Role Overrides Section */}
            <GradientSection
                icon={Users}
                color="emerald"
                title={t(
                    'config.termsConditions.roleOverrides',
                    'Role Overrides'
                )}
                contentClassName="space-y-4"
            >
                <RHFMultiSelect<TermsAndConditionsFormData>
                    name="visibletoroles"
                    label={t(
                        'config.termsConditions.visibleToRoles',
                        'Visible to Roles'
                    )}
                    helperText={t(
                        'config.termsConditions.visibleToRolesHint',
                        'Roles that can see this term'
                    )}
                    options={roleOptions}
                    placeholder={t(
                        'config.termsConditions.selectRoles',
                        'Select roles...'
                    )}
                    size="sm"
                />
                <RHFMultiSelect<TermsAndConditionsFormData>
                    name="editablebyroles"
                    label={t(
                        'config.termsConditions.editableByRoles',
                        'Editable by Roles'
                    )}
                    helperText={t(
                        'config.termsConditions.editableByRolesHint',
                        'Roles that can toggle/edit this term'
                    )}
                    options={roleOptions}
                    placeholder={t(
                        'config.termsConditions.selectRoles',
                        'Select roles...'
                    )}
                    size="sm"
                />
                <RHFMultiSelect<TermsAndConditionsFormData>
                    name="defaultselectedbyroles"
                    label={t(
                        'config.termsConditions.defaultSelectedByRoles',
                        'Default Selected by Roles'
                    )}
                    helperText={t(
                        'config.termsConditions.defaultSelectedByRolesHint',
                        'Roles for which this term is pre-selected'
                    )}
                    options={roleOptions}
                    placeholder={t(
                        'config.termsConditions.selectRoles',
                        'Select roles...'
                    )}
                    size="sm"
                />
            </GradientSection>
        </div>
    )
}
