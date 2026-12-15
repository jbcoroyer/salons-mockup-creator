/**
 * Preuve hub : ouvre l’éditeur, capture vignette WebGL, revient au hub, screenshot.
 * Usage: node scripts/hub-thumb-screenshot.mjs
 */
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const OUT =
  process.env.HUB_SHOT_OUT ||
  path.join(
    process.env.USERPROFILE || '',
    'AppData/Local/Cursor/AgentStores/cursor_agent_stores/bc-8b561f13-95f4-4319-9700-0a05fa6bc79b/files/media/project-thumbnails/hub-real-thumbnails.png',
  )

const CHROME =
  process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const BASE = process.env.APP_URL || 'http://localhost:5173'

async function main() {
  const require = createRequire(import.meta.url)
  let puppeteer
  try {
    puppeteer = require('puppeteer-core')
  } catch {
    console.error('Installing puppeteer-core…')
    const { execSync } = await import('node:child_process')
    execSync('npm install --no-save puppeteer-core@23', {
      stdio: 'inherit',
      cwd: path.resolve(import.meta.dirname, '..'),
    })
    puppeteer = require('puppeteer-core')
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--use-gl=angle',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
      '--window-size=1400,900',
    ],
    defaultViewport: { width: 1400, height: 900 },
  })

  const page = await browser.newPage()
  page.setDefaultTimeout(90000)

  // Éditeur + démo mobilier pour une scène riche
  await page.goto(`${BASE}/?editor&demoFurniture=1`, {
    waitUntil: 'networkidle0',
  })

  // Attendre canvas WebGL
  await page.waitForSelector('canvas', { timeout: 60000 })
  await new Promise((r) => setTimeout(r, 4500))

  // Capturer vignette via les modules exposés… on passe par le bouton Accueil
  // Cherche un bouton / lien retour hub
  // Laisser ThumbnailCaptureSync écrire la vignette WebGL
  await new Promise((r) => setTimeout(r, 2500))

  const hubClicked = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')]
    const home = buttons.find((b) => {
      const t =
        (b.textContent || '') +
        (b.getAttribute('title') || '') +
        (b.getAttribute('aria-label') || '')
      return /accueil/i.test(t)
    })
    if (home) {
      home.click()
      return 'title'
    }
    const svgHome = document.querySelector(
      'button svg.lucide-house, button svg.lucide-home',
    )
    if (svgHome?.closest('button')) {
      svgHome.closest('button').click()
      return 'icon'
    }
    return false
  })
  console.log('hubClicked', hubClicked)

  if (!hubClicked) {
    // Forcer vue hub via reload sans ?editor après avoir laissé l’autosave
    await new Promise((r) => setTimeout(r, 2000))
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' })
  } else {
    await new Promise((r) => setTimeout(r, 2500))
  }

  await page.waitForFunction(
    () => {
      const imgs = [...document.querySelectorAll('main img')]
      return imgs.some((img) => img.src.startsWith('blob:') && img.naturalWidth > 40)
    },
    { timeout: 45000 },
  ).catch(() => null)

  await new Promise((r) => setTimeout(r, 800))
  await mkdir(path.dirname(OUT), { recursive: true })
  await page.screenshot({ path: OUT, fullPage: false })
  console.log('WROTE', OUT)
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
