import Fuse from 'fuse.js';
import { SEARCH_CONFIG } from '../config/searchConfig';
import type {
  Company,
  MatchedField,
  MatchType,
  SearchResponse,
  SearchResult,
} from '../types/company';
import { buildMatchCopy } from '../utils/matchExplanation';
import {
  extractMeaningfulTokens,
  normalizeCoreName,
  normalizeRawExact,
} from '../utils/normalize';
import { validateQuery } from '../utils/validation';
import { compareByRelevance, upsertBestCandidate } from './rankingService';

interface FuzzyEntry {
  readonly company: Company;
  readonly coreName: string;
  readonly legalName: string;
}

interface OldNameFuzzyEntry {
  readonly company: Company;
  readonly coreOldName: string;
  readonly legalOldName: string;
}

function getAdaptiveFuseThreshold(queryLength: number): number {
  if (queryLength <= 4) return SEARCH_CONFIG.fuzzyThresholdByLength.short;
  if (queryLength <= 8) return SEARCH_CONFIG.fuzzyThresholdByLength.medium;
  return SEARCH_CONFIG.fuzzyThresholdByLength.long;
}

function createSearchResult(
  company: Company,
  matchType: MatchType,
  matchedField: MatchedField,
  calibratedScore: number,
  options: {
    rawFuseScore?: number;
    rawExact?: boolean;
    rawExactBonus?: number;
    matchedTokens?: readonly string[];
    rulesApplied: readonly string[];
  },
): SearchResult {
  const tier = SEARCH_CONFIG.tiers[matchType];
  const copy = buildMatchCopy(matchType, company, {
    rawExact: options.rawExact,
    matchedTokens: options.matchedTokens,
  });

  return {
    company,
    score: calibratedScore,
    matchType,
    matchedField,
    matchLabel: copy.label,
    explanation: copy.explanation,
    breakdown: {
      rule: matchType,
      rawFuseScore: options.rawFuseScore,
      calibratedScore,
      tier,
      rawExactBonus: options.rawExactBonus ?? 0,
      rulesApplied: options.rulesApplied,
    },
  };
}

/**
 * Pure, deterministic, React-independent hybrid search engine combining:
 * 1. Exact CIN / 6-digit registration number lookup
 * 2. Exact normalized current-name & previous-name lookup
 * 3. Prefix matching on current & previous names
 * 4. Partial identifier substring matching
 * 5. Separate Fuse.js typo-tolerant indexes for current name vs previous name
 * 6. Meaningful token-overlap fallback (ignoring generic legal suffixes)
 */
export class CompanySearchEngine {
  private readonly companies: readonly Company[];
  private readonly cinMap: Map<string, Company[]>;
  private readonly regNumberMap: Map<string, Company[]>;
  private readonly exactNameMap: Map<string, Company[]>;
  private readonly exactOldNameMap: Map<string, Company[]>;
  private readonly currentNameFuse: Fuse<FuzzyEntry>;
  private readonly oldNameFuse: Fuse<OldNameFuzzyEntry>;

