/**
 * Test Collection Parser
 * Parses test collection JSON in multiple formats:
 * 1. Postman v2.x format (exported from Postman)
 * 2. Simple format (user-friendly, flat structure)
 *
 * Format auto-detection based on JSON structure.
 */

import { logger } from '@/utils/logger';
import type { InstrumentType, PurposeType, MappingType } from './types';

// ============================================================================
// Postman Collection Types (v2.x format)
// ============================================================================

interface PostmanVariable {
  key: string;
  value: string;
}

interface PostmanRequest {
  method: string;
  header: Array<{ key: string; value: string }>;
  body?: {
    mode: string;
    raw: string;
  };
  url: string;
}

interface PostmanItem {
  name: string;
  event?: Array<{
    listen: string;
    script: { exec: string[] };
  }>;
  request?: PostmanRequest;
  item?: PostmanItem[];
}

interface PostmanCollection {
  info: {
    name: string;
    description?: string;
  };
  variable?: PostmanVariable[];
  item: PostmanItem[];
}

// ============================================================================
// Simple Format Types (user-friendly structure)
// ============================================================================

interface SimpleStep {
  name: string;
  method?: string;                         // Defaults to POST
  endpoint: string;
  body?: Record<string, unknown> | string; // Object or JSON string
  extractVariables?: Record<string, string>; // { varName: "response.path" }
}

interface SimpleScenario {
  id?: string;
  name: string;
  description?: string;
  instrument?: InstrumentType;  // Auto-detected from name if not provided
  purpose?: PurposeType;        // Auto-detected from name if not provided
  mapping?: MappingType;        // Auto-detected from name if not provided
  group?: string;               // Optional group name for categorization
  steps: SimpleStep[];
}

interface SimpleCollection {
  name: string;
  description?: string;
  variables?: Record<string, string>;
  scenarios: SimpleScenario[];
}

// Type for unknown JSON input
type UnknownCollection = PostmanCollection | SimpleCollection | Record<string, unknown>;

// Variable extraction config from Postman test scripts
export interface VariableExtraction {
  variableName: string;      // e.g., "s1_receiptid", "transactionid"
  responsePath: string;      // e.g., "response.receiptid", "response.transactionid"
}

// Parsed types for UI
export interface ParsedStep {
  id: string;
  name: string;
  endpoint: string;
  method: string;
  bodyTemplate: string;
  extractsReceiptId: boolean;
  receiptIdVariable?: string; // Variable name to store receipt ID (e.g., "s1_receiptid")
  variableExtractions: VariableExtraction[]; // All variables extracted from response
}

export interface ParsedScenario {
  id: string;
  name: string;
  description: string;
  instrument: InstrumentType;
  purpose: PurposeType;
  mapping: MappingType;
  steps: ParsedStep[];
  group?: string; // Category/group name (e.g., "PYGT Scenarios", "CHEQ Scenarios")
}

/** Group of scenarios for nested display */
export interface ScenarioGroup {
  id: string;
  name: string;
  scenarios: ParsedScenario[];
}

export interface ParsedCollection {
  name: string;
  description: string;
  variables: Record<string, string>;
  scenarios: ParsedScenario[];
  groups: ScenarioGroup[]; // Scenarios organized by group for nested display
}

// ============================================================================
// SaveReceipt DTO Parsing
// ============================================================================

interface ReceiptMapping {
  referenceid: Record<string, string>;
  amount: number;
  purpose: string;
  customerdetails?: Record<string, string>;
}

interface SaveReceiptDTO {
  companycode: string;
  effectivedate: string;
  receivedamount: number;
  receipts: ReceiptMapping[];
  instrument: string;
  receiptstatus: string;
}

/** Parse SaveReceipt body template into DTO */
function parseSaveReceiptBody(bodyTemplate: string): SaveReceiptDTO | null {
  try {
    // Remove variable placeholders for parsing
    // Replace {{var}} with placeholder (keeps surrounding text intact)
    const cleanBody = bodyTemplate.replace(/\{\{[^}]+\}\}/g, 'placeholder');
    return JSON.parse(cleanBody) as SaveReceiptDTO;
  } catch {
    return null;
  }
}

// ============================================================================
// Category Extraction Helpers
// ============================================================================

