import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const fixture = fileURLToPath(
  new URL('./fixtures/data-ref.schema.json', import.meta.url)
)
const wrapper = fileURLToPath(new URL('../bin/ajv-data.js', import.meta.url))
const ajvCli = fileURLToPath(new URL('cli.js', import.meta.resolve('ajv-cmd')))

const run = (script, args) =>
  spawnSync(process.execPath, ['--disable-warning=DEP0040', script, ...args], {
    encoding: 'utf8'
  })

const outDir = mkdtempSync(join(tmpdir(), 'schema-data-ref-'))
after(() => rmSync(outDir, { recursive: true, force: true }))

let transpiled
const loadValidator = () => {
  transpiled ??= (async () => {
    const output = join(outDir, 'index.js')
    const res = run(wrapper, [
      'transpile',
      fixture,
      '--loop-enum',
      '1500',
      '--coerce-types',
      '--use-defaults',
      'empty',
      '--all-errors',
      '-o',
      output
    ])
    assert.equal(res.status, 0, res.stderr)
    return (await import(pathToFileURL(output))).default
  })()
  return transpiled
}

test('ajv-cmd without $data › rejects the $data fixture with "must be number"', () => {
  const res = run(ajvCli, ['validate', fixture, '--valid', '--strict', 'true'])
  assert.equal(res.status, 1)
  assert.match(res.stderr, /minimum must be number/)
})

test('ajv-data wrapper › strict validate accepts the $data fixture', () => {
  const res = run(wrapper, ['validate', fixture, '--valid', '--strict', 'true'])
  assert.equal(res.status, 0, res.stderr)
  assert.match(res.stdout, /is valid, success/)
})

test('ajv-data wrapper › transpiled validator rejects Value below Other', async () => {
  const validate = await loadValidator()
  assert.equal(validate({ Value: -30, Other: -20 }), false)
  assert.deepEqual(
    validate.errors.map((e) => [e.instancePath, e.keyword, e.params.limit]),
    [['/Value', 'minimum', -20]]
  )
})

test('ajv-data wrapper › transpiled validator accepts Value above Other', async () => {
  const validate = await loadValidator()
  assert.equal(validate({ Value: -10, Other: -20 }), true)
  assert.equal(validate.errors, null)
})

const countData = (node) =>
  node && typeof node === 'object'
    ? Number(Object.hasOwn(node, '$data')) +
      Object.values(node).reduce((sum, child) => sum + countData(child), 0)
    : 0
const readJson = (path) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))

test('build output: primary, backend and quality-control index.json carry no $data key', () => {
  assert.equal(countData(readJson('./fixtures/data-ref.schema.json')), 1)
  for (const target of ['primary', 'backend', 'quality-control']) {
    assert.equal(countData(readJson(`../${target}/index.json`)), 0, target)
  }
})
