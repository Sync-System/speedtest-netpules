import fs from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// The content pages only exist as files after a build, so render them on request
// in development.
function contentPages(): Plugin {
  return {
    name: 'content-pages',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const slug = (req.url ?? '').split('?')[0].slice(1)
        if (!/^[a-z0-9-]+$/.test(slug)) return next()
        try {
          const { PAGES, renderPage } = await server.ssrLoadModule('/src/prerender.tsx')
          const page = PAGES.find((p: { slug: string }) => p.slug === slug)
          if (!page) return next()
          res.setHeader('Content-Type', 'text/html')
          const [script] = fs.readFileSync('index.html', 'utf8').match(/<script>[^]*?<\/script>/)!
          res.end(renderPage(page, `${script}<link rel="stylesheet" href="/src/index.css" />`))
        } catch (err) {
          next(err)
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), contentPages()],
  server: {
    port: 5173,
    strictPort: true,
    // Points at the Cloudflare Worker (npm run dev -w worker) by default, since
    // that's what production uses. Set API_PROXY=http://localhost:8787 to
    // develop against the Express server in ../server instead.
    proxy: {
      '/api': process.env.API_PROXY || 'http://localhost:8788',
    },
  },
  build: {
    // Phones that no longer get updates: iOS 15 and 16, Android 6 to 9.
    target: ['chrome99', 'safari15.4', 'firefox100'],
    cssMinify: true,
    // Its helper code is of no use here: the app is a single file.
    modulePreload: false,
    reportCompressedSize: false,
    // Vite inlines small assets as base64 data: URIs by default. Our CSP's
    // font-src is 'self' only (no data:), so any font weight small enough to
    // qualify was getting silently blocked by the browser instead of loading
    // — real requests, real font files, just never rendered. Every font
    // asset is now always emitted as its own file, which font-src 'self'
    // already allows, without loosening the CSP to admit data: URIs.
    assetsInlineLimit: 0,
  },
})
