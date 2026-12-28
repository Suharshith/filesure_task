import {
  GENERIC_LEGAL_TOKENS,
  LEGAL_ABBREVIATION_MAP,
} from '../config/searchConfig';

/**
 * Basic text normalization:
 * - Unicode compatibility decomposition & diacritic stripping
 * - Lowercase
 * - Replace "&" with "and"
 * - Replace punctuation with spaces
 * - Collapse repeated whitespace and trim
 */
export function normalizeText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[()[\]{}.,;:'"`!?/\\|@#$%^*+=~<>_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Legal company name normalization: expands common Indian corporate abbreviations
 * (e.g. "Pvt" -> "private", "Ltd" -> "limited") while keeping meaningful words
 * such as "india" so "X India Private Limited" and "X Private Limited" stay distinct.
 */
export function normalizeLegalName(value: string): string {
  const base = normalizeText(value);
  if (!base) return '';

  return base
    .split(' ')
    .map((token) => LEGAL_ABBREVIATION_MAP[token] ?? token)
    .join(' ');
}

/**
 * Core name normalization used for typo-tolerant fuzzy and token indexing.
 * Strips generic legal suffixes ("private", "limited", "india", etc.) so a
 * match score reflects brand + sector similarity rather than shared boilerplate.
 * Falls back to normalizedLegalName if stripping removes all tokens.
 */
export function normalizeCoreName(value: string): string {
  const legal = normalizeLegalName(value);
  if (!legal) return '';

  const coreTokens = legal
    .split(' ')
    .filter((token) => token.length > 0 && !GENERIC_LEGAL_TOKENS.has(token));

  return coreTokens.length > 0 ? coreTokens.join(' ') : legal;
}

/**
 * Normalize CIN / LLPIN / registration numbers by uppercasing and removing
 * spaces, hyphens, underscores, slashes, and dots.
 */
export function normalizeIdentifier(value: string): string {
  return value.toUpperCase().replace(/[\s\-_./\\()]+/g, '').trim();
}

/** Deduplicated list of meaningful tokens (excluding legal boilerplate). */
export function extractMeaningfulTokens(normalizedLegal: string): readonly string[] {
  if (!normalizedLegal) return [];

  const seen = new Set<string>();
  const tokens: string[] = [];

  for (const raw of normalizedLegal.split(' ')) {
    if (!raw || GENERIC_LEGAL_TOKENS.has(raw)) continue;
    if (!seen.has(raw)) {
      seen.add(raw);
      tokens.push(raw);
    }
  }

  return tokens;
}

/** Compact key for raw-exact comparisons (collapses spaces & lowercases only). */
export function normalizeRawExact(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}
