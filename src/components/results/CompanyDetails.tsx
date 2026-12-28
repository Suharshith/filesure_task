import { useState } from 'react';
import { Check, Copy, History, Info } from 'lucide-react';
import type { Company, SearchResult } from '../../types/company';
import { displayOrFallback, formatDate, formatInrFull } from '../../utils/format';

interface CompanyDetailsProps {
  company: Company;
  searchResult?: SearchResult;
}

export function CompanyDetails({ company, searchResult }: CompanyDetailsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCin = async () => {
    try {
      await navigator.clipboard.writeText(company.companyNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/80 p-4 text-sm">
      {searchResult && (
        <div className="flex items-start gap-2.5 rounded-md border border-blue-100 bg-blue-50/70 px-3 py-2.5 text-xs text-blue-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <p className="font-semibold">{searchResult.matchLabel}</p>
            <p className="text-blue-900">{searchResult.explanation}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Corporate Identity Number (CIN)
          </dt>
          <dd className="mt-1 flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-slate-900">
              {displayOrFallback(company.companyNumber)}
            </span>
            {company.companyNumber && (
              <button
                type="button"
                onClick={handleCopyCin}
                aria-label={`Copy CIN ${company.companyNumber}`}
                className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Previous Company Name
          </dt>
          <dd className="mt-1 flex items-center gap-1.5 text-xs text-slate-800">
            {company.oldName ? (
              <>
                <History className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
                <span className="font-medium">{company.oldName}</span>
              </>
            ) : (
              <span className="text-slate-500">Not available</span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Date of Incorporation
          </dt>
          <dd className="mt-1 text-xs font-medium text-slate-800 tabular-nums">
            {formatDate(company.incorporated)}
          </dd>
        </div>

        <div>
          <dt className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Paid-up Capital (INR)
          </dt>
          <dd className="mt-1 text-xs font-medium text-slate-800 tabular-nums">
            {formatInrFull(company.paidUpCapitalInr)}
          </dd>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-3">
        <p className="mb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          CIN structural breakdown
        </p>
        <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
          <div>
            <dt className="text-slate-500">Listing</dt>
            <dd className="mt-0.5 font-medium text-slate-800">
              {displayOrFallback(company.listingStatus)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Entity Type</dt>
            <dd className="mt-0.5 font-medium text-slate-800">
              {company.entityTypeLabel
                ? `${company.entityTypeLabel} (${company.entityTypeCode})`
                : 'Not available'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">State Code</dt>
            <dd className="mt-0.5 font-mono font-medium text-slate-800">
              {displayOrFallback(company.cinStateCode)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">NIC Code</dt>
            <dd className="mt-0.5 font-mono font-medium text-slate-800">
              {displayOrFallback(company.cinNicCode)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Registration No.</dt>
            <dd className="mt-0.5 font-mono font-medium text-slate-800">
              {displayOrFallback(company.registrationNumber)}
            </dd>
          </div>
        </dl>
      </div>

      {company.isDuplicateCin && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Note: Another row in the source CSV shares this company number. Both records are preserved.
        </p>
      )}
    </div>
  );
}
