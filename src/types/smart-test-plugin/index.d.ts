// Type stubs for smart-test-plugin when the plugin is not installed
declare module 'smart-test-plugin' {
  export interface AnalysisResult {
    // Add actual types as needed
    [key: string]: unknown;
  }

  export interface TestGenerationResult {
    // Add actual types as needed
    [key: string]: unknown;
  }

  export interface SelectedItem {
    // Add actual types as needed
    [key: string]: unknown;
  }
}

declare module 'smart-test-plugin/ui' {
  import React from 'react';

  export interface TestRunResult {
    [key: string]: unknown;
  }

  export interface CoverageData {
    [key: string]: unknown;
  }

  export interface TestFileInfo {
    [key: string]: unknown;
  }

  export interface SmartTestDashboardProps {
    [key: string]: unknown;
  }

  export const SmartTestDashboard: React.FC<SmartTestDashboardProps>;
}
