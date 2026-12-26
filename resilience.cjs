const assert = require('node:assert/strict')
const { loadMenu } = require('./site-data.cjs')

// WebGL 미지원, 3D 모듈 로딩 지연 및 실패, 입장 후 컨텍스트 손실을 재현한다.
module.exports = async function resilience(browser, url) {
  const { menuItems } = await loadMenu()
  for (const mode of ['legacy', 'no-webgl', 'failed', 'slow', 'lost']) {
    const page = await browser.newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce'
    })
    const errors = [],
      requests = []
    page.setDefaultTimeout(14000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (req) => requests.push(req.url()))
    if (mode === 'legacy')
      await page.addInitScript(() => {
        delete HTMLDialogElement.prototype.showModal
      })
    if (mode === 'no-webgl')
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type === 'webgl2' ? null : original.call(this, type, ...args)
        }
      })
    let resume
    const pending = new Promise((resolve) => (resume = resolve))
    if (mode === 'slow')
      await page.route('**/viewer/scene.js', async (route) => {
        await pending
        await route.continue()
      })
    if (mode === 'failed') await page.route('**/viewer/scene.js', (route) => route.abort())
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const tap = (sel) => page.locator(sel).tap()
    const wait = (sel) => page.waitForSelector(sel, { state: 'attached' })
    if (mode === 'lost') {
      await wait('.model.live')
      await tap('#menu-shortcut')
      await wait('.menu-info[open]')
      await page.evaluate(() =>
        document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
      )
    }
    await wait('.model.still')
    // 3D 화면이 없을 때는 동작하는 안내문 표식만 남아야 한다.
    if (mode === 'lost')
      assert.deepEqual(
        await page.locator('.markers .marker:not([hidden])').evaluateAll((markers) => markers.map((el) => el.className)),
        ['marker notice']
      )
    await tap('#parking-shortcut')
    await wait('.parking-info[open]')
    await page.waitForFunction(() => document.querySelector('.big-sign').naturalWidth > 0)
    await tap('.close-parking')
    await tap('.marker.notice')
    await wait('.notice-info[open]')
    await tap('.close-notice')
    await tap('#notice-shortcut')
    await wait('.notice-info[open]')
    await tap('.close-notice')
    await tap('#menu-shortcut')
    await wait('.menu-info[open]')
    if (mode === 'slow') {
      resume()
      await wait('.model.live')
    }
    await tap('[data-type=takeout]')
    assert.equal(await page.locator('.dishes dt').count(), menuItems('takeout').length)
    assert.equal(await page.locator('.menu-card .call').getAttribute('href'), 'tel:023748386')
    await tap('.close-menu')
    if (mode === 'slow') {
      await tap('#parking-shortcut')
      await wait('.tour[open]')
      await wait('.parking-info[open]')
      await tap('.close-parking')
      await page.waitForSelector('.tour', { state: 'hidden' })
    }
    if (mode === 'no-webgl') assert.ok(!requests.some((s) => /three\.|table\.webp/.test(s)))
    assert.deepEqual(errors, [])
    console.log(mode, 'OK')
    await page.close()
  }
}
