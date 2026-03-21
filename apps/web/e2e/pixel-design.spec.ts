import { test, expect } from '@playwright/test'

test.describe('Pixel Art Design', () => {
  test('pixel font loads correctly', async ({ page }) => {
    await page.goto('/')

    // Check that pixel font is applied
    const heading = page.locator('h1').first()
    const fontFamily = await heading.evaluate((el) => {
      return window.getComputedStyle(el).fontFamily
    })

    expect(fontFamily.toLowerCase()).toContain('press start')
  })

  test('pixel borders are visible on cards', async ({ page }) => {
    await page.goto('/collection')

    // Wait for content to load
    await page.waitForLoadState('networkidle')

    // Check for pixel-style borders (4px solid borders, no border-radius)
    const card = page.locator('[class*="border-4"]').first()
    if (await card.isVisible()) {
      const borderRadius = await card.evaluate((el) => {
        return window.getComputedStyle(el).borderRadius
      })

      // Pixel design should have 0 or very small border radius
      expect(parseFloat(borderRadius)).toBeLessThanOrEqual(4)
    }
  })

  test('images render with pixelated style', async ({ page }) => {
    await page.goto('/collection')

    await page.waitForLoadState('networkidle')

    // Check for image-rendering: pixelated
    const image = page.locator('img').first()
    if (await image.isVisible()) {
      const imageRendering = await image.evaluate((el) => {
        return window.getComputedStyle(el).imageRendering
      })

      expect(['pixelated', 'crisp-edges', '-webkit-crisp-edges']).toContain(imageRendering)
    }
  })

  test('color palette uses Andean Earth colors', async ({ page }) => {
    await page.goto('/')

    // Check that the page uses dark background
    const body = page.locator('body')
    const bgColor = await body.evaluate((el) => {
      return window.getComputedStyle(el).backgroundColor
    })

    // Should be a dark color (RGB values all < 50)
    const rgbMatch = bgColor.match(/\d+/g)
    if (rgbMatch) {
      const [r, g, b] = rgbMatch.map(Number)
      expect(r).toBeLessThan(50)
      expect(g).toBeLessThan(50)
      expect(b).toBeLessThan(50)
    }
  })

  test('buttons have pixel drop shadow effect', async ({ page }) => {
    await page.goto('/mint')

    await page.waitForLoadState('networkidle')

    // Find a button
    const button = page.locator('button').filter({ hasText: /mint|connect/i }).first()
    if (await button.isVisible()) {
      const boxShadow = await button.evaluate((el) => {
        return window.getComputedStyle(el).boxShadow
      })

      // Should have some box shadow (pixel-style drop shadow)
      expect(boxShadow).not.toBe('none')
    }
  })
})
