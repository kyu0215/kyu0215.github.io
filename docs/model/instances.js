import { InstancedMesh } from '../assets/three.module.min.js'

// 타일과 잎, 의자 다리처럼 모양과 재질이 같은 물체들을 한 번에 그린다.
// 클릭 판정과 문 열기에 쓰는 물체는 원래의 부모와 좌표계를 유지한다.
export function batchStaticMeshes(scene, interactive) {
  scene.updateMatrixWorld(true)
  const groups = new Map()
  function collect(node) {
    if (interactive.has(node)) return
    if (node.isMesh && !node.material.transparent && node.children.length === 0) {
      const key = node.geometry.id + '/' + node.material.id
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(node)
    }
    node.children.forEach(collect)
  }
  collect(scene)
  for (const objects of groups.values()) {
    if (objects.length < 3) continue
    const first = objects[0]
    const batch = new InstancedMesh(first.geometry, first.material, objects.length)
    batch.castShadow = first.castShadow
    batch.receiveShadow = first.receiveShadow
    objects.forEach((object, i) => {
      batch.setMatrixAt(i, object.matrixWorld)
      object.removeFromParent()
    })
    scene.add(batch)
  }
}
