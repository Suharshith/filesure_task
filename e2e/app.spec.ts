import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 360, height: 800, name: 'mobile-360' },
  { width: 390, height: 844, name: 'mobile-390' },
  { width: 768, height: 1024, name: 'tablet-768' },
  { width: 1024, height: 768, name: 'laptop-1024' },
  { width: 1440, height: 900, name: 'desktop-1440' },
];

test.describe('FileSure Company Search E2E', () => {
  test('loads cleanly with zero console errors and indexes all 600 records', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('600 records')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /search indian company records/i }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('executes exact, typo, previous-name, CIN, and combined filter workflows', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByText('600 records')).toBeVisible();

    const searchInput = page.getByRole('combobox', { name: /search by company name/i });

    // Keyboard shortcut "/" focuses search box
    await page.locator('body').click({ position: { x: 10, y: 10 } });
    await page.keyboard.press('/');
    await expect(searchInput).toBeFocused();

    // Typo-tolerant search
    await searchInput.fill('Bluepek Softwre');
    await searchInput.press('Enter');
    await expect(
      page.getByRole('cell', { name: /close spelling match/i }).first(),
    ).toBeVisible();

    // Previous name discovery
    await searchInput.fill('Everline Foods Pvt Ltd');
    await searchInput.press('Enter');
    await expect(
      page.getByRole('button', { name: /Quillon Agro India Private Limited/i }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole('cell', { name: /previous name match/i }).first(),
    ).toBeVisible();

    // Exact CIN lookup & expand detail panel
    await searchInput.fill('U75355DL2019PLC103562');
    await searchInput.press('Enter');
    await expect(page.getByText('1 company')).toBeVisible();
    await page.getByRole('button', { name: /show details for Girnar Infra/i }).click();
    await expect(
      page.locator('#desktop-details-U75355DL2019PLC103562').getByText(/CIN structural breakdown/i),
    ).toBeVisible();

    // Duplicate company name disambiguation + combined filter
    await searchInput.fill('Manthan Logistics Private Limited');
    await searchInput.press('Enter');
    await expect(page.getByText(/5 companies/i)).toBeVisible();

    const sidebar = page.getByRole('complementary', { name: /filter companies/i });
    await sidebar.getByRole('checkbox', { name: /telangana/i }).click();
    await expect(page.getByText(/2 companies/i)).toBeVisible();

    // No horizontal overflow at desktop
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });

  for (const vp of VIEWPORTS) {
    test(`renders without horizontal overflow at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(page.getByText('600 records')).toBeVisible();

      // Test starting state
      let overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);

      // Test results view with cards (mobile) or table (desktop)
      const searchInput = page.getByRole('combobox', { name: /search by company name/i });
      await searchInput.fill('Manthan Logistics Private Limited');
      await searchInput.press('Enter');
      await expect(page.getByText(/5 companies/i)).toBeVisible();

      overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);

      if (vp.width < 768) {
        const expandBtn = page.getByRole('button', { name: /view full record/i }).first();
        await expect(expandBtn).toBeVisible();
        const box = await expandBtn.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(40);
      }

      if (vp.name === 'mobile-390' || vp.name === 'desktop-1440') {
        await page.screenshot({
          path: `test-results/screenshot-${vp.name}.png`,
          fullPage: true,
        });
      }
    });
  }

  test('mobile filter drawer opens, filters results, and closes cleanly', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByText('600 records')).toBeVisible();

    await page.getByRole('button', { name: /filter records/i }).click();
    const dialog = page.getByRole('dialog', { name: /filter companies/i });
    await expect(dialog).toBeVisible();

    await dialog.getByRole('checkbox', { name: /maharashtra/i }).click();
    await dialog.getByRole('button', { name: /show results/i }).click();

    await expect(dialog).not.toBeVisible();
    await expect(page.getByText('60 companies indexed')).toBeVisible();
  });
});
