/**
 * UserMasterAutocomplete - Specialized autocomplete for User Master API
 * Wrapper around GenericAutocomplete with UserMaster-specific logic
 *
 * Handles:
 * - UserMaster API integration via useUserMasterSearch hook
 * - Display format: "FirstName LastName (userid)"
 * - Role-based filtering (AGNT, CUST, FNCO)
 * - Search by userid or username
 */
import React, { useCallback, useState } from 'react';
import { GenericAutocomplete } from './GenericAutocomplete';
import { useUserMasterSearch, type UserMasterItem } from '@/hooks/queries/useUserMasterSearch';

export interface UserMasterAutocompleteProps {
  /** Field name - used for form tracking */
  name?: string;
  label?: string;
  value?: string;
  onChange: (value: string, item?: UserMasterItem) => void;
  placeholder?: string;
  searchField: 'userid' | 'username';
  valueField: 'userid' | 'username';
  roleCode?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  icon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export const UserMasterAutocomplete: React.FC<UserMasterAutocompleteProps> = ({
  searchField,
  valueField,
  roleCode,
  ...restProps
}) => {
  // Manage debounced search term locally
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  // Track if user has interacted (to prevent fetching on page load)
  const [hasInteracted, setHasInteracted] = useState(false);

  // Handle search change - called when user types or opens dropdown
  const handleSearchChange = React.useCallback((term: string) => {
    setHasInteracted(true); // Mark as interacted
    setDebouncedSearchTerm(term);
  }, []);

  // Call the data hook directly - only enabled after user interaction
  const { users, isLoading, hasMore, loadMore } = useUserMasterSearch({
    searchField,
    searchTerm: debouncedSearchTerm,
    roleCode,
    pageSize: 20,
    enabled: hasInteracted,
  });

  // UserMaster-specific display format: "FirstName LastName (userid)"
  const formatUserDisplay = useCallback((item: UserMasterItem) => {
    const firstName = item.firstname || '';
    const lastName = item.lastname || '';
    const name = `${firstName} ${lastName}`.trim() || item.username || '';
    return `${name} ${item.userid ? `(${item.userid})` : ''}`.trim();
  }, []);

  // Intercept onChange to extract the specific field value
  const handleChange = useCallback((value: string, item?: UserMasterItem) => {
    if (item) {
      // Extract the specific field value based on valueField prop
      let fieldValue = '';

      if (valueField === 'userid') {
        // For ID field, use userid
        fieldValue = item.userid || '';
      } else if (valueField === 'username') {
        // For name field, construct from firstname + lastname (or fallback to username)
        const firstName = item.firstname || '';
        const lastName = item.lastname || '';
        fieldValue = `${firstName} ${lastName}`.trim() || item.username || '';
      } else {
        // Fallback for any other field
        fieldValue = item[valueField] || '';
      }

      restProps.onChange(fieldValue, item);
    } else {
      // User is typing (no item selected yet)
      restProps.onChange(value, item);
    }
  }, [valueField, restProps.onChange]);

  return (
    <GenericAutocomplete<UserMasterItem>
      items={users}
      isLoading={isLoading}
      hasMore={hasMore}
      loadMore={loadMore}
      formatDisplay={formatUserDisplay}
      onSearchChange={handleSearchChange}
      {...restProps}
      onChange={handleChange}
    />
  );
};
