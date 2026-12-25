import * as T from '../assets/three.min.js'

// 표지판, 안내문, 정문 또는 실내 메뉴판 중 카메라와 가장 가까운 것을 찾는다.
// 회전하는 동안 매번 계산하므로 그보다 앞에 있는 물체만 검사하고, 하나라도 가리면 바로 끝낸다.
const ray = new T.Raycaster()
const hits = []
function pick(shop, camera, point, inside) {
  ray.setFromCamera(point, camera)
  ray.far = Infinity
  const { door, parking, notice, menus, blockers } = shop
  let nearest = null
  for (const [id, target] of Object.entries(inside ? { door, ...menus } : { door, parking, notice })) {
    const [hit] = ray.intersectObject(target)
    if (!hit) continue
    nearest = id
    ray.far = hit.distance
  }
  if (!nearest) return null
  hits.length = 0
  for (const { object, sphere } of blockers) {
    if (!ray.ray.intersectsSphere(sphere)) continue
    object.raycast(ray, hits)
    if (hits.length) return null
  }
  return nearest
}

// 클릭 지점을 캔버스의 정규화 좌표로 바꾼다.
export function pickAt(shop, canvas, camera, event, inside = false) {
  const rect = canvas.getBoundingClientRect()
  return pick(
    shop,
    camera,
    new T.Vector2(
      ((event.clientX - rect.left) * 2) / rect.width - 1,
      1 - ((event.clientY - rect.top) * 2) / rect.height
    ),
    inside
  )
}

// 표식은 화면에 고정하지 않고 각 물체의 로컬 좌표를 화면으로 투영해 표시한다.
export function setupInteractions(host, shop, renderer, tour) {
  const canvas = host.querySelector('canvas')
  const dialog = document.querySelector('.parking-info')
  const preview = dialog.querySelector('.big-sign')
  const notice = document.querySelector('.notice-info')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const options = { signal: events.signal }
  const targets = [
    {
      id: 'door',
      button: host.querySelector('.enter'),
      anchor: new T.Vector3(-0.565, 2.17, 0.09),
      center: new T.Vector3(-0.565, 1.38, 0.08)
    },
    {
      id: 'parking',
      button: host.querySelector('.parking'),
      anchor: new T.Vector3(0, 1.53, 0),
      center: new T.Vector3(0, 0.68, 0.22),
      view: { name: '주차 표지판', yaw: 0.22, tilt: 0.32, width: 1.95, height: 2.55 }
    },
    {
      id: 'notice',
      button: host.querySelector('.notice'),
      // 종이 위쪽의 제목을 가리지 않도록 차양 끝단에 표시한다.
      anchor: new T.Vector3(0, 1.01, 0.02),
      center: new T.Vector3(0, 0, 0.01),
      // 차양에 가려지지 않도록 거의 눈높이에서 바라본다.
      view: { name: '유리에 붙은 안내문', yaw: 0.16, tilt: 0.06, width: 1.7, height: 2.1 }
    }
  ]
  for (const { button } of targets) {
    const tip = document.createElement('span')
    tip.textContent = button.dataset.label
    button.append(tip)
  }

  function project(id, local) {
    return shop[id].localToWorld(local.clone()).project(renderer.camera)
  }
  function update() {
    if (tour.active) return
    const facing = new T.Vector3(0, 0, 1).applyQuaternion(renderer.camera.quaternion)
    for (const { id, button, anchor, center } of targets) {
      const point = project(id, anchor)
      button.hidden =
        (id === 'door' && facing.z < 0.16) || pick(shop, renderer.camera, project(id, center), false) !== id
      if (!button.hidden) {
        // 캔버스는 부모 너비·높이의 120%이며 중심은 부모와 같다.
        button.style.left = 50 + 60 * point.x + '%'
        button.style.top = 50 - 60 * point.y + '%'
      }
    }
  }

  // 확대 이미지는 이동 전에 한 번만 만들어 안내창이 열릴 때 시점이 튀지 않도록 한다.
  let previewReady = false
  function prepareParking() {
    if (!previewReady) {
      preview.src = renderer.signPreview(shop.parking)
      previewReady = true
    }
  }

  // 상단 버튼은 표지판이나 안내문까지 이동한 뒤 안내창을 열고, 닫으면 원래 시점으로 돌아간다.
  function visit(button, { id, center, view }, info) {
    if (info.open || tour.active) return
    if (id === 'parking') prepareParking()
    tour.visit(button, { ...view, object: shop[id], center }, (returnToShop) => {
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
  function enlarge(element, { id, center }) {
    const point = project(id, center)
    const rect = canvas.getBoundingClientRect()
    const x = rect.left + (rect.width * (1 + point.x)) / 2
    const y = rect.top + (rect.height * (1 - point.y)) / 2
    const end = element.getBoundingClientRect()
    const dx = x - end.left - end.width / 2,
      dy = y - end.top - end.height / 2
    const scale = Math.min(0.76, (rect.width * 0.11) / end.height)
    element.animate(
      [{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')' }, { transform: 'none' }],
      { duration: 470, easing: 'cubic-bezier(.18,.82,.22,1)' }
    )
  }

  // 표지판 자체를 직접 선택하면 해당 위치에서 바로 확대한다.
  function showParking() {
    if (dialog.open || tour.active) return
    prepareParking()
    dialog.showModal()
    if (reduced.matches) return
    enlarge(preview, targets[1])
    dialog.querySelector('.parking-card').animate([{ opacity: 0.52 }, { opacity: 1 }], { duration: 340 })
  }
  // 유리에 붙인 종이가 그대로 커지듯 안내창 전체를 확대한다.
  function showNotice() {
    if (notice.open || tour.active) return
    notice.showModal()
    if (!reduced.matches) enlarge(notice, targets[2])
  }
  function hover(id) {
    if (tour.active) tour.hover(id)
    canvas.classList.toggle('pickable', !!id)
    for (const item of targets) item.button.classList.toggle('hovered', item.id === id)
  }

  targets[1].button.addEventListener('click', showParking, options)
  // 미리보기에서도 쓰는 표식이므로 렌더링이 중단되면 동작을 교체할 수 있게 한다.
  targets[2].button.onclick = showNotice
  canvas.addEventListener('pointerleave', () => hover(null), options)
  return {
    update,
    visitParking: (button) => visit(button, targets[1], dialog),
    visitNotice: (button) => visit(button, targets[2], notice),
    hover,
    hit: (e) => (tour.active ? tour.hit(e) : pickAt(shop, canvas, renderer.camera, e)),
    activate(id) {
      hover(null)
      if (id === 'door') tour.toggle()
      if (id === 'parking') showParking()
      if (id === 'notice') showNotice()
      if (shop.menus[id]) tour.showMenu(id)
    },
    destroy() {
      events.abort()
      if (dialog.open) dialog.close()
      if (notice.open) notice.close()
      targets.forEach(({ button }) => (button.hidden = true))
    }
  }
}
