/** Exact column headers present in public/data/companies.csv */
export const REQUIRED_CSV_HEADERS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

/** Verbatim shape parsed from public/data/companies.csv */
export interface RawCompanyRow {
  company_number?: string;
  name?: string;
  old_name?: string;
  state?: string;
  incorporated?: string;
  status?: string;
  paid_up_capital_inr?: string;
}

export type CompanyStatus =
  | 'Active'
  | 'Amalgamated'
  | 'Strike Off'
  | 'Under Liquidation';

export type EntityTypeCode = 'PTC' | 'PLC';

/** Precomputed search-only fields kept strictly separate from display values */
export interface CompanySearchIndex {
  readonly normalizedCin: string;
  readonly normalizedRegNumber: string;
  readonly normalizedName: string;
  readonly normalizedCoreName: string;
  readonly normalizedOldName: string | null;
  readonly normalizedCoreOldName: string | null;
  readonly nameTokens: readonly string[];
  readonly oldNameTokens: readonly string[];
}

/** Immutable company record preserving original CSV values + CIN-parsed fields */
export interface Company {
  readonly recordKey: string; // Guaranteed unique key even if a future CSV has duplicate CINs
  readonly rowIndex: number; // 1-based data row position in CSV
  readonly companyNumber: string;
  readonly name: string;
  readonly oldName: string | null;
  readonly state: string;
  readonly incorporated: string;
  readonly incorporationYear: number | null;
  readonly status: CompanyStatus | string;
  readonly paidUpCapitalInr: number | null;

  // Deterministically parsed from companyNumber (never invented)
  readonly listingStatus: 'Listed' | 'Unlisted' | null;
  readonly cinStateCode: string | null;
  readonly cinNicCode: string | null;
  readonly entityTypeCode: EntityTypeCode | string | null;
  readonly entityTypeLabel: string | null;
  readonly registrationNumber: string | null;

  readonly isDuplicateCin: boolean;
  readonly hasMissingMetadata: boolean;
  readonly search: CompanySearchIndex;
}

export interface DataQualityReport {
  readonly totalRows: number;
  readonly loadedRows: number;
  readonly duplicateCompanyNumbers: readonly string[];
  readonly missingOldNameCount: number;
  readonly invalidRowCount: number;
  readonly warnings: readonly string[];
}

export interface LoadedDataset {
  readonly companies: readonly Company[];
  readonly quality: DataQualityReport;
}

export type MatchType =
  | 'exact_cin'
  | 'exact_reg_number'
  | 'exact_name'
  | 'exact_old_name'
  | 'prefix_name'
  | 'prefix_old_name'
  | 'partial_identifier'
  | 'fuzzy_name'
  | 'fuzzy_old_name'
  | 'token_name'
  | 'token_old_name';

export type MatchedField =
  | 'company_number'
  | 'registration_number'
  | 'name'
  | 'old_name';

export interface ScoreBreakdown {
  readonly rule: MatchType;
  /** Lower values are better in Fuse.js (undefined for deterministic rules) */
  readonly rawFuseScore?: number;
  /** Calibrated internal score (higher is better; never displayed as a probability) */
  readonly calibratedScore: number;
  /** Explicit ranking tier (lower number ranks first) */
  readonly tier: number;
  /** Small bonus when raw punctuation/casing matches exactly (for (India) vs India) */
  readonly rawExactBonus: number;
  /** Human-readable description of scoring rules applied */
  readonly rulesApplied: readonly string[];
}

export interface SearchResult {
  readonly company: Company;
  readonly score: number;
  readonly matchType: MatchType;
  readonly matchedField: MatchedField;
  readonly matchLabel: string;
  readonly explanation: string;
  readonly breakdown: ScoreBreakdown;
}

export interface SearchFilters {
  readonly states: readonly string[];
  readonly statuses: readonly string[];
  readonly entityTypes: readonly string[];
}

export type SortOption =
  | 'relevance'
  | 'name_asc'
  | 'name_desc'
  | 'incorporated_desc'
  | 'incorporated_asc'
  | 'capital_desc';

export type IdentifierKind =
  | 'none'
  | 'cin'
  | 'llpin'
  | 'registration_number'
  | 'partial_identifier';

export interface QueryValidation {
  readonly isValid: boolean;
  readonly isEmpty: boolean;
  readonly isTooShort: boolean;
  readonly isTooLong: boolean;
  readonly isPunctuationOnly: boolean;
  readonly trimmedQuery: string;
  readonly normalizedQuery: string;
  readonly normalizedIdentifier: string;
  readonly identifierKind: IdentifierKind;
  readonly errorMessage: string | null;
  readonly hintMessage: string | null;
}

export interface SearchResponse {
  readonly results: readonly SearchResult[];
  readonly validation: QueryValidation;
  readonly durationMs: number;
  readonly hasInvalidIdentifierQuery: boolean;
  readonly identifierNotice: string | null;
  readonly usedFallbackMode: boolean;
}

export interface FilterFacet {
  readonly value: string;
  readonly label: string;
  readonly count: number;
}