/** Extract mapping type from SaveReceipt DTO
 * - FULL: receivedamount === sum of receipts[].amount
 * - PARTIAL: sum of receipts[].amount < receivedamount
 * - NA: no receipts (empty array)
 */
function extractMappingFromDTO(dto: SaveReceiptDTO | null): MappingType {
  if (!dto) return 'NA';

  const { receivedamount, receipts } = dto;
  if (!receipts || receipts.length === 0) return 'NA';

  const receiptsTotal = receipts.reduce((sum, r) => sum + (r.amount || 0), 0);

  if (receiptsTotal === receivedamount) return 'FULL';
  if (receiptsTotal < receivedamount) return 'PARTIAL';
  return 'FULL';
}

/** Extract instrument from SaveReceipt DTO */
function extractInstrumentFromDTO(dto: SaveReceiptDTO | null): InstrumentType {
  if (!dto?.instrument) return 'PYGT';
  return dto.instrument === 'CHEQ' ? 'CHEQ' : 'PYGT';
}

/** Extract purpose from SaveReceipt DTO */
function extractPurposeFromDTO(dto: SaveReceiptDTO | null): PurposeType {
  if (!dto?.receipts || dto.receipts.length === 0) return 'NWBS';

  const purposes = new Set(dto.receipts.map(r => r.purpose?.toUpperCase()));

  if (purposes.size > 1) return 'MIXED';
  if (purposes.has('CHDP')) return 'CHDP';
  return 'NWBS';
}

// Extract description from scenario name (after the colon or dash pattern)
function extractDescription(name: string): string {
  // Pattern: "1. PYGT NWBS - NoMap→Map→Utilise→CNCL→Cancel"
  const match = name.match(/^\d+\.\s*(?:PYGT|CHEQ)\s*(?:NWBS|CHDP|Mixed|Partial|CHDP→NWBS)?\s*[-–]\s*(.+)$/i);
  if (match) return match[1];

  // Try splitting by dash
  const parts = name.split(' - ');
  if (parts.length > 1) return parts.slice(1).join(' - ');

  return name;
}

// Extract all variable assignments from Postman test script
// Parses patterns like: pm.collectionVariables.set("s1_receiptid", jsonData.response.receiptid)
function extractVariableExtractions(item: PostmanItem): VariableExtraction[] {
  const extractions: VariableExtraction[] = [];
  const testScript = item.event?.find(e => e.listen === 'test');

  if (!testScript) return extractions;

  const scriptContent = testScript.script.exec.join('\n');

  // Match patterns like: pm.collectionVariables.set("varName", jsonData.response.field)
  // Also handles: pm.collectionVariables.set("varName", jsonData.response?.field)
  const regex = /collectionVariables\.set\s*\(\s*["']([^"']+)["']\s*,\s*jsonData\.([^)\s]+)/g;
  let match;

  while ((match = regex.exec(scriptContent)) !== null) {
    const variableName = match[1];
    const responsePath = match[2].replace(/\?/g, ''); // Remove optional chaining for path

    extractions.push({
      variableName,
      responsePath,
    });
  }

  return extractions;
}

// Check if step extracts receipt ID (for backward compatibility)
function extractReceiptIdInfo(item: PostmanItem): { extracts: boolean; variableName?: string } {
  const extractions = extractVariableExtractions(item);
  const receiptExtraction = extractions.find(e =>
    e.variableName.includes('receiptid') || e.responsePath.includes('receiptid')
  );

  return {
    extracts: !!receiptExtraction,
    variableName: receiptExtraction?.variableName,
  };
}

// Parse a single step
function parseStep(item: PostmanItem, scenarioIndex: number, stepIndex: number): ParsedStep | null {
  if (!item.request) return null;

  const endpoint = item.request.url
    .replace('{{baseUrl}}/', '')
    .replace('{{baseUrl}}', '');

  const variableExtractions = extractVariableExtractions(item);
  const receiptIdInfo = extractReceiptIdInfo(item);

  return {
    id: `s${scenarioIndex}_${stepIndex}`,
    name: item.name,
    endpoint,
    method: item.request.method,
    bodyTemplate: item.request.body?.raw || '{}',
    extractsReceiptId: receiptIdInfo.extracts,
    receiptIdVariable: receiptIdInfo.variableName,
    variableExtractions,
  };
}

