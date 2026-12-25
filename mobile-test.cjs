const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadMenu } = require('./menu-html.cjs')

// 한 파일이 불러오는 모듈을 끝까지 따라가 모은다.
function moduleTree(file, found = new Set()) {
  if (found.has(file)) return found
  found.add(file)
  if (file.includes('assets')) return found
  for (const [, next] of fs.readFileSync(file, 'utf8').matchAll(/^(?:import|\}).* from '(\.[^']+)'/gm))
    moduleTree(path.join(path.dirname(file), next), found)
  return found
}

// 실제 기기 성능과 구분해 동일한 Chrome 환경으로 회전 한 프레임의 작업량을 비교한다.
module.exports = async function mobileTest(browser, url) {
  const { menuItems } = await loadMenu()
  const page = await browser.newPage({
    viewport: { width: 360, height: 780 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 3,
    userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/142.0.0.0 Mobile Safari/537.36',
    reducedMotion: 'reduce'
  })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'deviceMemory', { value: 2 })
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
    const stats = (window.stats = { draws: 0, triangles: 0 })
    const gl = WebGL2RenderingContext.prototype
    for (const method of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const draw = gl[method]
      gl[method] = function (...args) {
        stats.draws++
        stats.triangles +=
          ((method.includes('Elements') ? args[1] : args[2]) *
            (method.includes('Instanced') ? args.at(-1) : 1)) /
          3
        return draw.apply(this, args)
      }
    }
  })
  await page.goto(url)
  await page.waitForSelector('.model.live', { state: 'attached' })
  await page.waitForSelector('.intro', { state: 'hidden' })
  await page.waitForTimeout(300)
  const sample = () =>
    page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      return {
        ...window.stats,
        pixels: canvas.width * canvas.height,
        bytes: performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0)
      }
    })
  console.log('startup', await sample())
  // 미리 요청하는 목록이 3D 화면에 필요한 모듈과 정확히 같아야 서로를 찾느라 기다리지 않는다.
  const docs = path.join(__dirname, 'docs')
  const base = moduleTree(path.join(docs, 'viewer.js'))
  const needed = [...moduleTree(path.join(docs, 'viewer/scene.js'))]
    .filter((file) => !base.has(file))
    .map((file) => '/' + path.relative(docs, file).replaceAll('\\', '/'))
  const preloaded = await page.$$eval('link[rel=modulepreload]', (links) => links.map((a) => new URL(a.href).pathname))
  assert.deepEqual(preloaded.sort(), needed.sort(), 'viewer.js의 modules 목록을 고쳐 주세요.')
  await page.screenshot({ path: 'checks/mobile-' + (process.argv[3] || 'test') + '.png' })
  await page.evaluate(() => {
    stats.draws = stats.triangles = 0
  })
  await page.locator('canvas').press('ArrowLeft')
  await page.waitForTimeout(400)
  const rotation = await sample()
  console.log('rotation', rotation)
  assert.ok(rotation.draws <= 60, '한 화면을 그리는 횟수가 너무 많습니다: ' + rotation.draws)
  assert.match(await page.locator('.maps a').first().getAttribute('href'), /^https:\/\/m\.place\.naver\.com\//)
  await page.locator('#menu-shortcut').tap()
  await page.waitForSelector('.menu-info[open]')
  assert.equal(await page.locator('.dishes dt').count(), menuItems('dine').length)
  await page.locator('[data-type=takeout]').tap()
  assert.equal(await page.locator('.dishes dt').count(), menuItems('takeout').length)
  await page.locator('.close-menu').tap()
  await page.screenshot({ path: 'checks/hall-' + (process.argv[3] || 'test') + '.png' })
  await page.locator('.leave').tap()
  await page.waitForSelector('.tour', { state: 'hidden' })
  assert.deepEqual(errors, [])
  await page.close()

  // Safari가 알려 주는 값을 재현해 최신 아이폰은 선명하게, 구형은 가볍게 그리는지 확인한다.
  for (const recent of [true, false]) {
    const phone = await browser.newPage({
      viewport: { width: 390, height: 700 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 3,
      reducedMotion: 'reduce'
    })
    await phone.addInitScript((recent) => {
      Object.defineProperty(navigator, 'vendor', { value: 'Apple Computer, Inc.' })
      Object.defineProperty(navigator, 'deviceMemory', { value: undefined })
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
      if (!recent) delete HTMLElement.prototype.popover
    }, recent)
    await phone.goto(url)
    await phone.waitForSelector('.model.live', { state: 'attached' })
    const ratio = await phone.locator('canvas').evaluate((c) => c.width / c.clientWidth)
    console.log(recent ? 'recent iPhone' : 'old iPhone', 'pixel ratio', ratio.toFixed(2))
    assert.ok(recent ? ratio > 1.9 : ratio < 1.4)
    await phone.close()
  }
}
