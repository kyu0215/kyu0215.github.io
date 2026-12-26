// 휴대폰에서 코어 수와 메모리 정보가 부족하면 보수적인 설정으로 시작한다.
// Safari는 메모리를 알려 주지 않고 코어 수도 4나 8로만 알려 주어 최신 아이폰까지 저사양으로 보인다.
// iOS 17은 A12 이상의 아이폰에만 설치되므로 이때 추가된 popover 지원 여부로 충분한 성능을 확인한다.
const touch = matchMedia('(pointer: coarse)').matches
const memory = navigator.deviceMemory
const cores = navigator.hardwareConcurrency
const recentApple = touch && navigator.vendor.startsWith('Apple') && 'popover' in HTMLElement.prototype
const limited =
  (memory && memory <= 4) || (cores && cores <= 4) || (touch && (!memory || !cores || cores <= 6))
export const lowPower = Boolean((limited && !recentApple) || navigator.connection?.saveData)

// 고밀도 화면에서도 전체 화면으로 이동했을 때 그리는 픽셀 수를 제한한다.
export const pixelLimit = lowPower ? 520000 : touch ? 1250000 : 2200000
export const pixelRatio = lowPower ? Math.min(1.35, devicePixelRatio) : Math.min(2, devicePixelRatio * 1.65)
export const contextOptions = { alpha: true, antialias: !lowPower }
