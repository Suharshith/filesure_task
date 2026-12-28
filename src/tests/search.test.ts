import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseCompaniesCsv } from '../services/csvService';
import { CompanySearchEngine } from '../services/searchService';
import type { Company } from '../types/company';

let companies: readonly Company[] = [];
let engine: CompanySearchEngine;

beforeAll(() => {
  const csvPath = path.resolve(process.cwd(), 'public/data/companies.csv');
  const csvText = fs.readFileSync(csvPath, 'utf-8');
  const dataset = parseCompaniesCsv(csvText);
  companies = dataset.companies;
  engine = new CompanySearchEngine(companies);
});

describe('CSV loading & data integrity', () => {
  it('loads all 600 company records without dropping any row', () => {
    expect(companies).toHaveLength(600);
    const csvPath = path.resolve(process.cwd(), 'public/data/companies.csv');
    const dataset = parseCompaniesCsv(fs.readFileSync(csvPath, 'utf-8'));
    expect(dataset.quality.loadedRows).toBe(600);
    expect(dataset.quality.missingOldNameCount).toBe(510);
    expect(dataset.quality.duplicateCompanyNumbers).toHaveLength(0);
  });

  it('handles duplicate CIN records without silently deleting rows', () => {
    const csv = [
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr',
      'U11111MH2020PTC100001,Alpha Foods Private Limited,,Maharashtra,2020-01-01,Active,1000000',
      'U11111MH2020PTC100001,Alpha Foods Private Limited,,Maharashtra,2020-01-01,Strike Off,2000000',
    ].join('\n');
    const dataset = parseCompaniesCsv(csv);
    expect(dataset.companies).toHaveLength(2);
    expect(dataset.quality.duplicateCompanyNumbers).toEqual(['U11111MH2020PTC100001']);
    expect(dataset.companies[0]?.recordKey).not.toBe(dataset.companies[1]?.recordKey);
    expect(dataset.companies[0]?.isDuplicateCin).toBe(true);
  });

  it('handles missing CSV values gracefully without breaking parsing', () => {
    const csv = [
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr',
      'U22222KA2021PTC100002,Beta Labs Private Limited,,Karnataka,2021-05-10,Active,',
    ].join('\n');
    const dataset = parseCompaniesCsv(csv);
    expect(dataset.companies).toHaveLength(1);
    expect(dataset.companies[0]?.oldName).toBeNull();
    expect(dataset.companies[0]?.paidUpCapitalInr).toBeNull();
    expect(dataset.companies[0]?.hasMissingMetadata).toBe(true);
  });

  it('handles empty CSV and throws clear error on missing required columns', () => {
    const empty = parseCompaniesCsv('   ');
    expect(empty.companies).toHaveLength(0);
    expect(empty.quality.warnings.length).toBeGreaterThan(0);

    expect(() => parseCompaniesCsv('foo,bar\n1,2')).toThrow(/schema mismatch/i);
  });
});

