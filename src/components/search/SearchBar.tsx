import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { SEARCH_CONFIG } from '../../config/searchConfig';
import type { QueryValidation, SearchResult } from '../../types/company';
import { SearchSuggestions } from './SearchSuggestions';

interface SearchBarProps {
  query: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onClear: () => void;
  onSelectSuggestion: (result: SearchResult) => void;
  suggestions: readonly SearchResult[];
  validation: QueryValidation;
  isBusy: boolean;
  disabled?: boolean;
}

export function SearchBar({
  query,
  onChange,
  onSubmit,
  onClear,
  onSelectSuggestion,
  suggestions,
  validation,
  isBusy,
  disabled = false,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const inputId = useId();
  const listboxId = useId();
  const feedbackId = useId();

  // Global "/" shortcut to jump directly into the search input
  useEffect(() => {
    const handleGlobalKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Close suggestion dropdown when clicking outside
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query]);

  const showDropdown =
    isOpen &&
    suggestions.length > 0 &&
    !validation.isTooLong &&
    query.trim().length >= SEARCH_CONFIG.minQueryLength;

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (!showDropdown) {
        if (suggestions.length > 0) setIsOpen(true);
        return;
      }
      event.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
      return;
    }

    if (event.key === 'ArrowUp') {
      if (!showDropdown) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
      return;
    }

    if (event.key === 'Enter') {
      if (showDropdown && activeIndex >= 0 && suggestions[activeIndex]) {
        event.preventDefault();
        const picked = suggestions[activeIndex];
        setIsOpen(false);
        setActiveIndex(-1);
        onSelectSuggestion(picked);
        return;
      }
      event.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
      onSubmit(query);
      return;
    }

    if (event.key === 'Escape') {
      if (showDropdown) {
        event.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
      } else if (query) {
        event.preventDefault();
        onClear();
      }
    }
  };

  const feedbackMessage = validation.errorMessage ?? validation.hintMessage;
  const feedbackIsError = Boolean(validation.errorMessage);

  return (
    <div ref={containerRef} className="relative w-full">
      <label htmlFor={inputId} className="sr-only">
        Search by company name, previous name, CIN, or registration number
      </label>

      <div
        className={`flex min-h-14 items-center rounded-xl border bg-white px-3 shadow-xs transition-colors sm:px-4 ${
          feedbackIsError
            ? 'border-rose-400 focus-within:border-rose-500 focus-within:ring-2 focus-within:ring-rose-100'
            : 'border-slate-300 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100'
        }`}
      >
        <div className="mr-2.5 flex shrink-0 items-center text-slate-500 sm:mr-3">
          {isBusy ? (
            <Loader2 className="h-5 w-5 animate-spin text-blue-700" aria-hidden="true" />
          ) : (
            <Search className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <input
          ref={inputRef}
          id={inputId}
          type="search"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listboxId : undefined}
          aria-activedescendant={
            showDropdown && activeIndex >= 0
              ? `${listboxId}-option-${activeIndex}`
              : undefined
          }
          aria-invalid={feedbackIsError || undefined}
          aria-describedby={feedbackMessage ? feedbackId : undefined}
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            onChange(event.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search company name, former name, CIN, or 6-digit reg. no."
          className="h-12 w-full min-w-0 bg-transparent text-base text-slate-900 placeholder:text-slate-400 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />

        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onClear();
              setIsOpen(false);
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className="ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <kbd
          aria-hidden="true"
          className="ml-2 hidden shrink-0 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-sans text-xs font-medium text-slate-500 sm:inline-block"
        >
          /
        </kbd>
      </div>

      {feedbackMessage && (
        <p
          id={feedbackId}
          role={feedbackIsError ? 'alert' : 'status'}
          className={`mt-2 text-xs font-medium ${
            feedbackIsError ? 'text-rose-700' : 'text-slate-600'
          }`}
        >
          {feedbackMessage}
        </p>
      )}

      {showDropdown && (
        <SearchSuggestions
          suggestions={suggestions}
          activeIndex={activeIndex}
          listboxId={listboxId}
          onHover={setActiveIndex}
          onSelect={(result) => {
            setIsOpen(false);
            setActiveIndex(-1);
            onSelectSuggestion(result);
          }}
        />
      )}
    </div>
  );
}
