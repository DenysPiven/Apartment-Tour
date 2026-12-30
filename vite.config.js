import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

// Baked files keep their names, so their address carries a hash: light from a browser cache must never meet newer geometry.
function bakedHash() {
  const hash = createHash('sha256')
  for (const folder of ['light', 'kitchens']) {
    const url = new URL(`./public/${folder}/`, import.meta.url)
    for (const name of readdirSync(url).sort()) hash.update(name).update(readFileSync(new URL(name, url)))
  }
  return hash.digest('hex').slice(0, 10)
}

export default defineConfig({
  base: './',
  define: { __BAKED__: JSON.stringify(bakedHash()) },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
})
