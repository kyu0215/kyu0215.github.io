const fs = require('node:fs')
const path = require('node:path')
const page = path.join(__dirname, 'docs/index.html')
const site = 'https://kyu0215.github.io/'

// 사이트와 같은 메뉴 파일을 읽어 가격을 따로 적지 않는다.
function loadMenu() {
  const source = fs.readFileSync(path.join(__dirname, 'docs/menu-data.js'), 'utf8')
  return import('data:text/javascript,' + encodeURIComponent(source))
}

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const indent = (text, size) => text.replace(/^(?=.)/gm, ' '.repeat(size))

const weekdays = {
  월: 'Monday',
  화: 'Tuesday',
  수: 'Wednesday',
  목: 'Thursday',
  금: 'Friday',
  토: 'Saturday',
  일: 'Sunday'
}

// 검색 엔진이 상호, 전화번호, 영업시간, 메뉴와 가격을 구분해서 읽을 수 있게 한다.
function structuredData({ dishes, hours, listDays }) {
  const prices = dishes.flatMap(({ dine, takeout }) => [dine, takeout]).filter((price) => price != null)
  const won = (price) => price.toLocaleString('ko-KR') + '원'
  const section = (name, type) => ({
    '@type': 'MenuSection',
    name,
    hasMenuItem: dishes
      .filter((dish) => dish[type] != null)
      .map((dish) => ({
        '@type': 'MenuItem',
        name: dish.name,
        offers: { '@type': 'Offer', price: dish[type], priceCurrency: 'KRW' }
      }))
  })
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': site + '#restaurant',
    name: '영양왕족발',
    url: site,
    image: site + 'assets/og.jpg',
    telephone: '+82-2-374-8386',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '가재울로 39',
      addressLocality: '서대문구',
      addressRegion: '서울특별시',
      addressCountry: 'KR'
    },
    openingHoursSpecification: hours.map(({ days, open, close }) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: listDays(days).map((day) => weekdays[day]),
      opens: open,
      closes: close
    })),
    servesCuisine: ['한식', '족발'],
    priceRange: won(Math.min(...prices)) + '~' + won(Math.max(...prices)),
    hasMenu: {
      '@type': 'Menu',
      name: '영양왕족발 메뉴',
      hasMenuSection: [section('매장 식사', 'dine'), section('방문 포장', 'takeout')]
    }
  }
  const json = JSON.stringify(data, null, 2).replace(/</g, '\\u003c')
  return '<script type="application/ld+json">\n' + indent(json, 2) + '\n</script>'
}

// 화면낭독기가 한자를 건너뛰지 않도록 크기는 한글로 적고, 팔지 않는 칸도 비워 두지 않는다.
function menuTable({ dishes }) {
  const price = (value) => (value == null ? '없음' : value.toLocaleString('ko-KR') + '원')
  const rows = dishes.map(({ name, dine, takeout }) =>
    [
      '<tr>',
      '  <th scope="row">' + escape(name.replace('大', '대').replace('中', '중')) + '</th>',
      '  <td>' + price(dine) + '</td>',
      '  <td>' + price(takeout) + '</td>',
      '</tr>'
    ].join('\n')
  )
  return rows.join('\n')
}

// 화면낭독기가 '화~금'을 잘못 읽지 않도록 요일을 풀어서 적는다.
function hoursText({ hours, closedDays }) {
  const rows = hours.map(({ days, open, close }) => {
    for (const time of [open, close])
      if (!/^\d\d:\d\d$/.test(time)) throw new Error('영업시간은 09:00처럼 적어 주세요: ' + time)
    return [days.replace(/[월화수목금토일]/g, '$&요일'), open + '~' + close]
  })
  const closed = closedDays()
  if (closed) rows.push([closed, '휴무', ' class="closed"'])
  return {
    list: ['<dl class="hours">', ...rows.map(([days, time, style = '']) => `  <dt>${days}</dt>\n  <dd${style}>${time}</dd>`), '</dl>'].join('\n'),
    sentence: '<p>' + rows.map(([days, time]) => days + ' ' + time + '.').join(' ') + ' 공휴일에는 달라질 수 있습니다.</p>'
  }
}

// 표시한 주석 사이만 바꾸고 나머지 HTML은 그대로 둔다.
function fill(html, name, content, size) {
  const pattern = new RegExp('(<!-- ' + name + ':start[^>]*-->\\n)[\\s\\S]*?( *<!-- ' + name + ':end -->)')
  if (!pattern.test(html)) throw new Error('index.html에서 ' + name + ' 표시를 찾을 수 없습니다.')
  return html.replace(pattern, (_, start, end) => start + indent(content, size) + '\n' + end)
}

async function build() {
  const menu = await loadMenu()
  const before = fs.readFileSync(page, 'utf8')
  const { list, sentence } = hoursText(menu)
  let after = fill(before, 'search-data', structuredData(menu), 4)
  after = fill(after, 'text-hours', sentence, 12)
  after = fill(after, 'menu-table', menuTable(menu), 16)
  after = fill(after, 'notice-hours', list, 8)
  if (process.argv.includes('--check')) {
    if (before !== after)
      throw new Error('index.html의 메뉴나 영업시간이 menu-data.js와 다릅니다. npm run menu를 실행하세요.')
    console.log('index.html의 메뉴와 영업시간이 menu-data.js와 일치합니다.')
    return
  }
  fs.writeFileSync(page, after)
  console.log(
    before === after
      ? '이미 menu-data.js와 같습니다. 바꾼 내용이 없습니다.'
      : 'docs/index.html에 메뉴와 영업시간을 반영했습니다. 사이트에는 커밋하고 푸시해야 표시됩니다.'
  )
}

module.exports = { loadMenu }
if (require.main === module)
  build().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
