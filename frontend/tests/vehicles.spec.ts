import { test, expect } from '@playwright/test';

test.describe('Vehicle Form Dropdowns', () => {
  test('should load make dropdown and populate model dropdown', async ({ page }) => {
    // Enable console logging
    page.on('console', msg => {
      console.log('BROWSER LOG:', msg.type(), msg.text());
    });

    // Listen for network errors
    page.on('pageerror', error => {
      console.error('PAGE ERROR:', error.message);
    });

    // Navigate to vehicles page
    await page.goto('/vehicles');
    await page.waitForLoadState('networkidle');

    // Click Add Vehicle button
    await page.click('button:has-text("Add Vehicle")');

    // Wait for the side panel to appear
    await expect(page.locator('text=Add New Vehicle')).toBeVisible();

    // Wait a bit for the makes to load
    await page.waitForTimeout(2000);

    // Check if make dropdown has options
    const makeDropdown = page.locator('select').first();
    await expect(makeDropdown).toBeVisible();

    // Get the number of options in the make dropdown
    const makeOptions = await makeDropdown.locator('option').count();
    console.log(`Make dropdown has ${makeOptions} options`);

    // Should have more than just the placeholder
    expect(makeOptions).toBeGreaterThan(1);

    // Select Toyota from the make dropdown
    await makeDropdown.selectOption('Toyota');
    console.log('Selected Toyota');

    // Wait for models to load
    await page.waitForTimeout(3000);

    // Get the model dropdown (second select)
    const modelDropdown = page.locator('select').nth(1);
    const modelOptions = await modelDropdown.locator('option').count();
    console.log(`Model dropdown has ${modelOptions} options`);

    // Should have Toyota models
    expect(modelOptions).toBeGreaterThan(1);

    // Take a screenshot for debugging
    await page.screenshot({ path: 'vehicle-form-test.png', fullPage: true });
  });

  test('should capture console errors if any', async ({ page }) => {
    const errors: string[] = [];

    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    page.on('pageerror', error => {
      errors.push(error.message);
    });

    await page.goto('/vehicles');
    await page.click('button:has-text("Add Vehicle")');
    await page.waitForTimeout(5000);

    console.log('Errors captured:', errors);

    // Log any errors found
    if (errors.length > 0) {
      console.error('ERRORS FOUND:', errors);
    }
  });
});
