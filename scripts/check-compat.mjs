// Checks the built files, not the config, against the Safari 14.0 floor.
// Vite converts syntax but never adds missing APIs or fixes unsupported CSS.
import { parse } from 'acorn'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const dir = new URL('../dist/', import.meta.url).pathname
const problems = []

/** Missing from Safari 14.0. React guards the ones it uses, so our own guard patterns look for bare calls. */
const JS = [
  [/\bstructuredClone\(/, 'structuredClone (15.4)'],
  [/\.at\(-?\d/, 'Array.prototype.at (15.4)'],
  [/\.(findLast|findLastIndex|toSorted|toReversed|toSpliced)\(/, 'findLast / toSorted family'],
  [/\bObject\.hasOwn\(/, 'Object.hasOwn (15.4)'],
  [/\brandomUUID\(/, 'crypto.randomUUID (15.4)'],
  [/\.replaceAll\(\/[^/]*\/(?!g)/, 'replaceAll with a non-global regex'],
  [/\(\?<[=!]/, 'regex lookbehind (16.4)'],
]
const CSS = [
  [/[;{]\s*(row-|column-)?gap\s*:/, 'gap: flexbox gap is 14.1+, use margins'],
  [/[;{]\s*inset(-inline|-block)?(-start|-end)?\s*:/, 'inset (14.1)'],
  [/[;{]\s*aspect-ratio\s*:/, 'aspect-ratio (15)'],
  [/\d[dsl]v[hwib]\b/, 'dynamic viewport units (15.4)'],
  [/:has\(|:focus-visible/, ':has / :focus-visible (15.4)'],
  [/@layer|@container|@property|color-mix\(|oklch\(|oklab\(/, 'modern at-rule or colour function'],
  [/[;{]\s*(translate|rotate|scale)\s*:/, 'separate transform properties (14.1)'],
]

for (const file of ['sw.js', ...readdirSync(join(dir, 'assets')).map((name) => join('assets', name))]) {
  const text = file.endsWith('.js') || file.endsWith('.css') ? readFileSync(join(dir, file), 'utf8') : ''
  const rules = file.endsWith('.js') ? JS : file.endsWith('.css') ? CSS : []
  for (const [pattern, name] of rules) {
    const hit = pattern.exec(text)
    if (hit) problems.push(`${file}: ${name}\n    …${text.slice(Math.max(0, hit.index - 50), hit.index + 60)}…`)
  }
  if (file.endsWith('.js')) {
    try {
      // ES2021 grammar allows ??= (Safari 14.0) and rejects class fields and top-level await (14.1 and later).
      parse(text, { ecmaVersion: 2021, sourceType: 'module' })
    } catch (error) {
      problems.push(`${file}: syntax newer than ES2021: ${error.message}`)
    }
  }
}

if (problems.length) {
  console.error('Not safe for Safari 14.0:\n' + problems.map((p) => '  ' + p).join('\n'))
  process.exit(1)
}
console.log('compat: built JS and CSS look fine for Safari 14.0')
