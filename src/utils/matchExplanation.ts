import type { Company, MatchType } from '../types/company';

export interface MatchCopy {
  readonly label: string;
  readonly shortLabel: string;
  readonly explanation: string;
}

/**
 * Generates deterministic, human-readable match explanations.
 * Never outputs fabricated accuracy or confidence percentages.
 */
export function buildMatchCopy(
  matchType: MatchType,
  company: Company,
  options: {
    rawExact?: boolean;
    normalizedOnly?: boolean;
    matchedTokens?: readonly string[];
  } = {},
): MatchCopy {
  switch (matchType) {
    case 'exact_cin':
      return {
        label: 'Registration number match',
        shortLabel: 'Exact CIN',
        explanation: `Exact CIN match on ${company.companyNumber}.`,
      };
    case 'exact_reg_number':
      return {
        label: 'Registration number match',
        shortLabel: 'Reg. no. match',
        explanation: `Exact match on the 6-digit registration suffix (${company.registrationNumber ?? company.companyNumber.slice(-6)}).`,
      };
    case 'partial_identifier':
      return {
        label: 'Registration number match',
        shortLabel: 'Partial CIN',
        explanation: `Partial identifier match within CIN ${company.companyNumber}.`,
      };
    case 'exact_name':
      return {
        label: 'Exact name match',
        shortLabel: 'Exact name',
        explanation: options.rawExact
          ? 'Exact match in the current legal company name.'
          : 'Exact match in the current company name after normalizing punctuation, spacing, or legal suffixes.',
      };
    case 'exact_old_name':
      return {
        label: 'Previous name match',
        shortLabel: 'Previous name',
        explanation: options.rawExact
          ? `Exact match with the company's former name (${company.oldName}).`
          : `Match with the company's former name (${company.oldName}) after normalizing punctuation or legal suffixes (e.g. Pvt Ltd / Private Limited).`,
      };
    case 'prefix_name':
      return {
        label: 'Partial name match',
        shortLabel: 'Starts with',
        explanation: 'Starts with your query in the current company name.',
      };
    case 'prefix_old_name':
      return {
        label: 'Previous name match',
        shortLabel: 'Prev. name prefix',
        explanation: `Starts with your query in the company's former name (${company.oldName}).`,
      };
    case 'fuzzy_name':
      return {
        label: 'Close spelling match',
        shortLabel: 'Close spelling',
        explanation: 'Close spelling match in the current company name.',
      };
    case 'fuzzy_old_name':
      return {
        label: 'Previous name match',
        shortLabel: 'Prev. name spelling',
        explanation: `Close spelling match in the company's former name (${company.oldName}).`,
      };
    case 'token_name':
      return {
        label: 'Partial name match',
        shortLabel: 'Partial name',
        explanation:
          options.matchedTokens && options.matchedTokens.length > 0
            ? `Matched key term${options.matchedTokens.length > 1 ? 's' : ''} (${options.matchedTokens.join(', ')}) in the current company name.`
            : 'Matched key words in the current company name.',
      };
    case 'token_old_name':
      return {
        label: 'Previous name match',
        shortLabel: 'Prev. name partial',
        explanation:
          options.matchedTokens && options.matchedTokens.length > 0
            ? `Matched key term${options.matchedTokens.length > 1 ? 's' : ''} (${options.matchedTokens.join(', ')}) in the former name (${company.oldName}).`
            : `Matched key words in the company's former name (${company.oldName}).`,
      };
  }
}
