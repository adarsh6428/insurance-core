/**
 * GTL ProductConfig Demo Data
 * Provides a ProductConfig-shaped response for the GTL Quote Wizard in demo mode.
 * Mirrors the structure of GHI's productInitialDataResponse.json.
 */
import type {
    ProductKeyword,
    ProductKeywordValue,
} from '@/services/productConfig/types'

// =============================================================================
// Helpers
// =============================================================================

let _seq = 0
const nextId = () => `gtl-demo-kw-${++_seq}`

function kw(
    keyword: string,
    caption: string,
    section: string,
    type: string = 'Text',
    opts: Partial<ProductKeyword> = {}
): ProductKeyword {
    return {
        keyword,
        keywordcaption: caption,
        keywordtype: type,
        keyworddatatype: type,
        keywordsection: section,
        keysequence: opts.keysequence ?? _seq,
        ismandatory: opts.ismandatory ?? false,
        defaultvalue: opts.defaultvalue ?? '',
        inputoroutput: 'Input',
        defaultuibehavior: opts.defaultuibehavior ?? 'SHOW',
        parentkeyword: opts.parentkeyword,
        coveragecode: opts.coveragecode,
        metadata: opts.metadata,
        keyminvalue: opts.keyminvalue,
        keymaxvalue: opts.keymaxvalue,
        maxlength: opts.maxlength,
    } as ProductKeyword
}

function kwVal(
    keyword: string,
    value: string,
    display: string,
    seq: number,
    defaultSelected = false
): ProductKeywordValue {
    return {
        keyword,
        keywordvalue: value,
        keyworddisplay: display,
        keyvalsequence: seq,
        defaultselected: defaultSelected,
    }
}

// =============================================================================
// Keywords — 5 Proposer sections
// =============================================================================

const RM_KEYWORDS: ProductKeyword[] = [
    kw('RMEMPID', 'RM Employee ID', 'RMDETAIL', 'Text', {
        ismandatory: true,
        maxlength: 20,
    }),
    kw('RMNAME', 'RM Name', 'RMDETAIL', 'Text', {
        ismandatory: true,
        maxlength: 100,
    }),
    kw('RMCONTACTNO', 'RM Contact Number', 'RMDETAIL', 'Number', {
        maxlength: 10,
    }),
    kw('RMEMAILID', 'RM Email', 'RMDETAIL', 'Text', { maxlength: 100 }),
]

const IMD_KEYWORDS: ProductKeyword[] = [
    kw('IMDCODE', 'IMD Code', 'IMDDETAIL', 'Text', {
        ismandatory: true,
        maxlength: 20,
    }),
    kw('IMDNAME', 'IMD Name', 'IMDDETAIL', 'Text', {
        ismandatory: true,
        maxlength: 100,
    }),
    kw('IMDCONTACTPERSONNAME', 'Contact Person Name', 'IMDDETAIL', 'Text', {
        maxlength: 100,
    }),
    kw(
        'IMDCONTACTPERSONNUMBER',
        'Contact Person Number',
        'IMDDETAIL',
        'Number',
        { maxlength: 10 }
    ),
    kw('IMDCONTACTPERSONEMAILID', 'Contact Person Email', 'IMDDETAIL', 'Text', {
        maxlength: 100,
    }),
]

