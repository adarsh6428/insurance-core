export interface StpRulesRequest {
    quotationid: string;
}

export interface StpRulesResponse {
    lob: string;
    sublob: string;
    productid: number;
    premium: number | null;
    stpdetail: string;
    proposername: string;
    propsertitle: string;
    mobileno: string;
    paymentstatus: string;
    pivcstatus: string;
    pfsubmittedstatus: string;
    documentuploadedstatus: string;
    spstatus: string;
    proposalid: string;
    medicalstatus: string;
    journeystatus: string;
    statuscode: string | null;
    stagecode: string;
    mandatestatus: string;
    proposergender: string | null;
    policyid: string | null;
    quotationid: string;
    otpstatus: string;
    customerid: string;
    suminsured: number | null;
    policyterm: string;
    proposerdob: string;
}

export interface ValidationRule {
    errormessage: string | null;
    wfactioncode: string | null;
    validationcode: string;
    addlresponsetags: string | null;
    validationresult: boolean;
}

export interface RuleGroup {
    result: boolean;
    metadata: string | null;
    rulegroup: string;
    activestatus: boolean;
    executiondate: string;
    validationrules: ValidationRule[];
    wfrequestid?: number;
}

export interface RuleResult {
    result: boolean;
    rulegroup: RuleGroup[];
}

export interface StpDetailItem {
    ruleset: string;
    ruleresult: RuleResult;
}

export interface StpRule {
  id?: string | number;
  code: string;
  name: string;
  description: string;
  severity: "error" | "warning" | "info";
  triggered: boolean;
  ruleset: string;
}

export interface StpRulesProps {
  stpRulesList: StpRule[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
}