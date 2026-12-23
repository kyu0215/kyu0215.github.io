// 휴대폰에서 코어 수와 메모리 정보가 부족하면 보수적인 설정으로 시작한다.
const touch = matchMedia('(pointer: coarse)').matches
const memory = navigator.deviceMemory
const cores = navigator.hardwareConcurrency
export const light = Boolean(
  (memory && memory <= 4) ||
  (cores && cores <= 4) ||
  (touch && (!memory || !cores || cores <= 6)) ||
  navigator.connection?.saveData
)

// 고밀도 화면에서도 전체 화면으로 이동했을 때 그리는 픽셀 수를 제한한다.
export const pixelLimit = light ? 520000 : touch ? 1250000 : 2200000
export const pixelRatio = light ? Math.min(1.35, devicePixelRatio) : Math.min(2, devicePixelRatio * 1.65)
export const contextOptions = { alpha: true, antialias: !light, preserveDrawingBuffer: !light }