const CLIENT_KEYWORDS: ProductKeyword[] = [
    kw('PROPOSERNAME', 'Proposer / Company Name', 'CLIENTDETAIL', 'Text', {
        ismandatory: true,
        maxlength: 200,
    }),
    kw('PROPOSERPAN', 'PAN Number', 'CLIENTDETAIL', 'Text', {
        ismandatory: true,
        maxlength: 10,
    }),
    kw('TYPEOFBUSINESS', 'Type of Business', 'CLIENTDETAIL', 'Select', {
        ismandatory: true,
    }),
    kw('INDUSTRYTYPE', 'Industry Type', 'CLIENTDETAIL', 'Select'),
    kw('GROUPCATEGORY', 'Group Category', 'CLIENTDETAIL', 'Select'),
    kw('GSTNUMBER', 'GST Number', 'CLIENTDETAIL', 'Text', { maxlength: 15 }),
    kw('CONTACTPERSONNAME', 'Contact Person Name', 'CLIENTDETAIL', 'Text', {
        ismandatory: true,
        maxlength: 100,
    }),
    kw(
        'CONTACTPERSONNUMBER',
        'Contact Person Number',
        'CLIENTDETAIL',
        'Number',
        { ismandatory: true, maxlength: 10 }
    ),
    kw('CONTACTPERSONEMAIL', 'Contact Person Email', 'CLIENTDETAIL', 'Text', {
        maxlength: 100,
    }),
]

const GST_KEYWORDS: ProductKeyword[] = [
    kw('GSTSINGLEORMULTIPLE', 'GST Registration Type', 'GSTDETAIL', 'Select'),
    kw('GSTNO', 'GST Number', 'GSTDETAIL', 'Text', { maxlength: 15 }),
    kw('GSTSTATE', 'GST State', 'GSTDETAIL', 'Select'),
]

const BANKING_KEYWORDS: ProductKeyword[] = [
    kw('BANKNAME', 'Bank Name', 'BANKINGDETAIL', 'Text', { maxlength: 100 }),
    kw('ACCOUNTNUMBER', 'Account Number', 'BANKINGDETAIL', 'Text', {
        maxlength: 20,
    }),
    kw('IFSCCODE', 'IFSC Code', 'BANKINGDETAIL', 'Text', { maxlength: 11 }),
    kw('ACCOUNTTYPE', 'Account Type', 'BANKINGDETAIL', 'Select'),
]

const PREVIOUS_POLICY_KEYWORDS: ProductKeyword[] = [
    kw(
        'PREVIOUSPOLICYNO',
        'Previous Policy Number',
        'PREVIOUSPOLICYSECTION',
        'Text',
        { ismandatory: true, maxlength: 30 }
    ),
    kw(
        'PREVINSURERNAME',
        'Previous Insurer Name',
        'PREVIOUSPOLICYSECTION',
        'Text',
        { ismandatory: true, maxlength: 200 }
    ),
    kw(
        'PREVPOLICYSTARTDATE',
        'Policy Start Date',
        'PREVIOUSPOLICYSECTION',
        'Date'
    ),
    kw('PREVPOLICYENDDATE', 'Policy End Date', 'PREVIOUSPOLICYSECTION', 'Date'),
    kw(
        'PREVPOLICYPREMIUM',
        'Annual Premium',
        'PREVIOUSPOLICYSECTION',
        'Number'
    ),
    kw(
        'PREVPOLICYLIVES',
        'Total Lives Covered',
        'PREVIOUSPOLICYSECTION',
        'Number'
    ),
    kw(
        'PREVPOLICYTOTALSA',
        'Total Sum Assured',
        'PREVIOUSPOLICYSECTION',
        'Number'
    ),
    kw(
        'PREVPOLICYBASERATE',
        'Base Rate per Mille',
        'PREVIOUSPOLICYSECTION',
        'Number'
    ),
    kw(
        'PREVCLAIMRATIO',
        'Incurred Claim Ratio (%)',
        'PREVIOUSPOLICYSECTION',
        'Number'
    ),
    kw('PREVCLAIMCOUNT', 'Total Claims', 'PREVIOUSPOLICYSECTION', 'Number'),
    kw('PREVRENEWALCOUNT', 'Renewal Count', 'PREVIOUSPOLICYSECTION', 'Number'),
    kw('PREVEXPIRYACTION', 'Expiry Action', 'PREVIOUSPOLICYSECTION', 'Select'),
]

// =============================================================================
// Keyword Values (dropdowns)
// =============================================================================