// ============================================================================
// Format Detection
// ============================================================================

/** Detect the format of the input JSON */
function detectFormat(json: UnknownCollection): 'postman' | 'simple' | 'unknown' {
  // Postman format: has 'info' object with 'name' and 'item' array
  if ('info' in json && typeof json.info === 'object' && json.info !== null &&
      'name' in json.info && 'item' in json && Array.isArray(json.item)) {
    return 'postman';
  }

  // Simple format: has 'scenarios' array with 'steps'
  if ('scenarios' in json && Array.isArray(json.scenarios) &&
      json.scenarios.length > 0 && 'steps' in json.scenarios[0]) {
    return 'simple';
  }

  return 'unknown';
}

// ============================================================================
// Postman Format Parsing
// ============================================================================

/**
 * Detect if a folder contains sequential steps (like receipt flows) or independent scenarios.
 * Sequential: steps depend on each other (SaveReceipt → ChangeStatus → etc.)
 * Independent: each item is a standalone test (like claims or commission API calls)
 */
function isSequentialFlow(items: PostmanItem[]): boolean {
  // Check if any step extracts variables that subsequent steps might use
  // This indicates a sequential dependency
  for (const item of items) {
    const extractions = extractVariableExtractions(item);
    if (extractions.length > 0) return true;
  }

  // Check for "SaveReceipt" which typically starts a sequential flow
  const hasSaveReceipt = items.some(item =>
    item.name?.toLowerCase().includes('savereceipt')
  );
  if (hasSaveReceipt) return true;

  // Check if names indicate sequential numbering like "1.1", "1.2" within a named flow
  // But NOT if they're all independently numbered like "1.1 X", "1.2 Y" without a common prefix
  const firstItem = items[0];
  if (firstItem?.name) {
    // If first item name contains a scenario-like prefix (e.g., "P1.1 SaveReceipt"),
    // it's likely sequential
    if (/^[A-Z]\d+\.\d+\s/.test(firstItem.name)) return true;
  }

  return false;
}

