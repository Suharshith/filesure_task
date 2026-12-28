import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HISTORY_STORAGE_KEY, SEARCH_CONFIG } from '../config/searchConfig';
import { CompanySearchEngine } from '../services/searchService';
import type { Company, SearchResponse } from '../types/company';
import { validateQuery } from '../utils/validation';

function loadInitialHistory(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length >= 2)
      .slice(0, SEARCH_CONFIG.maxHistoryItems);
  } catch {
    return [];
  }
}

export function useCompanySearch(companies: readonly Company[]) {
  const [query, setQuery] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [history, setHistory] = useState<string[]>(loadInitialHistory);
  const latestQueryRef = useRef<string>('');

  // Prebuild the Fuse.js + exact lookup indexes once whenever the dataset changes
  const engine = useMemo(() => new CompanySearchEngine(companies), [companies]);

  // Debounce typing and guard against stale queries replacing newer ones
  useEffect(() => {
    latestQueryRef.current = query;

    if (!query.trim()) {
      setDebouncedQuery('');
      return;
    }

    const timer = window.setTimeout(() => {
      if (latestQueryRef.current === query) {
        setDebouncedQuery(query);
      }
    }, SEARCH_CONFIG.debounceMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query]);

  const isDebouncing = query !== debouncedQuery && query.trim().length > 0;

  // Immediate validation feedback for long/short/punctuation-only queries
  const liveValidation = useMemo(() => validateQuery(query), [query]);

  const searchResponse: SearchResponse = useMemo(
    () => engine.search(debouncedQuery),
    [engine, debouncedQuery],
  );

  // Instant suggestions for the live dropdown (uses current query directly for snappy feel)
  const suggestions = useMemo(() => {
    const trimmed = query.trim();
    if (trimmed.length < SEARCH_CONFIG.minQueryLength || liveValidation.isTooLong) {
      return [];
    }
    return engine.search(trimmed).results.slice(0, SEARCH_CONFIG.maxSuggestions);
  }, [engine, query, liveValidation.isTooLong]);

  const commitToHistory = useCallback((value: string) => {
    const cleaned = value.trim();
    if (cleaned.length < SEARCH_CONFIG.minQueryLength || cleaned.length > SEARCH_CONFIG.maxQueryLength) {
      return;
    }

    setHistory((prev) => {
      const next = [
        cleaned,
        ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase()),
      ].slice(0, SEARCH_CONFIG.maxHistoryItems);
      try {
        window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota or private browsing errors
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const applyQueryImmediately = useCallback(
    (nextQuery: string, saveToHistory = true) => {
      latestQueryRef.current = nextQuery;
      setQuery(nextQuery);
      setDebouncedQuery(nextQuery);
      if (saveToHistory && nextQuery.trim()) {
        commitToHistory(nextQuery);
      }
    },
    [commitToHistory],
  );

  const clearQuery = useCallback(() => {
    latestQueryRef.current = '';
    setQuery('');
    setDebouncedQuery('');
  }, []);

  return {
    query,
    setQuery,
    debouncedQuery,
    isDebouncing,
    liveValidation,
    searchResponse,
    suggestions,
    history,
    commitToHistory,
    clearHistory,
    applyQueryImmediately,
    clearQuery,
  };
}
