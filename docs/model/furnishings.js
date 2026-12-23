import * as T from '../assets/three.module.min.js'
import { group, box, cylinder, oval, shade, white, brown } from './primitives.js'

// 테이블 한 개와 네 자리 의자, 식기, 따뜻한 펜던트 조명을 배치한다.
export function table(p, x) {
  const g = group(p, x, 0, -1.24)
  box(g, '#e99146', 0, 0.95, 0, 1.74, 0.11, 1.02)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      box(g, '#794331', i * 0.76, 0.46, j * 0.41, 0.09, 0.92, 0.09)
      box(g, '#9a5c37', i * 0.43, 0.95, j * 0.75, 0.58, 0.53, 0.082)
      box(g, '#9a5c37', i * 0.43, 0.62, j * 0.58, 0.58, 0.09, 0.48)
      // 등받이와 좌판을 받치는 네 다리
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          box(g, '#83452d', i * 0.43 + a * 0.225, 0.33, j * 0.58 + b * 0.178, 0.065, 0.52, 0.065)
      cylinder(g, white, i * 0.46, 1.04, j * 0.28, 0.1, 0.066, 0.09)
    }
  // 벽면 메뉴가 가려지지 않도록 등갓을 천장 가까이 단다.
  const ceilingLight = group(g, -0.23 * Math.sign(x), 0.21, 0)
  const lamp = new T.MeshBasicMaterial({ color: '#fff0b1' })
  cylinder(ceilingLight, brown, 0, 2.33, 0, 0.015, 0.015, 0.14)
  cylinder(ceilingLight, '#fdad46', 0, 2.23, 0, 0.06, 0.24, 0.22)
  oval(ceilingLight, lamp, 0, 2.11, 0, 0.17, 0.09, 0.17)
  const light = new T.PointLight(0xffb34e, 3.5, 3.6)
  light.position.set(0, 1.89, 0.27)
  ceilingLight.add(light)
}

// 화분 크기를 조절하고 잎사귀를 나선형으로 배열한다.
export function plant(p, x, z, scale) {
  const g = group(p, x, 0, z)
  g.scale.setScalar(scale)
  shade(g, 0, 0.014, 0, 1.05, 0.97, 0.78, true, 32)
  cylinder(g, white, 0, 0.27, 0, 0.306, 0.234, 0.54)
  cylinder(g, white, 0, 0.52, 0, 0.32, 0.32, 0.09)
  cylinder(g, '#51371d', 0, 0.573, 0, 0.275, 0.275, 0.01)
  cylinder(g, '#694220', 0, 0.8, 0, 0.038, 0.052, 0.6)
  const greens = ['#66882c', '#90a92b', '#5d851a', '#729725', '#9bb833']
  for (let i = 0; i < 37; i++) {
    const a = i * 2.4,
      t = i / 37,
      r = 0.36 - 0.21 * t
    const leaf = oval(
      g,
      greens[i % 5],
      Math.cos(a) * r,
      0.7 + t * 0.72,
      Math.sin(a) * r,
      0.26 - t * 0.07,
      0.058,
      0.115
    )
    leaf.rotation.order = 'YXZ'
    leaf.rotation.y = -a
    leaf.rotation.z = -0.55 + t * 1.65
    leaf.rotation.x = Math.sin(i) * 0.54
  }
  return g
}
