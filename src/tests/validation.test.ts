import { describe, expect, it } from 'vitest';
import {
  extractMeaningfulTokens,
  normalizeCoreName,
  normalizeIdentifier,
  normalizeLegalName,
  normalizeText,
} from '../utils/normalize';
import {
  classifyIdentifierQuery,
  parseCinDetails,
  validateQuery,
} from '../utils/validation';

describe('Normalization utilities', () => {
  it('normalizes casing, spaces, punctuation, and ampersands', () => {
    expect(normalizeText('  Girnar  Infra (India) & Co.  ')).toBe(
      'girnar infra india and co',
    );
  });

  it('expands legal abbreviations without dropping India', () => {
    expect(normalizeLegalName('Everline Foods Pvt. Ltd.')).toBe(
      'everline foods private limited',
    );
    expect(normalizeLegalName('Quillon Agro India Private Limited')).toBe(
      'quillon agro india private limited',
    );
  });

  it('strips generic legal suffixes and India for core fuzzy matching', () => {
    expect(normalizeCoreName('Girnar Infra (India) Limited')).toBe('girnar infra');
    expect(normalizeCoreName('Everline Foods Pvt Ltd')).toBe('everline foods');
  });

  it('normalizes identifiers safely', () => {
    expect(normalizeIdentifier(' u75355-dl 2019 plc/103562 ')).toBe(
      'U75355DL2019PLC103562',
    );
  });

  it('extracts deduplicated meaningful tokens only', () => {
    expect(
      extractMeaningfulTokens('manthan logistics india private limited'),
    ).toEqual(['manthan', 'logistics']);
  });
});

describe('CIN parsing & query validation', () => {
  it('parses a valid unlisted PTC CIN deterministically', () => {
    const parsed = parseCinDetails('U16488TG1997PTC100685');
    expect(parsed.isValidCin).toBe(true);
    expect(parsed.listingStatus).toBe('Unlisted');
    expect(parsed.cinStateCode).toBe('TG');
    expect(parsed.cinYear).toBe(1997);
    expect(parsed.entityTypeCode).toBe('PTC');
    expect(parsed.entityTypeLabel).toBe('Private Limited');
    expect(parsed.registrationNumber).toBe('100685');
  });

  it('parses PLC entity type accurately', () => {
    const parsed = parseCinDetails('U75355DL2019PLC103562');
    expect(parsed.entityTypeCode).toBe('PLC');
    expect(parsed.entityTypeLabel).toBe('Public Limited');
  });

  it('returns null fields for non-CIN strings instead of inventing data', () => {
    const parsed = parseCinDetails('NOT-A-CIN');
    expect(parsed.isValidCin).toBe(false);
    expect(parsed.entityTypeCode).toBeNull();
    expect(parsed.registrationNumber).toBeNull();
  });

  it('classifies CIN, LLPIN, registration number, and partial identifiers', () => {
    expect(classifyIdentifierQuery('U75355DL2019PLC103562')).toBe('cin');
    expect(classifyIdentifierQuery('AAA-1234')).toBe('llpin');
    expect(classifyIdentifierQuery('100685')).toBe('registration_number');
    expect(classifyIdentifierQuery('DL2019')).toBe('partial_identifier');
    expect(classifyIdentifierQuery('Manthan Logistics')).toBe('none');
  });

  it('handles empty, short, punctuation-only, and overly long queries', () => {
    expect(validateQuery('   ').isEmpty).toBe(true);
    expect(validateQuery('a').isTooShort).toBe(true);
    expect(validateQuery('!!!...').isPunctuationOnly).toBe(true);
    expect(validateQuery('x'.repeat(121)).isTooLong).toBe(true);
    expect(validateQuery('x'.repeat(121)).errorMessage).toContain('maximum 120');
    expect(validateQuery('ab').isValid).toBe(true);
    expect(validateQuery('ab').hintMessage).toContain('prefix matches');
  });
});