const KEYWORD_VALUES: ProductKeywordValue[] = [
    // TYPEOFBUSINESS
    kwVal('TYPEOFBUSINESS', 'NEWBUSINESS', 'New Business', 1, true),
    kwVal('TYPEOFBUSINESS', 'ROLLOVER', 'Rollover', 2),
    kwVal('TYPEOFBUSINESS', 'RENEWAL', 'Renewal', 3),

    // INDUSTRYTYPE
    kwVal('INDUSTRYTYPE', 'IT', 'Information Technology', 1),
    kwVal('INDUSTRYTYPE', 'MANUFACTURING', 'Manufacturing', 2),
    kwVal('INDUSTRYTYPE', 'BFSI', 'Banking, Financial Services & Insurance', 3),
    kwVal('INDUSTRYTYPE', 'INFRASTRUCTURE', 'Infrastructure & Construction', 4),
    kwVal('INDUSTRYTYPE', 'HEALTHCARE', 'Healthcare & Pharmaceuticals', 5),
    kwVal('INDUSTRYTYPE', 'RETAIL', 'Retail & FMCG', 6),
    kwVal('INDUSTRYTYPE', 'EDUCATION', 'Education', 7),
    kwVal('INDUSTRYTYPE', 'OTHERS', 'Others', 8),

    // GROUPCATEGORY
    kwVal('GROUPCATEGORY', 'EMPLOYEREMPLOYEE', 'Employer-Employee', 1, true),
    kwVal('GROUPCATEGORY', 'NONEMPLOYEREMPLOYEE', 'Non-Employer-Employee', 2),
    kwVal('GROUPCATEGORY', 'CREDITLIFE', 'Credit Life', 3),

    // GST
    kwVal('GSTSINGLEORMULTIPLE', 'SINGLE', 'Single Registration', 1, true),
    kwVal('GSTSINGLEORMULTIPLE', 'MULTIPLE', 'Multiple Registration', 2),

    // GSTSTATE
    kwVal('GSTSTATE', 'MH', 'Maharashtra', 1),
    kwVal('GSTSTATE', 'KA', 'Karnataka', 2),
    kwVal('GSTSTATE', 'DL', 'Delhi', 3),
    kwVal('GSTSTATE', 'TN', 'Tamil Nadu', 4),
    kwVal('GSTSTATE', 'UP', 'Uttar Pradesh', 5),
    kwVal('GSTSTATE', 'GJ', 'Gujarat', 6),
    kwVal('GSTSTATE', 'WB', 'West Bengal', 7),
    kwVal('GSTSTATE', 'RJ', 'Rajasthan', 8),
    kwVal('GSTSTATE', 'AP', 'Andhra Pradesh', 9),
    kwVal('GSTSTATE', 'TS', 'Telangana', 10),

    // ACCOUNTTYPE
    kwVal('ACCOUNTTYPE', 'SAVINGS', 'Savings Account', 1, true),
    kwVal('ACCOUNTTYPE', 'CURRENT', 'Current Account', 2),

    // PREVEXPIRYACTION
    kwVal('PREVEXPIRYACTION', 'RENEWED', 'Renewed', 1),
    kwVal('PREVEXPIRYACTION', 'LAPSED', 'Lapsed', 2),
    kwVal('PREVEXPIRYACTION', 'ROLLEDOVER', 'Rolled Over', 3),
]

// =============================================================================
// Coverage map (for plan config step)
// =============================================================================

