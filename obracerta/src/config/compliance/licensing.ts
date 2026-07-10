import type { AuState } from "../tradeCategories";

/**
 * Per-state licensing panel content (Section 11). Static, template-driven -
 * never LLM-generated (Non-Negotiable 7). Thresholds and register links are
 * indicative public information and MUST be human-reviewed before launch
 * (tracked in LAUNCH_BLOCKERS.md).
 */
export interface StateLicensingInfo {
  state: AuState;
  registerName: string;
  registerUrl: string;
  thresholdNote: string;
  /** Regex source for licence number format validation (v1 = format only). */
  licencePattern: string;
  patternHint: string;
}

export const STATE_LICENSING: Record<AuState, StateLicensingInfo> = {
  NSW: {
    state: "NSW",
    registerName: "NSW Fair Trading licence register",
    registerUrl: "https://www.onegov.nsw.gov.au/publicregister/#/publicregister/search/Trades",
    thresholdNote:
      "In NSW, residential building work worth more than $5,000 (including GST, labour and materials) generally requires a licensed contractor - verify at the NSW Fair Trading register.",
    licencePattern: "^\\d{4,10}[A-Za-z]?$",
    patternHint: "Numeric licence number, optionally followed by a letter (e.g. 123456C)",
  },
  QLD: {
    state: "QLD",
    registerName: "QBCC licensee search",
    registerUrl: "https://www.onlineservices.qbcc.qld.gov.au/OnlineLicenceSearch/VisualElements/SearchBSALicenseeContent.aspx",
    thresholdNote:
      "In Queensland, building work valued over $3,300 (including labour and materials) generally requires a QBCC licence - verify at the QBCC licensee search.",
    licencePattern: "^\\d{5,10}$",
    patternHint: "Numeric QBCC licence number (e.g. 1234567)",
  },
  VIC: {
    state: "VIC",
    registerName: "Victorian Building Authority practitioner search",
    registerUrl: "https://www.vba.vic.gov.au/tools/find-practitioner",
    thresholdNote:
      "In Victoria, domestic building work over $10,000 generally requires a registered building practitioner - verify at the VBA practitioner search.",
    licencePattern: "^[A-Za-z]{1,4}-?[A-Za-z]{0,2}\\d{4,7}$",
    patternHint: "Class prefix followed by number (e.g. DB-U 12345 or CB-L 54321, entered without spaces)",
  },
  ACT: {
    state: "ACT",
    registerName: "Access Canberra licensed occupations register",
    registerUrl: "https://www.accesscanberra.act.gov.au/s/public-registers",
    thresholdNote:
      "In the ACT, building work generally requires a licensed builder unless exempt - verify at the Access Canberra public registers.",
    licencePattern: "^\\d{6,12}$",
    patternHint: "Numeric licence number (e.g. 20001234)",
  },
  SA: {
    state: "SA",
    registerName: "SA Consumer and Business Services licence register",
    registerUrl: "https://secure.cbs.sa.gov.au/OcbaPublicReg/LicenceRegister/",
    thresholdNote:
      "In South Australia, building work generally requires a licensed building work contractor - verify at the CBS licence register.",
    licencePattern: "^(BLD|GFG)?\\s?\\d{5,8}$",
    patternHint: "Optional BLD prefix and number (e.g. BLD 123456)",
  },
  WA: {
    state: "WA",
    registerName: "WA Building and Energy practitioner search",
    registerUrl: "https://www.commerce.wa.gov.au/building-and-energy/licensed-building-service-providers",
    thresholdNote:
      "In Western Australia, building work over $20,000 generally requires a registered building contractor - verify at the Building and Energy register.",
    licencePattern: "^(BC|BP|BAS)?\\s?\\d{4,8}$",
    patternHint: "Optional BC/BP prefix and number (e.g. BC 12345)",
  },
  TAS: {
    state: "TAS",
    registerName: "CBOS licensed occupations search",
    registerUrl: "https://www.cbos.tas.gov.au/topics/licensing-and-registration/search-licensed-occupations",
    thresholdNote:
      "In Tasmania, building work generally requires a licensed builder depending on category and value - verify at the CBOS licensed occupations search.",
    licencePattern: "^(CC|DL)?\\s?\\d{3,8}$",
    patternHint: "Optional prefix and number (e.g. CC 1234)",
  },
  NT: {
    state: "NT",
    registerName: "NT Building Practitioners Board register",
    registerUrl: "https://bpb.nt.gov.au/registered-practitioners",
    thresholdNote:
      "In the Northern Territory, prescribed residential building work generally requires a registered building practitioner - verify at the Building Practitioners Board register.",
    licencePattern: "^\\d{3,8}$",
    patternHint: "Numeric registration number",
  },
};
