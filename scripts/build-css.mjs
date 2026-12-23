import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

/** Flatten theme.css into one file that needs no CSS @import support. */
function flatten(file) {
  return readFileSync(file, 'utf8').replace(/^@import '([^']+)';\n/gm, (_, path) => flatten(resolve(dirname(file), path)))
}

cpSync('src/lib/fonts', 'dist/fonts', { recursive: true })
writeFileSync('dist/theme.css', flatten('src/lib/theme.css'))
