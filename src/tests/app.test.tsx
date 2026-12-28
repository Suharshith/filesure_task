import fs from 'node:fs';
import path from 'node:path';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

const csvText = fs.readFileSync(
  path.resolve(process.cwd(), 'public/data/companies.csv'),
  'utf-8',
);

function mockFetchCsv(ok = true, body = csvText, status = 200) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok,
    status,
    statusText: ok ? 'OK' : 'Server Error',
    text: async () => body,
  } as Response);
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('App integration & keyboard interaction', () => {
  it('loads all 600 records and handles keyboard-accessible search & detail expansion', async () => {
    mockFetchCsv();
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/600 records/i)).toBeInTheDocument();
    });

    const input = screen.getByRole('combobox', { name: /search by company name/i });
    await user.type(input, 'Everline Foods Pvt Ltd');

    // Suggestions dropdown opens and supports ArrowDown + Enter
    const listbox = await screen.findByRole('listbox');
    expect(within(listbox).getByText(/Quillon Agro India Private Limited/i)).toBeInTheDocument();

    await user.keyboard('{ArrowDown}{Enter}');

    // Selecting the suggestion narrows cleanly to the exact CIN and expands details
    await waitFor(() => {
      expect(input).toHaveValue('U91543WB1991PTC100411');
    });
    expect(screen.getAllByText(/CIN structural breakdown/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Everline Foods Pvt Ltd/i).length).toBeGreaterThanOrEqual(1);
  });

  it('supports combined search and filters plus clear filters action', async () => {
    mockFetchCsv();
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/600 records/i)).toBeInTheDocument();
    });

    const input = screen.getByRole('combobox');
    await user.type(input, 'Manthan Logistics Private Limited');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByText(/5 companies/i)).toBeInTheDocument();
    });

    // Apply Telangana state filter on desktop sidebar
    const sidebar = screen.getByRole('complementary', { name: /filter companies/i });
    const telanganaCheckbox = within(sidebar).getByRole('checkbox', { name: /telangana/i });
    await user.click(telanganaCheckbox);

    await waitFor(() => {
      expect(screen.getByText(/2 companies/i)).toBeInTheDocument();
    });

    // Apply Strike Off filter -> 0 matches -> show Clear filters recovery button
    const strikeOffCheckbox = within(sidebar).getByRole('checkbox', { name: /strike off/i });
    await user.click(strikeOffCheckbox);

    await waitFor(() => {
      expect(screen.getByText(/no companies found/i)).toBeInTheDocument();
    });

    const clearFiltersBtn = screen.getByRole('button', { name: /^clear filters$/i });
    await user.click(clearFiltersBtn);

    await waitFor(() => {
      expect(screen.getByText(/5 companies/i)).toBeInTheDocument();
    });
  });

  it('shows error state and recovers when retry succeeds', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: async () => '',
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        statusText: 'OK',
        text: async () => csvText,
      } as Response);

    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/HTTP 500/i);
    });

    await user.click(screen.getByRole('button', { name: /retry loading dataset/i }));

    await waitFor(() => {
      expect(screen.getByText(/600 records/i)).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('shows typo-tolerant results and clear validation feedback for overly long input', async () => {
    mockFetchCsv();
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/600 records/i)).toBeInTheDocument();
    });

    const input = screen.getByRole('combobox');
    await user.click(screen.getByRole('button', { name: /bluepek softwre/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/close spelling match/i).length).toBeGreaterThan(0);
    });

    await user.clear(input);
    await user.click(input);
    await user.paste('a'.repeat(121));
    expect(screen.getByRole('alert')).toHaveTextContent(/maximum 120 characters/i);
  });
});
