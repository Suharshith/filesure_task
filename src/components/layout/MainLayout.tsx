import type { ReactNode } from 'react';
import { AppFooter } from './AppFooter';
import { AppHeader } from './AppHeader';

interface MainLayoutProps {
  totalRecords: number;
  isLoading: boolean;
  children: ReactNode;
}

export function MainLayout({
  totalRecords,
  isLoading,
  children,
}: MainLayoutProps) {
  return (
    <div id="top" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[#0f2942] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to search results
      </a>
      <AppHeader totalRecords={totalRecords} isLoading={isLoading} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <AppFooter totalRecords={totalRecords} />
    </div>
  );
}
