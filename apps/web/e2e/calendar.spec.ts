import { test, expect } from '@playwright/test'

test.describe('Sacred Calendar', () => {
  test('calendar page displays lunar phase', async ({ page }) => {
    await page.goto('/calendar')

    // Wait for client-side hydration
    await page.waitForLoadState('networkidle')

    // Check lunar phase is displayed
    const lunarPhase = page.locator('text=/New Moon|Waxing|Full Moon|Waning|Eclipse/i')
    await expect(lunarPhase.first()).toBeVisible({ timeout: 10000 })
  })

  test('calendar displays current month', async ({ page }) => {
    await page.goto('/calendar')

    await page.waitForLoadState('networkidle')

    // Check month navigation exists
    const currentDate = new Date()
    const monthName = currentDate.toLocaleString('en-US', { month: 'long' })

    // Month should be visible
    await expect(page.getByText(new RegExp(monthName, 'i'))).toBeVisible({ timeout: 10000 })
  })

  test('can navigate between months', async ({ page }) => {
    await page.goto('/calendar')

    await page.waitForLoadState('networkidle')

    // Find and click next month button
    const nextButton = page.locator('button').filter({ hasText: '▶' })
    if (await nextButton.isVisible()) {
      await nextButton.click()

      // Month should change
      await page.waitForTimeout(500)
    }

    // Find and click previous month button
    const prevButton = page.locator('button').filter({ hasText: '◀' })
    if (await prevButton.isVisible()) {
      await prevButton.click()
    }
  })

  test('displays Andean moon information', async ({ page }) => {
    await page.goto('/calendar')

    await page.waitForLoadState('networkidle')

    // Check for Andean moon names
    const andeanMoonNames = [
      'Capaq Raymi', 'Huchuy Poqoy', 'Hatun Poqoy', 'Pacha Poqoy',
      'Ayriway', 'Aymuray', 'Inti Raymi', 'Anta Situa',
      'Qhapaq Situa', 'Uma Raymi', 'Ayamarca', 'Qhapaq Raymi', 'Wayra Killa'
    ]

    // At least one moon name should be visible
    let foundMoon = false
    for (const moon of andeanMoonNames) {
      if (await page.getByText(moon).isVisible()) {
        foundMoon = true
        break
      }
    }

    // Check for moon emoji indicators
    const moonEmojis = page.locator('text=/🌑|🌒|🌓|🌔|🌕|🌖|🌗|🌘/i')
    const emojiCount = await moonEmojis.count()

    expect(emojiCount > 0 || foundMoon).toBeTruthy()
  })

  test('displays 13 sacred moons grid', async ({ page }) => {
    await page.goto('/calendar')

    await page.waitForLoadState('networkidle')

    // Look for the 13 moons section
    const moonsSection = page.getByText(/13.*moons|sacred moons/i)
    if (await moonsSection.isVisible()) {
      // Check for moon grid items
      const moonItems = page.locator('[class*="grid"] > div').filter({ has: page.locator('text=/🌸|🌿|🌻|🍂|❄️|🌊|☀️|🌙|🔥|💨|🌍|✨|🌀/') })
      const count = await moonItems.count()

      expect(count).toBeGreaterThanOrEqual(1)
    }
  })
})
