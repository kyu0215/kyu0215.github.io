// WebGL 없이도 같은 주차 금지 문양을 그릴 수 있도록 인쇄면을 분리한다.
export function drawSign(c) {
  c.fillStyle = '#292120'
  c.textAlign = 'center'
  c.font = '900 234px Pretendard'
  c.fillText('P', 256, 258)
  c.strokeStyle = '#e52320'
  c.lineWidth = 32
  c.beginPath()
  c.arc(256, 179, 149, 0, Math.PI * 2)
  c.stroke()
  c.beginPath()
  c.moveTo(151, 74)
  c.lineTo(361, 284)
  c.stroke()
  c.fillStyle = '#da1415'
  c.font = '900 182px Pretendard'
  c.fillText('주차X', 256, 521, 472)
}
