const assert = require('node:assert/strict')
const { loadMenu } = require('./menu-html.cjs')

// 화면을 보거나 소리를 듣지 않아도 같은 정보를 얻고 키보드만으로 이용할 수 있는지 확인한다.
module.exports = async function a11yTest(browser, url) {
  const { dishes, menuItems, hours } = await loadMenu()
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(14000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.waitForSelector('.model.live')
  await page.waitForSelector('.intro', { state: 'hidden' })

  // getByRole은 화면낭독기에 노출되는 요소만 찾는다. 상호는 도입 화면이 사라진 뒤에도 남아야 한다.
  await page.getByRole('heading', { level: 1, name: '영양왕족발' }).waitFor()
  const guide = page.getByRole('region', { name: '글로 보는 매장 안내' })
  assert.equal(await guide.getByRole('rowheader').count(), dishes.length)
  const guideText = await guide.textContent()
  for (const text of ['가재울로 39', ...hours.map(({ open, close }) => open + '~' + close)])
    assert.ok(guideText.includes(text), '글로 보는 매장 안내에 ' + text + '이(가) 없습니다.')
  assert.equal(await guide.locator('a,button,[tabindex]').count(), 0, '보이지 않는 곳에 초점이 가면 안 됩니다.')
  assert.equal(await page.locator('.intro').evaluate((el) => getComputedStyle(el).opacity), '0')

  // 회전 결과를 한 번씩 알린다.
  const status = (selector, text) =>
    page.waitForFunction(([s, t]) => document.querySelector(s).textContent.includes(t), [selector, text])
  const shop = page.getByRole('application')
  for (let i = 0; i < 6; i++) await shop.press('ArrowRight')
  await status('.view-status', '오른쪽 옆면')
  await shop.press('Home')
  await status('.view-status', '정면')

  // 상단 버튼부터 메뉴, 실내, 퇴장까지 키보드로만 이동한다.
  await page.locator('#menu-shortcut').focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('dialog', { name: '메뉴판' })
  await menu.waitFor()
  await page.waitForSelector('.close-menu:focus')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await status('.menu-status', '방문 포장 메뉴 ' + menuItems('takeout').length + '개')
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  await page.waitForSelector('.tour canvas:focus')
  await status('.tour-status', '매장 식사 메뉴')
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight')
  await status('.tour-status', '방문 포장 메뉴')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#menu-shortcut:focus')

  // 주소를 복사한 결과를 알리고, 클립보드가 막힌 브라우저에서도 복사할 수 있어야 한다.
  // 테스트하는 컴퓨터의 클립보드를 바꾸지 않도록 복사 기능은 기록만 하는 함수로 바꾼다.
  await page.evaluate(() => {
    window.copied = []
    navigator.clipboard.writeText = async (text) => void copied.push(text)
    document.execCommand = () => copied.push(String(getSelection())) > 0
  })
  await page.locator('#notice-shortcut').focus()
  await page.keyboard.press('Enter')
  const notice = page.getByRole('dialog', { name: '매장 안내' })
  await notice.waitFor()
  const copy = notice.getByRole('button', { name: '주소 복사' })
  await copy.press('Enter')
  await status('.copy-status', '주소를 복사했습니다')
  await page.waitForFunction(() => document.querySelector('.copy-label').textContent === '복사')
  await page.evaluate(() => (navigator.clipboard.writeText = () => Promise.reject(new Error())))
  await copy.press('Enter')
  await status('.copy-status', '주소를 복사했습니다')
  assert.deepEqual(await page.evaluate(() => copied), Array(2).fill('서울 서대문구 가재울로 39'))
  await page.keyboard.press('Escape')
  await page.waitForSelector('#notice-shortcut:focus')

  // 400%로 확대한 것과 같은 크기에서도 메뉴 끝까지 볼 수 있어야 한다.
  await page.setViewportSize({ width: 320, height: 256 })
  await page.locator('#menu-shortcut').click()
  await menu.waitFor()
  const last = menu.locator('.dishes dd').last()
  await last.scrollIntoViewIfNeeded()
  const visible = await last.evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(left + width / 2, top + height / 2))
  })
  assert.ok(visible, '확대한 화면에서 마지막 가격이 가려집니다.')
  await page.close()

  // 자바스크립트가 꺼져 있어도 상호, 메뉴와 가격, 전화번호를 화면에 표시한다.
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
  const plain = await context.newPage()
  await plain.goto(url)
  assert.ok((await plain.locator('.text-shop table').boundingBox()).height > 200)
  assert.ok(await plain.locator('h1').isVisible())
  const text = await plain.locator('.text-shop').boundingBox()
  assert.ok(text.x >= 0 && text.x + text.width <= 390, '안내 글이 화면 밖으로 잘립니다.')
  await plain.screenshot({ path: 'checks/no-script.png', fullPage: true })
  await context.close()
  assert.deepEqual(errors, [])
  console.log('화면낭독기 안내, 키보드 이동, 주소 복사, 확대 화면, 자바스크립트 없는 화면 검사 통과')
}
