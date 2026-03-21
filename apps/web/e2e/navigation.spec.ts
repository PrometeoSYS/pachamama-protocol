import { test, expect } from '@playwright/test'

test.describe('Navigation', () => {
  test('homepage loads correctly', async ({ page }) => {
    await page.goto('/')

    // Check title
    await expect(page).toHaveTitle(/Pachamama/)

    // Check header elements
    await expect(page.locator('header')).toBeVisible()

    // Check main content
    await expect(page.getByRole('main')).toBeVisible()
  })

  test('can navigate to mint page', async ({ page }) => {
    await page.goto('/')

    // Click mint link
    await page.click('text=Mint')

    // Verify navigation
    await expect(page).toHaveURL(/.*mint/)
    await expect(page.getByText(/Mint Guardian/i)).toBeVisible()
  })

  test('can navigate to collection page', async ({ page }) => {
    await page.goto('/')

    // Click collection link
    await page.click('text=Collection')

    // Verify navigation
    await expect(page).toHaveURL(/.*collection/)
    await expect(page.getByText(/Collection Gallery/i)).toBeVisible()
  })

  test('can navigate to kawsay page', async ({ page }) => {
    await page.goto('/')

    // Click kawsay link
    await page.click('text=KAWSAY')

    // Verify navigation
    await expect(page).toHaveURL(/.*kawsay/)
    await expect(page.getByText(/KAWSAY/i)).toBeVisible()
  })

  test('can navigate to calendar page', async ({ page }) => {
    await page.goto('/')

    // Click calendar link
    await page.click('text=Calendar')

    // Verify navigation
    await expect(page).toHaveURL(/.*calendar/)
    await expect(page.getByText(/Sacred Calendar/i)).toBeVisible()
  })

  test('can navigate to tinkuy page', async ({ page }) => {
    await page.goto('/')

    // Click tinkuy link
    await page.click('text=Tinkuy')

    // Verify navigation
    await expect(page).toHaveURL(/.*tinkuy/)
  })

  test('can navigate to docs page', async ({ page }) => {
    await page.goto('/')

    // Click docs link
    await page.click('text=Docs')

    // Verify navigation
    await expect(page).toHaveURL(/.*docs/)
  })

  test('mobile menu works', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })

    await page.goto('/')

    // Open mobile menu
    const menuButton = page.locator('[aria-label*="menu"]').or(page.locator('button').filter({ hasText: /☰|menu/i }))
    if (await menuButton.isVisible()) {
      await menuButton.click()

      // Check menu items are visible
      await expect(page.getByText(/Mint/i)).toBeVisible()
    }
  })
})
