/**
 * Customer Types
 * Shared DTO types for customer details returned by GetAllPolicyInfo / GetAllCustomerInfo.
 * Matches backend CustomerService response when passing CUSTOMERDETAILS in inforequired.
 */

// ===== Basic Details =====
export interface CustomerBasicDetails {
    title?: string | null
    firstname?: string | null
    middlename?: string | null
    lastname?: string | null
    fullname?: string | null
    customertype?: string | null
    holdingtype?: string | null
}

// ===== Communication Details =====
export interface CustomerCommunicationDetails {
    countrycode?: string | null
    mobileno?: string | null
    emailid?: string | null
    altmobile?: string | null
    altemail?: string | null
}

// ===== Address =====
export interface CustomerAddress {
    customeraddressid: number
    addresstype: string
    addressline1?: string | null
    addressline2?: string | null
    addressline3?: string | null
    addressline4?: string | null
    addressline5?: string | null
    cityname?: string | null
    statename?: string | null
    countryname?: string | null
    pincode?: string | null
    status?: boolean
    effectivefrom?: string | null
}

export interface CustomerAddressDetails {
    iscommunicationaddsame?: boolean
    addresses?: CustomerAddress[]
}

// ===== Bank Details =====
export interface CustomerBankBranchDetails {
    branchcode?: string | null
    branchaddress?: string | null
    branchpin?: string | null
    branchcountry?: string | null
    branchstate?: string | null
    branchcity?: string | null
    branchemail?: string | null
}

export interface CustomerBankDetail {
    customerbankdetailsid: number
    bankname?: string | null
    bankaccountno?: string | null
    accountholdername?: string | null
    ifsccode?: string | null
    acctype?: string | null
    micrcode?: string | null
    status?: string | null
    isprimary?: boolean
    preferredcommunicationmode?: string | null
    swiftcode?: string | null
    countrycode?: string | null
    branchdetails?: CustomerBankBranchDetails
}

// ===== Full Customer Details =====
export interface CustomerDetails {
    customerid: string
    basicdetails?: CustomerBasicDetails
    communicationdetails?: CustomerCommunicationDetails
    addressdetails?: CustomerAddressDetails
    bankdetails?: CustomerBankDetail[]
}
