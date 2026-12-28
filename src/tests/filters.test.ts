import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseCompaniesCsv } from '../services/csvService';
import {
  EMPTY_FILTERS,
  applyFiltersToCompanies,
  applyFiltersToResults,
  buildFilterFacets,
  countActiveFilters,
} from '../services/filterService';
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

describe('Filter service (real 600-row dataset)', () => {
  it('derives exact unique states, statuses, and entity types from the CSV', () => {
    const facets = buildFilterFacets(companies);
    expect(facets.states).toHaveLength(10);
    expect(facets.statuses).toHaveLength(4);
    expect(facets.entityTypes).toHaveLength(2);

    const active = facets.statuses.find((s) => s.value === 'Active');
    expect(active?.count).toBe(339);

    const ptc = facets.entityTypes.find((e) => e.value === 'PTC');
    const plc = facets.entityTypes.find((e) => e.value === 'PLC');
    expect(ptc?.count).toBe(506);
    expect(plc?.count).toBe(94);
  });

  it('filters by state accurately', () => {
    const filtered = applyFiltersToCompanies(companies, {
      ...EMPTY_FILTERS,
      states: ['Telangana'],
    });
    expect(filtered).toHaveLength(45);
    expect(filtered.every((c) => c.state === 'Telangana')).toBe(true);
  });

  it('filters by status accurately', () => {
    const filtered = applyFiltersToCompanies(companies, {
      ...EMPTY_FILTERS,
      statuses: ['Strike Off'],
    });
    expect(filtered).toHaveLength(85);
    expect(filtered.every((c) => c.status === 'Strike Off')).toBe(true);
  });

  it('combines search query with state, status, and entity type filters', () => {
    const searchResponse = engine.search('Manthan Logistics Private Limited');
    const combined = applyFiltersToResults(searchResponse.results, {
      states: ['Telangana'],
      statuses: ['Active'],
      entityTypes: ['PTC'],
    });
    expect(combined).toHaveLength(2);
    expect(
      combined.map((r) => r.company.companyNumber).sort(),
    ).toEqual(['U16488TG1997PTC100685', 'U98736TG2000PTC157129']);
    expect(countActiveFilters({ states: ['Telangana'], statuses: ['Active'], entityTypes: ['PTC'] })).toBe(3);
  });

  it('returns zero records when no company satisfies combined filters', () => {
    const searchResponse = engine.search('U75355DL2019PLC103562');
    const combined = applyFiltersToResults(searchResponse.results, {
      states: ['Kerala'],
      statuses: ['Strike Off'],
      entityTypes: [],
    });
    expect(combined).toHaveLength(0);
  });
});