  constructor(companies: readonly Company[]) {
    this.companies = companies;
    this.cinMap = new Map();
    this.regNumberMap = new Map();
    this.exactNameMap = new Map();
    this.exactOldNameMap = new Map();

    const currentEntries: FuzzyEntry[] = [];
    const oldEntries: OldNameFuzzyEntry[] = [];

    for (const company of companies) {
      const cinKey = company.search.normalizedCin;
      if (cinKey) this.pushToMap(this.cinMap, cinKey, company);

      const regKey = company.search.normalizedRegNumber;
      if (regKey) this.pushToMap(this.regNumberMap, regKey, company);

      const nameKey = company.search.normalizedName;
      if (nameKey) this.pushToMap(this.exactNameMap, nameKey, company);

      const oldKey = company.search.normalizedOldName;
      if (oldKey) this.pushToMap(this.exactOldNameMap, oldKey, company);

      currentEntries.push({
        company,
        coreName: company.search.normalizedCoreName,
        legalName: company.search.normalizedName,
      });

      if (company.search.normalizedCoreOldName && company.search.normalizedOldName) {
        oldEntries.push({
          company,
          coreOldName: company.search.normalizedCoreOldName,
          legalOldName: company.search.normalizedOldName,
        });
      }
    }

    // Separate Fuse indexes ensure current-name and previous-name scores never bleed.
    // Core names exclude "Private Limited" / "India" so typos match brand & sector words.
    this.currentNameFuse = new Fuse(currentEntries, {
      keys: [{ name: 'coreName', weight: 1 }],
      includeScore: true,
      shouldSort: true,
      ignoreLocation: true,
      minMatchCharLength: 2,
      distance: 100,
      threshold: SEARCH_CONFIG.fuzzyThresholdByLength.long,
    });

    this.oldNameFuse = new Fuse(oldEntries, {
      keys: [{ name: 'coreOldName', weight: 1 }],
      includeScore: true,
      shouldSort: true,
      ignoreLocation: true,
      minMatchCharLength: 2,
      distance: 100,
      threshold: SEARCH_CONFIG.fuzzyThresholdByLength.long,
    });
  }

  private pushToMap(map: Map<string, Company[]>, key: string, company: Company): void {
    const existing = map.get(key);
    if (existing) {
      existing.push(company);
    } else {
      map.set(key, [company]);
    }
  }

  public getAllCompanies(): readonly Company[] {
    return this.companies;
  }

