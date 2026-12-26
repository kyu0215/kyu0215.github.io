const { chromium } = require('playwright-core')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const root = path.join(__dirname, 'docs')

// 크리스마스나 휴무일에 실행해도 결과가 달라지지 않도록 평소 모습으로 검사한다.
const plain = '?event=none&closed=0'
// 작업은 모두 (browser, url)을 받는다. 새 검사는 파일을 만들어 여기에 한 줄 더한다.
const tasks = {
  capture: [require('./desktop.cjs').capture, plain],
  poster: [require('./poster.cjs'), plain],
  test: [require('./test.cjs'), plain],
  mobile: [require('./mobile-test.cjs'), plain],
  resilience: [require('./resilience.cjs'), plain],
  a11y: [require('./a11y-test.cjs'), plain],
  // 날짜에 따라 달라지는 모습은 테스트에서 직접 날짜와 주소를 정한다.
  event: [require('./event-test.cjs'), ''],
  closed: [require('./closed-test.cjs'), '']
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
}
// 매번 임시 로컬 포트를 열어 배포용 파일을 그대로 검증한다.
function serve() {
  const server = http.createServer((req, res) => {
    const name = req.url.split('?')[0]
    const file = path.join(root, name === '/' ? 'index.html' : name)
    if (!file.startsWith(root) || !fs.existsSync(file)) {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'text/plain' })
    fs.createReadStream(file).pipe(res)
  })
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)))
}

async function run(name = 'capture') {
  if (!Object.hasOwn(tasks, name)) throw new Error('작업 이름을 확인하세요: ' + Object.keys(tasks).join(', '))
  const [task, query] = tasks[name]
  fs.mkdirSync('checks', { recursive: true })
  const server = await serve()
  try {
    const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
    try {
      await task(browser, 'http://127.0.0.1:' + server.address().port + '/' + query)
    } finally {
      await browser.close()
    }
  } finally {
    server.close()
  }
}
run(process.argv[2]).catch((error) => {
  console.error(error)
  process.exitCode = 1
})
