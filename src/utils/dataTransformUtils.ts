/**
 * Data Transformation Utilities
 * Common data cleaning and transformation operations
 * Replaces duplicate transformation logic across services
 */

/**
 * Removes empty, null, or undefined values from an object
 * Commonly used before API submissions
 */
export function cleanRecord<T extends Record<string, unknown>>(
  record: T,
  options: {
    excludeKeys?: string[];
    keepEmptyStrings?: boolean;
    keepZeros?: boolean;
  } = {}
): Partial<T> {
  const { excludeKeys = ['id'], keepEmptyStrings = false, keepZeros = true } = options;

  const cleaned: Partial<T> = {};

  Object.entries(record).forEach(([key, value]) => {
    // Skip excluded keys
    if (excludeKeys.includes(key)) return;

    // Skip null/undefined
    if (value === null || value === undefined) return;

    // Handle empty strings
    if (value === '' && !keepEmptyStrings) return;

    // Handle zeros
    if (value === 0 && !keepZeros) return;

    cleaned[key as keyof T] = value as T[keyof T];
  });

  return cleaned;
}

/**
 * Filters an array of objects, removing empty records
 */
export function filterEmptyRecords<T extends Record<string, unknown>>(
  records: T[],
  requiredFields?: (keyof T)[]
): T[] {
  return records.filter((record) => {
    if (requiredFields) {
      return requiredFields.some(
        (field) =>
          record[field] !== null &&
          record[field] !== undefined &&
          record[field] !== ''
      );
    }

    return Object.values(record).some(
      (value) => value !== null && value !== undefined && value !== ''
    );
  });
}

/**
 * Picks specific keys from an object
 */
export function pick<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[]
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  keys.forEach((key) => {
    if (key in obj) {
      result[key] = obj[key];
    }
  });
  return result;
}

/**
 * Omits specific keys from an object
 */
export function omit<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[]
): Omit<T, K> {
  const result = { ...obj };
  keys.forEach((key) => {
    delete result[key];
  });
  return result as Omit<T, K>;
}

/**
 * Groups array items by a key
 */
export function groupBy<T>(
  items: T[],
  keyGetter: (item: T) => string
): Record<string, T[]> {
  const grouped: Record<string, T[]> = {};

  items.forEach((item) => {
    const key = keyGetter(item);
    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(item);
  });

  return grouped;
}

/**
 * Maps object keys using a transformer function
 */
export function mapKeys<T extends Record<string, unknown>>(
  obj: T,
  transformer: (key: string) => string
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  Object.entries(obj).forEach(([key, value]) => {
    result[transformer(key)] = value;
  });

  return result;
}

/**
 * Flattens nested object to dot-notation keys
 */
export function flattenObject(
  obj: Record<string, unknown>,
  prefix = ''
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  Object.entries(obj).forEach(([key, value]) => {
    const newKey = prefix ? `${prefix}.${key}` : key;

    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value as Record<string, unknown>, newKey));
    } else {
      result[newKey] = value;
    }
  });

  return result;
}

/**
 * Patches the original nested reviewData with updated values from flat formData.
 * Preserves the original inputstring structure — nested sub-objects (which may be
 * JSON strings) are parsed, patched with matching keys from formData, and re-stringified.
 * Top-level keys that exist in both reviewData and formData are updated directly.
 *
 * @param keyMap - Optional mapping of formData keys → reviewData keys for renamed fields.
 *   e.g. { partyid: 'customerid', sanctionedlimit: 'limitamount' }
 *   When provided, formData values are also looked up via their mapped reviewData key names.
 *
 * @param containerMap - Optional mapping of formData keys → reviewData container keys.
 *   Tells the function which flat form fields should be injected into which nested container.
 *   e.g. { branchcode: 'sourcedetails', intermediaryid: 'sourcedetails', bankname: 'bankdetails' }
 *   This is used when a field's name doesn't share a prefix with its container name.
 */
