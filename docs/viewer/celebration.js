import { lowPower } from '../quality.js'

// 배경, 인사말, 떨어지는 효과로 화면을 이벤트에 맞게 꾸민다. 3D 화면이 없어도 똑같이 동작한다.
export function celebrate({ id, greeting, effect }) {
  const root = document.documentElement
  root.dataset.event = id
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--sky').trim()

  const banner = document.createElement('div')
  banner.className = 'greeting'
  const text = document.createElement('p')
  text.textContent = greeting
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="on" d="M8 5v14M16 5v14"/><path class="off" d="M8 5.5v13L18.5 12Z"/></svg>'
  banner.append(text, toggle)

  // 작은 조각마다 위치와 속도를 고르게 섞는다. 움직임은 CSS에서 처리해 3D 화면을 다시 그리지 않는다.
  const sky = document.createElement('div')
  sky.className = 'effect'
  sky.setAttribute('aria-hidden', 'true')
  const count = lowPower ? 14 : innerWidth < 600 ? 22 : 36
  for (let i = 1; i <= count; i++) {
    const mix = (step) => (i * step) % 1
    const piece = document.createElement('i')
    piece.style.cssText = `--x:${mix(0.618) * 100}%;--size:${0.6 + mix(0.414) * 0.8};--time:${10 + mix(0.732) * 9}s;--delay:${-mix(0.271) * 19}s;--sway:${mix(0.553) * 150 - 75}px`
    sky.append(piece)
  }

  // 계속 움직이는 화면이 불편한 사람은 언제든지 끌 수 있다.
  function show(on) {
    sky.hidden = !on
    toggle.classList.toggle('stopped', !on)
    toggle.setAttribute('aria-label', effect + ' 효과 ' + (on ? '끄기' : '켜기'))
    toggle.title = toggle.getAttribute('aria-label')
  }
  toggle.addEventListener('click', () => show(sky.hidden))
  show(true)
  document.querySelector('main').prepend(banner)
  document.querySelector('.hero-inner').append(sky)
}
