import { Fragment } from 'react';
import { ChevronDown, ChevronUp, History } from 'lucide-react';
import type { Company, SearchResult } from '../../types/company';
import { formatDate, formatInrCompact } from '../../utils/format';
import { StatusBadge } from '../common/Badge';
import { MatchIndicator } from '../search/MatchIndicator';
import { CompanyCard } from './CompanyCard';
import { CompanyDetails } from './CompanyDetails';

export interface DisplayRow {
  readonly company: Company;
  readonly searchResult?: SearchResult;
}

interface CompanyTableProps {
  rows: readonly DisplayRow[];
  hasQuery: boolean;
  expandedKeys: ReadonlySet<string>;
  onToggleExpand: (recordKey: string) => void;
}

export function CompanyTable({
  rows,
  hasQuery,
  expandedKeys,
  onToggleExpand,
}: CompanyTableProps) {
  return (
    <div className="overflow-hidden">
      {/* Desktop structured table (1024px+) */}
      <div className="hidden w-full overflow-x-auto lg:block">
        <table className="w-full table-auto border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
              <th scope="col" className="py-3 pl-4 pr-2.5">
                Company
              </th>
              <th scope="col" className="px-2.5 py-3">
                CIN / Reg. No.
              </th>
              <th scope="col" className="px-2.5 py-3">
                State
              </th>
              <th scope="col" className="px-2.5 py-3">
                Status
              </th>
              <th scope="col" className="hidden px-2.5 py-3 text-right xl:table-cell">
                Inc. / Capital
              </th>
              {hasQuery && (
                <th scope="col" className="hidden px-2.5 py-3 xl:table-cell">
                  Match
                </th>
              )}
              <th scope="col" className="w-11 py-3 pl-1 pr-3 text-right">
                <span className="sr-only">Details</span>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200 bg-white">
            {rows.map(({ company, searchResult }) => {
              const isExpanded = expandedKeys.has(company.recordKey);
              const isOldNameMatch = searchResult?.matchedField === 'old_name';
              const detailId = `desktop-details-${company.recordKey}`;
              const colSpan = hasQuery ? 7 : 6;

              return (
                <Fragment key={company.recordKey}>
                  <tr
                    className={`transition-colors hover:bg-slate-50/90 ${
                      isExpanded ? 'bg-slate-50/80' : ''
                    }`}
                  >
                    <td className="min-w-[180px] max-w-[270px] py-3.5 pl-4 pr-2.5 align-top">
                      <button
                        type="button"
                        onClick={() => onToggleExpand(company.recordKey)}
                        className="text-left text-[13px] font-semibold leading-snug text-slate-900 hover:text-blue-800"
                      >
                        {company.name}
                      </button>

                      {company.oldName && (
                        <div className="mt-1">
                          <span
                            className={`inline-flex max-w-full items-start gap-1 rounded px-1.5 py-0.5 text-[11px] leading-snug ${
                              isOldNameMatch
                                ? 'bg-amber-50 font-medium text-amber-900 ring-1 ring-amber-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <History className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="break-words">Formerly: {company.oldName}</span>
                          </span>
                        </div>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 xl:hidden">
                        <span className="tabular-nums">
                          {formatDate(company.incorporated)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700 tabular-nums">
                          {formatInrCompact(company.paidUpCapitalInr)}
                        </span>
                        {hasQuery && searchResult && (
                          <MatchIndicator
                            matchType={searchResult.matchType}
                            label={searchResult.matchLabel}
                            explanation={searchResult.explanation}
                          />
                        )}
                      </div>
                    </td>

                    <td className="px-2.5 py-3.5 align-top whitespace-nowrap">
                      <div className="font-mono text-xs font-medium text-slate-800">
                        {company.companyNumber}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {company.entityTypeLabel ?? 'Not available'}
                        {company.registrationNumber && (
                          <span className="font-mono"> · {company.registrationNumber}</span>
                        )}
                      </div>
                    </td>

                    <td className="px-2.5 py-3.5 align-top text-xs text-slate-700">
                      {company.state}
                    </td>

                    <td className="px-2.5 py-3.5 align-top whitespace-nowrap">
                      <StatusBadge status={company.status} />
                    </td>

                    <td className="hidden px-2.5 py-3.5 align-top text-right whitespace-nowrap xl:table-cell">
                      <div className="text-xs font-medium text-slate-800 tabular-nums">
                        {formatInrCompact(company.paidUpCapitalInr)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        {formatDate(company.incorporated)}
                      </div>
                    </td>

                    {hasQuery && searchResult && (
                      <td className="hidden px-2.5 py-3.5 align-top xl:table-cell">
                        <MatchIndicator
                          matchType={searchResult.matchType}
                          label={searchResult.matchLabel}
                          explanation={searchResult.explanation}
                        />
                      </td>
                    )}

                    <td className="py-3.5 pl-1 pr-3 align-top text-right">
                      <button
                        type="button"
                        onClick={() => onToggleExpand(company.recordKey)}
                        aria-expanded={isExpanded}
                        aria-controls={detailId}
                        aria-label={`${isExpanded ? 'Hide' : 'Show'} details for ${company.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-500 transition-colors hover:border-slate-200 hover:bg-white hover:text-slate-900"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr id={detailId} className="bg-slate-50/40">
                      <td colSpan={colSpan} className="px-4 py-3">
                        <CompanyDetails
                          company={company}
                          searchResult={searchResult}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile & tablet card layout (< 1024px) */}
      <div className="divide-y divide-slate-200 lg:hidden">
        {rows.map(({ company, searchResult }) => (
          <CompanyCard
            key={company.recordKey}
            company={company}
            searchResult={searchResult}
            isExpanded={expandedKeys.has(company.recordKey)}
            onToggleExpand={() => onToggleExpand(company.recordKey)}
          />
        ))}
      </div>
    </div>
  );
}