  public search(rawQuery: string): SearchResponse {
    const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const validation = validateQuery(rawQuery);

    if (validation.isEmpty || !validation.isValid) {
      return {
        results: [],
        validation,
        durationMs: this.elapsed(startTime),
        hasInvalidIdentifierQuery: false,
        identifierNotice: null,
        usedFallbackMode: false,
      };
    }

    const candidates = new Map<string, SearchResult>();
    const rawExactQuery = normalizeRawExact(validation.trimmedQuery);
    const { normalizedQuery, normalizedIdentifier, identifierKind } = validation;
    const coreQuery = normalizeCoreName(validation.trimmedQuery);
    const meaningfulQueryTokens = extractMeaningfulTokens(normalizedQuery);
    let usedFallbackMode = false;

    // ------------------------------------------------------------------
    // PATH 1: Exact CIN or 6-digit registration number lookup
    // ------------------------------------------------------------------
    if (identifierKind === 'cin') {
      const exactMatches = this.cinMap.get(normalizedIdentifier) ?? [];
      for (const company of exactMatches) {
        upsertBestCandidate(
          candidates,
          createSearchResult(
            company,
            'exact_cin',
            'company_number',
            SEARCH_CONFIG.weights.exact_cin,
            {
              rawExact: company.companyNumber.toUpperCase() === validation.trimmedQuery.toUpperCase(),
              rawExactBonus: SEARCH_CONFIG.rawExactBonus,
              rulesApplied: ['exact_cin_lookup'],
            },
          ),
        );
      }

      if (candidates.size === 0) {
        return {
          results: [],
          validation,
          durationMs: this.elapsed(startTime),
          hasInvalidIdentifierQuery: true,
          identifierNotice: `No company found with exact CIN "${normalizedIdentifier}". Verify all 21 characters or try searching by company name or previous name.`,
          usedFallbackMode: false,
        };
      }
    }

    // LLPIN-shaped query (e.g. AAA-1234): explicitly report absence rather than fuzzy noise
    if (identifierKind === 'llpin') {
      const partialCinMatches = this.companies.filter((company) =>
        company.search.normalizedCin.includes(normalizedIdentifier),
      );
      if (partialCinMatches.length === 0) {
        return {
          results: [],
          validation,
          durationMs: this.elapsed(startTime),
          hasInvalidIdentifierQuery: true,
          identifierNotice: `No matching LLPIN "${validation.trimmedQuery.toUpperCase()}" was found. This sample dataset contains only CIN-registered companies (Private Limited and Public Limited).`,
          usedFallbackMode: false,
        };
      }
      for (const company of partialCinMatches) {
        upsertBestCandidate(
          candidates,
          createSearchResult(
            company,
            'partial_identifier',
            'company_number',
            SEARCH_CONFIG.weights.partial_identifier,
            {
              rulesApplied: ['partial_identifier_substring'],
            },
          ),
        );
      }
    }

    if (identifierKind === 'registration_number') {
      const regMatches = this.regNumberMap.get(normalizedIdentifier) ?? [];
      for (const company of regMatches) {
        upsertBestCandidate(
          candidates,
          createSearchResult(
            company,
            'exact_reg_number',
            'registration_number',
            SEARCH_CONFIG.weights.exact_reg_number,
            {
              rawExact: true,
              rawExactBonus: SEARCH_CONFIG.rawExactBonus,
              rulesApplied: ['exact_registration_number_lookup'],
            },
          ),
        );
      }
      if (candidates.size === 0) {
        this.addPartialIdentifierMatches(candidates, normalizedIdentifier);
      }
      if (candidates.size === 0) {
        return {
          results: [],
          validation,
          durationMs: this.elapsed(startTime),
          hasInvalidIdentifierQuery: true,
          identifierNotice: `No company found with registration number "${normalizedIdentifier}". Check the 6-digit suffix or search by company name.`,
          usedFallbackMode: false,
        };
      }
    }

    if (identifierKind === 'partial_identifier') {
      this.addPartialIdentifierMatches(candidates, normalizedIdentifier);
      if (candidates.size === 0) {
        return {
          results: [],
          validation,
          durationMs: this.elapsed(startTime),
          hasInvalidIdentifierQuery: true,
          identifierNotice: `No registration identifier contains "${normalizedIdentifier}". Check the fragment or search by company name.`,
          usedFallbackMode: false,
        };
      }
    }

    // ------------------------------------------------------------------
    // PATH 2: Exact normalized company name & previous name lookup
    // ------------------------------------------------------------------
    if (identifierKind === 'none') {
      const exactNameMatches = this.exactNameMap.get(normalizedQuery) ?? [];
      for (const company of exactNameMatches) {
        const isRawExact = normalizeRawExact(company.name) === rawExactQuery;
        upsertBestCandidate(
          candidates,
          createSearchResult(
            company,
            'exact_name',
            'name',
            SEARCH_CONFIG.weights.exact_name,
            {
              rawExact: isRawExact,
              rawExactBonus: isRawExact ? SEARCH_CONFIG.rawExactBonus : 0,
              rulesApplied: isRawExact
                ? ['exact_current_name_raw']
                : ['exact_current_name_normalized'],
            },
          ),
        );
      }

      const exactOldMatches = this.exactOldNameMap.get(normalizedQuery) ?? [];
      for (const company of exactOldMatches) {
        const isRawExact =
          company.oldName !== null && normalizeRawExact(company.oldName) === rawExactQuery;
        upsertBestCandidate(
          candidates,
          createSearchResult(
            company,
            'exact_old_name',
            'old_name',
            SEARCH_CONFIG.weights.exact_old_name,
            {
              rawExact: isRawExact,
              rawExactBonus: isRawExact ? SEARCH_CONFIG.rawExactBonus : 0,
              rulesApplied: isRawExact
                ? ['exact_previous_name_raw']
                : ['exact_previous_name_normalized'],
            },
          ),
        );
      }

      // Also match exact core name (e.g. "Girnar Infra" or "Everline Foods" or
      // "Manthan Logistics India" vs "Manthan Logistics") when query includes
      // the full core brand+sector without "Private Limited" / "India"
      const hasExactNameHit = exactNameMatches.length > 0;
      const hasExactOldHit = exactOldMatches.length > 0;

      if (!hasExactNameHit && coreQuery.length >= 4) {
        for (const company of this.companies) {
          if (company.search.normalizedCoreName === coreQuery) {
            const hasIndiaInQuery = /\bindia\b/.test(normalizedQuery);
            const hasIndiaInName = /\bindia\b/.test(company.search.normalizedName);
            const indiaParityBonus =
              hasIndiaInQuery === hasIndiaInName ? SEARCH_CONFIG.coreExactBonus : 0;
            upsertBestCandidate(
              candidates,
              createSearchResult(
                company,
                'prefix_name',
                'name',
                SEARCH_CONFIG.weights.prefix_name + 0.04 + indiaParityBonus,
                {
                  rawExactBonus: indiaParityBonus,
                  rulesApplied: ['core_name_exact_match'],
                },
              ),
            );
          }

          if (company.search.normalizedCoreOldName === coreQuery) {
            upsertBestCandidate(
              candidates,
              createSearchResult(
                company,
                'prefix_old_name',
                'old_name',
                SEARCH_CONFIG.weights.prefix_old_name + 0.04,
                {
                  rulesApplied: ['core_previous_name_exact_match'],
                },
              ),
            );
          }
        }
      }

      // ------------------------------------------------------------------
      // PATH 3: Prefix matching (strict & fast, ideal for short queries)
      // ------------------------------------------------------------------
      const isShortQuery = normalizedQuery.length === SEARCH_CONFIG.minQueryLength;
      if (!hasExactNameHit && !hasExactOldHit) {
        this.addPrefixMatches(candidates, normalizedQuery);
      }

      // ------------------------------------------------------------------
      // PATH 4 & 5: Adaptive Fuse.js fuzzy matching (current & old name)
      // Runs only when there are no exact matches and query is long enough
      // ------------------------------------------------------------------
      if (
        !isShortQuery &&
        !hasExactNameHit &&
        !hasExactOldHit &&
        coreQuery.length >= SEARCH_CONFIG.minFuzzyQueryLength
      ) {
        const threshold = getAdaptiveFuseThreshold(coreQuery.length);
        const queryTokens = coreQuery.split(' ').filter((t) => t.length > 0);
        const addedFuzzy = this.addFuzzyMatches(
          candidates,
          coreQuery,
          queryTokens.length,
          threshold,
        );
        if (addedFuzzy > 0) usedFallbackMode = true;
      }

      // ------------------------------------------------------------------
      // PATH 6: Meaningful token overlap fallback
      // Handles reordered words (e.g. "Logistics Manthan") or partial terms
      // without polluting exact full-name searches with unrelated firms.
      // ------------------------------------------------------------------
      if (
        !isShortQuery &&
        !hasExactNameHit &&
        !hasExactOldHit &&
        meaningfulQueryTokens.length > 0
      ) {
        this.addTokenMatches(candidates, meaningfulQueryTokens);
      }

      const sorted = Array.from(candidates.values()).sort(compareByRelevance);
      const finalResults = isShortQuery
        ? sorted.slice(0, SEARCH_CONFIG.shortQueryMaxResults)
        : sorted;

      return {
        results: finalResults,
        validation,
        durationMs: this.elapsed(startTime),
        hasInvalidIdentifierQuery: false,
        identifierNotice: null,
        usedFallbackMode,
      };
    }

    return {
      results: Array.from(candidates.values()).sort(compareByRelevance),
      validation,
      durationMs: this.elapsed(startTime),
      hasInvalidIdentifierQuery: false,
      identifierNotice: null,
      usedFallbackMode,
    };
  }

