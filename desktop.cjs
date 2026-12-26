// 데스크톱 크기로 매장을 열고 도입 화면이 끝날 때까지 기다린다.
async function openDesktop(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  page.on('pageerror', (e) => console.log(e))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 230))
  })
  // 캔버스 내용을 나중에 읽어야 하는 검사와 미리보기에서만 그리기 버퍼를 보존한다.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      return original.call(this, type, type === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options)
    }
  })
  await page.goto(url)
  await page.waitForSelector('.model.live', { timeout: 12000 })
  await page.waitForSelector('.intro', { state: 'hidden' })
  return page
}

// 데스크톱과 모바일, 태블릿 크기로 첫 화면을 캡처한다.
async function capture(browser, url) {
  const page = await openDesktop(browser, url)
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [1024, 768]
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(450)
    await page.screenshot({ path: 'checks/current-' + width + '.png' })
  }
  return page
}
module.exports = { openDesktop, capture }
