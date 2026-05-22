/**
 * Formula Keyword Types
 * Categorized keyword types used for formula syntax highlighting and validation
 */

export interface IKeywordItem {
    keyword: string
    keywordtype?: string
    keyworddatatype?: string | null
    formula?: string | null
    description?: string | null
}

export interface ICategorizedKeywords {
    functionkeyword: IKeywordItem[]
    systemkeyword: IKeywordItem[]
    inputkeyword: IKeywordItem[]
    [key: string]: IKeywordItem[]
}
