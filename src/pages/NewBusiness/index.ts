// Re-export from modules/product for backwards compatibility
// NewBusiness pages have been moved to src/modules/product/pages/NewBusiness/
// Direct imports should use @modules/product/pages/NewBusiness/* paths

export * from '@modules/product/pages/NewBusiness/NewBusinessWorkspace';

// Note: Quote components should be imported directly:
// import { Quote } from '@modules/product/pages/NewBusiness/Quote'
