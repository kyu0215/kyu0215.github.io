const assert = require('node:assert/strict')
const { loadMenu } = require('./menu-html.cjs')

// 쉬는 날에만 휴무 팻말이 한 번 나오고, 이용하던 창을 가리지 않는지 확인한다.
module.exports = async function closedTest(browser, url) {
  // 휴무일에는 한국 시각 자정부터 자정까지 도입 화면이 끝난 뒤 팻말이 나온다.
  // 휴무일을 바꿔도 테스트를 고치지 않도록 월요일로 시작하는 한 주에서 날짜를 고른다.
  const { hours, listDays } = await loadMenu()
  const week = [...'월화수목금토일']
  const openings = week.map((day) => hours.find(({ days }) => listDays(days).includes(day))?.open)
  const date = (day, time) => '2027-06-' + (14 + (day % 7)) + 'T' + time
  const rest = openings.findIndex((time, day) => !time && openings[(day + 1) % 7])
  const work = openings.findIndex((time) => time)
  const errors = []
  const phone = { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true }
  const visit = async (time, options, script) => {
    const page = await browser.newPage({ ...phone, ...options })
    page.setDefaultTimeout(20000)
    if (script) await page.addInitScript(script)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.clock.setFixedTime(new Date(time + '+09:00'))
    await page.goto(url)
    return page
  }
  const open = async (time) => {
    const page = await visit(time)
    await page.waitForSelector('.model.live', { state: 'attached' })
    await page.waitForSelector('.intro', { state: 'hidden' })
    return page
  }
  const closedDay = async (time) => {
    const page = await open(date(rest, time))
    const sign = page.getByRole('dialog', { name: '오늘은 휴무' })
    await sign.waitFor()
    assert.equal(await sign.locator('.closed-day').innerText(), '매주 ' + week[rest] + '요일은 쉽니다.')
    const next = (rest + 1) % 7
    assert.equal(
      await sign.locator('.closed-next').innerText(),
      '내일 ' + week[next] + '요일 ' + openings[next] + '에 다시 문을 엽니다.'
    )
    await page.waitForTimeout(1200)
    await page.screenshot({ path: 'checks/closed.png' })
    await sign.getByRole('button', { name: '확인' }).tap()
    await sign.waitFor({ state: 'hidden' })
    // 한 번 닫으면 다른 안내를 보고 돌아와도 다시 뜨지 않는다.
    await page.locator('#menu-shortcut').tap()
    await page.locator('.close-menu').tap()
    await page.locator('.leave').tap()
    await page.waitForSelector('.tour', { state: 'hidden' })
    await page.waitForTimeout(300)
    assert.equal(await sign.count(), 0)
    await page.close()
  }
  // 도입 화면 중에 메뉴를 먼저 열면 매장으로 돌아온 뒤에 알린다.
  const busyVisitor = async () => {
    // 느린 컴퓨터에서도 메뉴를 먼저 열 수 있도록 도입 화면을 멈춰 둔다. 메뉴를 열면 도입 화면은 바로 끝난다.
    const page = await visit(date(rest, '12:00:00'), { reducedMotion: 'reduce' }, () =>
      addEventListener('DOMContentLoaded', () => {
        for (const animation of document.querySelector('.intro').getAnimations()) animation.pause()
      })
    )
    await page.locator('#menu-shortcut:enabled').tap()
    await page.waitForSelector('.menu-info[open]')
    await page.waitForTimeout(500)
    assert.equal(await page.locator('.closed-info[open]').count(), 0)
    await page.locator('.close-menu').tap()
    await page.locator('.leave').tap()
    await page.waitForSelector('.closed-info[open]')
    await page.close()
  }
  const openDay = async () => {
    const page = await open(date(work, '00:00:00'))
    await page.waitForTimeout(500)
    assert.equal(await page.locator('.closed-info[open]').count(), 0)
    await page.close()
  }

  // 쉬는 날이 없으면 휴무 팻말은 검사하지 않는다.
  const closed = rest < 0 ? [] : [closedDay('00:00:00'), closedDay('23:59:59'), busyVisitor()]
  await Promise.all([openDay(), ...closed])
  assert.deepEqual(errors, [])
  console.log('휴무일 팻말, 다음 영업 안내, 영업일 화면 검사 통과')
}
