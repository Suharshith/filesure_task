import { SEARCH_CONFIG } from '../config/searchConfig';
import type { IdentifierKind, QueryValidation } from '../types/company';
import { normalizeIdentifier, normalizeLegalName } from './normalize';

const CIN_FULL_REGEX = /^([LU])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/;
const LLPIN_FULL_REGEX = /^[A-Z]{3}\d{4}$/;
const REG_NUMBER_FULL_REGEX = /^\d{6}$/;
const DIGITS_ONLY_REGEX = /^\d+$/;
const HAS_ALNUM_REGEX = /[a-z0-9]/i;

export interface ParsedCinDetails {
  readonly isValidCin: boolean;
  readonly listingStatus: 'Listed' | 'Unlisted' | null;
  readonly cinNicCode: string | null;
  readonly cinStateCode: string | null;
  readonly cinYear: number | null;
  readonly entityTypeCode: string | null;
  readonly entityTypeLabel: string | null;
  readonly registrationNumber: string | null;
}

const ENTITY_TYPE_LABELS: Readonly<Record<string, string>> = {
  PTC: 'Private Limited',
  PLC: 'Public Limited',
  OPC: 'One Person Company',
  FLC: 'Foreign Company',
  FTC: 'Foreign Company',
  GOI: 'Government Company',
  SGC: 'State Government Company',
  NPL: 'Section 8 / Non-Profit',
  ULT: 'Unlimited Company',
  GAP: 'Guarantee & Association',
};

/**
 * Deterministically parses structural fields encoded in a 21-character Indian CIN.
 * Returns nulls for non-matching strings rather than guessing or inventing values.
 */
export function parseCinDetails(rawCin: string): ParsedCinDetails {
  const normalized = normalizeIdentifier(rawCin);
  const match = CIN_FULL_REGEX.exec(normalized);

  if (!match) {
    return {
      isValidCin: false,
      listingStatus: null,
      cinNicCode: null,
      cinStateCode: null,
      cinYear: null,
      entityTypeCode: null,
      entityTypeLabel: null,
      registrationNumber: null,
    };
  }

  const [, listing, nic, stateCode, yearStr, entityCode, regNumber] = match;
  const parsedYear = yearStr ? Number.parseInt(yearStr, 10) : NaN;

  return {
    isValidCin: true,
    listingStatus: listing === 'L' ? 'Listed' : 'Unlisted',
    cinNicCode: nic ?? null,
    cinStateCode: stateCode ?? null,
    cinYear: Number.isFinite(parsedYear) ? parsedYear : null,
    entityTypeCode: entityCode ?? null,
    entityTypeLabel: entityCode ? (ENTITY_TYPE_LABELS[entityCode] ?? entityCode) : null,
    registrationNumber: regNumber ?? null,
  };
}

/**
 * Classifies whether a user query looks like a CIN, LLPIN, registration number,
 * or partial identifier fragment.
 */
export function classifyIdentifierQuery(raw: string): IdentifierKind {
  const compact = normalizeIdentifier(raw);
  if (!compact) return 'none';

  // Reject multi-word name queries containing spaces (unless they look like "U12345 MH ...")
  const hasMultipleAlphaWords = /[a-z]{3,}\s+[a-z]{3,}/i.test(raw.trim());
  if (hasMultipleAlphaWords) return 'none';

  if (CIN_FULL_REGEX.test(compact)) return 'cin';
  if (LLPIN_FULL_REGEX.test(compact)) return 'llpin';
  if (REG_NUMBER_FULL_REGEX.test(compact)) return 'registration_number';

  if (compact.length >= SEARCH_CONFIG.minPartialIdentifierLength) {
    if (DIGITS_ONLY_REGEX.test(compact)) return 'partial_identifier';
    if (/\d/.test(compact) && /[A-Z]/.test(compact) && /^[A-Z0-9]+$/.test(compact)) {
      return 'partial_identifier';
    }
  }

  return 'none';
}

/** Validates raw user input and returns normalized metadata for the search engine. */
export function validateQuery(rawQuery: string): QueryValidation {
  const trimmedQuery = rawQuery.trim();
  const normalizedIdentifier = normalizeIdentifier(trimmedQuery);
  const normalizedQuery = normalizeLegalName(trimmedQuery);

  if (!trimmedQuery) {
    return {
      isValid: true,
      isEmpty: true,
      isTooShort: false,
      isTooLong: false,
      isPunctuationOnly: false,
      trimmedQuery: '',
      normalizedQuery: '',
      normalizedIdentifier: '',
      identifierKind: 'none',
      errorMessage: null,
      hintMessage: null,
    };
  }

  if (trimmedQuery.length > SEARCH_CONFIG.maxQueryLength) {
    return {
      isValid: false,
      isEmpty: false,
      isTooShort: false,
      isTooLong: true,
      isPunctuationOnly: false,
      trimmedQuery,
      normalizedQuery,
      normalizedIdentifier,
      identifierKind: 'none',
      errorMessage: `Query is too long (maximum ${SEARCH_CONFIG.maxQueryLength} characters). Try searching by brand name, previous name, or CIN.`,
      hintMessage: null,
    };
  }

  if (!HAS_ALNUM_REGEX.test(trimmedQuery)) {
    return {
      isValid: false,
      isEmpty: false,
      isTooShort: false,
      isTooLong: false,
      isPunctuationOnly: true,
      trimmedQuery,
      normalizedQuery: '',
      normalizedIdentifier: '',
      identifierKind: 'none',
      errorMessage: 'Enter letters or numbers to search by company name, previous name, or CIN.',
      hintMessage: null,
    };
  }

  const effectiveLength = normalizedIdentifier.length;
  if (effectiveLength < SEARCH_CONFIG.minQueryLength) {
    return {
      isValid: false,
      isEmpty: false,
      isTooShort: true,
      isTooLong: false,
      isPunctuationOnly: false,
      trimmedQuery,
      normalizedQuery,
      normalizedIdentifier,
      identifierKind: 'none',
      errorMessage: null,
      hintMessage: `Enter at least ${SEARCH_CONFIG.minQueryLength} characters to start searching.`,
    };
  }

  const identifierKind = classifyIdentifierQuery(trimmedQuery);
  const isShort = effectiveLength === SEARCH_CONFIG.minQueryLength;

  return {
    isValid: true,
    isEmpty: false,
    isTooShort: false,
    isTooLong: false,
    isPunctuationOnly: false,
    trimmedQuery,
    normalizedQuery,
    normalizedIdentifier,
    identifierKind,
    errorMessage: null,
    hintMessage: isShort
      ? 'Showing strict prefix matches for a short query. Add more characters for typo-tolerant search.'
      : null,
  };
}
