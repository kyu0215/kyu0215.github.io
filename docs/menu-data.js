// 3D 간판과 유리에 붙인 안내문, 검색용 정보에 함께 쓴다. 화면에 적은 주소와 전화 연결은 index.html에 있다.
export const contact = { phone: '02-374-8386', street: '가재울로 39' }
// 벽면 메뉴판과 확대 화면에서 같은 가격을 사용한다. 없는 항목은 해당 주문 방식에서 생략한다.
export const dishes = [
  { name: '족발 大 (앞발)', dine: 39000, takeout: 34000 },
  { name: '족발 中 (뒷발)', dine: 34000, takeout: 30000 },
  { name: '냉채 족발 中', dine: 38000, takeout: 38000 },
  { name: '쟁반막국수', dine: 11000, takeout: 11000 },
  { name: '해물부추전', dine: 11000, takeout: 11000 },
  { name: '어리굴젓', dine: 5000 },
  { name: '부추 굴젓 비빔밥', dine: 5000 },
  { name: '어리굴젓 (약 200g)', takeout: 6000 },
  { name: '무말랭이', takeout: 1000 },
  { name: '부추', takeout: 1000 },
  { name: '상추셋트', takeout: 1000 },
  { name: '된장국', takeout: 1000 }
]
// 유리에 붙인 안내문과 안내창, 검색용 정보에 함께 쓴다. 적지 않은 요일은 휴무로 표시한다.
// 요일은 '화~금'이나 '토, 일'처럼 월요일부터 일요일 순서로 적는다.
export const hours = [
  { days: '화~금', open: '15:00', close: '22:00' },
  { days: '토, 일', open: '13:00', close: '22:00' }
]
const week = [...'월화수목금토일']
export function listDays(days) {
  return days.split(',').flatMap((part) => {
    const [first, last = first] = part.split('~').map((day) => week.indexOf(day.trim()))
    if (first < 0 || last < first) throw new Error('영업시간의 요일을 확인하세요: ' + days)
    return week.slice(first, last + 1)
  })
}
export function closedDays() {
  const open = hours.flatMap(({ days }) => listDays(days))
  return week
    .filter((day) => !open.includes(day))
    .map((day) => day + '요일')
    .join(', ')
}
export const formatPrice = (price) => String(price).replace(/\B(?=(\d{3})+$)/g, ',') + '원'
export function menuItems(type) {
  return dishes
    .filter((dish) => dish[type] != null)
    .map((dish) => ({ name: dish.name, price: formatPrice(dish[type]) }))
}
