//  export const formatDate = (dateStr: string) => {
//     if (!dateStr) return '-';
//     const date = new Date(dateStr);
//     const day = String(date.getDate()).padStart(2, '0');
//     const month = date.toLocaleDateString('en-US', { month: 'short' });
//     const year = date.getFullYear();
//     return `${day}-${month}-${year}`;
//   };

/**
 * Date formatting for config module
 * Re-exports from central date constants for consistent formatting
 */
export { formatDisplayDate as formatDate } from '@/constants/date'