const COVERAGE_MAP = [
    {
        coveragecode: 'BASEGTL',
        coveragename: 'Base GTL',
        coveragegroup: 'BASE',
        isbase: true,
        displaysequence: 1,
    },
    {
        coveragecode: 'ADB',
        coveragename: 'Accidental Death Benefit',
        coveragegroup: 'ADDON',
        isbase: false,
        displaysequence: 2,
    },
    {
        coveragecode: 'ATPD',
        coveragename: 'Accidental Total & Permanent Disability',
        coveragegroup: 'ADDON',
        isbase: false,
        displaysequence: 3,
    },
    {
        coveragecode: 'CI',
        coveragename: 'Critical Illness',
        coveragegroup: 'ADDON',
        isbase: false,
        displaysequence: 4,
    },
    {
        coveragecode: 'TI',
        coveragename: 'Terminal Illness',
        coveragegroup: 'ADDON',
        isbase: false,
        displaysequence: 5,
    },
    {
        coveragecode: 'WOP',
        coveragename: 'Waiver of Premium',
        coveragegroup: 'ADDON',
        isbase: false,
        displaysequence: 6,
    },
    {
        coveragecode: 'SPOUSECOVER',
        coveragename: 'Spouse Cover',
        coveragegroup: 'ADDON',
        isbase: false,
        displaysequence: 7,
    },
    {
        coveragecode: 'CHILDEDU',
        coveragename: 'Children Education Benefit',
        coveragegroup: 'ADDON',
        isbase: false,
        displaysequence: 8,
    },
]

// =============================================================================
// Public Getter
// =============================================================================

/**
 * Returns a full ProductConfig-shaped API response for GTL demo mode.
 * Structure mirrors the GHI `productInitialDataResponse.json`.
 */
export function getGTLDemoProductConfig() {
    // Reset sequence for stable IDs
    _seq = 0

    const allKeywords = [
        ...RM_KEYWORDS,
        ...IMD_KEYWORDS,
        ...CLIENT_KEYWORDS,
        ...GST_KEYWORDS,
        ...BANKING_KEYWORDS,
        ...PREVIOUS_POLICY_KEYWORDS,
    ]

    return {
        statusCode: 200,
        statusMsg: 'Success',
        response: {
            productid: 27019,
            productname: 'GTL',
            productmaster: {
                productid: 27019,
                productname: 'GTL',
                lob: 'LIFE',
                sublob: 'GTL',
                status: 'ACTV',
                companycode: 'NVEST',
            },
            riders: [],
            productversion: [
                {
                    versionid: 1,
                    versionchangetype: 'Major',
                    fromeffectivedate: '2026-01-01',
                    toeffectivedate: null,
                    versionstatus: 'Active',
                },
            ],
            productkeyword: allKeywords.map((k, i) => ({
                fieldvaluedata: [],
                keywordid: nextId(),
                lob: 'LIFE',
                sublob: 'GTL',
                productid: 27019,
                riderid: null,
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                keyword: k.keyword,
                keywordcaption: k.keywordcaption,
                keywordtype: k.keywordtype,
                keyworddatatype: k.keyworddatatype || k.keywordtype,
                parentkeyword: k.parentkeyword || null,
                keysequence: i + 1,
                defaultvalue: k.defaultvalue || '',
                ismandatory: k.ismandatory,
                inputoroutput: 'Input',
                defaultuibehavior: k.defaultuibehavior || 'SHOW',
                maxrepeatercount: null,
                keyminvalue: k.keyminvalue ?? null,
                keymaxvalue: k.keymaxvalue ?? null,
                minlength: null,
                maxlength: k.maxlength ?? null,
                regex: null,
                metadata: k.metadata ?? null,
                isdeleted: false,
                regcode: 'NVEST',
                companycode: 'NVEST',
                prodtype: 'PRODUCT',
                fromversionid: 1,
                toversionid: null,
                keywordsection: k.keywordsection,
                coveragecode: k.coveragecode ?? null,
                editable: 'Enabled',
                propertycontext: 'TRANSACTION',
            })),
            productkeywordvalue: KEYWORD_VALUES.map((v) => ({
                ...v,
                productid: 27019,
                lob: 'LIFE',
                sublob: 'GTL',
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
            })),
            productkeyworddependency: [],
            productkeyworddependencyvalue: [],
            productcoveragemap: COVERAGE_MAP,
            productcoverageriskmap: [],
            productriskitemmap: [],
            productkeyworddatasource: {},
        },
    }
}
