const fs = require('node:fs')
const path = require('node:path')

// 사이트가 쓰는 데이터 파일을 그대로 읽어 빌드 도구와 테스트에 같은 내용을 따로 적지 않는다.
function load(name) {
  const source = fs.readFileSync(path.join(__dirname, 'docs', name), 'utf8')
  return import('data:text/javascript,' + encodeURIComponent(source))
}
module.exports = {
  loadMenu: () => load('menu-data.js'),
  loadEvents: () => load('events.js')
}
