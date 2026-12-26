const assert = require('node:assert/strict')
const { capture } = require('./desktop.cjs')
const { loadMenu } = require('./site-data.cjs')

// 데스크톱에서 매장을 돌려 보고 안내와 메뉴를 여는 흐름을 처음부터 끝까지 확인한다.
module.exports = async function desktopTest(browser, url) {
  const p = await capture(browser, url)
  // 가격이나 메뉴를 바꿔도 테스트를 고치지 않도록 사이트와 같은 메뉴 파일에서 기댓값을 만든다.
  const { menuItems, hours, closedDays } = await loadMenu()
  const expected = (type) => menuItems(type).flatMap(({ name, price }) => [name, price])
  p.setDefaultTimeout(6500)
  // 드래그, 버튼, 키보드 조작으로 화면이 바뀌고 원래 각도로 복귀하는지 확인한다.
  const bounds = await p.locator('.model').boundingBox()
  const x = bounds.x + 0.5 * bounds.width,
    y = bounds.y + 0.5 * bounds.height
  const sample = () => p.locator('canvas').evaluate((c) => c.toDataURL().length)
  const atStart = await sample()
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x - 140, y + 35, { steps: 6 })
  await p.mouse.up()
  await p.waitForTimeout(300)
  assert.notEqual(await sample(), atStart)
  await p.locator('.reset').click()
  await p.waitForTimeout(300)
  assert.equal(await sample(), atStart)
  await p.locator('.turn').focus()
  await p.locator('.turn').click()
  await p.waitForTimeout(300)
  await p.screenshot({ path: 'checks/right-back.png' })
  await p.locator('.turn').click()
  await p.waitForTimeout(300)
  await p.screenshot({ path: 'checks/current-back.png' })
  assert.equal(await p.locator('.marker:visible').count(), 0)
  await p.locator('.turn').click()
  await p.waitForTimeout(300)
  await p.screenshot({ path: 'checks/left.png' })
  await p.locator('canvas').press('Home')
  await p.waitForTimeout(300)
  assert.equal(await sample(), atStart)

  // 90도씩 세로로 돌려 옥상, 뒤집힌 매장, 바닥을 통과한 후 처음 각도로 돌아온다.
  const height = await p.locator('.model').evaluate((el) => el.clientHeight)
  // 상단 버튼이 매장 위쪽과 겹치는 크기에서도 매장을 잡도록 버튼 아래에서 시작한다.
  const header = await p.locator('header').boundingBox()
  const startY = Math.ceil(Math.max(bounds.y, header.y + header.height + 1))
  await p.mouse.move(x, startY)
  await p.mouse.down()
  for (let i = 1; i <= 4; i++) {
    await p.mouse.move(x, startY + Math.round((height * i) / 4))
    await p.waitForTimeout(180)
    if (i < 4) {
      assert.notEqual(await sample(), atStart)
      await p.locator('.model').screenshot({ path: 'checks/vertical-' + i + '.png' })
    }
  }
  await p.mouse.up()
  assert.equal(await p.locator('.reset').isVisible(), false)
  assert.equal(await sample(), atStart)
  await p.locator('canvas').press('ArrowUp')
  await p.waitForTimeout(180)
  assert.notEqual(await sample(), atStart)
  await p.locator('canvas').press('ArrowDown')
  await p.waitForTimeout(180)
  assert.equal(await sample(), atStart)
  // 메인 외에 다른 섹션이나 연결이 끊긴 메뉴가 남아 있지 않아야 한다.
  assert.equal(await p.locator('main section').count(), 1)
  assert.equal(await p.locator('nav, .toggle, footer, .scroll, #about, #menu, #visit, .actions').count(), 0)
  assert.equal(await p.locator('header .call').getAttribute('href'), 'tel:023748386')
  assert.equal((await p.locator('header .call').textContent()).trim(), '전화걸기')
  assert.match(await p.locator('.intro p').textContent(), /남가좌동/)
  assert.equal(await p.locator('header .logo,.intro:visible').count(), 0)
  for (const [width, height] of [
    [320, 640],
    [375, 667],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900]
  ]) {
    await p.setViewportSize({ width, height })
    const fits = await p.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight &&
        document.querySelector('.turn').getBoundingClientRect().bottom <= innerHeight
    )
    assert.ok(fits, width + 'px 화면 안에 매장과 조작 버튼이 모두 보여야 합니다.')
    assert.ok(await p.locator('header').evaluate((el) => el.getBoundingClientRect().left >= 0))
  }
  // 표시뿐 아니라 입간판 자체를 눌러도 주차 안내가 열리고 같은 각도로 돌아온다.
  const parking = p.locator('.parking-info')
  await p.waitForSelector('.parking:visible')
  const scene = await p.locator('.model').boundingBox()
  await p.mouse.click(scene.x + scene.width * 0.355, scene.y + scene.height * 0.777)
  await parking.waitFor({ state: 'visible' })
  await p.waitForFunction(() => document.querySelector('.big-sign').naturalWidth > 0)
  assert.match(
    (await p.locator('#parking-note').innerText()).replace(/\s+/g, ' '),
    /인근 주차장을 이용하시거나 매장에 오셔서 다시 한 번 문의 부탁드립니다\./
  )
  await p.screenshot({ path: 'checks/parking.png' })
  await p.keyboard.press('Escape')
  await parking.waitFor({ state: 'hidden' })
  // 유리에 붙인 종이를 누르면 영업시간과 주소, 지도 링크를 볼 수 있다.
  const notice = p.locator('.notice-info')
  await p.mouse.click(scene.x + scene.width * 0.25, scene.y + scene.height * 0.715)
  await notice.waitFor({ state: 'visible' })
  const times = hours.map(({ open, close }) => open + '~' + close)
  if (closedDays()) times.push('휴무')
  assert.deepEqual(await notice.locator('.hours dd').allTextContents(), times)
  assert.equal(await notice.locator('address').innerText(), '서울 서대문구 가재울로 39')
  assert.deepEqual(await notice.locator('.maps a').evaluateAll((links) => links.map((a) => a.href)), [
    'https://map.naver.com/p/entry/place/35150108',
    'https://place.map.kakao.com/24709960'
  ])
  await p.screenshot({ path: 'checks/notice.png' })
  await p.keyboard.press('Escape')
  await notice.waitFor({ state: 'hidden' })
  // 정문을 직접 클릭해 입장하고 시선을 바꾼 뒤 키보드로 퇴장한다.
  const tour = p.locator('.tour')
  const model = await p.locator('.model').boundingBox()
  await p.mouse.click(model.x + model.width * 0.494, model.y + model.height * 0.72)
  await p.waitForSelector('.tour.inside')
  await p.waitForTimeout(400)
  await p.screenshot({ path: 'checks/hall.png' })
  // 왼쪽 벽면 자체를 누르고 포장 가격으로 전환한 뒤 닫아도 실내에 남는다.
  const menu = p.locator('.menu-info')
  const dishes = menu.locator('.dishes')
  const checkMenu = async (type) => {
    assert.equal(await menu.locator('h2').innerText(), '메뉴판')
    assert.deepEqual(await dishes.locator('> *').allTextContents(), expected(type))
  }
  const menuLayout = () =>
    menu.evaluate((el) =>
      [el, ...el.querySelectorAll('h2,.order-type,.call')].map((node) => {
        const { y, height } = node.getBoundingClientRect()
        return [y, height]
      })
    )
  await p.waitForSelector('[data-menu=dine]:visible')
  await p.mouse.click(405, 342)
  await menu.waitFor({ state: 'visible', timeout: 4000 })
  await checkMenu('dine')
  const dineLayout = await menuLayout()
  await menu.locator('[data-type=takeout]').click()
  await checkMenu('takeout')
  assert.deepEqual(await menuLayout(), dineLayout)
  await p.screenshot({ path: 'checks/menu.png' })
  await dishes.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  assert.ok(await dishes.evaluate((el) => el.scrollTop > 0))
  assert.deepEqual(await menuLayout(), dineLayout)
  await menu.locator('[data-type=dine]').click()
  assert.equal(await dishes.evaluate((el) => el.scrollTop), 0)
  await p.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  assert.ok(await tour.isVisible())
  // 우측 벽면의 표식은 포장 메뉴로 바로 연결된다.
  await p.locator('canvas').evaluate((el) => {
    for (let i = 0; i < 12; i++) el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
  })
  await p.waitForSelector('[data-menu=takeout]:visible', { timeout: 4000 })
  await p.waitForTimeout(250)
  await p.screenshot({ path: 'checks/right.png' })
  await p.locator('[data-menu=takeout]').click()
  assert.equal(await menu.locator('[aria-pressed=true]').textContent(), '방문 포장')
  await p.locator('.close-menu').click()
  await p.locator('canvas').press('Home')
  await p.waitForTimeout(250)
  const interior = await sample()
  await p.locator('canvas').press('ArrowLeft')
  await p.waitForTimeout(300)
  assert.notEqual(await sample(), interior)
  await p.keyboard.press('Escape')
  await tour.waitFor({ state: 'hidden' })
  // 좁은 화면의 입장 버튼과 나가기 버튼도 같은 장면으로 연결한다.
  await p.setViewportSize({ width: 390, height: 844 })
  await p.locator('.parking').click()
  await parking.waitFor({ state: 'visible' })
  await p.screenshot({ path: 'checks/parking-mobile.png' })
  await p.locator('.close-parking').click()
  await p.locator('.marker.notice').click()
  await notice.waitFor({ state: 'visible' })
  await p.screenshot({ path: 'checks/notice-mobile.png' })
  await p.locator('.close-notice').click()
  await p.locator('.enter').click()
  await p.waitForSelector('.tour.inside')
  await p.waitForTimeout(350)
  await p.screenshot({ path: 'checks/hall-mobile.png' })
  await p.locator('[data-menu=dine]').click()
  await p.screenshot({ path: 'checks/menu-mobile.png' })
  assert.equal(await menu.locator('[aria-pressed=true]').textContent(), '매장 식사')
  await p.locator('.close-menu').click()
  await p.locator('[data-menu=dine]').click()
  await menu.locator('[data-type=takeout]').click()
  await p.screenshot({ path: 'checks/takeout-mobile.png' })
  await p.setViewportSize({ width: 320, height: 640 })
  await p.waitForTimeout(200)
  await p.screenshot({ path: 'checks/takeout-small.png' })
  const mobileLayout = await menuLayout()
  await dishes.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  assert.deepEqual(await menuLayout(), mobileLayout)
  await menu.locator('[data-type=dine]').click()
  assert.deepEqual(await menuLayout(), mobileLayout)
  assert.ok(await menu.evaluate((el) => el.scrollWidth <= el.clientWidth))
  await p.locator('.close-menu').click()
  await p.locator('.leave').click()
  await tour.waitFor({ state: 'hidden' })
  await p.waitForSelector('.model.live canvas')
  // 매장을 뒤로 돌려 표식이 가려진 상태에서도 상단 버튼으로 바로 접근한다.
  await p.locator('.turn').focus()
  await p.locator('.turn').click()
  await p.locator('.turn').click()
  await p.waitForTimeout(300)
  await p.locator('#parking-shortcut').click()
  await parking.waitFor({ state: 'visible' })
  assert.ok(await tour.isVisible())
  assert.equal(await tour.evaluate((el) => el.classList.contains('inside')), false)
  assert.ok(await parking.locator('.big-sign').evaluate((el) => el.naturalWidth > 0))
  await p.locator('.close-parking').click()
  await tour.waitFor({ state: 'hidden' })
  await p.waitForSelector('#parking-shortcut:focus')
  await p.locator('#notice-shortcut').click()
  await notice.waitFor({ state: 'visible' })
  assert.ok(await tour.isVisible())
  assert.equal(await tour.evaluate((el) => el.classList.contains('inside')), false)
  await p.screenshot({ path: 'checks/notice-visit.png' })
  await p.locator('.close-notice').click()
  await tour.waitFor({ state: 'hidden' })
  await p.waitForSelector('#notice-shortcut:focus')
  await p.locator('#menu-shortcut').click()
  await menu.waitFor({ state: 'visible' })
  assert.ok(await p.locator('.tour.inside').isVisible())
  assert.equal(await menu.locator('[aria-pressed=true]').textContent(), '매장 식사')
  await menu.locator('[data-type=takeout]').click()
  await checkMenu('takeout')
  for (const link of await p.locator('.call').all()) {
    assert.equal((await link.textContent()).trim(), '전화걸기')
    assert.equal(await link.getAttribute('href'), 'tel:023748386')
  }
  await p.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  assert.ok(await tour.isVisible())
  await p.locator('.leave').click()
  await tour.waitFor({ state: 'hidden' })
  await p.waitForSelector('#menu-shortcut:focus')
  console.log(
    '3D 회전, 상호 전환, 전화 링크, 주차 안내, 영업시간과 지도 링크, 양쪽 실내 메뉴와 가격 전환, 정문 출입, 반응형 화면 검사 통과'
  )
}
