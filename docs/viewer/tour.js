import * as T from '../assets/three.min.js'
import { pickAt } from './picking.js'
import { faceSign } from './sign-camera.js'
import { walkInside } from './walk-camera.js'

const { smoothstep, clamp } = T.MathUtils
const defaultPitch = -0.15
// 좁은 화면에서는 식탁을, 가로 화면에서는 식탁과 벽 간판을 함께 보여 준다.
const initialYaw = () => (innerWidth < innerHeight ? 1.38 : 1.04)

// 정문으로 들어가 홀을 둘러보거나 표지판 앞까지 다녀오는 이동을 시작하고 끝낸다.
export function createTour(host, canvas, shop, renderer, menu) {
  const { door } = shop
  const dialog = document.querySelector('.tour')
  const enter = document.querySelector('.enter')
  const leave = dialog.querySelector('.leave')
  const exitDoor = dialog.querySelector('.exit-door')
  const status = dialog.querySelector('.tour-status')
  const camera = new T.PerspectiveCamera(68, 1, 0.025, 300)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const outsideLabel = canvas.getAttribute('aria-label')
  const tourLabel = dialog.getAttribute('aria-label')
  const events = new AbortController()
  const options = { signal: events.signal }
  // 표식은 실제 출입문 또는 메뉴판의 로컬 좌표를 따라간다.
  const markers = [
    { button: exitDoor, object: door, point: new T.Vector3(-0.565, 1.62, -0.09) },
    ...Array.from(menu.pins, (button) => ({
      button,
      object: shop.menus[button.dataset.menu],
      point: new T.Vector3(0.78, 0.505, 0.05)
    }))
  ]
  let progress = 0,
    destination = 0,
    frame = 0,
    previous = 0
  let source, focus, yaw, pitch
  // 표지판이나 안내문을 보러 갈 때만 목적지를 저장한다. 비어 있으면 실내로 들어간다.
  let sign = null
  let onArrival = null

  // 시작점에서 한 바퀴 이상 회전한 상태라도 짧은 방향으로 정면에 맞춘다.
  const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))
  function draw() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (sign) faceSign(camera, sign, source, progress, width, height)
    else {
      walkInside(camera, { yaw, pitch }, source, progress, width, height)
      // 문이 열린 뒤 문턱을 통과하고 실내에 도착하면 다시 닫는다.
      door.rotation.y = 1.95 * smoothstep(progress, 0.25, 0.62) * (1 - smoothstep(progress, 0.84, 1))
    }
    renderer.renderTour(camera)
    if (!sign) placeMarkers()
  }
  function placeMarkers() {
    for (const { button, object, point } of markers) {
      const anchor = object.localToWorld(point.clone()).project(camera)
      button.hidden =
        progress !== 1 ||
        anchor.z > 1 ||
        anchor.z < 0 ||
        Math.abs(anchor.x) > 0.89 ||
        Math.abs(anchor.y) > 0.87
      if (!button.hidden) {
        button.style.left = (1 + anchor.x) * 50 + '%'
        button.style.top = (1 - anchor.y) * 50 + '%'
      }
    }
  }

  // 시선을 돌릴 때마다 표식이 바뀌므로 지금 Tab 키로 고를 수 있는 항목을 화면낭독기에 알린다.
  function announceChoices() {
    const names = markers.filter(({ button }) => !button.hidden).map(({ button }) => button.textContent.trim())
    const message = names.length
      ? '선택할 수 있는 항목: ' + names.join(', ')
      : '선택할 수 있는 항목이 없습니다. 방향키로 더 둘러보세요.'
    if (status.textContent !== message) status.textContent = message
  }

  // 돌아올 때는 기존 캔버스를 원래 위치로 복구하고 진입 전의 회전 각도를 그대로 유지한다.
  function finish() {
    cancelAnimationFrame(frame)
    frame = 0
    door.rotation.y = 0
    sign = onArrival = null
    status.textContent = ''
    dialog.setAttribute('aria-label', tourLabel)
    dialog.classList.remove('inside', 'looked')
    canvas.setAttribute('aria-label', outsideLabel)
    host.insertBefore(canvas, host.querySelector('.tools'))
    dialog.close()
    renderer.resize()
    renderer.draw(source.angle, source.tilt)
    focus?.focus({ preventScroll: true })
  }
  function tick(now) {
    frame = 0
    const duration = sign ? (destination ? 1750 : 900) : 2250
    const delta = reduced.matches ? 1 : clamp((now - previous) / duration, 0, 1)
    previous = now
    progress = destination ? Math.min(1, progress + delta) : Math.max(0, progress - delta)
    if (progress === 0 && !destination) return finish()
    draw()
    if (progress !== destination) frame = requestAnimationFrame(tick)
    else {
      if (!sign) {
        dialog.classList.add('inside')
        announceChoices()
      }
      // 이동을 마친 프레임에서만 실행해 동작 줄이기와 느린 기기에서도 순서를 지킨다.
      onArrival?.()
    }
  }
  // 애니메이션 중 나가기를 누르면 현재 위치에서 이동 경로를 거꾸로 따라간다.
  function travel(to) {
    destination = to
    previous = performance.now()
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(tick)
  }
  function open(trip = {}) {
    if (dialog.open) return
    ;({ sign = null, onArrival = null } = trip)
    const rect = canvas.getBoundingClientRect()
    const { angle, tilt, centerY, width } = renderer.view()
    source = {
      angle: wrap(angle),
      tilt: wrap(tilt),
      centerY,
      height: (width * innerHeight) / rect.width,
      offsetX: innerWidth / 2 - rect.left - rect.width / 2,
      offsetY: innerHeight / 2 - rect.top - rect.height / 2
    }
    yaw = initialYaw()
    pitch = defaultPitch
    focus = trip.trigger || (document.activeElement === enter ? enter : canvas)
    canvas.classList.remove('pickable')
    if (sign) dialog.setAttribute('aria-label', sign.name + '으로 이동')
    canvas.setAttribute(
      'aria-label',
      sign
        ? sign.name + '으로 이동 중입니다. Escape 키로 돌아가세요.'
        : '매장 내부. 드래그하거나 방향키로 둘러보고 양쪽 벽의 메뉴판을 선택하세요. Escape 키로 나가세요.'
    )
    dialog.append(canvas)
    dialog.showModal()
    canvas.focus({ preventScroll: true })
    renderer.resize()
    travel(1)
  }
  function close() {
    if (!dialog.open || !destination) return
    dialog.classList.remove('inside')
    yaw = wrap(yaw)
    travel(0)
  }

  // 실내에서는 눈높이를 유지해 시선만 회전한다.
  function lookAround(dx, dy) {
    if (sign || progress !== 1 || !destination) return
    dialog.classList.add('looked')
    yaw += dx
    pitch = clamp(pitch + dy, -1.38, 1.38)
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        draw()
        announceChoices()
      })
  }
  enter.disabled = false
  enter.addEventListener('click', () => open(), options)
  leave.addEventListener('click', close, options)
  exitDoor.addEventListener('click', close, options)
  dialog.addEventListener(
    'cancel',
    (e) => {
      e.preventDefault()
      close()
    },
    options
  )
  return {
    get active() {
      return dialog.open
    },
    showMenu: menu.open,
    enterForMenu: (trigger) => open({ trigger, onArrival: () => menu.open('dine') }),
    // 도착하면 원래 자리로 돌아가는 함수를 넘겨준다.
    visit: (trigger, sign, onArrival) => open({ trigger, sign, onArrival: () => onArrival(close) }),
    hover(id) {
      for (const pin of menu.pins) pin.classList.toggle('hovered', id === pin.dataset.menu)
    },
    hit(e) {
      if (sign || frame || (dialog.open && progress !== 1)) return null
      return pickAt(shop, canvas, camera, e, true)
    },
    toggle() {
      dialog.open ? close() : open()
    },
    lookAround,
    key(key) {
      switch (key) {
        case 'ArrowLeft':
          lookAround(0.19, 0)
          break
        case 'ArrowRight':
          lookAround(-0.19, 0)
          break
        case 'ArrowUp':
          lookAround(0, 0.15)
          break
        case 'ArrowDown':
          lookAround(0, -0.15)
          break
        case 'Home':
          lookAround(initialYaw() - yaw, defaultPitch - pitch)
          break
        case 'Escape':
          close()
          break
        default:
          return false
      }
      return true
    },
    redraw: draw,
    destroy() {
      events.abort()
      menu.close()
      if (dialog.open) finish()
      enter.hidden = true
    }
  }
}
