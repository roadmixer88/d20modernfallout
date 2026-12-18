import { fileURLToPath } from 'node:url'
import { defineConfig, normalizePath } from 'vite'
import { sheetInputs, sheetRecords } from './packages/compendium/sheet-records.js'

const compendium = new URL('./packages/compendium/', import.meta.url)
const readerPath = reader => normalizePath(fileURLToPath(new URL(reader, compendium)))
const rules = normalizePath(fileURLToPath(new URL('./rules/', import.meta.url)))

// A separate module ID lets a full bundle and its sheet projection coexist.
// Vite still reads and watches the original JSON, then handles serialization.
const sheetData = {
  name: 'sheet-data',
  apply: 'build',
  enforce: 'pre',
  resolveId(source, importer) {
    if (!source.startsWith('../../rules/')) return
    const file = source.slice('../../rules/'.length)
    if (sheetInputs[file]?.readers.some(reader => importer === readerPath(reader))) {
      return rules + file + '?sheet'
    }
  },
  transform(source, id) {
    if (!id.startsWith(rules) || !id.endsWith('.json?sheet')) return
    const file = id.slice(rules.length, -'?sheet'.length)
    return JSON.stringify(sheetRecords(file, JSON.parse(source)))
  },
}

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
  plugins: [sheetData, { name: 'manual-index', configureServer: manualIndex, configurePreviewServer: manualIndex }],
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
          if (['future-tech-player-advanced-gear', 'core-vital-statistics', 'past-armor', 'apocalypse-player-equipment-travel', 'future-player-gear-pl7-8']
            .some(name => id.endsWith('/converted/' + name + '.json'))) return
          if (id.startsWith(rules + 'converted/') && /\.json(\?sheet)?$/.test(id)) return 'rules-compendium'
        },
      },
    },
  },
  server: {
    proxy: { '/api': 'http://127.0.0.1:3001' },
  },
})