describe('CompanySearchEngine (real 600-row dataset)', () => {
  it('1. finds exact current company name match at top tier', () => {
    const response = engine.search('Girnar Infra (India) Limited');
    expect(response.results.length).toBeGreaterThanOrEqual(1);
    expect(response.results[0]?.company.companyNumber).toBe('U75355DL2019PLC103562');
    expect(response.results[0]?.matchType).toBe('exact_name');
  });

  it('2. finds misspelled company names via adaptive fuzzy matching', () => {
    const response = engine.search('Bluepek Softwre');
    expect(response.results.length).toBeGreaterThanOrEqual(1);
    const topNames = response.results.slice(0, 3).map((r) => r.company.name);
    expect(topNames.some((n) => n.includes('Bluepeak Software'))).toBe(true);
    expect(response.results[0]?.matchType).toBe('fuzzy_name');
    expect(response.results[0]?.explanation.toLowerCase()).toContain('spelling');
  });

  it('3. finds previous name match with abbreviation normalization (Pvt Ltd <-> Private Limited)', () => {
    const byAbbrev = engine.search('Everline Foods Pvt Ltd');
    const quillonAbbrev = byAbbrev.results.find(
      (r) => r.company.companyNumber === 'U91543WB1991PTC100411',
    );
    expect(quillonAbbrev).toBeDefined();
    expect(quillonAbbrev?.matchType).toBe('exact_old_name');
    expect(quillonAbbrev?.matchLabel).toBe('Previous name match');

    const byExpanded = engine.search('Everline Foods Private Limited');
    const quillonExpanded = byExpanded.results.find(
      (r) => r.company.companyNumber === 'U91543WB1991PTC100411',
    );
    expect(quillonExpanded).toBeDefined();
    expect(quillonExpanded?.matchType).toBe('exact_old_name');
  });

  it('ranks current-name matches above colliding previous-name matches', () => {
    const response = engine.search('Harbourly Electricals Private Limited');
    const currentHit = response.results.find((r) => r.matchType === 'exact_name');
    const oldHit = response.results.find(
      (r) => r.company.companyNumber === 'U16488TG1997PTC100685',
    );
    expect(oldHit).toBeDefined();
    expect(oldHit?.matchType).toBe('exact_old_name');
    if (currentHit && oldHit) {
      expect(response.results.indexOf(currentHit)).toBeLessThan(
        response.results.indexOf(oldHit),
      );
    }
  });

  it('4. finds exact CIN regardless of casing or spacing', () => {
    const response = engine.search(' u75355-dl 2019 plc 103562 ');
    expect(response.results).toHaveLength(1);
    expect(response.results[0]?.company.name).toBe('Girnar Infra (India) Limited');
    expect(response.results[0]?.matchType).toBe('exact_cin');
  });

  it('5. finds exact 6-digit registration suffix and partial CIN fragments', () => {
    const regRes = engine.search('100685');
    expect(regRes.results).toHaveLength(1);
    expect(regRes.results[0]?.company.companyNumber).toBe('U16488TG1997PTC100685');
    expect(regRes.results[0]?.matchType).toBe('exact_reg_number');

    const partialRes = engine.search('DL2019PLC');
    expect(partialRes.results.length).toBeGreaterThanOrEqual(1);
    expect(
      partialRes.results.some((r) => r.company.companyNumber === 'U75355DL2019PLC103562'),
    ).toBe(true);
    expect(partialRes.results[0]?.matchType).toBe('partial_identifier');
  });

  it('6. returns all 5 duplicate-named companies cleanly for disambiguation', () => {
    const response = engine.search('Manthan Logistics Private Limited');
    const exacts = response.results.filter((r) => r.matchType === 'exact_name');
    expect(exacts).toHaveLength(5);
    const uniqueCins = new Set(exacts.map((r) => r.company.companyNumber));
    expect(uniqueCins.size).toBe(5);
  });

  it('prioritizes literal punctuation match when (India) and India variants collide', () => {
    const withParens = engine.search('Indrayani Packaging (India) Private Limited');
    expect(withParens.results[0]?.company.name).toBe(
      'Indrayani Packaging (India) Private Limited',
    );

    const withoutParens = engine.search('Indrayani Packaging India Private Limited');
    expect(withoutParens.results[0]?.company.name).toBe(
      'Indrayani Packaging India Private Limited',
    );
  });

  it('7. keeps short queries strict and bounded', () => {
    expect(engine.search('B').results).toHaveLength(0);
    expect(engine.search('B').validation.isTooShort).toBe(true);

    const short = engine.search('Bl');
    expect(short.results.length).toBeGreaterThan(0);
    expect(
      short.results.every(
        (r) =>
          (r.matchType === 'prefix_name' &&
            r.company.name.toLowerCase().startsWith('bl')) ||
          (r.matchType === 'prefix_old_name' &&
            (r.company.oldName?.toLowerCase().startsWith('bl') ?? false)),
      ),
    ).toBe(true);
  });

  it('8-9. returns empty for empty query and validation error for overly long query', () => {
    expect(engine.search('').results).toHaveLength(0);
    expect(engine.search('   ').validation.isEmpty).toBe(true);

    const longRes = engine.search('Manthan '.repeat(20));
    expect(longRes.results).toHaveLength(0);
    expect(longRes.validation.isTooLong).toBe(true);
  });

  it('10. handles special characters, extra spaces, and punctuation gracefully', () => {
    const response = engine.search('  Girnar,,,   Infra ---  (India)  Limited!! ');
    expect(response.results[0]?.company.companyNumber).toBe('U75355DL2019PLC103562');
    expect(response.results[0]?.matchType).toBe('exact_name');
  });

  it('14. returns no results for unrelated companies and invalid identifiers', () => {
    expect(engine.search('Tata Technolgies').results).toHaveLength(0);

    const invalidCin = engine.search('U99999MH2099PTC999999');
    expect(invalidCin.results).toHaveLength(0);
    expect(invalidCin.hasInvalidIdentifierQuery).toBe(true);
    expect(invalidCin.identifierNotice).toContain('No company found with exact CIN');

    const llpin = engine.search('AAA-1234');
    expect(llpin.results).toHaveLength(0);
    expect(llpin.hasInvalidIdentifierQuery).toBe(true);
    expect(llpin.identifierNotice).toContain('LLPIN');
  });

  it('20. produces strictly deterministic search ranking across repeated calls', () => {
    const first = engine.search('Kaveriya Trading').results.map((r) => r.company.companyNumber);
    const second = engine.search('Kaveriya Trading').results.map((r) => r.company.companyNumber);
    const third = engine.search('Kaveriya Trading').results.map((r) => r.company.companyNumber);
    expect(first).toEqual(second);
    expect(second).toEqual(third);
    expect(first.length).toBeGreaterThan(3);
  });

  it('never returns the same company twice in a single search response', () => {
    const response = engine.search('Manthan');
    const keys = response.results.map((r) => r.company.recordKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
