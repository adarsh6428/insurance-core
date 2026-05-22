/**
 * AutocompleteInput - Backwards compatibility export
 *
 * @deprecated Use UserMasterAutocomplete for UserMaster data
 *             or GenericAutocomplete for custom data types
 *
 * This export is maintained for backwards compatibility.
 * Existing code will continue to work with zero changes.
 */
export { UserMasterAutocomplete as AutocompleteInput } from './UserMasterAutocomplete';
export type { UserMasterAutocompleteProps as AutocompleteInputProps } from './UserMasterAutocomplete';
