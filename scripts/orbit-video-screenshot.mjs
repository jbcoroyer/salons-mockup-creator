/**
 * Preuve UI : dialogue Vidéo orbit ouvert.
 * Usage: node scripts/orbit-video-screenshot.mjs
 */
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const OUT =
  process.env.ORBIT_SHOT_OUT ||
  path.join(
    process.env.USERPROFILE || '',
    'AppData/Local/Cursor/AgentStores/cursor_agent_stores/bc-8b561f13-95f4-4319-9700-0a05fa6bc79b/files/media/orbit-video/01-orbit-video-dialog.png',
  )

const CHROME =
  process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const BASE = process.env.APP_URL || 'http://127.0.0.1:5173'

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

  await page.goto(`${BASE}/?editor&demoFurniture=1`, {
    waitUntil: 'networkidle0',
  })
  await page.waitForSelector('canvas', { timeout: 60000 })
  await new Promise((r) => setTimeout(r, 2500))

  const opened = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')]
    const video = buttons.find((b) => {
      const t =
        (b.textContent || '') +
        (b.getAttribute('title') || '') +
        (b.getAttribute('aria-label') || '')
      return /vidéo orbit|vidéo/i.test(t)
    })
    if (video) {
      video.click()
      return true
    }
    return false
  })
  console.log('opened', opened)
  if (!opened) throw new Error('Bouton Vidéo introuvable')

  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('[role="dialog"] h2')].some((h) =>
        /vidéo orbit/i.test(h.textContent || ''),
      ),
    { timeout: 10000 },
  )
  await new Promise((r) => setTimeout(r, 400))

  await mkdir(path.dirname(OUT), { recursive: true })
  await page.screenshot({ path: OUT, fullPage: false })
  console.log('WROTE', OUT)
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
