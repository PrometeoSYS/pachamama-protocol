import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://pachamamaprotocol.com'

  // Static pages
  const staticPages = [
    '',
    '/mint',
    '/collection',
    '/marketplace',
    '/kawsay',
    '/tinkuy',
    '/calendar',
    '/docs',
  ]

  return staticPages.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : route === '/mint' ? 0.9 : 0.8,
  }))
}
