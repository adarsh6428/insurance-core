import type { TermType } from '../../types/termsAndConditions.types'
import type { TermsAndConditionsFormData } from '../../schemas/termsAndConditions.schema'

export const DEFAULT_VALUES: TermsAndConditionsFormData = {
    termcode: '',
    termtype: 'CLAUSE',
    lob: '',
    sublob: '',
    productid: '',
    riderid: '',
    coveragecode: '',
    category1: '',
    category2: '',
    category3: '',
    category4: '',
    category5: '',
    description1: '',
    description2: '',
    description3: '',
    description4: '',
    description5: '',
    mandatoryflag: '',
    dependenttermcode: '',
    dependenttype: '',
    rulecondition: '',
    displayorder: '0',
    isvisible: true,
    iseditable: true,
    isdefaultselected: false,
    visibletoroles: '',
    editablebyroles: '',
    defaultselectedbyroles: '',
    fromeffectivedate: '',
    toeffectivedate: '',
}

export const TERM_TYPES: {
    value: TermType
    labelKey: string
    fallback: string
}[] = [
    {
        value: 'CLAUSE',
        labelKey: 'config.termsConditions.clause',
        fallback: 'Clause',
    },
    {
        value: 'WARRANTY',
        labelKey: 'config.termsConditions.warranty',
        fallback: 'Warranty',
    },
    {
        value: 'EXCLUSION',
        labelKey: 'config.termsConditions.exclusion',
        fallback: 'Exclusion',
    },
]
