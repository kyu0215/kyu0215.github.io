// 매장을 꾸밀 날과 인사말. 해마다 같은 날은 '12-25'처럼, 음력 명절은 연도까지 적는다.
// before와 after는 그날의 며칠 전부터 며칠 뒤까지 꾸밀지 정한다. 적지 않으면 당일에만 꾸민다.
// 다른 날에 미리 보려면 주소 끝에 ?event=halloween처럼 붙인다. ?event=none은 평소 모습이다.
export const events = [
  { id: 'newyear', greeting: '새해 복 많이 받으세요', effect: '색종이', dates: ['01-01'] },
  {
    id: 'seollal',
    greeting: '즐거운 설날 보내세요',
    effect: '꽃잎',
    before: 1,
    after: 1,
    dates: [
      ...['2027-02-07', '2028-01-27', '2029-02-13', '2030-02-03', '2031-01-23'],
      ...['2032-02-11', '2033-01-31', '2034-02-19', '2035-02-08', '2036-01-28']
    ]
  },
  {
    id: 'chuseok',
    greeting: '풍성한 한가위 보내세요',
    effect: '낙엽',
    before: 1,
    after: 1,
    dates: [
      ...['2027-09-15', '2028-10-03', '2029-09-22', '2030-09-12', '2031-10-01'],
      ...['2032-09-19', '2033-09-08', '2034-09-27', '2035-09-16', '2036-10-04']
    ]
  },
  { id: 'halloween', greeting: '해피 할로윈', effect: '박쥐', dates: ['10-31'] },
  { id: 'christmas', greeting: '메리 크리스마스', effect: '눈', before: 1, dates: ['12-25'] }
]

// 보는 사람이 어느 나라에 있어도 한국 날짜를 따른다. 한국은 서머타임이 없어 항상 9시간 빠르다.
const DAY = 86400000
export const koreanTime = (now = Date.now()) => new Date(now + 9 * 3600000)

export function eventOn(now) {
  const today = koreanTime(now)
  const day = Math.floor(today / DAY)
  const year = today.getUTCFullYear()
  return events.find(({ dates, before = 0, after = 0 }) =>
    dates.some((date) => {
      // 연말과 연초에 걸친 기간도 찾도록 지난해와 다음 해까지 확인한다.
      const full = date.length > 5 ? [date] : [-1, 0, 1].map((n) => year + n + '-' + date)
      return full.some((text) => {
        const passed = day - Date.parse(text) / DAY
        return passed >= -before && passed <= after
      })
    })
  )
}

// 주소에 적은 이벤트가 있으면 날짜와 관계없이 그 모습을 보여 준다.
export function currentEvent() {
  const preview = new URLSearchParams(location.search).get('event')
  return preview == null ? eventOn() : events.find(({ id }) => id === preview)
}
