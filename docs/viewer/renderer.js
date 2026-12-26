import * as T from '../assets/three.min.js'
import { lowPower, pixelLimit, pixelRatio, contextOptions } from '../quality.js'

// 밀린 입력과 애니메이션을 먼저 처리하도록 잠시 쉰다.
export const pause = () => new Promise((resolve) => setTimeout(resolve))

// 바깥에서 볼 때 화면에 담는 가로 범위와 바라보는 높이. 실내로 이동하는 카메라는 view()로 이 값을 받아 이어서 움직인다.
const viewWidth = 14.34
const centerY = 3.25

// 카메라만 움직이는 정적 매장이므로 그림자 맵은 처음 한 번만 계산한다.
export function createRenderer(canvas, scene) {
  const renderer = new T.WebGLRenderer({ canvas, ...contextOptions })
  Object.assign(renderer.shadowMap, {
    enabled: !lowPower,
    type: T.PCFShadowMap,
    autoUpdate: false,
    needsUpdate: true
  })
  const camera = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 60)

  // 셰이더는 백그라운드에서 준비하고 텍스처는 나누어 올려 첫 장면을 그릴 때 화면이 멈추지 않게 한다.
  async function prepare() {
    await renderer.compileAsync(scene, camera)
    const maps = new Set()
    scene.traverse(({ material }) => material?.map && maps.add(material.map))
    let started = performance.now()
    for (const map of maps) {
      renderer.initTexture(map)
      if (performance.now() - started < 12) continue
      await pause()
      started = performance.now()
    }
  }

  // 직교 카메라의 가로 시야는 고정하고 캔버스 높이에 맞춰 세로 시야만 조정한다.
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const halfWidth = viewWidth / 2
    const halfHeight = (halfWidth * height) / width
    Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight })
    camera.updateProjectionMatrix()
    // 전체 화면으로 전환해도 과도한 픽셀 수로 카메라 이동이 끊기지 않게 한다.
    const ratio = Math.min(pixelRatio, Math.sqrt(pixelLimit / (width * height)))
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio))
      renderer.setDrawingBufferSize(width, height, ratio)
  }

  // 중심부터 받침대 아래까지의 높이와 바닥 대각선의 절반으로 세로 투영 범위를 계산한다.
  const baseRadius = Math.hypot(9.34, 6.36) / 2
  let view, onDraw
  function draw(angle, tilt) {
    // 카메라의 위치와 방향에 같은 회전을 적용해 꼭대기와 바닥을 지날 때도 방향이 이어진다.
    camera.rotation.set(-tilt, angle, 0, 'YXZ')
    camera.position.set(0, 0, 18).applyQuaternion(camera.quaternion)
    camera.position.y += centerY

    // 기울어진 받침대가 화면이나 하단 조작 버튼에 걸릴 때만 시야를 넓힌다.
    const extent = (centerY + 0.39) * Math.abs(Math.cos(tilt)) + baseRadius * Math.abs(Math.sin(tilt))
    const zoom = Math.min(1, 5.22 / extent)
    if (camera.zoom !== zoom) {
      camera.zoom = zoom
      camera.updateProjectionMatrix()
    }
    view = { angle, tilt, centerY, width: viewWidth / zoom }
    renderer.render(scene, camera)
    onDraw?.()
  }

  // 현재 모델의 표지판을 복제해 안내창에서 사용할 정면에 가까운 고해상도 이미지를 만든다.
  function signPreview(sign) {
    const studio = new T.Scene()
    const copy = sign.clone()
    copy.position.set(0, -0.76, 0)
    copy.rotation.y = -0.44
    studio.add(copy, new T.HemisphereLight(0xfffafa, 0xffe4db, 1.9))
    const light = new T.DirectionalLight(0xfff8f1, 2.12)
    light.position.set(-4, 8, 7)
    studio.add(light)
    const lens = new T.OrthographicCamera(-0.91, 0.91, 0.91, -0.91, 0.1, 20)
    lens.position.set(0, 1, 6)
    lens.lookAt(0, 0, 0)
    const size = lowPower ? 448 : 640
    renderer.setDrawingBufferSize(size, size, 1)
    try {
      renderer.render(studio, lens)
      return canvas.toDataURL()
    } finally {
      resize()
      draw(view.angle, view.tilt)
    }
  }
  return {
    prepare,
    signPreview,
    afterDraw(callback) {
      onDraw = callback
    },
    camera,
    view: () => view,
    draw,
    resize,
    renderTour: (camera) => renderer.render(scene, camera),
    dispose: () => renderer.dispose()
  }
}
