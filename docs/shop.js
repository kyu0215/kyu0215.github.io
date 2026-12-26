import * as T from './assets/three.min.js'
import { buildShell } from './model/building.js'
import { addStorefront } from './model/storefront.js'
import { batchStaticMeshes } from './model/instances.js'
import { lowPower } from './quality.js'

// 그림자 한 칸의 크기는 그대로 두고 매장이 들어가는 범위까지만 그림자 맵을 만들어 메모리를 줄인다.
function fitShadow(scene, light) {
  const toLight = new T.Matrix4().lookAt(light.position, scene.position, scene.up)
  toLight.setPosition(light.position).invert()
  const area = new T.Box3()
  const box = new T.Box3()
  const matrix = new T.Matrix4()
  scene.traverse(({ geometry, matrixWorld, receiveShadow }) => {
    if (!geometry || !receiveShadow) return
    geometry.boundingBox ?? geometry.computeBoundingBox()
    area.union(box.copy(geometry.boundingBox).applyMatrix4(matrix.multiplyMatrices(toLight, matrixWorld)))
  })
  const { min, max } = area.expandByScalar(0.1)
  Object.assign(light.shadow.camera, { left: min.x, right: max.x, top: max.y, bottom: min.y, near: 0.1, far: 32 })
  light.shadow.mapSize.set(Math.ceil((max.x - min.x) * 128), Math.ceil((max.y - min.y) * 128))
}

// 하늘빛, 주광, 후면광으로 외벽에 입체감을 주고 주광만 그림자를 만든다.
// 이벤트에는 노을이나 달빛처럼 장식과 어울리는 색을 쓴다.
const daylight = { sky: 0xfffaff, ground: 0xffe9ec, ambient: 1.78, sun: 0xfff5ef, strength: 2.2, rim: 0xfff2e6 }
function addLights(scene, { sky, ground, ambient, sun, strength, rim: back } = daylight) {
  scene.add(new T.HemisphereLight(sky, ground, ambient))
  const main = new T.DirectionalLight(sun, strength)
  main.position.set(-4, 10, 7)
  main.castShadow = !lowPower
  if (!lowPower) fitShadow(scene, main)
  main.shadow.normalBias = 0.023
  main.shadow.bias = -0.00022
  main.shadow.radius = 9
  const rim = new T.DirectionalLight(back, 1.15)
  rim.position.set(1, 4, -5)
  scene.add(main, rim)
}

// 뷰어마다 독립된 장면을 만들고 건물과 정면 장식을 차례로 조립한다.
export function createShop(photo, pig, decorate) {
  const scene = new T.Scene()
  const front = buildShell(scene)
  const storefront = addStorefront(front, photo, pig)
  const { door, signs, menus } = storefront
  const mood = decorate?.(front, storefront)
  scene.updateMatrixWorld(true)
  addLights(scene, mood)
  const blockers = batchStaticMeshes(scene, new Set([door, ...Object.values(signs), ...Object.values(menus)]))
  return { scene, blockers, ...storefront }
}