  private addPartialIdentifierMatches(
    candidates: Map<string, SearchResult>,
    normalizedIdentifier: string,
  ): void {
    for (const company of this.companies) {
      const cin = company.search.normalizedCin;
      const index = cin.indexOf(normalizedIdentifier);
      if (index === -1) continue;

      const isPrefix = index === 0;
      const isRegSuffix =
        company.search.normalizedRegNumber.includes(normalizedIdentifier);
      const lengthFactor = Math.min(1, normalizedIdentifier.length / cin.length);
      const score =
        SEARCH_CONFIG.weights.partial_identifier +
        lengthFactor * 0.08 +
        (isPrefix || isRegSuffix ? 0.02 : 0);

      upsertBestCandidate(
        candidates,
        createSearchResult(
          company,
          'partial_identifier',
          isRegSuffix ? 'registration_number' : 'company_number',
          score,
          {
            rulesApplied: [
              isPrefix
                ? 'cin_prefix_match'
                : isRegSuffix
                  ? 'reg_number_substring_match'
                  : 'cin_substring_match',
            ],
          },
        ),
      );
    }
  }

  private addPrefixMatches(
    candidates: Map<string, SearchResult>,
    normalizedQuery: string,
  ): void {
    for (const company of this.companies) {
      if (company.search.normalizedName.startsWith(normalizedQuery)) {
        const lengthRatio = Math.min(
          1,
          normalizedQuery.length / company.search.normalizedName.length,
        );
        upsertBestCandidate(
          candidates,
          createSearchResult(
            company,
            'prefix_name',
            'name',
            SEARCH_CONFIG.weights.prefix_name + lengthRatio * 0.05,
            {
              rulesApplied: ['prefix_current_name'],
            },
          ),
        );
      }

      if (
        company.search.normalizedOldName &&
        company.search.normalizedOldName.startsWith(normalizedQuery)
      ) {
        const lengthRatio = Math.min(
          1,
          normalizedQuery.length / company.search.normalizedOldName.length,
        );
        upsertBestCandidate(
          candidates,
          createSearchResult(
            company,
            'prefix_old_name',
            'old_name',
            SEARCH_CONFIG.weights.prefix_old_name + lengthRatio * 0.04,
            {
              rulesApplied: ['prefix_previous_name'],
            },
          ),
        );
      }
    }
  }

