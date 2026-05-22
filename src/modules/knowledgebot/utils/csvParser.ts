/**
 * CSV Parser Utility - Parses CSV text into JSON objects
 * No external dependencies. Handles quoted fields, commas in values, and newlines.
 */

export interface CsvParseResult {
  headers: string[];
  rows: Record<string, string>[];
  rowCount: number;
}

/**
 * Parse CSV text into an array of objects keyed by header names
 */
export function parseCsv(csvText: string): CsvParseResult {
  const lines = splitCsvLines(csvText.trim());
  if (lines.length === 0) {
    return { headers: [], rows: [], rowCount: 0 };
  }

  const headers = parseCsvRow(lines[0]).map(h => h.trim().toLowerCase());
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCsvRow(line);
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = (values[j] ?? '').trim();
    }
    rows.push(row);
  }

  return { headers, rows, rowCount: rows.length };
}

/**
 * Split CSV text into lines, handling quoted newlines
 */
function splitCsvLines(text: string): string[] {
  const lines: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      inQuotes = !inQuotes;
      current += char;
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && text[i + 1] === '\n') i++; // skip \r\n
      lines.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Parse a single CSV row into field values, handling quoted fields
 */
function parseCsvRow(row: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < row.length; i++) {
    const char = row[i];
    if (char === '"') {
      if (inQuotes && row[i + 1] === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields;
}

/**
 * Convert parsed CSV rows into a knowledge base import JSON structure
 */
export function csvToKnowledgeBaseJson(
  rows: Record<string, string>[]
): { categories: string[]; knowledgeunits: Record<string, string>[] } {
  const categorySet = new Set<string>();
  const units = rows.map(row => {
    if (row.categorycode || row.category) {
      categorySet.add(row.categorycode || row.category);
    }
    return row;
  });

  return {
    categories: Array.from(categorySet),
    knowledgeunits: units,
  };
}
