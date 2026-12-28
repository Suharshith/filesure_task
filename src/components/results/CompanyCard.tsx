import { ChevronDown, ChevronUp, History } from 'lucide-react';
import type { Company, SearchResult } from '../../types/company';
import { formatDate, formatInrCompact } from '../../utils/format';
import { StatusBadge } from '../common/Badge';
import { MatchIndicator } from '../search/MatchIndicator';
import { CompanyDetails } from './CompanyDetails';

interface CompanyCardProps {
  company: Company;
  searchResult?: SearchResult;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export function CompanyCard({
  company,
  searchResult,
  isExpanded,
  onToggleExpand,
}: CompanyCardProps) {
  const detailsId = `mobile-details-${company.recordKey}`;
  const isOldNameMatch = searchResult?.matchedField === 'old_name';

  return (
    <article className="border-b border-slate-200 bg-white p-4 last:border-b-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="text-sm font-semibold leading-snug text-slate-900 break-words">
            {company.name}
          </h3>

          {company.oldName && (
            <p
              className={`inline-flex max-w-full items-start gap-1 rounded px-1.5 py-0.5 text-xs leading-snug ${
                isOldNameMatch
                  ? 'bg-amber-50 font-medium text-amber-900 ring-1 ring-amber-200'
                  : 'bg-slate-50 text-slate-600'
              }`}
            >
              <History className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="break-words">Formerly: {company.oldName}</span>
            </p>
          )}

          <p className="font-mono text-xs text-slate-700 break-all">
            {company.companyNumber}
          </p>
        </div>

        <StatusBadge status={company.status} />
      </div>

      {searchResult && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <MatchIndicator
            matchType={searchResult.matchType}
            label={searchResult.matchLabel}
            explanation={searchResult.explanation}
          />
        </div>
      )}

      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
        <div>
          <dt className="text-slate-500">State</dt>
          <dd className="mt-0.5 font-medium text-slate-800">{company.state}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Incorporated</dt>
          <dd className="mt-0.5 font-medium text-slate-800 tabular-nums">
            {formatDate(company.incorporated)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Capital</dt>
          <dd className="mt-0.5 font-medium text-slate-800 tabular-nums">
            {formatInrCompact(company.paidUpCapitalInr)}
          </dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={isExpanded}
        aria-controls={detailsId}
        className="mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
      >
        {isExpanded ? (
          <>
            <span>Hide details</span>
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          </>
        ) : (
          <>
            <span>View full record</span>
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>

      {isExpanded && (
        <div id={detailsId} className="mt-3">
          <CompanyDetails company={company} searchResult={searchResult} />
        </div>
      )}
    </article>
  );
}
