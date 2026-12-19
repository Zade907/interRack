import { copyFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const output = join(root, 'dist')
const ocr = join(output, 'ocr')
const modules = join(root, 'node_modules')

await mkdir(ocr, { recursive: true })

for (const name of await readdir(join(root, 'src'))) {
  await copyFile(join(root, 'src', name), join(output, name))
}

const tesseract = join(modules, 'tesseract.js')
const core = join(modules, 'tesseract.js-core')
const english = join(modules, '@tesseract.js-data', 'eng')
const copies = [
  [join(tesseract, 'dist', 'tesseract.esm.min.js'), 'tesseract.esm.min.js'],
  [join(tesseract, 'dist', 'tesseract.esm.min.js.map'), 'tesseract.esm.min.js.map'],
  [join(tesseract, 'dist', 'worker.min.js'), 'worker.min.js'],
  [join(tesseract, 'dist', 'worker.min.js.LICENSE.txt'), 'worker.min.js.LICENSE.txt'],
  [join(tesseract, 'LICENSE.md'), 'tesseract-license.md'],
  [join(core, 'LICENSE'), 'core-license.txt'],
  [join(english, '4.0.0_best_int', 'eng.traineddata.gz'), 'eng.traineddata.gz'],
]

for (const name of await readdir(core)) {
  if (name.includes('-lstm.') && /\.wasm(?:\.js)?$/.test(name)) copies.push([join(core, name), name])
}

await Promise.all(copies.map(([source, name]) => copyFile(source, join(ocr, name))))
console.log(`Load the unpacked extension from ${output}`)