/** Parse Postman collection - handles 2-level and 3-level nesting */
function parsePostmanFormat(collection: PostmanCollection): ParsedCollection {
  // Parse variables
  const variables: Record<string, string> = {};
  if (collection.variable) {
    collection.variable.forEach(v => {
      variables[v.key] = v.value;
    });
  }

  // Parse scenarios - handle both 2-level and 3-level nesting
  const scenarios: ParsedScenario[] = [];
  const groups: ScenarioGroup[] = [];
  let scenarioCounter = 0;
  let groupCounter = 0;

  function processFolder(folder: PostmanItem, groupName?: string): void {
    // Check if this folder contains steps directly (2-level nesting)
    const hasDirectSteps = folder.item?.some(item => item.request);
    // Check if this folder contains sub-folders (3-level nesting)
    const hasSubFolders = folder.item?.some(item => item.item && !item.request);

    if (hasDirectSteps && folder.item) {
      // Determine if items are sequential steps or independent scenarios
      const isSequential = isSequentialFlow(folder.item);

      if (isSequential) {
        // This folder is a scenario with sequential steps (e.g., receipt flow)
        scenarioCounter++;
        const steps: ParsedStep[] = [];

        // Find SaveReceipt step and parse its body
        const saveReceiptItem = folder.item.find(item =>
          item.name?.toLowerCase().includes('savereceipt')
        );
        const saveReceiptDTO = parseSaveReceiptBody(saveReceiptItem?.request?.body?.raw || '');

        folder.item.forEach((stepItem, stepIndex) => {
          const step = parseStep(stepItem, scenarioCounter, stepIndex + 1);
          if (step) steps.push(step);
        });

        if (steps.length > 0) {
          scenarios.push({
            id: `scenario_${scenarioCounter}`,
            name: folder.name,
            description: extractDescription(folder.name),
            instrument: extractInstrumentFromDTO(saveReceiptDTO),
            purpose: extractPurposeFromDTO(saveReceiptDTO),
            mapping: extractMappingFromDTO(saveReceiptDTO),
            steps,
            group: groupName,
          });
        }
      } else {
        // Each item is an independent scenario (e.g., claims, commission)
        // The folder becomes a group, each item becomes a single-step scenario
        groupCounter++;
        const groupScenarios: ParsedScenario[] = [];
        const currentGroupName = folder.name;

        folder.item.forEach((item) => {
          if (item.request) {
            scenarioCounter++;
            const step = parseStep(item, scenarioCounter, 1);

            if (step) {
              const scenario: ParsedScenario = {
                id: `scenario_${scenarioCounter}`,
                name: item.name,
                description: item.name,
                instrument: 'PYGT', // Default for non-receipt scenarios
                purpose: 'NWBS',
                mapping: 'NA',
                steps: [step],
                group: currentGroupName,
              };
              scenarios.push(scenario);
              groupScenarios.push(scenario);
            }
          }
        });

        // Add group if it has scenarios
        if (groupScenarios.length > 0) {
          groups.push({
            id: `group_${groupCounter}`,
            name: currentGroupName,
            scenarios: groupScenarios,
          });
        }
      }
    } else if (hasSubFolders) {
      // This folder is a category/group folder - process its sub-folders
      groupCounter++;
      const groupScenarios: ParsedScenario[] = [];
      const currentGroupName = folder.name;

      folder.item?.forEach(subFolder => {
        if (subFolder.item) {
          // Check if sub-folder has direct steps
          const subHasSteps = subFolder.item.some(item => item.request);
          if (subHasSteps) {
            // Check if sub-folder items are sequential or independent
            const isSequential = isSequentialFlow(subFolder.item);

            if (isSequential) {
              // Sequential flow - treat as one scenario with multiple steps
              scenarioCounter++;
              const steps: ParsedStep[] = [];

              // Find SaveReceipt step and parse its body
              const saveReceiptItem = subFolder.item.find(item =>
                item.name?.toLowerCase().includes('savereceipt')
              );
              const saveReceiptDTO = parseSaveReceiptBody(saveReceiptItem?.request?.body?.raw || '');

              subFolder.item.forEach((stepItem, stepIndex) => {
                const step = parseStep(stepItem, scenarioCounter, stepIndex + 1);
                if (step) steps.push(step);
              });

              if (steps.length > 0) {
                const scenario: ParsedScenario = {
                  id: `scenario_${scenarioCounter}`,
                  name: subFolder.name,
                  description: extractDescription(subFolder.name),
                  instrument: extractInstrumentFromDTO(saveReceiptDTO),
                  purpose: extractPurposeFromDTO(saveReceiptDTO),
                  mapping: extractMappingFromDTO(saveReceiptDTO),
                  steps,
                  group: currentGroupName,
                };
                scenarios.push(scenario);
                groupScenarios.push(scenario);
              }
            } else {
              // Independent scenarios - each item becomes its own scenario
              subFolder.item.forEach((item) => {
                if (item.request) {
                  scenarioCounter++;
                  const step = parseStep(item, scenarioCounter, 1);

                  if (step) {
                    const scenario: ParsedScenario = {
                      id: `scenario_${scenarioCounter}`,
                      name: item.name,
                      description: item.name,
                      instrument: 'PYGT',
                      purpose: 'NWBS',
                      mapping: 'NA',
                      steps: [step],
                      group: currentGroupName,
                    };
                    scenarios.push(scenario);
                    groupScenarios.push(scenario);
                  }
                }
              });
            }
          } else {
            // Nested category - recurse
            processFolder(subFolder, currentGroupName);
          }
        }
      });

      // Add group if it has scenarios
      if (groupScenarios.length > 0) {
        groups.push({
          id: `group_${groupCounter}`,
          name: currentGroupName,
          scenarios: groupScenarios,
        });
      }
    }
  }

  // Process top-level items
  collection.item.forEach(item => {
    if (item.item) {
      processFolder(item);
    }
  });

  return {
    name: collection.info.name,
    description: collection.info.description || '',
    variables,
    scenarios,
    groups,
  };
}

// ============================================================================
// Simple Format Parsing
// ============================================================================

