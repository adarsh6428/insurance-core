/**
 * Reinsurance Services - Central exports
 */

// Mock data (for development/testing)
export * from './mockData'

// Mock services
export * from './mockService'
export { default as riMockServices } from './mockService'

// Named service exports for convenience
export { periodService } from './mockService'

// Real API services
export { facultativeArrangementService } from './facultativeArrangementService'
export { claimsService } from './claimsService'
