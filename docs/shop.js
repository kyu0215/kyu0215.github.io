import * as T from './assets/three.module.min.js'
import { buildShell } from './model/building.js'
import { addStorefront } from './model/storefront.js'
import { batchStaticMeshes } from './model/instances.js'
import { light } from './quality.js'

// 하늘빛, 주광, 후면광으로 외벽에 입체감을 주고 주광만 그림자를 만든다.
function addLights(scene) {
  scene.add(new T.HemisphereLight(0xfffaff, 0xffe9ec, 1.78))
  const main = new T.DirectionalLight(0xfff5ef, 2.2)
  main.position.set(-4, 10, 7)
  main.castShadow = !light
  main.shadow.mapSize.set(2048, 2048)
  Object.assign(main.shadow.camera, { left: -8, right: 8, top: 10, bottom: -6, near: 0.1, far: 32 })
  main.shadow.normalBias = 0.023
  main.shadow.bias = -0.00022
  main.shadow.radius = 9
  const rim = new T.DirectionalLight(0xfff2e6, 1.15)
  rim.position.set(1, 4, -5)
  scene.add(main, rim)
}

// 뷰어마다 독립된 장면을 만들고 건물과 정면 장식을 차례로 조립한다.
export function createShop(photo, pig) {
  const scene = new T.Scene()
  const front = buildShell(scene)
  const storefront = addStorefront(front, photo, pig)
  batchStaticMeshes(scene, new Set([storefront.door, storefront.parking, ...Object.values(storefront.menus)]))
  addLights(scene)
  return { scene, ...storefront }
}
