import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Vite's development server falls back to the sheet for directory URLs in public/.
function manualIndex(server) {
  server.middlewares.use((request, response, next) => {
    const url = new URL(request.url, 'http://localhost')
    if (url.pathname === '/compendium') {
      response.writeHead(302, { Location: '/compendium/' + url.search })
      return response.end()
    }
    if (url.pathname === '/compendium/') request.url = '/compendium/index.html' + url.search
    next()
  })
}

export default defineConfig({
  plugins: [{ name: 'manual-index', configureServer: manualIndex, configurePreviewServer: manualIndex }],
  root: fileURLToPath(new URL('./apps/web', import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL('./dist', import.meta.url)),
    emptyOutDir: true,
    // A failed CSS preload stays cached by Vite on retry. Keep the small
    // stylesheet together so deferred screens never reopen without styles.
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/rules/converted/') && id.endsWith('.json')) return 'rules-compendium'
        },
      },
    },
  },
  server: {
    proxy: { '/api': 'http://127.0.0.1:3001' },
  },
})
