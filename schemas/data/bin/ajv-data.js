#!/usr/bin/env -S node --disable-warning=DEP0040
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

const cli = new URL('cli.js', import.meta.resolve('ajv-cmd')).href
const ajvCompile = new URL('compile.js', cli).href
const dataCompile = new URL('./ajv-data-compile.js', import.meta.url).href
if (!existsSync(fileURLToPath(cli))) {
  throw new Error(`ajv-data: ajv-cmd layout changed, ${cli} not found`)
}

// ajv-cmd 0.13.0 has no $data flag; send its validate and transpile through
// ajv-data-compile.js, so the CLI still parses every other option itself.
let redirected = false
registerHooks({
  resolve (specifier, context, nextResolve) {
    const resolved = nextResolve(specifier, context)
    if (resolved.url === ajvCompile && context.parentURL !== dataCompile) {
      redirected = true
      return { ...resolved, url: dataCompile }
    }
    return resolved
  }
})

await import(cli)
if (!redirected) {
  throw new Error(
    `ajv-data: ajv-cmd layout changed, ${ajvCompile} was not loaded`
  )
}
