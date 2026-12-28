import { useCallback, useEffect, useState } from 'react';
import { SEARCH_CONFIG } from '../config/searchConfig';
import { loadCompaniesDataset } from '../services/csvService';
import type { Company, DataQualityReport } from '../types/company';

export interface UseCompaniesResult {
  readonly companies: readonly Company[];
  readonly quality: DataQualityReport | null;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly retry: () => void;
}

export function useCompanies(url: string = SEARCH_CONFIG.datasetUrl): UseCompaniesResult {
  const [companies, setCompanies] = useState<readonly Company[]>([]);
  const [quality, setQuality] = useState<DataQualityReport | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  const retry = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setIsLoading(true);
    setError(null);

    loadCompaniesDataset(url, controller.signal)
      .then((dataset) => {
        if (!active) return;
        setCompanies(dataset.companies);
        setQuality(dataset.quality);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while loading the company dataset.';
        setError(message);
        setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [url, reloadToken]);

  return { companies, quality, isLoading, error, retry };
}
