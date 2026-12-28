# FileSure — Intelligent Company Search Platform

A static-first, typo-tolerant corporate discovery platform built for Chartered Accountants (CAs), legal professionals, compliance teams, and researchers. It indexes a static 600-record Indian company CSV dataset entirely client-side — with zero backend, zero login, and zero paid APIs.

> **Disclaimer:** This project uses a fictional sample dataset (`companies.csv`) provided for demonstration and evaluation purposes.

---

## Key Capabilities

- **Hybrid Deterministic Search Engine** (pure TypeScript, independent of React):
  - Exact 21-character **CIN** lookup (case-, space-, and hyphen-insensitive).
  - Exact **6-digit registration suffix** lookup (parsed from CIN).
  - **Partial identifier** substring search (e.g., `DL2019PLC`, `1004`).
  - **Exact normalized current-name** lookup (expands `Pvt Ltd` ↔ `Private Limited`, handles punctuation such as `(India)` vs. `India`, `&` ↔ `and`).
  - **Previous-name discovery** (finds renamed companies even when an `old_name` collides with another firm's current name).
  - **Adaptive Fuse.js typo tolerance** with separate indexes for current names and previous names, length-aware fuzzy thresholds, and a brand-similarity guard.
  - **Meaningful token-overlap fallback** ignoring legal boilerplate (`Private`, `Limited`, `India`).
- **Clear Disambiguation**: Every row displays the current legal name, highlighted former name (`Formerly:`), CIN, registration suffix, state, incorporation year/date, paid-up capital (INR), status (icon + text, never color alone), and a deterministic match label + explanation.
- **No Fabricated Percentages**: Ranking scores remain internal and calibrated; users see clear rule-based explanations (e.g., *"Close spelling match in the current company name."*).
- **Combined Filtering & Sorting**: Dynamically populated **State / UT**, **Company Status**, and CIN-derived **Entity Type** (`Private Limited` / `Public Limited`) filters work simultaneously with search, active filter chips, and deterministic sorting.
- **Responsive & Accessible (WCAG 2.2 AA)**: Desktop data table, single-column mobile cards (≥ 44px touch targets), mobile filter drawer, keyboard navigation (`/` to focus, `↑`/`↓`/`Enter`/`Esc`), visible focus rings, screen-reader live regions, and `prefers-reduced-motion` support.

---

## Technology Stack

- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS 4, Lucide React
- **Search:** Fuse.js 7 + custom deterministic multi-tier ranking engine
- **Data:** PapaParse 5 loading `public/data/companies.csv` (original `companies.csv` preserved untouched)
- **Testing:** Vitest, React Testing Library, Playwright (Chromium across 360px–1440px)
- **Deployment:** Static build compatible with Vercel (`vercel.json`) and Netlify (`netlify.toml`)

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Run local Vite dev server |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm test` | Run Vitest unit & component tests |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run build` | Typecheck and build static production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run test:e2e` | Run Playwright browser E2E & responsive checks against preview build |
| `npm run test:all` | Run typecheck, unit tests, production build, and Playwright E2E |

---

## Architecture Overview

```text
public/data/companies.csv      # Unmodified copy served as static asset (./data/companies.csv)
src/
├── config/searchConfig.ts     # Centralized weights, tiers, thresholds, limits, example queries
├── types/company.ts           # Strict TypeScript interfaces for CSV, search, and filters
├── utils/
│   ├── normalize.ts           # Legal suffix, punctuation, core-name & identifier normalization
│   ├── validation.ts          # CIN parsing, identifier classification & query validation
│   ├── format.ts              # Indian INR grouping, Crore/Lakh formatting, UTC-safe dates
│   └── matchExplanation.ts    # Human-readable deterministic match labels & explanations
├── services/
│   ├── csvService.ts          # PapaParse ingestion, duplicate CIN detection, quality report
│   ├── rankingService.ts      # Tiered comparator, deduplication, deterministic sorting
│   ├── filterService.ts       # Pure multi-facet filtering & dynamic facet extraction
│   └── searchService.ts       # CompanySearchEngine (exact + prefix + Fuse.js + tokens)
├── hooks/
│   ├── useCompanies.ts        # Async CSV fetch with abort & retry
│   ├── useCompanySearch.ts    # Debounced search, prebuilt index, suggestions, local history
│   └── useFilters.ts          # Multi-select State, Status & Entity Type filter state
├── components/
│   ├── layout/                # AppHeader, AppFooter, MainLayout
│   ├── search/                # SearchBar, SearchSuggestions, SearchHistory, MatchIndicator
│   ├── filters/               # FilterPanel (sidebar + mobile drawer), StateFilter, StatusFilter
│   ├── results/               # ResultsHeader, CompanyTable, CompanyCard, CompanyDetails, EmptyState, NoResults
│   └── common/                # Badge/StatusBadge, Skeleton, ErrorState, Pagination
└── tests/                     # Vitest unit & React Testing Library integration tests
e2e/app.spec.ts                # Playwright E2E, keyboard, and 360px–1440px overflow tests
```

---

## Search Ranking Tiers

Every match is assigned an explicit tier (lower wins) so fuzzy hits can never outrank exact identifiers or names. Fuse.js scores (`0` = best, `1` = worst) are inverted via `1 - fuseScore` before weighting:

| Tier | Match Rule | Base Weight | Description |
|---:|---|---:|---|
| 1 | `exact_cin` / `exact_reg_number` | 1.00 / 0.99 | Exact 21-char CIN or 6-digit registration suffix |
| 2 | `exact_name` | 0.95 | Exact current name (+0.03 raw literal bonus for `(India)` vs `India`) |
| 3 | `exact_old_name` | 0.88 | Exact former name (after `Pvt Ltd` ↔ `Private Limited` normalization) |
| 4 | `prefix_name` | 0.84 | Current name prefix or exact core brand+sector match |
| 5 | `partial_identifier` / `prefix_old_name` | 0.78 / 0.76 | Substring inside CIN or former-name prefix |
| 6 | `fuzzy_name` | 0.74 | Adaptive Fuse.js typo match on current core name |
| 7 | `fuzzy_old_name` | 0.68 | Adaptive Fuse.js typo match on former core name |
| 8 | `token_name` | 0.64 | Meaningful token overlap on current name (skipped on exact hits) |
| 9 | `token_old_name` | 0.58 | Meaningful token overlap on former name (skipped on exact hits) |

**Deterministic tie-breaking:** `tier` (asc) → `calibratedScore` (desc) → `rawExactBonus` (desc) → `name` (asc) → `incorporationYear` (asc) → `companyNumber` (asc).

**Live tuning:** Edit `src/config/searchConfig.ts` to adjust weights, Fuse thresholds, minimum score cutoffs, debounce timing, pagination size, or example searches without touching UI components.

---

## Dataset Summary (Audited)

- **600 records** across 7 CSV columns: `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`.
- **600 unique CINs** (all unlisted `U`; 506 `PTC` Private Limited, 94 `PLC` Public Limited).
- **132 duplicate exact name groups** covering 308/600 rows (including 28 duplicate `(name, state)` groups and 8 duplicate `(name, state, status)` groups).
- **90 records with `old_name`** (15.0%; 510 empty). 53/90 overlap with another company's normalized current name; 35/90 use `Pvt Ltd`.
- **10 states/UTs** and **4 statuses** (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`).

---

## Deployment

Both `vercel.json` and `netlify.toml` are preconfigured, and Vite builds with `base: './'` so `./data/companies.csv` resolves safely on root or subpath deployments.

- **Vercel:** Import the GitHub repository → Framework preset **Vite** → Build command `npm run build` → Output directory `dist`.
- **Netlify:** Import the GitHub repository → Netlify reads `netlify.toml` automatically (`npm run build`, publish `dist`).

No environment variables, backend services, or API keys are required.

---

## Known Limitations

- The sample dataset contains only CIN-registered unlisted companies (`PTC` / `PLC`); LLPIN queries are validated and explicitly reported as absent rather than returning misleading partial matches.
- Client-side Fuse.js indexing is optimized for datasets in the hundreds to low thousands of records; for millions of rows, a server-side search engine (e.g., Meilisearch, Typesense, or OpenSearch) would be recommended.
- `old_name` is missing for 85% (510/600) of records and is displayed gracefully as `Not available` in expanded details.
