import * as ajvCompile from 'ajv-cmd/compile'

export const instance = (options = {}) =>
  ajvCompile.instance({ ...options, $data: true })

export const compile = (schema, options = {}) =>
  ajvCompile.compile(schema, { ...options, $data: true })

export default compile
