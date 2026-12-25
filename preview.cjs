const { chromium } = require('playwright-core'),
  fs = require('fs'),
  path = require('path'),
  http = require('http'),
  sharp = require('sharp')
const root = path.resolve('docs')
fs.mkdirSync('checks', { recursive: true })
// 매번 임시 로컬 포트를 열어 배포용 파일을 그대로 검증한다.
const server = http.createServer((req, res) => {
  const name = req.url.split('?')[0]
  const file = path.join(root, name == '/' ? 'index.html' : name)
  if (!file.startsWith(root) || !fs.existsSync(file)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, {
    'Content-Type':
      {
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript',
        '.woff2': 'font/woff2',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.webp': 'image/webp'
      }[path.extname(file)] || 'text/plain'
  })
  fs.createReadStream(file).pipe(res)
})
server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  // 크리스마스나 휴무일에 실행해도 결과가 달라지지 않도록 평소 모습으로 검사한다.
  const plain = url + '?event=none&closed=0'
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    if (process.argv.includes('resilience')) {
      await require('./resilience.cjs')(b, plain)
      return
    }
    if (process.argv.includes('mobile')) {
      await require('./mobile-test.cjs')(b, plain)
      return
    }
    if (process.argv.includes('a11y')) {
      await require('./a11y-test.cjs')(b, plain)
      return
    }
    if (process.argv.includes('closed')) {
      await require('./closed-test.cjs')(b, url)
      return
    }
    if (process.argv.includes('event')) {
      await require('./event-test.cjs')(b, url)
      return
    }
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    p.on('pageerror', (e) => console.log(e))
    // 캔버스 내용을 나중에 읽어야 하는 검사와 미리보기에서만 그리기 버퍼를 보존한다.
    await p.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        return original.call(this, type, type === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options)
      }
    })
    p.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 230))
    })
    await p.goto(plain)
    await p.waitForSelector('.model.live', { timeout: 12000 })
    await p.waitForSelector('.intro', { state: 'hidden' })
    // poster 실행 시 실제 WebGL 화면에서 대체용 이미지를 생성한다.
    if (process.argv.includes('poster')) {
      await p.addStyleTag({
        content: '.model{width:1000px!important;max-width:none!important;height:860px!important}'
      })
      await p.waitForTimeout(500)
      const data = await p.locator('canvas').evaluate((c) => c.toDataURL())
      await sharp(Buffer.from(data.split(',')[1], 'base64'))
        .webp({ quality: 82, effort: 6 })
        .toFile(path.join(root, 'assets/shop.webp'))
      // 같은 화면에서 상호와 매장을 나란히 놓아 공유용 이미지를 만든다.
      await p.setViewportSize({ width: 1200, height: 630 })
      await p.addStyleTag({
        content: `header,.markers,.tools{display:none!important}
          .intro{visibility:visible!important;opacity:1!important;animation:none!important;right:auto!important;width:570px;padding-left:36px}
          h1{font-size:112px!important}.intro p{font-size:29px!important}
          .model{position:absolute!important;right:-6px;width:640px!important;height:550px!important}`
      })
      await p.waitForTimeout(500)
      await p.screenshot({ path: path.join(root, 'assets/og.jpg'), type: 'jpeg', quality: 88 })
    } else {
      // 데스크톱과 모바일 크기로 캡처하고 test 옵션이 있으면 기능 검사도 실행한다.
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
        [1024, 768]
      ]) {
        await p.setViewportSize({ width, height })
        await p.waitForTimeout(450)
        await p.screenshot({
          path: 'checks/current-' + width + '.png',
          fullPage: process.argv.includes('full')
        })
      }
      if (process.argv.includes('test')) await require('./test.cjs')(p)
    }
  } finally {
    await b.close()
    server.close()
  }
})
