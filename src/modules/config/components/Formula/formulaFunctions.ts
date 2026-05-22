/**
 * Built-in C# and JavaScript function lists for the formula autocomplete.
 * Used by FormulaTextarea when user types # trigger.
 */
import type { IKeywordItem } from '@/modules/config/types'

// ============================================================================
// C# Functions
// ============================================================================

export const CSHARP_FUNCTIONS: IKeywordItem[] = [
    // ── Math ──
    {
        keyword: 'Math.Abs',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Returns absolute value',
    },
    {
        keyword: 'Math.Round',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description:
            'Rounds to nearest integer or decimals. Usage: Math.Round(value, decimals)',
    },
    {
        keyword: 'Math.Floor',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Rounds down to nearest integer',
    },
    {
        keyword: 'Math.Ceiling',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Rounds up to nearest integer',
    },
    {
        keyword: 'Math.Max',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Returns larger of two values. Usage: Math.Max(a, b)',
    },
    {
        keyword: 'Math.Min',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Returns smaller of two values. Usage: Math.Min(a, b)',
    },
    {
        keyword: 'Math.Pow',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description:
            'Returns base raised to power. Usage: Math.Pow(base, exponent)',
    },
    {
        keyword: 'Math.Sqrt',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Returns square root',
    },
    {
        keyword: 'Math.Log',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Returns natural logarithm (base e)',
    },
    {
        keyword: 'Math.Log10',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Returns base-10 logarithm',
    },
    {
        keyword: 'Math.Exp',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Returns e raised to power',
    },
    {
        keyword: 'Math.Sign',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Returns -1, 0, or 1 based on sign',
    },
    {
        keyword: 'Math.Truncate',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Removes fractional part',
    },
    {
        keyword: 'Math.Clamp',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description:
            'Clamps value between min and max. Usage: Math.Clamp(val, min, max)',
    },
    {
        keyword: 'Math.PI',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Pi constant (3.14159...)',
    },

    // ── Convert ──
    {
        keyword: 'Convert.ToInt32',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Converts to 32-bit integer',
    },
    {
        keyword: 'Convert.ToInt64',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Converts to 64-bit integer',
    },
    {
        keyword: 'Convert.ToDouble',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Converts to double',
    },
    {
        keyword: 'Convert.ToDecimal',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Converts to decimal',
    },
    {
        keyword: 'Convert.ToString',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Converts to string',
    },
    {
        keyword: 'Convert.ToBoolean',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Converts to boolean',
    },
    {
        keyword: 'Convert.ToDateTime',
        keywordtype: 'C#',
        keyworddatatype: 'DateTime',
        description: 'Converts to DateTime',
    },

    // ── Decimal ──
    {
        keyword: 'Decimal.Parse',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Parses string to decimal',
    },
    {
        keyword: 'Decimal.TryParse',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Tries parsing string to decimal, returns success',
    },
    {
        keyword: 'Decimal.Round',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Rounds decimal. Usage: Decimal.Round(value, decimals)',
    },
    {
        keyword: 'Decimal.Floor',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Rounds decimal down',
    },
    {
        keyword: 'Decimal.Ceiling',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Rounds decimal up',
    },
    {
        keyword: 'Decimal.Truncate',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Removes decimal fractional part',
    },

    // ── Int32 ──
    {
        keyword: 'Int32.Parse',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Parses string to int',
    },
    {
        keyword: 'Int32.TryParse',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Tries parsing string to int',
    },
    {
        keyword: 'Int32.MaxValue',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Maximum int32 value (2,147,483,647)',
    },
    {
        keyword: 'Int32.MinValue',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Minimum int32 value (-2,147,483,648)',
    },

    // ── Double ──
    {
        keyword: 'Double.Parse',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Parses string to double',
    },
    {
        keyword: 'Double.TryParse',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Tries parsing string to double',
    },
    {
        keyword: 'Double.IsNaN',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if value is NaN',
    },
    {
        keyword: 'Double.IsInfinity',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if value is infinity',
    },

    // ── String ──
    {
        keyword: 'String.IsNullOrEmpty',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if string is null or empty',
    },
    {
        keyword: 'String.IsNullOrWhiteSpace',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if string is null, empty, or whitespace',
    },
    {
        keyword: 'String.Format',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description:
            'Formats string with placeholders. Usage: String.Format("{0}", val)',
    },
    {
        keyword: 'String.Concat',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Concatenates strings',
    },
    {
        keyword: 'String.Join',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Joins array elements. Usage: String.Join(",", array)',
    },
    {
        keyword: 'string.Contains',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if string contains substring',
    },
    {
        keyword: 'string.StartsWith',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if string starts with value',
    },
    {
        keyword: 'string.EndsWith',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if string ends with value',
    },
    {
        keyword: 'string.ToUpper',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Converts string to uppercase',
    },
    {
        keyword: 'string.ToLower',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Converts string to lowercase',
    },
    {
        keyword: 'string.Trim',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Removes leading/trailing whitespace',
    },
    {
        keyword: 'string.Replace',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Replaces occurrences. Usage: str.Replace("old", "new")',
    },
    {
        keyword: 'string.Substring',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Extracts substring. Usage: str.Substring(start, length)',
    },
    {
        keyword: 'string.Split',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Splits string. Usage: str.Split(",")',
    },
    {
        keyword: 'string.PadLeft',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Pads left. Usage: str.PadLeft(10, "0")',
    },
    {
        keyword: 'string.PadRight',
        keywordtype: 'C#',
        keyworddatatype: 'String',
        description: 'Pads right. Usage: str.PadRight(10, " ")',
    },
    {
        keyword: 'string.Length',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Gets string length',
    },
    {
        keyword: 'string.IndexOf',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Finds index of substring (-1 if not found)',
    },

    // ── DateTime ──
    {
        keyword: 'DateTime.Now',
        keywordtype: 'C#',
        keyworddatatype: 'DateTime',
        description: 'Current date and time',
    },
    {
        keyword: 'DateTime.Today',
        keywordtype: 'C#',
        keyworddatatype: 'DateTime',
        description: 'Current date (midnight)',
    },
    {
        keyword: 'DateTime.UtcNow',
        keywordtype: 'C#',
        keyworddatatype: 'DateTime',
        description: 'Current UTC date and time',
    },
    {
        keyword: 'DateTime.Parse',
        keywordtype: 'C#',
        keyworddatatype: 'DateTime',
        description: 'Parses string to DateTime',
    },
    {
        keyword: 'DateTime.TryParse',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Tries parsing string to DateTime',
    },
    {
        keyword: 'DateTime.DaysInMonth',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description:
            'Days in a month. Usage: DateTime.DaysInMonth(year, month)',
    },
    {
        keyword: 'DateTime.IsLeapYear',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if year is leap year',
    },
    {
        keyword: 'datetime.AddDays',
        keywordtype: 'C#',
        keyworddatatype: 'DateTime',
        description: 'Adds days to date',
    },
    {
        keyword: 'datetime.AddMonths',
        keywordtype: 'C#',
        keyworddatatype: 'DateTime',
        description: 'Adds months to date',
    },
    {
        keyword: 'datetime.AddYears',
        keywordtype: 'C#',
        keyworddatatype: 'DateTime',
        description: 'Adds years to date',
    },
    {
        keyword: 'datetime.Year',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Gets year component',
    },
    {
        keyword: 'datetime.Month',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Gets month component',
    },
    {
        keyword: 'datetime.Day',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Gets day component',
    },
    {
        keyword: 'datetime.DayOfWeek',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Gets day of week (0=Sunday)',
    },
    {
        keyword: 'datetime.Subtract',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Difference between dates (TimeSpan)',
    },

    // ── TimeSpan ──
    {
        keyword: 'TimeSpan.FromDays',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Creates TimeSpan from days',
    },
    {
        keyword: 'timespan.TotalDays',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Gets total days in TimeSpan',
    },
    {
        keyword: 'timespan.TotalHours',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Gets total hours in TimeSpan',
    },

    // ── LINQ / Collections ──
    {
        keyword: 'Enumerable.Range',
        keywordtype: 'C#',
        keyworddatatype: 'Array',
        description:
            'Generates sequence. Usage: Enumerable.Range(start, count)',
    },
    {
        keyword: 'list.Count',
        keywordtype: 'C#',
        keyworddatatype: 'Integer',
        description: 'Gets number of elements',
    },
    {
        keyword: 'list.Sum',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Sums all elements',
    },
    {
        keyword: 'list.Average',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Average of all elements',
    },
    {
        keyword: 'list.Min',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Minimum element',
    },
    {
        keyword: 'list.Max',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Maximum element',
    },
    {
        keyword: 'list.Where',
        keywordtype: 'C#',
        keyworddatatype: 'Array',
        description: 'Filters elements. Usage: list.Where(x => x > 0)',
    },
    {
        keyword: 'list.Select',
        keywordtype: 'C#',
        keyworddatatype: 'Array',
        description: 'Projects elements. Usage: list.Select(x => x * 2)',
    },
    {
        keyword: 'list.FirstOrDefault',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'First element or default',
    },
    {
        keyword: 'list.Any',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if any element matches',
    },
    {
        keyword: 'list.All',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if all elements match',
    },
    {
        keyword: 'list.OrderBy',
        keywordtype: 'C#',
        keyworddatatype: 'Array',
        description: 'Sorts ascending',
    },
    {
        keyword: 'list.OrderByDescending',
        keywordtype: 'C#',
        keyworddatatype: 'Array',
        description: 'Sorts descending',
    },
    {
        keyword: 'list.Distinct',
        keywordtype: 'C#',
        keyworddatatype: 'Array',
        description: 'Removes duplicates',
    },
    {
        keyword: 'list.Take',
        keywordtype: 'C#',
        keyworddatatype: 'Array',
        description: 'Takes first N elements',
    },
    {
        keyword: 'list.Skip',
        keywordtype: 'C#',
        keyworddatatype: 'Array',
        description: 'Skips first N elements',
    },
    {
        keyword: 'list.Contains',
        keywordtype: 'C#',
        keyworddatatype: 'Boolean',
        description: 'Checks if list contains value',
    },

    // ── Conditional ──
    {
        keyword: 'condition ? trueVal : falseVal',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Ternary operator (if/else inline)',
    },
    {
        keyword: 'value ?? defaultValue',
        keywordtype: 'C#',
        keyworddatatype: 'Decimal',
        description: 'Null-coalescing: returns left if not null, else right',
    },
]