export function patchReviewData(
  reviewData: Record<string, unknown>,
  formData: Record<string, unknown>,
  keyMap?: Record<string, string>,
  containerMap?: Record<string, string>
): Record<string, unknown> {
  const result = structuredClone(reviewData);
  const isJsonObject = (v: unknown): boolean => {
    if (typeof v !== 'string') return false;
    try { const p = JSON.parse(v); return p && typeof p === 'object' && !Array.isArray(p); } catch { return false; }
  };

  // Build a reverse map: reviewDataKey → formDataKey (for renamed fields)
  const reverseKeyMap: Record<string, string> = {};
  if (keyMap) {
    for (const [formKey, reviewKey] of Object.entries(keyMap)) {
      reverseKeyMap[reviewKey] = formKey;
    }
  }

  // Lookup helper: given a reviewData key, find its value from formData
  // (checks reverse key map first, then direct match)
  const getFormValue = (reviewKey: string): { found: boolean; value: unknown } => {
    const mappedFormKey = reverseKeyMap[reviewKey];
    if (mappedFormKey && mappedFormKey in formData) {
      return { found: true, value: formData[mappedFormKey] };
    }
    if (reviewKey in formData) {
      return { found: true, value: formData[reviewKey] };
    }
    return { found: false, value: undefined };
  };

  // Inject formData fields into a patched nested object.
  // Uses two strategies: (1) containerMap for explicit mappings, (2) prefix matching as fallback.
  const injectMissingFields = (patched: Record<string, unknown>, containerKey: string) => {
    // Strategy 1: containerMap — explicit field → container mapping
    if (containerMap) {
      for (const [formKey, target] of Object.entries(containerMap)) {
        if (target === containerKey && !(formKey in patched) && formKey in formData) {
          const v = formData[formKey];
          if (v !== '' && v !== null && v !== undefined) {
            patched[formKey] = v;
          }
        }
      }
    }
    // Strategy 2: prefix matching — e.g. "payerdetails" prefix="payer" → picks up payername
    if (containerKey.endsWith('details')) {
      const prefix = containerKey.replace(/details$/, '');
      for (const fk of Object.keys(formData)) {
        if (fk.startsWith(prefix) && fk !== containerKey && !(fk in patched)) {
          const v = formData[fk];
          if (v !== '' && v !== null && v !== undefined) {
            patched[fk] = v;
          }
        }
      }
    }
  };

  for (const key of Object.keys(result)) {
    const val = result[key];

    // If the value is a JSON string representing an object, parse → patch → re-stringify
    if (typeof val === 'string' && isJsonObject(val)) {
      const parsed = JSON.parse(val);
      const patched = patchNestedObject(parsed, formData, reverseKeyMap);
      injectMissingFields(patched, key);
      result[key] = JSON.stringify(patched);
      continue;
    }

    // If the value is already a parsed object, patch it in place
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const patched = patchNestedObject(val as Record<string, unknown>, formData, reverseKeyMap);
      injectMissingFields(patched, key);
      result[key] = patched;
      continue;
    }

    // If the value is an array and formData has a matching array, patch/replace it
    if (Array.isArray(val)) {
      const lookup = getFormValue(key);
      if (lookup.found && Array.isArray(lookup.value)) {
        result[key] = patchArray(val, lookup.value, reverseKeyMap);
      }
      continue;
    }

    // If the value is null/empty and the key looks like a nested object container,
    // try to build a new object from formData keys that share a prefix with this key.
    // e.g. "intermediarydetails" (null) → prefix "intermediary" → matches intermediaryid, intermediaryname
    if ((val === null || val === undefined || val === '{}') && key.endsWith('details')) {
      const built: Record<string, unknown> = {};
      // Strategy 1: containerMap — explicit field → container mapping
      if (containerMap) {
        for (const [formKey, target] of Object.entries(containerMap)) {
          if (target === key && formKey in formData) {
            const apiKey = keyMap?.[formKey] ?? formKey;
            built[apiKey] = formData[formKey];
          }
        }
      }
      // Strategy 2: prefix matching
      const prefix = key.replace(/details$/, '');
      for (const fk of Object.keys(formData)) {
        if (fk.startsWith(prefix) && fk !== key && !(fk in built)) {
          const apiKey = keyMap?.[fk] ?? fk;
          built[apiKey] = formData[fk];
        }
      }
      // Also check keyMap for fields that map INTO this container
      if (keyMap) {
        for (const [formKey, apiKey] of Object.entries(keyMap)) {
          if (formKey in formData && formKey === key) {
            built[apiKey] = formData[formKey];
          }
        }
      }
      // Only build the object if at least one value is non-empty
      const hasNonEmptyValue = Object.values(built).some(v => v !== '' && v !== null && v !== undefined);
      if (Object.keys(built).length > 0 && hasNonEmptyValue) {
        const siblingIsJsonString = Object.values(reviewData).some(v => v !== null && isJsonObject(v));
        result[key] = siblingIsJsonString ? JSON.stringify(built) : built;
        continue;
      }
    }

    // Top-level primitive/null: update from formData if key exists (with key map support)
    const lookup = getFormValue(key);
    if (lookup.found) {
      // If formData provides an array (e.g. rmdetails was null, now has items), strip form-only fields
      if (Array.isArray(lookup.value)) {
        result[key] = stripFormOnlyFields(lookup.value);
        continue;
      }
      // Preserve original types: keep null if formData is empty string, keep number if formData is numeric string
      result[key] = coerceToOriginalType(val, lookup.value);
    }
  }

  return result;
}

