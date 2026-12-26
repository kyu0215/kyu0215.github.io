import { setupInteractions } from './interactions.js'
import { createShop } from '../shop.js'
import { bindControls } from './controls.js'
import { createRenderer, pause } from './renderer.js'
import { createTour } from './tour.js'
import { bindShortcuts } from './shortcuts.js'

// 3D 기능을 지원하는 브라우저에서만 장면을 조립하고 그래픽 메모리에 올린다.
export async function prepareScene(canvas, { photo, pig }, decorate) {
  const shop = createShop(photo, pig, decorate)
  await pause()
  const renderer = createRenderer(canvas, shop.scene)
  await renderer.prepare()
  return { shop, renderer }
}

// 준비한 장면을 화면에 표시하고 조작을 연결한다.
export function mountScene(host, { shop, renderer }, menu, onLoss) {
  const canvas = host.querySelector('canvas')
  const tour = createTour(host, canvas, shop, renderer, menu)
  const interactions = setupInteractions(host, shop, renderer, tour)
  renderer.afterDraw(interactions.update)
  const controls = bindControls(host, renderer.draw, tour, interactions)
  const resize = () => {
    renderer.resize()
    if (tour.active) tour.redraw()
    else controls.redraw()
  }
  const observer = new ResizeObserver(() => {
    if (lastWidth === canvas.clientWidth && lastHeight === canvas.clientHeight) return
    lastWidth = canvas.clientWidth
    lastHeight = canvas.clientHeight
    resize()
  })

  // 그래픽 컨텍스트를 잃으면 불필요한 이벤트와 반복 렌더링을 중지한다.
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      observer.disconnect()
      // 실내에서 돌아오며 한 번 더 그릴 때 이미 정리한 표식이 다시 나타나지 않게 한다.
      renderer.afterDraw(null)
      controls.destroy()
      interactions.destroy()
      tour.destroy()
      renderer.dispose()
      onLoss()
    },
    { once: true }
  )

  // ResizeObserver가 마운트 직후 보내는 첫 알림으로 같은 화면을 두 번 그리지 않는다.
  let lastWidth = canvas.clientWidth
  let lastHeight = canvas.clientHeight
  resize()
  observer.observe(canvas)
  bindShortcuts(host, {
    notice: interactions.visitNotice,
    parking: interactions.visitParking,
    menu: tour.enterForMenu
  })
}
