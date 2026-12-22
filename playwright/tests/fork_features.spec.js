const { test, expect } = require('@playwright/test');

const pointer_events = (locator) => locator.evaluate((el) => getComputedStyle(el).pointerEvents);

test.beforeEach(async ({ page }) => {
    await page.goto('/playwright/page.html');
});

test.describe('Popup picker', () => {
    test('takes pointer events only while open', async ({ page }) => {
        const picker = page.locator('.datepickers-container .datepicker');
        // a closed picker stays in place, hidden by opacity and pointer-events
        await expect.poll(() => pointer_events(picker)).toBe('none');

        await page.locator('#popup').focus();
        await expect(picker).toHaveClass(/(^|\s)active(\s|$)/);
        await expect.poll(() => pointer_events(picker)).toBe('auto');

        await picker.locator('.datepicker--cell-day:not(.-other-month-)', { hasText: /^15$/ }).click();
        await expect(page.locator('#popup')).not.toHaveValue('');
    });
});

test.describe('Inline picker', () => {
    test('takes clicks', async ({ page }) => {
        const picker = page.locator('#inline .datepicker');
        await expect.poll(() => pointer_events(picker)).toBe('auto');

        await picker.locator('.datepicker--cell-day:not(.-other-month-)', { hasText: /^15$/ }).click();
        await expect.poll(() => page.evaluate(() => window.inline_selected)).toEqual(['01/15/2026']);
    });
});

test.describe('update()', () => {
    test('applies a value passed with a third argument', async ({ page }) => {
        const position = await page.evaluate(() => {
            window.popup.update('position', 'top left', true);
            return window.popup.opts.position;
        });
        expect(position).toBe('top left');
    });

    test('leaves the input alone with do_not_refresh_input', async ({ page }) => {
        const input = page.locator('#popup');
        await page.evaluate(() => window.popup.selectDate(new Date(2026, 4, 10)));
        await expect(input).toHaveValue('05/10/2026');

        await input.evaluate((el) => { el.value = 'typed'; });
        await page.evaluate(() => window.popup.update('position', 'top left', true));
        await expect(input).toHaveValue('typed');

        await page.evaluate(() => window.popup.update('position', 'bottom left'));
        await expect(input).toHaveValue('05/10/2026');
    });
});
