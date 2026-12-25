const fs = require('node:fs')
const path = require('node:path')
const { buildSync } = require('esbuild')
const root = path.join(__dirname, 'docs')
const file = path.join(root, 'assets/three.min.js')

// 3D 코드에서 쓰는 이름만 모은다. 새 기능을 쓰면 npm run three로 다시 만들어야 한다.
const names = new Set()
for (const name of fs.readdirSync(root, { recursive: true })) {
  if (!name.endsWith('.js') || name.startsWith('assets')) continue
  const code = fs.readFileSync(path.join(root, name), 'utf8')
  if (!code.includes('three.min.js')) continue
  for (const [, used] of code.matchAll(/\bT\.([A-Za-z]\w*)/g)) names.add(used)
  for (const [, list] of code.matchAll(/import \{([^}]+)\} from '[^']*three\.min\.js'/g))
    for (const used of list.split(',')) names.add(used.trim())
}
const extra = 'RoundedBoxGeometry'
const core = [...names].filter((name) => name !== extra).sort()

// 쓰지 않는 로더와 재질 등을 빼고 한 파일로 묶어 휴대폰에서 받고 해석하는 시간을 줄인다.
const code = buildSync({
  stdin: {
    contents: `export { ${core.join(', ')} } from 'three'
      export { ${extra} } from 'three/addons/geometries/RoundedBoxGeometry.js'`,
    resolveDir: __dirname
  },
  write: false,
  bundle: true,
  format: 'esm',
  minify: true,
  legalComments: 'inline'
}).outputFiles[0].text
if (process.argv.includes('--check')) {
  if (fs.readFileSync(file, 'utf8') !== code)
    throw new Error('3D 코드에서 쓰는 기능과 three.min.js가 다릅니다. npm run three를 실행하세요.')
  console.log('three.min.js에 필요한 3D 기능이 모두 들어 있습니다.')
} else {
  fs.writeFileSync(file, code)
  console.log('three.min.js', code.length)
}
