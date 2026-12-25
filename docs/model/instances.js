import * as T from '../assets/three.min.js'

// 꼭짓점이 이보다 많은 물체 묶음은 모양을 공유하고, 적은 묶음은 하나의 큰 모양으로 합친다.
const mergeLimit = 2600

// 색만 다르고 표면이 같은 재질은 함께 그릴 수 있다. 색은 물체마다 따로 저장한다.
function surface({ type, map, roughness }) {
  return [type, map?.id, roughness].join('/')
}
function tinted(source, options) {
  const material = source.clone()
  material.color.set('white')
  return Object.assign(material, options)
}

// 카메라 쪽으로 튀어나온 부분부터 그리면 뒤에 가려질 실내 픽셀을 계산하지 않아도 된다.
function frontToBack(objects) {
  const depth = new Map()
  const box = new T.Box3()
  for (const object of objects) {
    object.geometry.boundingBox ?? object.geometry.computeBoundingBox()
    depth.set(object, box.copy(object.geometry.boundingBox).applyMatrix4(object.matrixWorld).max.z)
  }
  return objects.sort((a, b) => depth.get(b) - depth.get(a))
}

// 각 물체를 묶음의 좌표로 옮긴 뒤 위치, 방향, 색을 한 버퍼에 이어 붙인다.
function mergeMeshes(objects, material, root) {
  const toRoot = root.matrixWorld.clone().invert()
  const matrix = new T.Matrix4()
  const turn = new T.Matrix3()
  const vector = new T.Vector3()
  const vertices = objects.reduce((n, { geometry }) => n + geometry.attributes.position.count, 0)
  const merged = new T.BufferGeometry()
  const buffer = (name, size) => {
    const array = new Float32Array(vertices * size)
    merged.setAttribute(name, new T.BufferAttribute(array, size))
    return array
  }
  const positions = buffer('position', 3)
  const normals = buffer('normal', 3)
  const colors = buffer('color', 3)
  const uvs = material.map && buffer('uv', 2)
  const indices = []
  let offset = 0
  for (const { geometry, matrixWorld, material: { color } } of frontToBack(objects)) {
    const { index, drawRange } = geometry
    const { position, normal, uv } = geometry.attributes
    matrix.multiplyMatrices(toRoot, matrixWorld)
    turn.getNormalMatrix(matrix)
    for (let i = 0; i < position.count; i++) {
      const at = (offset + i) * 3
      vector.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray(positions, at)
      vector.fromBufferAttribute(normal, i).applyNormalMatrix(turn).toArray(normals, at)
      color.toArray(colors, at)
    }
    uvs?.set(uv.array, offset * 2)
    const end = index ? index.count : position.count
    for (let i = drawRange.start; i < end; i++) indices.push(offset + (index ? index.getX(i) : i))
    offset += position.count
  }
  merged.setIndex(indices)
  return new T.Mesh(merged, material)
}

function shareShape(objects, material) {
  const batch = new T.InstancedMesh(objects[0].geometry, material, objects.length)
  objects.forEach((object, i) => {
    batch.setMatrixAt(i, object.matrixWorld)
    batch.setColorAt(i, object.material.color)
  })
  return batch
}

// 그래픽 메모리에 올린 뒤에는 원본 배열을 비운다. 화면에 들어오는지 판단할 범위는 먼저 구해 둔다.
function release(geometry) {
  geometry.computeBoundingSphere()
  for (const attribute of [...Object.values(geometry.attributes), geometry.index])
    attribute.onUpload(function () {
      this.array = null
    })
}

// 표면이 같은 물체끼리 모으고, 그 안에서 모양이 같은 것을 다시 모은다.
function groupBySurface(root, skipped) {
  const surfaces = new Map()
  function collect(node) {
    if (skipped?.has(node)) return
    if (node.isMesh && !node.material.transparent && node.children.length === 0) {
      node.geometry.boundingSphere ?? node.geometry.computeBoundingSphere()
      const key = surface(node.material)
      if (!surfaces.has(key)) surfaces.set(key, new Map())
      const shapes = surfaces.get(key)
      if (!shapes.has(node.geometry)) shapes.set(node.geometry, [])
      shapes.get(node.geometry).push(node)
    }
    node.children.forEach(collect)
  }
  collect(root)
  return surfaces.values()
}

// 타일과 잎, 창틀처럼 움직이지 않는 물체를 모아 그리는 횟수를 줄인다.
// 표지판이나 정문을 가릴 수 있는 물체와 그 물체를 감싸는 구를 돌려준다.
export function batchStaticMeshes(scene, interactive) {
  const blockers = []
  const place = (batch) => {
    batch.castShadow = batch.receiveShadow = true
    scene.add(batch)
  }
  for (const shapes of groupBySurface(scene, interactive)) {
    const small = []
    const large = []
    for (const [geometry, objects] of shapes)
      if (geometry.attributes.position.count * objects.length > mergeLimit && objects.length > 1) large.push(objects)
      else small.push(...objects)
    const source = (small[0] ?? large[0][0]).material
    // 합친 모양은 너무 커서 클릭 판정이 느리므로 판정에는 합치기 전의 물체를 쓴다.
    for (const object of [...small, ...large.flat()]) {
      object.removeFromParent()
      const { boundingSphere } = object.geometry
      blockers.push({ object, sphere: boundingSphere.clone().applyMatrix4(object.matrixWorld) })
    }
    if (small.length) {
      const merged = mergeMeshes(small, tinted(source, { vertexColors: true }), scene)
      release(merged.geometry)
      place(merged)
    }
    const shared = tinted(source)
    for (const objects of large) place(shareShape(objects, shared))
  }
  // 클릭 판정과 문 열기에 쓰는 물체는 원래의 좌표계를 유지한 채 안쪽 부품만 합친다.
  for (const root of interactive)
    for (const shapes of groupBySurface(root)) {
      const parts = [...shapes.values()].flat()
      const merged = mergeMeshes(parts, tinted(parts[0].material, { vertexColors: true }), root)
      merged.castShadow = parts[0].castShadow
      merged.receiveShadow = parts[0].receiveShadow
      for (const part of parts) part.removeFromParent()
      root.add(merged)
    }
  return blockers
}
