const assert = require('node:assert/strict')

// 실제 기기 성능과 구분해 동일한 Chrome 환경으로 회전 한 프레임의 작업량을 비교한다.
module.exports = async function mobileTest(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 360, height: 780 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 3,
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
  await page.screenshot({ path: 'checks/mobile-' + (process.argv[3] || 'test') + '.png' })
  await page.evaluate(() => {
    stats.draws = stats.triangles = 0
  })
  await page.locator('canvas').press('ArrowLeft')
  await page.waitForTimeout(400)
  console.log('rotation', await sample())
  await page.locator('#menu-shortcut').tap()
  await page.waitForSelector('.menu-info[open]')
  assert.equal(await page.locator('.dishes dt').count(), 7)
  await page.locator('[data-type=takeout]').tap()
  assert.equal(await page.locator('.dishes dt').count(), 10)
  await page.locator('.close-menu').tap()
  await page.screenshot({ path: 'checks/hall-' + (process.argv[3] || 'test') + '.png' })
  await page.locator('.leave').tap()
  await page.waitForSelector('.tour', { state: 'hidden' })
  assert.deepEqual(errors, [])
}
