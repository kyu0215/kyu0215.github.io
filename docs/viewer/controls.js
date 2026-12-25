const HOME = 0.43
const ELEVATION = 0.31
const TURN = Math.PI * 2
const KEY_STEP = TURN / 24

// 누적 각도를 유지하면서 현재 위치에서 가장 가까운 초기 각도를 구한다.
function nearestHome(value, home) {
  return home + Math.round((value - home) / TURN) * TURN
}

// 화면을 보지 않아도 회전한 결과를 알 수 있도록 카메라에서 가장 크게 보이는 면을 구한다.
function visibleSide(angle, tilt) {
  const up = Math.sin(tilt)
  const right = Math.sin(angle) * Math.cos(tilt)
  const front = Math.cos(angle) * Math.cos(tilt)
  if (Math.abs(up) > 0.8) return up > 0 ? '옥상' : '바닥'
  if (Math.abs(front) >= Math.abs(right)) return front > 0 ? '정면' : '뒷면'
  return right > 0 ? '오른쪽 옆면' : '왼쪽 옆면'
}

// 현재 각도와 목표 각도를 분리한다. 포인터를 놓은 뒤에도 남은 회전이 자연스럽게 이어진다.
export function bindControls(host, draw, tour, interactions) {
  const canvas = host.querySelector('canvas')
  const reset = host.querySelector('.reset')
  const status = host.querySelector('.view-status')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const options = { signal: events.signal }
  let angle = HOME,
    tilt = ELEVATION,
    target = HOME,
    pitch = ELEVATION
  let drag = null,
    frame = 0
  let previous = 0
  let side = visibleSide(HOME, ELEVATION)

  // 정지 상태에서는 프레임을 예약하지 않는다. 모션 감소 설정 시 즉시 목표 각도로 이동한다.
  function tick(now) {
    frame = 0
    if (tour.active) return
    // 프레임 수가 적어도 회전이 끝날 때까지 걸리는 시간은 일정하게 유지한다.
    const elapsed = Math.min(100, Math.max(1, now - previous))
    previous = now
    const ease = reduced.matches ? 1 : 1 - Math.pow(drag ? 0.52 : 0.81, elapsed * 0.06)
    angle += (target - angle) * ease
    tilt += (pitch - tilt) * ease
    if (Math.abs(target - angle) + Math.abs(pitch - tilt) > 0.001) frame = requestAnimationFrame(tick)
    else {
      angle = target
      tilt = pitch
      // 회전하는 동안에는 알리지 않고, 멈춘 뒤 보이는 면이 달라졌을 때만 한 번 알린다.
      const current = visibleSide(angle, tilt)
      if (current !== side) status.textContent = '매장 ' + current + '이 보입니다.'
      side = current
    }
    draw(angle, tilt)
  }

  // 여러 입력을 한 프레임으로 모으고 한 바퀴를 다 돌면 초기화 버튼을 숨긴다.
  function move(nextAngle, nextTilt = pitch) {
    target = nextAngle
    pitch = nextTilt
    reset.hidden =
      Math.abs(target - nearestHome(target, HOME)) < 0.01 &&
      Math.abs(pitch - nearestHome(pitch, ELEVATION)) < 0.01
    if (!frame) {
      previous = performance.now() - 8
      frame = requestAnimationFrame(tick)
    }
  }

  // 여러 바퀴 회전한 뒤에도 가장 가까운 정면으로 복귀한다.
  function restore() {
    move(nearestHome(angle, HOME), nearestHome(tilt, ELEVATION))
  }

  // 드래그 시작점을 기억하고 캔버스 밖에서 놓아도 입력이 끝나도록 포인터를 캡처한다.
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        angle,
        tilt,
        moved: false
      }
    },
    options
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!drag) {
        interactions.hover(interactions.hit(e))
        return
      }
      if (drag.id !== e.pointerId) return
      // 손가락의 미세한 떨림과 매장 회전을 구별한다.
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return
      drag.moved = true
      interactions.hover(null)
      if (tour.active) {
        tour.lookAround(
          ((e.clientX - drag.lastX) * 3.6) / canvas.clientWidth,
          ((e.clientY - drag.lastY) * 2.3) / canvas.clientHeight
        )
        drag.lastX = e.clientX
        drag.lastY = e.clientY
        return
      }
      // 마우스와 터치 모두 매장 영역의 가로 또는 세로 길이만큼 움직이면 한 바퀴 회전한다.
      const yaw = drag.angle - ((e.clientX - drag.x) * TURN) / host.clientWidth
      const vertical = drag.tilt + ((e.clientY - drag.y) * TURN) / host.clientHeight
      move(yaw, vertical)
    },
    options
  )
  // 드래그가 아닌 짧은 클릭이나 탭이 정문이나 표지판에 닿은 경우에만 동작한다.
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (drag?.id !== e.pointerId) return
      const tap = !drag.moved
      drag = null
      if (tap) interactions.activate(interactions.hit(e))
    },
    options
  )
  canvas.addEventListener(
    'lostpointercapture',
    (e) => {
      if (drag?.id === e.pointerId) drag = null
    },
    options
  )

  // 회전 버튼은 90도 단위로, 방향키는 작은 각도로 움직인다.
  reset.addEventListener('click', restore, options)
  host.querySelector('.turn').addEventListener('click', () => move(target + TURN / 4), options)
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (tour.active) {
        if (tour.key(e.key)) e.preventDefault()
        return
      }
      switch (e.key) {
        case 'Enter':
          if (!e.repeat) tour.toggle()
          break
        case 'ArrowLeft':
          move(target - KEY_STEP)
          break
        case 'ArrowRight':
          move(target + KEY_STEP)
          break
        case 'ArrowUp':
          move(target, pitch + KEY_STEP)
          break
        case 'ArrowDown':
          move(target, pitch - KEY_STEP)
          break
        case 'Home':
        case 'Escape':
          restore()
          break
        default:
          return
      }
      e.preventDefault()
    },
    options
  )

  // 크기를 바꿀 때는 각도를 유지하고, 뷰어가 종료될 때는 입력과 대기 중인 프레임을 해제한다.
  return {
    redraw: () => draw(angle, tilt),
    destroy() {
      events.abort()
      cancelAnimationFrame(frame)
    }
  }
}
