/**
 * CustomerAutocomplete - Specialized autocomplete for Customer API
 * Wrapper around GenericAutocomplete with Customer-specific logic
 *
 * Uses GetAllCustomerInfo API instead of GetALLUserMaster
 * Handles customer search by customerid or fullname
 */
import React, { useCallback, useState } from 'react';
import { GenericAutocomplete } from './GenericAutocomplete';
import { useCustomerSearch, type CustomerItem } from '@/hooks/queries/useCustomerSearch';

export interface CustomerAutocompleteProps {
  /** Field name - used for form tracking */
  name?: string;
  label?: string;
  value?: string;
  onChange: (value: string, item?: CustomerItem) => void;
  placeholder?: string;
  searchField: 'customerid' | 'fullname';
  valueField: 'customerid' | 'fullname';
  error?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  icon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export const CustomerAutocomplete: React.FC<CustomerAutocompleteProps> = ({
  searchField,
  valueField,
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
  const { customers, isLoading, hasMore, loadMore } = useCustomerSearch({
    searchField,
    searchTerm: debouncedSearchTerm,
    pageSize: 100,
    enabled: hasInteracted,
  });

  // Customer-specific display format: "FullName (customerid)"
  const formatCustomerDisplay = useCallback((item: CustomerItem) => {
    // Get full name from basicdetails
    const fullName = item.basicdetails?.fullname || '';
    const custId = item.customerid || '';

    // Format: "FullName (customerid)" or just the name if no ID
    return `${fullName} ${custId ? `(${custId})` : ''}`.trim();
  }, []);

  // Intercept onChange to extract the specific field value
  const handleChange = useCallback((value: string, item?: CustomerItem) => {
    if (item) {
      // Extract the specific field value based on valueField prop
      let fieldValue = '';
      if (valueField === 'customerid') {
        fieldValue = item.customerid || '';
      } else if (valueField === 'fullname') {
        fieldValue = item.basicdetails?.fullname || '';
      }
      restProps.onChange(fieldValue, item);
    } else {
      // User is typing (no item selected yet)
      restProps.onChange(value, item);
    }
  }, [valueField, restProps.onChange]);

  return (
    <GenericAutocomplete<CustomerItem>
      items={customers}
      isLoading={isLoading}
      hasMore={hasMore}
      loadMore={loadMore}
      prefetchIndex={80}
      formatDisplay={formatCustomerDisplay}
      onSearchChange={handleSearchChange}
      {...restProps}
      onChange={handleChange}
    />
  );
};
