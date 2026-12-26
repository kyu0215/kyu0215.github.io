import * as T from '../assets/three.min.js'
import { pick, pickAt } from './picking.js'

// 표식은 화면에 고정하지 않고 각 물체의 로컬 좌표를 화면으로 투영해 표시한다.
export function setupInteractions(host, shop, renderer, tour) {
  const canvas = host.querySelector('canvas')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const options = { signal: events.signal }

  const parkingInfo = document.querySelector('.parking-info')
  const preview = parkingInfo.querySelector('.big-sign')
  const noticeInfo = document.querySelector('.notice-info')
  // 확대 이미지는 이동 전에 한 번만 만들어 안내창이 열릴 때 시점이 튀지 않도록 한다.
  let previewReady = false
  function preparePreview() {
    if (previewReady) return
    preview.src = renderer.signPreview(shop.signs.parking)
    previewReady = true
  }

  // 안내창이 있는 물체는 info에 적는다. enlarged는 매장에 놓인 크기에서부터 커지는 요소다.
  const door = {
    id: 'door',
    object: shop.door,
    button: host.querySelector('.enter'),
    anchor: new T.Vector3(-0.565, 2.17, 0.09),
    center: new T.Vector3(-0.565, 1.38, 0.08)
  }
  const parking = {
    id: 'parking',
    object: shop.signs.parking,
    button: host.querySelector('.parking'),
    anchor: new T.Vector3(0, 1.53, 0),
    center: new T.Vector3(0, 0.68, 0.22),
    view: { name: '주차 표지판', yaw: 0.22, tilt: 0.32, width: 1.95, height: 2.55 },
    info: parkingInfo,
    enlarged: preview,
    background: parkingInfo.querySelector('.parking-card'),
    prepare: preparePreview
  }
  const notice = {
    id: 'notice',
    object: shop.signs.notice,
    button: host.querySelector('.notice'),
    // 종이 위쪽의 제목을 가리지 않도록 차양 끝단에 표시한다.
    anchor: new T.Vector3(0, 1.01, 0.02),
    center: new T.Vector3(0, 0, 0.01),
    // 차양에 가려지지 않도록 거의 눈높이에서 바라본다.
    view: { name: '유리에 붙은 안내문', yaw: 0.16, tilt: 0.06, width: 1.7, height: 2.1 },
    info: noticeInfo,
    enlarged: noticeInfo
  }
  const targets = [door, parking, notice]
  for (const { button } of targets) {
    const tip = document.createElement('span')
    tip.textContent = button.dataset.label
    button.append(tip)
  }

  function project(object, local) {
    return object.localToWorld(local.clone()).project(renderer.camera)
  }
  function update() {
    if (tour.active) return
    const facing = new T.Vector3(0, 0, 1).applyQuaternion(renderer.camera.quaternion)
    for (const target of targets) {
      const { id, object, button, anchor, center } = target
      const point = project(object, anchor)
      button.hidden =
        (target === door && facing.z < 0.16) || pick(shop, renderer.camera, project(object, center)) !== id
      if (!button.hidden) {
        // 캔버스는 부모 너비·높이의 120%이며 중심은 부모와 같다.
        button.style.left = 50 + 60 * point.x + '%'
        button.style.top = 50 - 60 * point.y + '%'
      }
    }
  }

  // 상단 버튼은 표지판이나 안내문까지 이동한 뒤 안내창을 열고, 닫으면 원래 시점으로 돌아간다.
  function visit(button, { object, center, view, info, prepare }) {
    if (info.open || tour.active) return
    prepare?.()
    tour.visit(button, { ...view, object, center }, (returnToShop) => {
      info.addEventListener('close', returnToShop, { ...options, once: true })
      info.showModal()
      if (!reduced.matches) {
        info.animate(
          [
            { transform: 'scale(.86)', opacity: 0 },
            { transform: 'none', opacity: 1 }
          ],
          { duration: 300, easing: 'ease-out' }
        )
      }
    })
  }

  // 매장에서 선택한 물체의 위치와 크기에서 시작해 안내창의 자리까지 확대한다.
  function enlarge({ object, center, enlarged }) {
    const point = project(object, center)
    const rect = canvas.getBoundingClientRect()
    const x = rect.left + (rect.width * (1 + point.x)) / 2
    const y = rect.top + (rect.height * (1 - point.y)) / 2
    const end = enlarged.getBoundingClientRect()
    const dx = x - end.left - end.width / 2,
      dy = y - end.top - end.height / 2
    const scale = Math.min(0.76, (rect.width * 0.11) / end.height)
    enlarged.animate(
      [{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')' }, { transform: 'none' }],
      { duration: 470, easing: 'cubic-bezier(.18,.82,.22,1)' }
    )
  }

  // 매장에 놓인 물체를 직접 선택하면 이동하지 않고 그 자리에서 바로 확대한다.
  function show(target) {
    const { info, background, prepare } = target
    if (info.open || tour.active) return
    prepare?.()
    info.showModal()
    if (reduced.matches) return
    enlarge(target)
    background?.animate([{ opacity: 0.52 }, { opacity: 1 }], { duration: 340 })
  }
  function hover(id) {
    if (tour.active) tour.hover(id)
    canvas.classList.toggle('pickable', !!id)
    for (const item of targets) item.button.classList.toggle('hovered', item.id === id)
  }

  // 안내문 표식은 미리보기에서도 쓰므로 렌더링이 중단되면 동작을 교체할 수 있게 한다.
  // 정문 버튼은 실내 이동을 맡은 tour.js에서 연결한다.
  for (const target of targets) if (target.info) target.button.onclick = () => show(target)
  canvas.addEventListener('pointerleave', () => hover(null), options)
  return {
    update,
    visitParking: (button) => visit(button, parking),
    visitNotice: (button) => visit(button, notice),
    hover,
    hit: (e) => (tour.active ? tour.hit(e) : pickAt(shop, canvas, renderer.camera, e)),
    activate(id) {
      hover(null)
      const target = targets.find((item) => item.id === id)
      if (target === door) tour.toggle()
      else if (target) show(target)
      else if (shop.menus[id]) tour.showMenu(id)
    },
    destroy() {
      events.abort()
      for (const { button, info } of targets) {
        if (info?.open) info.close()
        button.hidden = true
        button.onclick = null
      }
    }
  }
}
