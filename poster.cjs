const path = require('node:path')
const sharp = require('sharp')
const { openDesktop } = require('./desktop.cjs')
const assets = path.join(__dirname, 'docs/assets')

// 실제 WebGL 화면에서 3D를 쓸 수 없을 때 보여 줄 이미지와 공유용 이미지를 만든다.
module.exports = async function poster(browser, url) {
  const page = await openDesktop(browser, url)
  await page.addStyleTag({
    content: '.model{width:1000px!important;max-width:none!important;height:860px!important}'
  })
  await page.waitForTimeout(500)
  const data = await page.locator('canvas').evaluate((c) => c.toDataURL())
  await sharp(Buffer.from(data.split(',')[1], 'base64'))
    .webp({ quality: 82, effort: 6 })
    .toFile(path.join(assets, 'shop.webp'))
  // 같은 화면에서 상호와 매장을 나란히 놓아 공유용 이미지를 만든다.
  await page.setViewportSize({ width: 1200, height: 630 })
  await page.addStyleTag({
    content: `header,.markers,.tools{display:none!important}
      .intro{visibility:visible!important;opacity:1!important;animation:none!important;right:auto!important;width:570px;padding-left:36px}
      h1{font-size:112px!important}.intro p{font-size:29px!important}
      .model{position:absolute!important;right:-6px;width:640px!important;height:550px!important}`
  })
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(assets, 'og.jpg'), type: 'jpeg', quality: 88 })
}
