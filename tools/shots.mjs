// Renders the kitchen with a local Chrome, for checking changes.
// Usage: node tools/shots.mjs [folder] [width] [height] [x,z,yaw,pitch,y] [id ...]   (shots by default)
// OPEN=1 shows every door and drawer open; COLORS='{"lower":"Brown"}' repaints parts.
import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const [folder = 'shots', w = 396, h = 297, pose = '7.9,3.3,-0.93,-0.12,1.55', ...ids] = process.argv.slice(2)
const out = resolve(folder)
mkdirSync(out, { recursive: true })
let finish
const done = new Promise((ok) => { finish = ok })
const script = `
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
  const { KITCHENS } = await import('/src/kitchens.js')
  while (!window.tour) await wait(100)
  const { camera, renderer, scene, world } = window.tour
  renderer.setAnimationLoop(null)
  const only = ${JSON.stringify(ids)}
  const [x, z, yaw, pitch, y] = [${pose}]
  for (const { id } of KITCHENS) {
    if (only.length && !only.includes(id)) continue
    await world.setKitchen(id)
    for (const [part, color] of Object.entries(${process.env.COLORS ?? '{}'})) world.dye(part, color)
    const open = ${JSON.stringify(process.env.OPEN ?? '')}
    if (open) for (const f of [...world.fronts.values(), ...world.doors.values()]) if (open !== '1' ? new RegExp(open).test(f.id) : !f.rail || f.shift[0] + f.shift[2] < 0) f.value = f.target = 1
    world.tick(performance.now() + 60000)
    renderer.setPixelRatio(2)
    renderer.setSize(${w}, ${h}, false)
    camera.aspect = ${w} / ${h}
    camera.fov = 66
    camera.clearViewOffset()
    camera.position.set(x, y, z)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    for (let i = 0; i < 60; i++) world.updateMirrors(camera, true)
    renderer.render(scene, camera)
    const c = document.createElement('canvas')
    c.width = ${w}; c.height = ${h}
    const g = c.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(renderer.domElement, 0, 0, ${w}, ${h})
    await fetch('/shot/' + id, { method: 'POST', body: c.toDataURL('image/jpeg', 0.84).split(',')[1] })
  }
  await fetch('/shot/done', { method: 'POST' })`
const server = await createServer({
  server: { port: Number(process.env.PORT ?? 5230) }, logLevel: 'error',
  plugins: [{
    name: 'shots',
    transformIndexHtml: () => [{ tag: 'script', attrs: { type: 'module' }, children: script, injectTo: 'body' }],
    configureServer(s) {
      s.middlewares.use('/shot/', (req, res) => {
      let body = ''
      req.on('data', (d) => { body += d })
      req.on('end', () => {
        const id = req.url.slice(1)
        if (id === 'done') finish()
        else writeFileSync(join(out, `${id}.jpg`), Buffer.from(body, 'base64'))
        res.end()
      })
      })
    },
  }],
})
await server.listen()
const profile = mkdtempSync(join(tmpdir(), 'shots-'))
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=900,700', server.resolvedUrls.local[0]], { stdio: 'ignore' })
const timer = setTimeout(() => { console.error('timed out'); process.exitCode = 1; finish() }, 100000)
await done
clearTimeout(timer)
chrome.kill()
await new Promise((ok) => chrome.once('exit', ok))
rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
await server.close()