  private addFuzzyMatches(
    candidates: Map<string, SearchResult>,
    coreQuery: string,
    queryTokenCount: number,
    threshold: number,
  ): number {
    let added = 0;
    const queryTokens = coreQuery.split(' ').filter((t) => t.length > 0);

    const isAcceptableFuzzyMatch = (
      rawScore: number,
      targetCore: string,
    ): boolean => {
      if (rawScore > threshold) return false;
      // Guard against matching a single short token inside a multi-word query
      const targetTokens = targetCore.split(' ').filter((t) => t.length > 0);
      if (queryTokenCount >= 2 && targetTokens.length >= 1) {
        // First word (brand) shouldn't be completely unrelated in Indian corporate names
        const qFirst = queryTokens[0] ?? '';
        const tFirst = targetTokens[0] ?? '';
        if (qFirst.length >= 3 && tFirst.length >= 3) {
          const sharePrefix = qFirst[0] === tFirst[0] || qFirst.slice(0, 2) === tFirst.slice(0, 2);
          const editSim = normalizedSimilarity(qFirst, tFirst);
          if (!sharePrefix && editSim < 0.55 && rawScore > 0.12) {
            return false;
          }
        }
      }
      return true;
    };

    const currentHits = this.currentNameFuse.search(coreQuery);
    for (const hit of currentHits) {
      const rawScore = hit.score ?? 1;
      if (!isAcceptableFuzzyMatch(rawScore, hit.item.coreName)) continue;

      // Invert Fuse.js score (0 = best, 1 = worst) before weighting
      const similarity = Math.max(0, 1 - rawScore);
      const calibrated = similarity * SEARCH_CONFIG.weights.fuzzy_name;
      if (calibrated < SEARCH_CONFIG.minimumFuzzyScore) continue;

      upsertBestCandidate(
        candidates,
        createSearchResult(hit.item.company, 'fuzzy_name', 'name', calibrated, {
          rawFuseScore: rawScore,
          rulesApplied: ['fuse_fuzzy_current_name', `threshold_${threshold}`],
        }),
      );
      added += 1;
    }

    const oldHits = this.oldNameFuse.search(coreQuery);
    for (const hit of oldHits) {
      const rawScore = hit.score ?? 1;
      if (!isAcceptableFuzzyMatch(rawScore, hit.item.coreOldName)) continue;

      const similarity = Math.max(0, 1 - rawScore);
      const calibrated = similarity * SEARCH_CONFIG.weights.fuzzy_old_name;
      if (calibrated < SEARCH_CONFIG.minimumFuzzyScore) continue;

      upsertBestCandidate(
        candidates,
        createSearchResult(hit.item.company, 'fuzzy_old_name', 'old_name', calibrated, {
          rawFuseScore: rawScore,
          rulesApplied: ['fuse_fuzzy_previous_name', `threshold_${threshold}`],
        }),
      );
      added += 1;
    }

    return added;
  }