/**
 * Coerces a formData value back to the original type found in reviewData.
 * - If original was null and formData is empty string → keep null
 * - If original was a number and formData is a numeric string → convert to number
 * - Otherwise use the formData value as-is
 */
function coerceToOriginalType(originalValue: unknown, formValue: unknown): unknown {
  // Preserve null when form stores empty string for absence
  if (originalValue === null && formValue === '') {
    return null;
  }
  // Preserve number type when form stores numeric strings
  if (typeof originalValue === 'number' && typeof formValue === 'string' && formValue !== '') {
    const num = Number(formValue);
    if (!isNaN(num)) return num;
  }
  // When original was null but new value is a purely numeric string, store as number
  // (forms store all values as strings, but APIs often expect numbers for amount fields)
  if (originalValue === null && typeof formValue === 'string' && formValue !== '' && formValue.trim() !== '' && !isNaN(Number(formValue))) {
    return Number(formValue);
  }
  return formValue;
}

/**
 * Patches an array: if lengths match, patch each item individually preserving
 * nested structure. If lengths differ (items added/removed), replace with
 * form array (stripping form-only fields).
 */
function patchArray(
  original: unknown[],
  formArr: unknown[],
  reverseKeyMap: Record<string, string>
): unknown[] {
  if (original.length === formArr.length) {
    // Same length — patch each item in place to preserve nested sub-objects
    return original.map((origItem, i) => {
      const formItem = formArr[i];
      if (
        origItem && typeof origItem === 'object' && !Array.isArray(origItem) &&
        formItem && typeof formItem === 'object' && !Array.isArray(formItem)
      ) {
        return patchNestedObject(
          origItem as Record<string, unknown>,
          formItem as Record<string, unknown>,
          reverseKeyMap
        );
      }
      return formItem;
    });
  }
  // Different length — items were added/removed, replace with stripped form array
  return stripFormOnlyFields(formArr);
}

/** Strips form-only fields (id, _*) from array items before patching back */
function stripFormOnlyFields(arr: unknown[]): unknown[] {
  return arr.map(item => {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      const cleaned: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(item as Record<string, unknown>)) {
        // Skip internal form fields (id used for React keys, _ prefixed flags)
        if (k === 'id' || k.startsWith('_')) continue;
        cleaned[k] = v;
      }
      return cleaned;
    }
    return item;
  });
}

/** Recursively patches an object's leaf values from a flat formData map */
function patchNestedObject(
  obj: Record<string, unknown>,
  formData: Record<string, unknown>,
  reverseKeyMap: Record<string, string> = {}
): Record<string, unknown> {
  const patched = { ...obj };
  for (const key of Object.keys(patched)) {
    const val = patched[key];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      patched[key] = patchNestedObject(val as Record<string, unknown>, formData, reverseKeyMap);
    } else if (Array.isArray(val)) {
      // Patch/replace arrays from formData when key matches
      const mappedFormKey = reverseKeyMap[key];
      const formVal = (mappedFormKey && formData[mappedFormKey]) ?? formData[key];
      if (Array.isArray(formVal)) {
        patched[key] = patchArray(val, formVal, reverseKeyMap);
      }
    } else {
      // Leaf/null value: check reverse map first, then direct match
      const mappedFormKey = reverseKeyMap[key];
      const formVal = (mappedFormKey && mappedFormKey in formData) ? formData[mappedFormKey] : (key in formData ? formData[key] : undefined);
      if (formVal !== undefined) {
        // If formData provides an array for a null/primitive original, strip form-only fields
        if (Array.isArray(formVal)) {
          patched[key] = stripFormOnlyFields(formVal);
        } else {
          patched[key] = coerceToOriginalType(val, formVal);
        }
      }
    }
  }
  return patched;
}

/**
 * Converts array to object using a key extractor
 */
export function arrayToObject<T, K extends string | number>(
  items: T[],
  keyGetter: (item: T) => K
): Record<K, T> {
  const result = {} as Record<K, T>;

  items.forEach((item) => {
    result[keyGetter(item)] = item;
  });

  return result;
}
