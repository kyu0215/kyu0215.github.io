// 벽면 메뉴판과 확대 화면에서 같은 가격을 사용한다. 없는 항목은 해당 주문 방식에서 생략한다.
const dishes = [
  { name: '족발 大 (앞발)', dine: 39000, takeout: 34000 },
  { name: '족발 中(뒷발)', dine: 34000, takeout: 30000 },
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
export function menuItems(type) {
  return dishes
    .filter((dish) => dish[type] != null)
    .map((dish) => ({
      name: dish.name,
      price: dish[type].toLocaleString('ko-KR') + '원'
    }))
}