  private addTokenMatches(
    candidates: Map<string, SearchResult>,
    queryTokens: readonly string[],
  ): void {
    const queryHasExactToken = (targetTokens: readonly string[]) => {
      const matched: string[] = [];
      for (const qToken of queryTokens) {
        if (qToken.length < 2) continue;
        const found = targetTokens.some(
          (t) => t === qToken || (qToken.length >= 3 && t.startsWith(qToken)),
        );
        if (found) matched.push(qToken);
      }
      return matched;
    };

    for (const company of this.companies) {
      // Current name tokens
      const matchedCurrent = queryHasExactToken(company.search.nameTokens);
      if (matchedCurrent.length > 0) {
        const overlapRatio = matchedCurrent.length / queryTokens.length;
        // Require full match for single-word queries, or >= 50% for multi-word queries
        const meetsMin =
          queryTokens.length === 1
            ? matchedCurrent.length === 1
            : overlapRatio >= SEARCH_CONFIG.minTokenOverlapRatio;
        if (meetsMin) {
          const calibrated =
            SEARCH_CONFIG.weights.token_name * (0.7 + 0.3 * overlapRatio);
          upsertBestCandidate(
            candidates,
            createSearchResult(company, 'token_name', 'name', calibrated, {
              matchedTokens: matchedCurrent,
              rulesApplied: ['token_overlap_current_name'],
            }),
          );
        }
      }

      // Previous name tokens
      if (company.search.oldNameTokens.length > 0) {
        const matchedOld = queryHasExactToken(company.search.oldNameTokens);
        if (matchedOld.length > 0) {
          const overlapRatio = matchedOld.length / queryTokens.length;
          const meetsMin =
            queryTokens.length === 1
              ? matchedOld.length === 1
              : overlapRatio >= SEARCH_CONFIG.minTokenOverlapRatio;
          if (meetsMin) {
            const calibrated =
              SEARCH_CONFIG.weights.token_old_name * (0.7 + 0.3 * overlapRatio);
            upsertBestCandidate(
              candidates,
              createSearchResult(company, 'token_old_name', 'old_name', calibrated, {
                matchedTokens: matchedOld,
                rulesApplied: ['token_overlap_previous_name'],
              }),
            );
          }
        }
      }
    }
  }

  private elapsed(startTime: number): number {
    const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return Math.max(0, endTime - startTime);
  }
}

/** Normalized Levenshtein similarity in [0, 1] used to guard fuzzy noise. */
function normalizedSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const deletion = (prev[j] ?? 0) + 1;
      const insertion = (curr[j - 1] ?? 0) + 1;
      const substitution = (prev[j - 1] ?? 0) + cost;
      curr[j] = Math.min(deletion, insertion, substitution);
    }
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j] ?? 0;
  }

  const dist = prev[b.length] ?? maxLen;
  return 1 - dist / maxLen;
}