/** Parse simple format collection */
function parseSimpleFormat(collection: SimpleCollection): ParsedCollection {
  const scenarios: ParsedScenario[] = collection.scenarios.map((scenario, index) => {
    const steps: ParsedStep[] = scenario.steps.map((step, stepIndex) => {
      // Convert body to string if it's an object
      const bodyTemplate = typeof step.body === 'string'
        ? step.body
        : JSON.stringify(step.body || {}, null, 2);

      // Convert extractVariables to VariableExtraction array
      const variableExtractions: VariableExtraction[] = [];
      if (step.extractVariables) {
        Object.entries(step.extractVariables).forEach(([varName, path]) => {
          variableExtractions.push({
            variableName: varName,
            responsePath: path,
          });
        });
      }

      // Check if any extraction is for receipt ID
      const receiptExtraction = variableExtractions.find(e =>
        e.variableName.includes('receiptid') || e.responsePath.includes('receiptid')
      );

      return {
        id: `s${index + 1}_${stepIndex + 1}`,
        name: step.name,
        endpoint: step.endpoint.replace(/^\//, ''), // Remove leading slash
        method: step.method || 'POST',
        bodyTemplate,
        extractsReceiptId: !!receiptExtraction,
        receiptIdVariable: receiptExtraction?.variableName,
        variableExtractions,
      };
    });

    // Find SaveReceipt step and parse its body for auto-detection
    const saveReceiptStep = scenario.steps.find(step =>
      step.endpoint?.includes('SaveReceipt') || step.name?.toLowerCase().includes('savereceipt')
    );
    const saveReceiptBody = typeof saveReceiptStep?.body === 'string'
      ? saveReceiptStep.body
      : JSON.stringify(saveReceiptStep?.body || {});
    const saveReceiptDTO = parseSaveReceiptBody(saveReceiptBody);

    return {
      id: scenario.id || `scenario_${index + 1}`,
      name: scenario.name,
      description: scenario.description || extractDescription(scenario.name),
      instrument: scenario.instrument || extractInstrumentFromDTO(saveReceiptDTO),
      purpose: scenario.purpose || extractPurposeFromDTO(saveReceiptDTO),
      mapping: scenario.mapping || extractMappingFromDTO(saveReceiptDTO),
      steps,
      group: scenario.group,
    };
  });

  // Build groups from scenarios that have group property
  const groupMap = new Map<string, ParsedScenario[]>();
  scenarios.forEach(scenario => {
    if (scenario.group) {
      const existing = groupMap.get(scenario.group) || [];
      existing.push(scenario);
      groupMap.set(scenario.group, existing);
    }
  });

  const groups: ScenarioGroup[] = Array.from(groupMap.entries()).map(([name, groupScenarios], index) => ({
    id: `group_${index + 1}`,
    name,
    scenarios: groupScenarios,
  }));

  return {
    name: collection.name,
    description: collection.description || '',
    variables: collection.variables || {},
    scenarios,
    groups,
  };
}

// ============================================================================
// Main Parser (auto-detect format)
// ============================================================================

/** Parse test collection - auto-detects format */
export function parsePostmanCollection(input: UnknownCollection): ParsedCollection {
  const format = detectFormat(input);

  switch (format) {
    case 'postman':
      return parsePostmanFormat(input as PostmanCollection);
    case 'simple':
      return parseSimpleFormat(input as SimpleCollection);
    default:
      throw new Error(
        'Unknown collection format. Supported formats:\n' +
        '1. Postman v2.x (has "info" and "item" arrays)\n' +
        '2. Simple format (has "scenarios" array with "steps")'
      );
  }
}

// Replace variables in body template
export function interpolateBody(
  template: string,
  collectionVars: Record<string, string>,
  runtimeVars: Record<string, string>
): Record<string, unknown> {
  let result = template;

  // Replace collection variables
  Object.entries(collectionVars).forEach(([key, value]) => {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  });

  // Replace runtime variables (like receiptid)
  Object.entries(runtimeVars).forEach(([key, value]) => {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  });

  // Replace timestamp
  result = result.replace(/\{\{\$timestamp\}\}/g, String(Date.now()));

  try {
    return JSON.parse(result);
  } catch {
    logger.error('postmanParser', 'Failed to parse body:', result);
    return {};
  }
}

// Extract value from object using dot-notation path (e.g., "response.receiptid")
export function extractValueByPath(obj: Record<string, unknown>, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }

  return current !== null && current !== undefined ? String(current) : undefined;
}

export default parsePostmanCollection;
