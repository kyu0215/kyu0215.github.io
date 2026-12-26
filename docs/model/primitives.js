import * as T from '../assets/three.min.js'
import { lowPower } from '../quality.js'

const pi = Math.PI
export const white = '#fff4ea',
  coral = '#ff7769',
  brown = '#48342b',
  blue = '#268ece'
// 같은 재질과 상자 모양을 공유해 반복되는 창틀과 가구의 GPU 자원 사용을 줄인다.
const mats = new Map(),
  shapes = new Map()

// 이미 만든 재질은 그대로 사용하고 색상 값은 표준 재질로 변환한다.
function material(color) {
  if (color.isMaterial) return color
  if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.46 }))
  return mats.get(color)
}

// 부모 좌표계에 메시를 배치한다. 투명한 표면은 그림자 계산에서 제외한다.
export function mesh(parent, shape, col, x, y, z) {
  const obj = new T.Mesh(shape, material(col))
  obj.position.set(x, y, z)
  obj.castShadow = obj.receiveShadow = !obj.material.transparent
  parent.add(obj)
  return obj
}

// 가로, 높이, 깊이와 모서리 반경으로 상자를 만든다. 반경 0은 각진 상자다.
export function box(p, c, x, y, z, w, h, d, r = 0.025) {
  // 가는 몰딩과 작은 가구의 보이지 않는 모서리 분할을 줄인다.
  if (lowPower && Math.min(w, h, d) < 0.09) r = 0
  const k = [w, h, d, r].join()
  if (!shapes.has(k))
    shapes.set(
      k,
      r ? new T.RoundedBoxGeometry(w, h, d, !lowPower && r > 0.04 ? 3 : 1, r) : new T.BoxGeometry(w, h, d)
    )
  return mesh(p, shapes.get(k), c, x, y, z)
}

// 부품이 함께 이동하고 회전하도록 로컬 좌표의 기준을 만든다.
export function group(p, x, y, z, angle = 0) {
  const g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  g.rotation.y = angle
  return g
}
const ball = new T.SphereGeometry(1, lowPower ? 10 : 20, lowPower ? 7 : 14)

// 단위 구를 축별로 늘려 잎사귀, 꽃잎, 차양 장식에 사용한다.
export function oval(p, c, x, y, z, w, h, d) {
  const o = mesh(p, ball, c, x, y, z)
  o.scale.set(w, h, d)
  return o
}

// 윗면과 아랫면 반경이 다른 화분과 조명 등을 만든다.
export function cylinder(p, c, x, y, z, r1, r2, h) {
  const key = ['cylinder', r1, r2, h].join()
  if (!shapes.has(key)) shapes.set(key, new T.CylinderGeometry(r1, r2, h, lowPower ? 16 : 36))
  return mesh(p, shapes.get(key), c, x, y, z)
}

const textureScale = lowPower ? 0.5 : 1

// 간판이나 유리 무늬를 캔버스에 그린 뒤 색을 보존하는 sRGB 텍스처로 변환한다.
export function texture(w, h, fn) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * textureScale)
  canvas.height = Math.ceil(h * textureScale)
  const ctx = canvas.getContext('2d')
  ctx.scale(textureScale, textureScale)
  fn(ctx, w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = lowPower ? 1 : 4
  // 그래픽 메모리에 올린 뒤에는 다시 쓰지 않는 캔버스의 메모리를 비운다.
  map.onUpdate = () => {
    canvas.width = canvas.height = 0
  }
  return map
}

// 투명한 평면에 이미지를 입힌다. 뒤쪽 유리나 글자가 가려지지 않도록 깊이를 기록하지 않는다.
export function decal(p, map, x, y, z, w, h) {
  const obj = mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    x,
    y,
    z
  )
  obj.renderOrder = 2
  return obj
}

// 창틀과 화분이 닿는 곳에 부드러운 그림자를 더한다. flat은 바닥에 놓을 때 사용한다.
// Safari는 ctx.filter를 지원하지 않으므로 캔버스 밖에 그린 사각형의 그림자만 안쪽에 남긴다.
const shadows = new Map()
export function shade(p, x, y, z, w, h, a = 0.42, flat = false, blur = 22) {
  const key = [a, blur].join()
  if (!shadows.has(key))
    shadows.set(
      key,
      texture(256, 256, (ctx) => {
        // 그림자의 흐림과 거리는 ctx.scale의 영향을 받지 않아 배율을 직접 곱한다.
        ctx.shadowColor = 'rgba(47,12,12,' + a + ')'
        ctx.shadowBlur = blur * 2 * textureScale
        ctx.shadowOffsetX = 512 * textureScale
        ctx.fillRect(blur * 2 - 512, blur * 2, 256 - blur * 4, 256 - blur * 4)
      })
    )
  const obj = decal(p, shadows.get(key), x, y, z, w, h)
  obj.renderOrder = 0
  if (flat) obj.rotation.x = -pi / 2
}