// ============================================================================
// JavaScript Functions
// ============================================================================

export const JAVASCRIPT_FUNCTIONS: IKeywordItem[] = [
    // ── Math ──
    {
        keyword: 'Math.abs',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Absolute value',
    },
    {
        keyword: 'Math.round',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Rounds to nearest integer',
    },
    {
        keyword: 'Math.floor',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Rounds down',
    },
    {
        keyword: 'Math.ceil',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Rounds up',
    },
    {
        keyword: 'Math.max',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Returns largest value. Usage: Math.max(a, b, c)',
    },
    {
        keyword: 'Math.min',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Returns smallest value. Usage: Math.min(a, b, c)',
    },
    {
        keyword: 'Math.pow',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Power. Usage: Math.pow(base, exp)',
    },
    {
        keyword: 'Math.sqrt',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Square root',
    },
    {
        keyword: 'Math.log',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Natural logarithm',
    },
    {
        keyword: 'Math.log10',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Base-10 logarithm',
    },
    {
        keyword: 'Math.exp',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'e raised to power',
    },
    {
        keyword: 'Math.sign',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Returns -1, 0, or 1',
    },
    {
        keyword: 'Math.trunc',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Removes fractional part',
    },
    {
        keyword: 'Math.random',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Random number 0 to 1',
    },
    {
        keyword: 'Math.PI',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Pi constant (3.14159...)',
    },

    // ── Number ──
    {
        keyword: 'Number',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Converts to number. Usage: Number("123")',
    },
    {
        keyword: 'parseInt',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Parses string to integer. Usage: parseInt("123", 10)',
    },
    {
        keyword: 'parseFloat',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Parses string to float. Usage: parseFloat("12.5")',
    },
    {
        keyword: 'isNaN',
        keywordtype: 'JS',
        keyworddatatype: 'Boolean',
        description: 'Checks if value is NaN',
    },
    {
        keyword: 'isFinite',
        keywordtype: 'JS',
        keyworddatatype: 'Boolean',
        description: 'Checks if value is finite',
    },
    {
        keyword: 'number.toFixed',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Formats to fixed decimals. Usage: num.toFixed(2)',
    },
    {
        keyword: 'number.toPrecision',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Formats to N significant digits',
    },
    {
        keyword: 'Number.MAX_SAFE_INTEGER',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Max safe integer (9007199254740991)',
    },

    // ── String ──
    {
        keyword: 'String',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Converts to string. Usage: String(123)',
    },
    {
        keyword: 'string.length',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'String length',
    },
    {
        keyword: 'string.toUpperCase',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Converts to uppercase',
    },
    {
        keyword: 'string.toLowerCase',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Converts to lowercase',
    },
    {
        keyword: 'string.trim',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Removes whitespace from both ends',
    },
    {
        keyword: 'string.includes',
        keywordtype: 'JS',
        keyworddatatype: 'Boolean',
        description: 'Checks if contains substring',
    },
    {
        keyword: 'string.startsWith',
        keywordtype: 'JS',
        keyworddatatype: 'Boolean',
        description: 'Checks if starts with value',
    },
    {
        keyword: 'string.endsWith',
        keywordtype: 'JS',
        keyworddatatype: 'Boolean',
        description: 'Checks if ends with value',
    },
    {
        keyword: 'string.indexOf',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Index of substring (-1 if not found)',
    },
    {
        keyword: 'string.replace',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Replaces first occurrence',
    },
    {
        keyword: 'string.replaceAll',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Replaces all occurrences',
    },
    {
        keyword: 'string.substring',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Extracts substring. Usage: str.substring(start, end)',
    },
    {
        keyword: 'string.split',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Splits into array. Usage: str.split(",")',
    },
    {
        keyword: 'string.padStart',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Pads start. Usage: str.padStart(5, "0")',
    },
    {
        keyword: 'string.padEnd',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Pads end. Usage: str.padEnd(5, " ")',
    },
    {
        keyword: 'string.charAt',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Character at index',
    },
    {
        keyword: 'string.repeat',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Repeats string N times',
    },
    {
        keyword: 'string.match',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Matches regex pattern',
    },

    // ── Date ──
    {
        keyword: 'new Date',
        keywordtype: 'JS',
        keyworddatatype: 'DateTime',
        description:
            'Current date/time or parse. Usage: new Date() or new Date("2024-01-01")',
    },
    {
        keyword: 'Date.now',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Milliseconds since epoch',
    },
    {
        keyword: 'date.getFullYear',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Gets year',
    },
    {
        keyword: 'date.getMonth',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Gets month (0-11)',
    },
    {
        keyword: 'date.getDate',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Gets day of month (1-31)',
    },
    {
        keyword: 'date.getDay',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Gets day of week (0=Sunday)',
    },
    {
        keyword: 'date.getTime',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Gets milliseconds since epoch',
    },
    {
        keyword: 'date.setFullYear',
        keywordtype: 'JS',
        keyworddatatype: 'DateTime',
        description: 'Sets year',
    },
    {
        keyword: 'date.setMonth',
        keywordtype: 'JS',
        keyworddatatype: 'DateTime',
        description: 'Sets month (0-11)',
    },
    {
        keyword: 'date.setDate',
        keywordtype: 'JS',
        keyworddatatype: 'DateTime',
        description: 'Sets day of month',
    },
    {
        keyword: 'date.toISOString',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'To ISO 8601 string',
    },
    {
        keyword: 'date.toLocaleDateString',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'To locale date string',
    },

    // ── Array ──
    {
        keyword: 'Array.isArray',
        keywordtype: 'JS',
        keyworddatatype: 'Boolean',
        description: 'Checks if value is array',
    },
    {
        keyword: 'array.length',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Array length',
    },
    {
        keyword: 'array.push',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Adds to end, returns new length',
    },
    {
        keyword: 'array.pop',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Removes and returns last element',
    },
    {
        keyword: 'array.map',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Transforms each element. Usage: arr.map(x => x * 2)',
    },
    {
        keyword: 'array.filter',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Filters elements. Usage: arr.filter(x => x > 0)',
    },
    {
        keyword: 'array.reduce',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description:
            'Reduces to single value. Usage: arr.reduce((sum, x) => sum + x, 0)',
    },
    {
        keyword: 'array.find',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Finds first matching element',
    },
    {
        keyword: 'array.findIndex',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Finds index of first match',
    },
    {
        keyword: 'array.includes',
        keywordtype: 'JS',
        keyworddatatype: 'Boolean',
        description: 'Checks if array contains value',
    },
    {
        keyword: 'array.indexOf',
        keywordtype: 'JS',
        keyworddatatype: 'Integer',
        description: 'Index of value (-1 if not found)',
    },
    {
        keyword: 'array.some',
        keywordtype: 'JS',
        keyworddatatype: 'Boolean',
        description: 'Checks if any element matches',
    },
    {
        keyword: 'array.every',
        keywordtype: 'JS',
        keyworddatatype: 'Boolean',
        description: 'Checks if all elements match',
    },
    {
        keyword: 'array.sort',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Sorts array. Usage: arr.sort((a, b) => a - b)',
    },
    {
        keyword: 'array.reverse',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Reverses array order',
    },
    {
        keyword: 'array.slice',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Returns portion. Usage: arr.slice(start, end)',
    },
    {
        keyword: 'array.join',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Joins to string. Usage: arr.join(",")',
    },
    {
        keyword: 'array.flat',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Flattens nested arrays',
    },
    {
        keyword: 'array.concat',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Merges arrays. Usage: arr1.concat(arr2)',
    },

    // ── JSON ──
    {
        keyword: 'JSON.stringify',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Converts object to JSON string',
    },
    {
        keyword: 'JSON.parse',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Parses JSON string to object',
    },

    // ── Object ──
    {
        keyword: 'Object.keys',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Returns array of object keys',
    },
    {
        keyword: 'Object.values',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Returns array of object values',
    },
    {
        keyword: 'Object.entries',
        keywordtype: 'JS',
        keyworddatatype: 'Array',
        description: 'Returns array of [key, value] pairs',
    },
    {
        keyword: 'Object.assign',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Copies properties. Usage: Object.assign(target, source)',
    },

    // ── Conditional / Logical ──
    {
        keyword: 'condition ? trueVal : falseVal',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Ternary operator (if/else inline)',
    },
    {
        keyword: 'value ?? defaultValue',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Nullish coalescing: returns left if not null/undefined',
    },
    {
        keyword: 'value?.property',
        keywordtype: 'JS',
        keyworddatatype: 'Decimal',
        description: 'Optional chaining: safe property access',
    },
    {
        keyword: 'typeof value',
        keywordtype: 'JS',
        keyworddatatype: 'String',
        description: 'Returns type as string ("number", "string", etc.)',
    },
]

/** Combined helper functions for use in autocomplete */
export const ALL_HELPER_FUNCTIONS: IKeywordItem[] = [
    ...CSHARP_FUNCTIONS,
    ...JAVASCRIPT_FUNCTIONS,
]
