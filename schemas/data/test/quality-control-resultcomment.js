import { test } from 'node:test'
import assert from 'node:assert/strict'
import validateQualityControl from '../quality-control/index.js'
import validateFrontend from '../frontend/index.js'

const base = {
  MonitoringLocationID: 'A1',
  ActivityMediaName: 'surface Water'
}

const qcMessages = (ResultComment) => {
  validateQualityControl({ ...base, ResultComment })
  return (validateQualityControl.errors ?? []).map((error) => error.message)
}

const csvInjectionPaths = (ResultComment) => {
  validateFrontend({ ResultComment })
  return (validateFrontend.errors ?? [])
    .filter((error) => error.message === 'error-CSVInjection')
    .flatMap((error) => error.params.errors.map((e) => e.instancePath))
}

const rows = {
  empty: undefined,
  leading: '\r\npreceding carriage return',
  leadingAndTrailing: '\r\npreceding and trailing carriage return\r\n\r\n',
  multiline: 'internal carriage return\r\nsecond line',
  startsInvalid: '@starts w invalid character',
  internalSpecial: 'internal special character@ abcd',
  normal: 'normal comment'
}

// *** ResultComment WhiteSpace *** //
test('Should not flag white space when ResultComment is absent', async (t) => {
  assert.deepEqual(qcMessages(rows.empty), [])
})

test('Should flag white space when ResultComment has a leading line break', async (t) => {
  assert.deepEqual(qcMessages(rows.leading), ['qc-WhiteSpace'])
})

test('Should flag white space when ResultComment has leading and trailing line breaks', async (t) => {
  assert.deepEqual(qcMessages(rows.leadingAndTrailing), ['qc-WhiteSpace'])
})

test('Should accept a multi-line ResultComment without leading or trailing white space', async (t) => {
  assert.deepEqual(qcMessages(rows.multiline), [])
})

test('Should accept a multi-line ResultComment with a blank line inside', async (t) => {
  assert.deepEqual(qcMessages('first\r\n\r\nthird\nfourth\rfifth'), [])
})

test('Should flag white space when a multi-line ResultComment has trailing space', async (t) => {
  assert.deepEqual(qcMessages('first line\r\nsecond line '), ['qc-WhiteSpace'])
})

test('Should flag white space when a multi-line ResultComment has a trailing line break', async (t) => {
  assert.deepEqual(qcMessages('first line\r\nsecond line\r\n'), [
    'qc-WhiteSpace'
  ])
})

test('Should flag white space when a multi-line ResultComment has a leading space', async (t) => {
  assert.deepEqual(qcMessages(' first line\r\nsecond line'), ['qc-WhiteSpace'])
})

test('Should flag white space when a multi-line ResultComment has a leading tab', async (t) => {
  assert.deepEqual(qcMessages('\tfirst line\r\nsecond line'), ['qc-WhiteSpace'])
})

test('Should not flag white space for other ResultComment rows', async (t) => {
  assert.deepEqual(qcMessages(rows.startsInvalid), [])
  assert.deepEqual(qcMessages(rows.internalSpecial), [])
  assert.deepEqual(qcMessages(rows.normal), [])
})

// *** single-line ResultComment, unchanged behaviour *** //
test('Should accept single-line ResultComment without leading or trailing white space', async (t) => {
  for (const value of ['a', 'a b', 'a  b', 'a\tb', 'Bar River', '1.5 mg/L']) {
    assert.deepEqual(qcMessages(value), [], JSON.stringify(value))
  }
})

test('Should flag white space on single-line ResultComment with leading or trailing white space', async (t) => {
  for (const value of [' a', 'a ', ' a ', '  ', '\ta', 'a\t', '\na', 'a\n']) {
    assert.deepEqual(
      qcMessages(value),
      ['qc-WhiteSpace'],
      JSON.stringify(value)
    )
  }
})

// *** other columns keep the single-line rule *** //
test('Should keep flagging an internal line break on other white space columns', async (t) => {
  for (const key of ['LaboratoryName', 'MonitoringLocationName', 'EventID']) {
    validateQualityControl({ ...base, [key]: 'line one\r\nline two' })
    assert.deepEqual(
      (validateQualityControl.errors ?? []).map((error) => error.message),
      ['qc-WhiteSpace'],
      key
    )
  }
})

// *** ResultComment CSVInjection *** //
test('Should flag csv injection when ResultComment has a leading line break', async (t) => {
  assert.deepEqual(csvInjectionPaths(rows.leading), ['/ResultComment'])
  assert.deepEqual(csvInjectionPaths(rows.leadingAndTrailing), [
    '/ResultComment'
  ])
})

test('Should flag csv injection when ResultComment starts with an invalid character', async (t) => {
  assert.deepEqual(csvInjectionPaths(rows.startsInvalid), ['/ResultComment'])
  for (const value of ['=1+1', '+1', '-1', '@a', '\ta']) {
    assert.deepEqual(csvInjectionPaths(value), ['/ResultComment'], value)
  }
})

test('Should not flag csv injection for safe ResultComment rows', async (t) => {
  assert.deepEqual(csvInjectionPaths(rows.empty), [])
  assert.deepEqual(csvInjectionPaths(rows.multiline), [])
  assert.deepEqual(csvInjectionPaths(rows.internalSpecial), [])
  assert.deepEqual(csvInjectionPaths(rows.normal), [])
})
