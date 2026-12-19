import type { MetadataRoute } from 'next'
import { brand } from '@/config/brand'

// Web app manifest. Colors are the cream background and ink text tokens in globals.css (manifests can't read CSS variables).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.appName,
    short_name: brand.appName,
    description: brand.tagline,
    start_url: '/',
    display: 'standalone',
    background_color: '#FFF8F1',
    theme_color: '#FFF8F1',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon1.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon2.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
