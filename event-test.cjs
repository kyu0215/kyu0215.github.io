const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

// 날짜마다 알맞은 이벤트가 켜지고, 장식이 버튼과 안내를 가리지 않는지 확인한다.
module.exports = async function eventTest(browser, url) {
  const source = fs.readFileSync(path.join(__dirname, 'docs/events.js'), 'utf8')
  const { events, eventOn } = await import('data:text/javascript,' + encodeURIComponent(source))
  const on = (time) => eventOn(Date.parse(time + '+09:00'))?.id

  // 한국 시각으로 자정이 되는 순간에 바뀐다.
  for (const [time, id] of [
    ['2026-12-23T23:59:59', undefined],
    ['2026-12-24T00:00:00', 'christmas'],
    ['2026-12-25T23:59:59', 'christmas'],
    ['2026-12-26T00:00:00', undefined],
    ['2026-12-31T23:59:59', undefined],
    ['2027-01-01T00:00:00', 'newyear'],
    ['2027-01-02T00:00:00', undefined],
    ['2027-02-05T23:59:59', undefined],
    ['2027-02-06T00:00:00', 'seollal'],
    ['2027-02-08T23:59:59', 'seollal'],
    ['2027-02-09T00:00:00', undefined],
    ['2027-09-15T12:00:00', 'chuseok'],
    ['2027-10-31T12:00:00', 'halloween'],
    ['2027-11-01T00:00:00', undefined]
  ])
    assert.equal(on(time), id, time)

  // 손으로 적은 설날과 추석이 음력 1월 1일, 8월 15일과 같은지 확인한다.
  const lunar = new Intl.DateTimeFormat('en-u-ca-dangi', { timeZone: 'UTC', month: 'numeric', day: 'numeric' })
  assert.equal(lunar.resolvedOptions().calendar, 'dangi')
  for (const [id, month, day] of [
    ['seollal', '1', '1'],
    ['chuseok', '8', '15']
  ])
    for (const date of events.find((event) => event.id === id).dates) {
      const parts = Object.fromEntries(lunar.formatToParts(new Date(date)).map(({ type, value }) => [type, value]))
      assert.deepEqual([parts.month, parts.day], [month, day], date + '은 음력 ' + month + '월 ' + day + '일이 아닙니다.')
    }

  const open = async (options, query = '', time) => {
    const page = await browser.newPage(options)
    page.setDefaultTimeout(20000)
    page.errors = []
    page.requests = []
    page.on('pageerror', (e) => page.errors.push(e.message))
    page.on('request', (request) => page.requests.push(new URL(request.url()).pathname))
    if (time) await page.clock.setFixedTime(new Date(time + '+09:00'))
    await page.goto(url + query)
    await page.waitForSelector('.model.live', { state: 'attached' })
    await page.waitForSelector('.intro', { state: 'hidden' })
    return page
  }
  const extra = ['/viewer/celebration.js', '/model/decorations.js', '/model/event-parts.js']

  // 평소에는 꾸미기 코드를 받지 않는다.
  const plainDay = async () => {
    const page = await open({ viewport: { width: 800, height: 700 } }, '', '2027-06-15T12:00:00')
    assert.equal(await page.locator('.greeting,.effect').count(), 0)
    assert.deepEqual(page.requests.filter((name) => extra.includes(name)), [])
    assert.deepEqual(page.errors, [])
    await page.close()
  }

  const celebrated = async ({ id, greeting, effect }, time) => {
    const page = await open({ viewport: { width: 1440, height: 900 } }, '', time)
    assert.equal(await page.locator('html').getAttribute('data-event'), id)
    assert.equal(await page.locator('.greeting p').innerText(), greeting)
    assert.deepEqual(page.requests.filter((name) => extra.includes(name)).sort(), [...extra].sort())
    await page.waitForTimeout(700)
    await page.screenshot({ path: 'checks/event-' + id + '.png' })
    // 인사말은 어느 크기에서도 상단 버튼과 겹치거나 화면 밖으로 나가지 않는다.
    for (const width of [320, 390, 500, 660, 768, 1024, 1101, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      const [a, b] = await Promise.all(['.greeting', 'header'].map((name) => page.locator(name).boundingBox()))
      const apart = a.x + a.width <= b.x || a.y >= b.y + b.height
      assert.ok(apart && a.x >= 0 && a.x + a.width <= width, id + ' 인사말이 ' + width + 'px에서 겹칩니다.')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    // 움직이는 효과는 버튼으로 끄고 켤 수 있다.
    const pieces = page.locator('.effect')
    assert.ok(await pieces.isVisible())
    await page.getByRole('button', { name: effect + ' 효과 끄기' }).click()
    assert.equal(await pieces.isVisible(), false)
    await page.getByRole('button', { name: effect + ' 효과 켜기' }).click()
    assert.ok(await pieces.isVisible())
    // 장식을 더해도 표식을 눌러 안내를 볼 수 있다.
    for (const [marker, dialog, close] of [
      ['.marker.parking', '.parking-info', '.close-parking'],
      ['.marker.notice', '.notice-info', '.close-notice']
    ]) {
      await page.locator(marker).click()
      await page.locator(dialog).waitFor({ state: 'visible' })
      await page.locator(close).click()
      await page.locator(dialog).waitFor({ state: 'hidden' })
    }
    await page.locator('.enter').click()
    await page.waitForSelector('.tour.inside')
    assert.equal(await page.locator('.greeting').isVisible(), false)
    await page.locator('.leave').click()
    await page.waitForSelector('.tour', { state: 'hidden' })
    assert.deepEqual(page.errors, [])
    await page.close()
  }

  // 동작 줄이기를 켠 휴대폰에서는 인사말과 장식만 보여 준다.
  const calm = async () => {
    const page = await open(
      { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' },
      '?event=halloween&closed=0'
    )
    assert.ok(await page.locator('.greeting').isVisible())
    assert.equal(await page.locator('.effect,.greeting button').filter({ visible: true }).count(), 0)
    assert.deepEqual(page.errors, [])
    await page.close()
  }

  // 꾸미기 코드를 받지 못해도 매장은 평소처럼 열린다.
  const broken = async () => {
    const page = await browser.newPage({ viewport: { width: 800, height: 700 } })
    await page.route(/celebration|decorations/, (route) => route.abort())
    await page.goto(url + '?event=christmas&closed=0')
    await page.waitForSelector('.model.live', { state: 'attached' })
    await page.close()
  }

  const times = {
    newyear: '2027-01-01T09:00:00',
    seollal: '2027-02-07T09:00:00',
    chuseok: '2027-09-15T09:00:00',
    halloween: '2027-10-31T09:00:00',
    christmas: '2026-12-25T09:00:00'
  }
  assert.deepEqual(events.map(({ id }) => id).sort(), Object.keys(times).sort())
  await Promise.all([plainDay(), calm(), broken(), ...events.slice(0, 2).map((event) => celebrated(event, times[event.id]))])
  await Promise.all(events.slice(2).map((event) => celebrated(event, times[event.id])))
  console.log('이벤트 날짜, 인사말과 효과, 장식한 매장의 표식과 입장 검사 통과')
}
