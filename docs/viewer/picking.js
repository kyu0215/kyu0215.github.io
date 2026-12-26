import * as T from '../assets/three.min.js'

// 정문과 함께 바깥에서는 표지판과 안내문, 안에서는 메뉴판 중 카메라와 가장 가까운 것을 찾는다.
// 회전하는 동안 매번 계산하므로 그보다 앞에 있는 물체만 검사하고, 하나라도 가리면 바로 끝낸다.
const ray = new T.Raycaster()
const hits = []
export function pick(shop, camera, point, inside = false) {
  ray.setFromCamera(point, camera)
  ray.far = Infinity
  const { door, signs, menus, blockers } = shop
  let nearest = null
  for (const [id, target] of Object.entries({ door, ...(inside ? menus : signs) })) {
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
export function pickAt(shop, canvas, camera, event, inside) {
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
