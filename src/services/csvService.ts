import Papa from 'papaparse';
import { SEARCH_CONFIG } from '../config/searchConfig';
import {
  REQUIRED_CSV_HEADERS,
  type Company,
  type LoadedDataset,
  type RawCompanyRow,
} from '../types/company';
import {
  extractMeaningfulTokens,
  normalizeCoreName,
  normalizeIdentifier,
  normalizeLegalName,
} from '../utils/normalize';
import { parseCinDetails } from '../utils/validation';

function parseCapital(raw: string | undefined): number | null {
  const cleaned = (raw ?? '').replace(/[,₹\s]/g, '').trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function parseIncorporationYear(
  incorporated: string,
  cinYear: number | null,
): number | null {
  const match = /^(\d{4})/.exec(incorporated.trim());
  if (match && match[1]) {
    const year = Number.parseInt(match[1], 10);
    if (Number.isFinite(year)) return year;
  }
  return cinYear;
}

/** Transforms a raw CSV row into an immutable Company record with precomputed search fields. */
export function mapRawRowToCompany(
  row: RawCompanyRow,
  rowIndex: number,
  duplicateCins: ReadonlySet<string>,
): Company {
  const companyNumber = (row.company_number ?? '').trim();
  const name = (row.name ?? '').trim();
  const rawOldName = (row.old_name ?? '').trim();
  const oldName = rawOldName.length > 0 ? rawOldName : null;
  const state = (row.state ?? '').trim();
  const incorporated = (row.incorporated ?? '').trim();
  const status = (row.status ?? '').trim();
  const paidUpCapitalInr = parseCapital(row.paid_up_capital_inr);

  const cinDetails = parseCinDetails(companyNumber);
  const incorporationYear = parseIncorporationYear(incorporated, cinDetails.cinYear);

  const normalizedCin = normalizeIdentifier(companyNumber);
  const normalizedRegNumber = cinDetails.registrationNumber ?? '';
  const normalizedName = normalizeLegalName(name);
  const normalizedCoreName = normalizeCoreName(name);
  const normalizedOldName = oldName ? normalizeLegalName(oldName) : null;
  const normalizedCoreOldName = oldName ? normalizeCoreName(oldName) : null;

  const isDuplicateCin = companyNumber.length > 0 && duplicateCins.has(normalizedCin);
  const hasMissingMetadata =
    !companyNumber || !name || !state || !incorporated || !status || paidUpCapitalInr === null;

  // Guarantee a stable unique React/index key even if a future CSV has duplicate CINs
  const recordKey = isDuplicateCin
    ? `${normalizedCin || 'ROW'}-${rowIndex}`
    : normalizedCin || `ROW-${rowIndex}`;

  return {
    recordKey,
    rowIndex,
    companyNumber,
    name,
    oldName,
    state,
    incorporated,
    incorporationYear,
    status,
    paidUpCapitalInr,
    listingStatus: cinDetails.listingStatus,
    cinStateCode: cinDetails.cinStateCode,
    cinNicCode: cinDetails.cinNicCode,
    entityTypeCode: cinDetails.entityTypeCode,
    entityTypeLabel: cinDetails.entityTypeLabel,
    registrationNumber: cinDetails.registrationNumber,
    isDuplicateCin,
    hasMissingMetadata,
    search: {
      normalizedCin,
      normalizedRegNumber,
      normalizedName,
      normalizedCoreName,
      normalizedOldName,
      normalizedCoreOldName,
      nameTokens: extractMeaningfulTokens(normalizedName),
      oldNameTokens: normalizedOldName ? extractMeaningfulTokens(normalizedOldName) : [],
    },
  };
}

/** Parses raw CSV text into typed Company records plus a data-quality report. */
export function parseCompaniesCsv(csvText: string): LoadedDataset {
  const trimmed = csvText.trim();
  if (!trimmed) {
    return {
      companies: [],
      quality: {
        totalRows: 0,
        loadedRows: 0,
        duplicateCompanyNumbers: [],
        missingOldNameCount: 0,
        invalidRowCount: 0,
        warnings: ['The dataset file is empty.'],
      },
    };
  }

  const parsed = Papa.parse<RawCompanyRow>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  });

  const headers = parsed.meta.fields ?? [];
  const missingHeaders = REQUIRED_CSV_HEADERS.filter((h) => !headers.includes(h));
  if (missingHeaders.length > 0) {
    throw new Error(
      `CSV schema mismatch: missing expected column(s): ${missingHeaders.join(', ')}.`,
    );
  }

  const warnings: string[] = [];
  if (parsed.errors.length > 0) {
    const firstErr = parsed.errors[0];
    warnings.push(
      `Detected ${parsed.errors.length} CSV parsing warning(s) (first: ${firstErr?.message ?? 'malformed row'}).`,
    );
  }

  // First pass: detect duplicate CINs without discarding any legitimate records
  const cinCounts = new Map<string, number>();
  for (const row of parsed.data) {
    const cin = normalizeIdentifier(row.company_number ?? '');
    if (!cin) continue;
    cinCounts.set(cin, (cinCounts.get(cin) ?? 0) + 1);
  }

  const duplicateCins = new Set<string>();
  for (const [cin, count] of cinCounts.entries()) {
    if (count > 1) duplicateCins.add(cin);
  }

  let missingOldNameCount = 0;
  let invalidRowCount = 0;
  const companies: Company[] = [];

  parsed.data.forEach((row, idx) => {
    const company = mapRawRowToCompany(row, idx + 1, duplicateCins);
    if (!company.companyNumber && !company.name) {
      invalidRowCount += 1;
      return;
    }
    if (!company.oldName) missingOldNameCount += 1;
    if (company.hasMissingMetadata) invalidRowCount += 1;
    companies.push(company);
  });

  if (duplicateCins.size > 0) {
    warnings.push(
      `Found ${duplicateCins.size} duplicate company number(s). All rows were preserved and uniquely keyed.`,
    );
  }

  return {
    companies,
    quality: {
      totalRows: parsed.data.length,
      loadedRows: companies.length,
      duplicateCompanyNumbers: Array.from(duplicateCins).sort(),
      missingOldNameCount,
      invalidRowCount,
      warnings,
    },
  };
}

/** Fetches and parses public/data/companies.csv with cancellation support. */
export async function loadCompaniesDataset(
  url: string = SEARCH_CONFIG.datasetUrl,
  signal?: AbortSignal,
): Promise<LoadedDataset> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(
      `Failed to load company dataset (HTTP ${response.status} ${response.statusText || 'Error'}).`,
    );
  }

  const csvText = await response.text();
  return parseCompaniesCsv(csvText);
}
