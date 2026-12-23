import * as T from '../assets/three.module.min.js'
import { box, group, oval, white, coral, blue, shade, texture } from './primitives.js'

// 층과 방향에 관계없이 창틀, 유리 그라데이션, 위아래 턱을 한 세트로 배치한다.
export function windowFrame(p, x, y, width = 1.48, height = 1.24, trim = coral) {
  const g = group(p, x, y, 0)
  shade(g, 0, -0.08, 0.005, width * 1.6, height * 1.6, 0.46)
  box(g, white, 0, 0, 0.05, width, height, 0.12)
  for (const s of [-1, 1]) {
    box(g, white, s * (width / 2 - 0.05), 0, 0.115, 0.1, height - 0.09, 0.11, 0.016)
  }
  const glass = new T.MeshStandardMaterial({
    map: texture(128, 256, (ctx, w, h) => {
      let grd = ctx.createLinearGradient(0, 0, 10, h)
      grd.addColorStop(0, '#314849')
      grd.addColorStop(1, '#84aeb2')
      ctx.fillStyle = grd
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#26333078'
      ctx.lineWidth = 12
      ctx.strokeRect(-1, -3, w + 4, h + 6)
    })
  })
  for (const side of [-1, 1]) {
    box(g, glass, (side * width) / 4, 0, 0.114, width / 2 - 0.12, height - 0.21, 0.02, 0.008)
    box(g, trim, 0, (side * height) / 2, 0.1, width + 0.21, 0.15, 0.31, 0.04)
  }
}

// 파란 차양의 너비를 n등분해 물결 모양 끝단을 맞춘다.
export function awning(p, x, width, n) {
  const g = group(p, x, 2.6, 0)
  box(g, blue, 0, -0.19, 0.46, width, 0.095, 1.11, 0.036).rotation.x = 0.35
  box(g, blue, 0, -0.436, 0.977, width, 0.19, 0.095)
  const step = width / n
  for (let i = 0; i < n; i++) {
    oval(g, blue, -width / 2 + (i + 0.5) * step, -0.493, 0.971, step * 0.518, 0.135, 0.046)
  }
}
