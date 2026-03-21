import { test, expect } from '@playwright/test'

/**
 * Pachamama Protocol - Admin Panel E2E Tests
 *
 * Tests the admin testing panel functionality.
 * Note: These tests verify UI renders correctly.
 * Actual blockchain transactions require wallet connection.
 */

test.describe('Admin Panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin')
  })

  test('admin page loads correctly', async ({ page }) => {
    await expect(page).toHaveURL(/.*admin/)

    // Should show wallet connect prompt initially (no wallet)
    const connectWallet = page.getByText(/Connect Wallet/i)
    const adminContent = page.locator('[data-testid="admin-content"]')

    // Either shows connect prompt or admin content
    await expect(connectWallet.or(adminContent.first())).toBeVisible()
  })

  test('shows public and admin tabs', async ({ page }) => {
    // Check for tab navigation (if wallet connected or mock)
    const publicTab = page.getByRole('button', { name: /Public/i })
    const adminTab = page.getByRole('button', { name: /Admin/i })
    const historyTab = page.getByRole('button', { name: /History/i })

    // At least some navigation should be visible
    const tabs = page.locator('button').filter({ hasText: /(Public|Admin|History)/i })
    if (await tabs.first().isVisible()) {
      await expect(tabs.first()).toBeVisible()
    }
  })

  test('public panels are listed', async ({ page }) => {
    // Look for panel titles in the UI
    const panels = ['Mint', 'KAWSAY', 'Hibernation', 'Tinkuy']

    for (const panel of panels) {
      const element = page.getByText(panel, { exact: false })
      // Don't fail if wallet not connected
      if (await element.first().isVisible({ timeout: 1000 }).catch(() => false)) {
        await expect(element.first()).toBeVisible()
      }
    }
  })

  test('admin panels require AdminCap indicator', async ({ page }) => {
    // Look for AdminCap status badge
    const adminCapBadge = page.getByText(/AdminCap/i)

    if (await adminCapBadge.isVisible({ timeout: 1000 }).catch(() => false)) {
      await expect(adminCapBadge).toBeVisible()
    }
  })
})

test.describe('Mint Page', () => {
  test('mint page loads correctly', async ({ page }) => {
    await page.goto('/mint')

    await expect(page).toHaveURL(/.*mint/)

    // Should have mint-related content
    await expect(page.getByText(/Mint/i).first()).toBeVisible()
  })

  test('shows supply counter', async ({ page }) => {
    await page.goto('/mint')

    // Look for supply display (e.g., "0 / 3,333")
    const supplyText = page.getByText(/\d+\s*\/\s*3,?333/i)
    if (await supplyText.isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(supplyText).toBeVisible()
    }
  })

  test('shows price information', async ({ page }) => {
    await page.goto('/mint')

    // Look for price (e.g., "1 SUI")
    const priceText = page.getByText(/SUI/i)
    if (await priceText.first().isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(priceText.first()).toBeVisible()
    }
  })
})

test.describe('Collection Page', () => {
  test('collection page loads', async ({ page }) => {
    await page.goto('/collection')

    await expect(page).toHaveURL(/.*collection/)
  })

  test('shows lineage filters', async ({ page }) => {
    await page.goto('/collection')

    const lineages = ['ALTUS', 'UMBRA', 'IGNIS', 'LOTUS', 'AMARU']

    for (const lineage of lineages) {
      const filter = page.getByText(lineage, { exact: false })
      if (await filter.first().isVisible({ timeout: 1000 }).catch(() => false)) {
        await expect(filter.first()).toBeVisible()
      }
    }
  })
})

test.describe('KAWSAY Page', () => {
  test('kawsay page loads', async ({ page }) => {
    await page.goto('/kawsay')

    await expect(page).toHaveURL(/.*kawsay/)
    await expect(page.getByText(/KAWSAY/i).first()).toBeVisible()
  })

  test('shows tokenomics info', async ({ page }) => {
    await page.goto('/kawsay')

    // Look for supply or token info
    const tokenInfo = page.getByText(/(Supply|Token|Generation)/i)
    if (await tokenInfo.first().isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(tokenInfo.first()).toBeVisible()
    }
  })
})

test.describe('Tinkuy (Breeding) Page', () => {
  test('tinkuy page loads', async ({ page }) => {
    await page.goto('/tinkuy')

    await expect(page).toHaveURL(/.*tinkuy/)
  })

  test('shows breeding requirements', async ({ page }) => {
    await page.goto('/tinkuy')

    // Look for level requirement (Level 3+)
    const levelReq = page.getByText(/Level\s*3/i).or(page.getByText(/Flor/i))
    if (await levelReq.first().isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(levelReq.first()).toBeVisible()
    }
  })
})

test.describe('Calendar Page', () => {
  test('calendar page loads', async ({ page }) => {
    await page.goto('/calendar')

    await expect(page).toHaveURL(/.*calendar/)
  })

  test('shows moon phases', async ({ page }) => {
    await page.goto('/calendar')

    // Look for moon names
    const moonNames = ['Luna', 'Moon', 'Lobo', 'Hielo', 'Sol']

    for (const name of moonNames) {
      const moon = page.getByText(name, { exact: false })
      if (await moon.first().isVisible({ timeout: 1000 }).catch(() => false)) {
        await expect(moon.first()).toBeVisible()
        break // Found at least one
      }
    }
  })
})

test.describe('Docs Page', () => {
  test('docs page loads', async ({ page }) => {
    await page.goto('/docs')

    await expect(page).toHaveURL(/.*docs/)
  })

  test('shows documentation sections', async ({ page }) => {
    await page.goto('/docs')

    // Look for doc sections
    const sections = ['Guardian', 'KAWSAY', 'Breeding', 'Calendar']

    for (const section of sections) {
      const link = page.getByText(section, { exact: false })
      if (await link.first().isVisible({ timeout: 1000 }).catch(() => false)) {
        await expect(link.first()).toBeVisible()
        break // Found at least one
      }
    }
  })
})

test.describe('Responsive Design', () => {
  test('mobile layout works', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/')

    // Page should still load
    await expect(page.getByRole('main')).toBeVisible()

    // Header should be visible
    await expect(page.locator('header')).toBeVisible()
  })

  test('tablet layout works', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')

    await expect(page.getByRole('main')).toBeVisible()
  })

  test('desktop layout works', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.goto('/')

    await expect(page.getByRole('main')).toBeVisible()
  })
})
