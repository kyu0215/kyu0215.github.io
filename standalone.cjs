const fs = require('node:fs')
const { buildSync } = require('esbuild')
const root = 'docs/'
const read = (name) => fs.readFileSync(root + name, 'utf8')

// 이미지와 글꼴을 파일 자체에 넣어 네트워크 없이 불러온다.
function inline(name, mime) {
  return 'data:' + mime + ';base64,' + fs.readFileSync(root + 'assets/' + name).toString('base64')
}
const table = inline('table.webp', 'image/webp')
const css = read('style.css').replace(/assets\/(\w+\.woff2)/g, (_, n) => inline(n, 'font/woff2'))

// 3D 뷰어와 하위 모듈을 하나의 일반 스크립트로 묶어 file://에서도 동작하게 한다.
const bundle = buildSync({
  entryPoints: [root + 'viewer.js'],
  write: false,
  bundle: true,
  format: 'iife',
  minify: true,
  legalComments: 'inline'
}).outputFiles[0].text
const js = bundle.replaceAll('./assets/table.webp', () => table).replace(/<\/script/gi, '<\\/script')
const credits = ['black', 'pretendard', 'three'].map((k) => read('assets/' + k + '-LICENSE.txt')).join('\n')

// 배포용 원본은 그대로 두고 인라인 리소스를 포함하는 별도 파일을 만든다.
const html = read('index.html')
  .replaceAll('./assets/pig.svg', () => inline('pig.svg', 'image/svg+xml'))
  .replaceAll('./assets/shop.webp', () => inline('shop.webp', 'image/webp'))
  .replace(/<link\s+rel="preload"[^>]*>/g, '')
  .replace(/<link\s+rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(/<script type="module"[^>]*><\/script>/g, '')
  .replace('</body>', () => '<script>' + js + '</script>\n<!--' + credits + '-->\n</body>')
if (process.argv.includes('--check')) {
  if (fs.readFileSync('Youngyang.html', 'utf8') !== html) throw new Error('오프라인 HTML과 원본이 다릅니다.')
  console.log('오프라인 HTML과 원본이 일치합니다.')
} else fs.writeFileSync('Youngyang.html', html)
