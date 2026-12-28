import type { MatchType } from '../types/company';

/**
 * Centralized search & ranking configuration.
 * All weights, thresholds, and limits live here so tuning during live reviews
 * requires changing a single file.
 */
export const SEARCH_CONFIG = {
  /** Maximum characters accepted in the search input */
  maxQueryLength: 120,
  /** Minimum alphanumeric characters before running fuzzy matching */
  minFuzzyQueryLength: 3,
  /** Minimum meaningful characters for non-empty search */
  minQueryLength: 2,
  /** Minimum characters for partial CIN / identifier substring search */
  minPartialIdentifierLength: 4,
  /** Debounce delay (ms) for typing in the search input */
  debounceMs: 140,
  /** Results per page in table/card views */
  pageSize: 25,
  /** Maximum autocomplete suggestions shown in the dropdown */
  maxSuggestions: 7,
  /** Maximum recent searches persisted to localStorage */
  maxHistoryItems: 6,
  /** Relative path to static CSV dataset (safe for root and subpath deploys) */
  datasetUrl: './data/companies.csv',
  /** Minimum calibrated relevance score required to keep a fuzzy/token result */
  minimumFuzzyScore: 0.42,
  /** Maximum Fuse.js distance accepted per query length bracket */
  fuzzyThresholdByLength: {
    short: 0.16, // 3-4 chars (strict to prevent noise)
    medium: 0.28, // 5-8 chars
    long: 0.34, // 9+ chars (allows multi-character typos in long names)
  },
  /** Minimum token overlap ratio required for token-level fallback matches */
  minTokenOverlapRatio: 0.5,
  /** Maximum results returned for short (2-char) prefix queries */
  shortQueryMaxResults: 30,
  /** Lower tier number always ranks ahead of higher tier number */
  tiers: {
    exact_cin: 1,
    exact_reg_number: 1,
    exact_name: 2,
    exact_old_name: 3,
    prefix_name: 4,
    partial_identifier: 5,
    prefix_old_name: 5,
    fuzzy_name: 6,
    fuzzy_old_name: 7,
    token_name: 8,
    token_old_name: 9,
  } satisfies Record<MatchType, number>,
  /** Relative scoring weights within and across matching rules */
  weights: {
    exact_cin: 1.0,
    exact_reg_number: 0.99,
    exact_name: 0.95,
    exact_old_name: 0.88,
    prefix_name: 0.84,
    partial_identifier: 0.78,
    prefix_old_name: 0.76,
    fuzzy_name: 0.74,
    fuzzy_old_name: 0.68,
    token_name: 0.64,
    token_old_name: 0.58,
  } satisfies Record<MatchType, number>,
  /** Small deterministic bonus when the user matches raw spelling (e.g. "(India)") */
  rawExactBonus: 0.03,
  /** Small deterministic bonus when the query also matches the India/non-India variant exactly */
  coreExactBonus: 0.02,
} as const;

/**
 * Common Indian corporate legal suffix expansions so "Pvt Ltd" matches
 * "Private Limited" seamlessly without altering stored display names.
 */
export const LEGAL_ABBREVIATION_MAP: Readonly<Record<string, string>> = {
  pvt: 'private',
  ltd: 'limited',
  co: 'company',
  corp: 'corporation',
  inc: 'incorporated',
  llp: 'llp',
  opc: 'opc',
};

/**
 * Generic corporate tokens ignored when computing core names and meaningful
 * token overlaps so unrelated companies don't match on "Private Limited".
 */
export const GENERIC_LEGAL_TOKENS: ReadonlySet<string> = new Set([
  'private',
  'limited',
  'pvt',
  'ltd',
  'india',
  'and',
  'the',
  'of',
  'company',
  'corporation',
  'incorporated',
  'opc',
  'llp',
]);

/** Curated example searches verified against public/data/companies.csv */
export const EXAMPLE_SEARCHES: readonly {
  readonly label: string;
  readonly query: string;
  readonly kind: string;
}[] = [
  {
    label: 'Misspelled name',
    query: 'Bluepek Softwre',
    kind: 'Typo tolerance',
  },
  {
    label: 'Previous name (Pvt Ltd)',
    query: 'Everline Foods Pvt Ltd',
    kind: 'Old name discovery',
  },
  {
    label: 'Duplicate company name',
    query: 'Manthan Logistics Private Limited',
    kind: 'Disambiguation',
  },
  {
    label: 'Exact CIN',
    query: 'U75355DL2019PLC103562',
    kind: 'Identifier lookup',
  },
  {
    label: 'Punctuation variant',
    query: 'Girnar Infra India Limited',
    kind: 'Normalization',
  },
  {
    label: '6-digit reg. number',
    query: '100685',
    kind: 'Partial ID',
  },
];

export const HISTORY_STORAGE_KEY = 'filesure_search_history_v1';
