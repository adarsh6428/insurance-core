/**
 * Loading Components - Centralized loading infrastructure
 *
 * Architecture:
 * - Loader: Base component that respects user's loader style preference
 * - PageLoader: Full page loading state (data fetching, initial loads)
 * - SectionLoader: Loading within cards/sections
 * - LoadingOverlay: Overlay existing content while loading
 *
 * Note: Button inline loaders should continue using Loader2 from lucide-react
 * as small spinners are the appropriate UX pattern for button loading states.
 */

export { Loader } from '../Loader';
export { PageLoader } from './PageLoader';
export { SectionLoader } from './SectionLoader';
export { LoadingOverlay } from './LoadingOverlay';
