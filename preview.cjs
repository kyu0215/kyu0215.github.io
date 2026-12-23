const { chromium } = require('playwright-core'),
  fs = require('fs'),
  path = require('path'),
  http = require('http'),
  sharp = require('sharp')
const root = path.resolve('docs')
fs.mkdirSync('checks', { recursive: true })
// 매번 임시 로컬 포트를 열어 배포용 파일을 그대로 검증한다.
const server = http.createServer((req, res) => {
  const file = path.join(root, req.url == '/' ? 'index.html' : req.url)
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
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    if (process.argv.includes('resilience')) {
      await require('./resilience.cjs')(b, 'http://127.0.0.1:' + server.address().port + '/')
      return
    }
    if (process.argv.includes('mobile')) {
      await require('./mobile-test.cjs')(b, 'http://127.0.0.1:' + server.address().port + '/')
      return
    }
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    p.on('pageerror', (e) => console.log(e))
    p.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 230))
    })
    await p.goto('http://127.0.0.1:' + server.address().port + '/')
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
        .webp({ quality: 94 })
        .toFile(path.join(root, 'assets/shop.webp'))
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
