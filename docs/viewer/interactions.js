import * as T from '../assets/three.module.min.js'

// 가려진 곳을 잘못 선택하지 않도록 카메라와 가장 가까운 물체가 표지판, 정문 또는 실내 메뉴판인지 확인한다.
const ray = new T.Raycaster()
function pick(shop, camera, point, inside) {
  ray.setFromCamera(point, camera)
  const targets = inside ? { door: shop.door, ...shop.menus } : { door: shop.door, parking: shop.parking }
  if (!Object.values(targets).some((target) => ray.intersectObject(target).length)) return null
  for (const { object } of ray.intersectObjects(shop.scene.children)) {
    for (const [id, target] of Object.entries(targets)) if (target.getObjectById(object.id)) return id
    if (object.material.depthWrite) return null
  }
  return null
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
      center: new T.Vector3(0, 0.68, 0.22)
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

  // 상단 버튼은 표지판까지 이동한 뒤 안내창을 열고, 닫으면 원래 시점으로 돌아간다.
  function visitParking(button) {
    if (dialog.open || tour.active) return
    prepareParking()
    tour.visitParking(button, (returnToShop) => {
      dialog.addEventListener('close', returnToShop, { ...options, once: true })
      dialog.showModal()
      if (!reduced.matches) {
        dialog.querySelector('.parking-card').animate(
          [
            { transform: 'scale(.86)', opacity: 0 },
            { transform: 'none', opacity: 1 }
          ],
          { duration: 300, easing: 'ease-out' }
        )
      }
    })
  }

  // 표지판 자체를 직접 선택하면 해당 위치에서 바로 확대한다.
  function showParking() {
    if (dialog.open || tour.active) return
    const point = project('parking', targets[1].center)
    const rect = canvas.getBoundingClientRect()
    const x = rect.left + (rect.width * (1 + point.x)) / 2
    const y = rect.top + (rect.height * (1 - point.y)) / 2
    prepareParking()
    dialog.showModal()
    if (reduced.matches) return
    const end = preview.getBoundingClientRect()
    const dx = x - end.left - end.width / 2,
      dy = y - end.top - end.height / 2
    const scale = Math.min(0.76, (rect.width * 0.11) / end.height)
    preview.animate(
      [{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')' }, { transform: 'none' }],
      { duration: 470, easing: 'cubic-bezier(.18,.82,.22,1)' }
    )
    dialog.querySelector('.parking-card').animate([{ opacity: 0.52 }, { opacity: 1 }], { duration: 340 })
  }
  function hover(id) {
    if (tour.active) tour.hover(id)
    canvas.classList.toggle('pickable', !!id)
    for (const item of targets) item.button.classList.toggle('hovered', item.id === id)
  }

  targets[1].button.addEventListener('click', showParking, options)
  canvas.addEventListener('pointerleave', () => hover(null), options)
  return {
    update,
    visitParking,
    hover,
    hit: (e) => (tour.active ? tour.hit(e) : pickAt(shop, canvas, renderer.camera, e)),
    activate(id) {
      hover(null)
      if (id === 'door') tour.toggle()
      if (id === 'parking') showParking()
      if (shop.menus[id]) tour.showMenu(id)
    },
    destroy() {
      events.abort()
      if (dialog.open) dialog.close()
      targets.forEach(({ button }) => (button.hidden = true))
    }
  }
}
