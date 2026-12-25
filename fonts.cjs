const fs = require('node:fs')
const path = require('node:path')
const subset = require('subset-font')
const root = 'docs'

// 정적 화면과 캔버스에서 쓰는 글자, 가격과 전화번호에 쓰이는 기본 문자를 포함한다.
// 영업시간을 바꿀 때마다 글꼴을 다시 만들지 않도록 요일도 모두 넣는다.
const content =
  fs
    .readdirSync(root, { recursive: true })
    .filter((file) => !file.startsWith('assets') && /\.(js|html)$/.test(file))
    .map((file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/^\s*\/\/.*$/gm, ''))
    .join('') +
  '월화수목금토일연중무휴' +
  Array.from({ length: 95 }, (_, i) => String.fromCharCode(i + 32)).join('')

// 배포용 부분 글꼴은 원본과 다른 글꼴 이름을 사용하고 라이선스는 함께 보관한다.
async function buildFont(file, name, chars) {
  const options = { preserveNameIds: [0, 13, 14], noHinting: true }
  const font = await subset(fs.readFileSync(file), chars, { ...options, targetFormat: 'sfnt' })
  if (name === 'pretendard') {
    const original = Buffer.from('Pretendard', 'utf16le').swap16()
    const label = Buffer.from('YYShopSans', 'utf16le').swap16()
    for (let at = font.indexOf(original); at >= 0; at = font.indexOf(original)) label.copy(font, at)
  }
  const output = await subset(font, chars, { ...options, targetFormat: 'woff2' })
  fs.writeFileSync(path.join(root, 'assets', name + '.woff2'), output)
  console.log(name, output.length)
}
async function build() {
  await buildFont(
    'node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
    'pretendard',
    content
  )
  await buildFont(
    'node_modules/@fontsource/black-han-sans/files/black-han-sans-korean-400-normal.woff2',
    'black',
    '영양왕족발 주차 안내 메뉴판 매장 오늘은 휴무'
  )
}
build()
