import { test } from 'node:test'
import assert from 'node:assert/strict'
import validate from '../frontend/index.js'
import validateExtract from '../extract/index.js'

const checkProperty = (errors, keyword, property) => {
  if (errors === null) return false
  for (const error of errors) {
    if (keyword === 'message' && error.message === property) {
      return true
    } else if (error.keyword === 'errorMessage') {
      const nested = checkProperty(error.params.errors, keyword, property)
      if (nested) return nested
    }
    if (error.keyword !== keyword) continue
    if (
      ['required', 'dependencies'].includes(keyword) &&
      error.params.missingProperty === property
    ) {
      return true
    } else if (
      keyword === 'additionalProperties' &&
      error.params.additionalProperty === property
    ) {
      return true
    } else if (
      keyword === 'oneOf' &&
      error.params.passingSchemas.includes(property)
    ) {
      return true
    } else if (keyword === 'anyOf')
      return true // anyOf branches surface as nested `required` errors inside errorMessage; query those directly via keyword="required" for property-specific assertions.
    else if (keyword === 'not' && error.instancePath.includes(property)) {
      return true
    } else if (keyword === 'enum' && error.instancePath.includes(property)) {
      return true
    } else if (keyword === 'minimum' && error.instancePath.includes(property)) {
      return true
    } else if (
      keyword === 'exclusiveMinimum' &&
      error.instancePath.includes(property)
    ) {
      return true
    } else if (keyword === 'maximum' && error.instancePath.includes(property)) {
      return true
    } else if (
      keyword === 'exclusiveMaximum' &&
      error.instancePath.includes(property)
    ) {
      return true
    } else if (
      keyword === 'false schema' &&
      error.instancePath.includes(property)
    ) {
      return true
    } else if (keyword === 'pattern') return true
  }
  return false
}

test('Should reject WellOpenIntervalTopMeasure not above WellOpenIntervalBottomMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalTopMeasure: -20, WellOpenIntervalTopUnit: 'm', WellOpenIntervalBottomMeasure: -10, WellOpenIntervalBottomUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalTopMeasure-Depth'), true)
})

test('Should accept WellOpenIntervalTopMeasure not above WellOpenIntervalBottomMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalTopMeasure: -10, WellOpenIntervalTopUnit: 'm', WellOpenIntervalBottomMeasure: -20, WellOpenIntervalBottomUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalTopMeasure-Depth'), false)
})

test('Should reject WellOpenIntervalTopMeasure equal to WellOpenIntervalBottomMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalTopMeasure: -10, WellOpenIntervalTopUnit: 'm', WellOpenIntervalBottomMeasure: -10, WellOpenIntervalBottomUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalTopMeasure-Depth'), true)
})

test('Should reject WellOpenIntervalTopMeasure not above BoreholeDepthMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalTopMeasure: -30, WellOpenIntervalTopUnit: 'm', BoreholeDepthMeasure: -20, BoreholeDepthUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalTopMeasure-Depth'), true)
})

test('Should reject WellOpenIntervalTopMeasure not above WellDepthMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalTopMeasure: -30, WellOpenIntervalTopUnit: 'm', WellDepthMeasure: -20, WellDepthUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalTopMeasure-Depth'), true)
})

test('Should accept WellOpenIntervalTopMeasure above BoreholeDepthMeasure and WellDepthMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalTopMeasure: -10, WellOpenIntervalTopUnit: 'm', BoreholeDepthMeasure: -30, BoreholeDepthUnit: 'm', WellDepthMeasure: -20, WellDepthUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalTopMeasure-Depth'), false)
})

test('Should accept WellOpenIntervalTopMeasure when no other depth is provided', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalTopMeasure: -10, WellOpenIntervalTopUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalTopMeasure-Depth'), false)
})

const TOP_KEY = 'error-WellOpenIntervalTopMeasure-Depth'
const validators = [
  ['extract', validateExtract],
  ['frontend', validate]
]
const raisesTop = (validator, payload) => {
  validator(payload)
  return checkProperty(validator.errors, 'message', TOP_KEY)
}
const groundwater = (fields) => ({
  ActivityMediaName: 'Groundwater',
  ...fields
})
const siblings = [
  ['WellOpenIntervalBottomMeasure', 'WellOpenIntervalBottomUnit'],
  ['BoreholeDepthMeasure', 'BoreholeDepthUnit'],
  ['WellDepthMeasure', 'WellDepthUnit']
]
const topRow = (
  sibling,
  siblingValue,
  { topValue = -30, topUnit = 'm', unit = 'm' } = {}
) => {
  const [measure, unitKey] = sibling
  return groundwater({
    WellOpenIntervalTopMeasure: topValue,
    WellOpenIntervalTopUnit: topUnit,
    [measure]: siblingValue,
    [unitKey]: unit
  })
}

test('Should reject WellOpenIntervalTopMeasure equal to BoreholeDepthMeasure', async () => {
  validate({
    ActivityMediaName: 'Groundwater',
    WellOpenIntervalTopMeasure: -20,
    WellOpenIntervalTopUnit: 'm',
    BoreholeDepthMeasure: -20,
    BoreholeDepthUnit: 'm'
  })
  assert.equal(checkProperty(validate.errors, 'message', TOP_KEY), true)
})

test('Should reject WellOpenIntervalTopMeasure equal to WellDepthMeasure', async () => {
  validate({
    ActivityMediaName: 'Groundwater',
    WellOpenIntervalTopMeasure: -20,
    WellOpenIntervalTopUnit: 'm',
    WellDepthMeasure: -20,
    WellDepthUnit: 'm'
  })
  assert.equal(checkProperty(validate.errors, 'message', TOP_KEY), true)
})

test('Should reject WellOpenIntervalTopMeasure below BoreholeDepthMeasure when WellDepthMeasure is deeper', async () => {
  validate({
    ActivityMediaName: 'Groundwater',
    WellOpenIntervalTopMeasure: -25,
    WellOpenIntervalTopUnit: 'm',
    BoreholeDepthMeasure: -20,
    BoreholeDepthUnit: 'm',
    WellDepthMeasure: -30,
    WellDepthUnit: 'm'
  })
  assert.equal(checkProperty(validate.errors, 'message', TOP_KEY), true)
})

test('Should reject WellOpenIntervalTopMeasure below WellDepthMeasure when BoreholeDepthMeasure is deeper', async () => {
  validate({
    ActivityMediaName: 'Groundwater',
    WellOpenIntervalTopMeasure: -25,
    WellOpenIntervalTopUnit: 'm',
    BoreholeDepthMeasure: -30,
    BoreholeDepthUnit: 'm',
    WellDepthMeasure: -20,
    WellDepthUnit: 'm'
  })
  assert.equal(checkProperty(validate.errors, 'message', TOP_KEY), true)
})

test('Should not compare WellOpenIntervalTopMeasure with an empty or non-numeric other depth', async () => {
  for (const [name, validator] of validators) {
    for (const sibling of siblings) {
      for (const value of ['', 'abc']) {
        assert.equal(
          raisesTop(validator, topRow(sibling, value)),
          false,
          `${name} ${sibling[0]} ${JSON.stringify(value)}`
        )
      }
    }
  }
})

test('Should not compare an empty or non-numeric WellOpenIntervalTopMeasure', async () => {
  for (const [name, validator] of validators) {
    for (const sibling of siblings) {
      for (const value of ['', 'abc']) {
        assert.equal(
          raisesTop(validator, topRow(sibling, -20, { topValue: value })),
          false,
          `${name} ${sibling[0]} top ${JSON.stringify(value)}`
        )
      }
    }
  }
})

test('Should not throw on a row with no depths', async () => {
  for (const [name, validator] of validators) {
    assert.doesNotThrow(() => validator(groundwater({})), name)
    assert.equal(
      checkProperty(validator.errors, 'message', TOP_KEY),
      false,
      name
    )
  }
})

test('Should not compare WellOpenIntervalTopMeasure when the other depth has no unit', async () => {
  for (const [name, validator] of validators) {
    for (const [measure] of siblings) {
      const row = groundwater({
        WellOpenIntervalTopMeasure: -30,
        WellOpenIntervalTopUnit: 'm',
        [measure]: -20
      })
      assert.equal(raisesTop(validator, row), false, `${name} ${measure}`)
    }
  }
})

test('Should reject WellOpenIntervalTopMeasure against a null other depth (null reads as 0, known limit)', async () => {
  for (const [name, validator] of validators) {
    const row = groundwater({
      WellOpenIntervalTopMeasure: -10,
      WellOpenIntervalTopUnit: 'm',
      BoreholeDepthMeasure: null,
      BoreholeDepthUnit: 'm'
    })
    assert.equal(raisesTop(validator, row), true, name)
  }
})

test('Should not compare WellOpenIntervalTopMeasure in ft with BoreholeDepthMeasure in m', async () => {
  for (const [name, validator] of validators) {
    const row = topRow(siblings[1], -20, { topUnit: 'ft', unit: 'm' })
    assert.equal(raisesTop(validator, row), false, name)
  }
})

test('Should not compare WellOpenIntervalTopMeasure in m with WellDepthMeasure in ft', async () => {
  for (const [name, validator] of validators) {
    const row = topRow(siblings[2], -20, { topUnit: 'm', unit: 'ft' })
    assert.equal(raisesTop(validator, row), false, name)
  }
})

test('Should reject WellOpenIntervalTopMeasure below BoreholeDepthMeasure when both are in ft', async () => {
  for (const [name, validator] of validators) {
    const row = topRow(siblings[1], -20, { topUnit: 'ft', unit: 'ft' })
    assert.equal(raisesTop(validator, row), true, name)
  }
})

const depthFields = [
  'WellOpenIntervalTopMeasure',
  'WellOpenIntervalBottomMeasure',
  'BoreholeDepthMeasure',
  'WellDepthMeasure'
]
const inForm = (row, form) => {
  const out = {}
  const present = depthFields.filter((field) => field in row)
  for (const [key, value] of Object.entries(row)) {
    const index = present.indexOf(key)
    const asText =
      form === 'string' ||
      (form === 'first-string' && index === 0) ||
      (form === 'second-string' && index === 1)
    out[key] = index >= 0 && asText ? String(value) : value
  }
  return out
}
const forms = ['number', 'string', 'first-string', 'second-string']
const stringCases = [
  [
    'Top -30 below Borehole -20',
    {
      WellOpenIntervalTopMeasure: -30,
      WellOpenIntervalTopUnit: 'm',
      BoreholeDepthMeasure: -20,
      BoreholeDepthUnit: 'm'
    },
    true
  ],
  [
    'Top -20 above Borehole -30',
    {
      WellOpenIntervalTopMeasure: -20,
      WellOpenIntervalTopUnit: 'm',
      BoreholeDepthMeasure: -30,
      BoreholeDepthUnit: 'm'
    },
    false
  ],
  [
    'Top -20 equal Bottom -20',
    {
      WellOpenIntervalTopMeasure: -20,
      WellOpenIntervalTopUnit: 'm',
      WellOpenIntervalBottomMeasure: -20,
      WellOpenIntervalBottomUnit: 'm'
    },
    true
  ],
  [
    'Top -20 equal Well -20',
    {
      WellOpenIntervalTopMeasure: -20,
      WellOpenIntervalTopUnit: 'm',
      WellDepthMeasure: -20,
      WellDepthUnit: 'm'
    },
    true
  ],
  [
    'Top -10 with no other depth',
    { WellOpenIntervalTopMeasure: -10, WellOpenIntervalTopUnit: 'm' },
    false
  ]
]
for (const [name, validator] of validators) {
  for (const [label, row, rejected] of stringCases) {
    test(`Should ${rejected ? 'reject' : 'accept'} ${label} as numbers and as text (${name})`, async () => {
      for (const form of forms) {
        assert.equal(
          raisesTop(validator, groundwater(inForm(row, form))),
          rejected,
          form
        )
      }
    })
  }
}

test('Should reject WellOpenIntervalBottomMeasure below BoreholeDepthMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalBottomMeasure: -30, WellOpenIntervalBottomUnit: 'm', BoreholeDepthMeasure: -20, BoreholeDepthUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalBottomMeasure-Depth'), true)
})

test('Should reject WellOpenIntervalBottomMeasure below WellDepthMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalBottomMeasure: -30, WellOpenIntervalBottomUnit: 'm', WellDepthMeasure: -20, WellDepthUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalBottomMeasure-Depth'), true)
})

test('Should accept WellOpenIntervalBottomMeasure equal to WellDepthMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalBottomMeasure: -20, WellOpenIntervalBottomUnit: 'm', WellDepthMeasure: -20, WellDepthUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalBottomMeasure-Depth'), false)
})

test('Should accept WellOpenIntervalBottomMeasure above BoreholeDepthMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalBottomMeasure: -10, WellOpenIntervalBottomUnit: 'm', BoreholeDepthMeasure: -20, BoreholeDepthUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalBottomMeasure-Depth'), false)
})

test('Should accept WellOpenIntervalBottomMeasure when no other depth is provided', async () => {
  validate({ ActivityMediaName: 'Groundwater', WellOpenIntervalBottomMeasure: -10, WellOpenIntervalBottomUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WellOpenIntervalBottomMeasure-Depth'), false)
})

const BOTTOM_KEY = 'error-WellOpenIntervalBottomMeasure-Depth'
const raisesBottom = (validator, payload) => {
  validator(payload)
  return checkProperty(validator.errors, 'message', BOTTOM_KEY)
}
const bottomSiblings = [siblings[1], siblings[2]]
const bottomRow = (
  sibling,
  siblingValue,
  { bottomValue = -30, bottomUnit = 'm', unit = 'm' } = {}
) => {
  const [measure, unitKey] = sibling
  return groundwater({
    WellOpenIntervalBottomMeasure: bottomValue,
    WellOpenIntervalBottomUnit: bottomUnit,
    [measure]: siblingValue,
    [unitKey]: unit
  })
}

test('Should accept WellOpenIntervalBottomMeasure equal to BoreholeDepthMeasure', async () => {
  for (const [name, validator] of validators) {
    const row = bottomRow(siblings[1], -20, { bottomValue: -20 })
    assert.equal(raisesBottom(validator, row), false, name)
  }
})

test('Should reject WellOpenIntervalBottomMeasure below BoreholeDepthMeasure when WellDepthMeasure is not exceeded', async () => {
  for (const [name, validator] of validators) {
    const row = groundwater({
      WellOpenIntervalBottomMeasure: -25,
      WellOpenIntervalBottomUnit: 'm',
      BoreholeDepthMeasure: -20,
      BoreholeDepthUnit: 'm',
      WellDepthMeasure: -30,
      WellDepthUnit: 'm'
    })
    assert.equal(raisesBottom(validator, row), true, name)
  }
})

test('Should reject WellOpenIntervalBottomMeasure below WellDepthMeasure when BoreholeDepthMeasure is not exceeded', async () => {
  for (const [name, validator] of validators) {
    const row = groundwater({
      WellOpenIntervalBottomMeasure: -25,
      WellOpenIntervalBottomUnit: 'm',
      BoreholeDepthMeasure: -30,
      BoreholeDepthUnit: 'm',
      WellDepthMeasure: -20,
      WellDepthUnit: 'm'
    })
    assert.equal(raisesBottom(validator, row), true, name)
  }
})

test('Should not compare WellOpenIntervalBottomMeasure with an empty or non-numeric other depth', async () => {
  for (const [name, validator] of validators) {
    for (const sibling of bottomSiblings) {
      for (const value of ['', 'abc']) {
        assert.equal(
          raisesBottom(validator, bottomRow(sibling, value)),
          false,
          `${name} ${sibling[0]} ${JSON.stringify(value)}`
        )
      }
    }
  }
})

test('Should not compare an empty or non-numeric WellOpenIntervalBottomMeasure', async () => {
  for (const [name, validator] of validators) {
    for (const sibling of bottomSiblings) {
      for (const value of ['', 'abc']) {
        assert.equal(
          raisesBottom(validator, bottomRow(sibling, -20, { bottomValue: value })),
          false,
          `${name} ${sibling[0]} bottom ${JSON.stringify(value)}`
        )
      }
    }
  }
})

test('Should not throw on a row with no depths (Bottom)', async () => {
  for (const [name, validator] of validators) {
    assert.doesNotThrow(() => validator(groundwater({})), name)
    assert.equal(
      checkProperty(validator.errors, 'message', BOTTOM_KEY),
      false,
      name
    )
  }
})

test('Should not compare WellOpenIntervalBottomMeasure when the other depth has no unit', async () => {
  for (const [name, validator] of validators) {
    for (const [measure] of bottomSiblings) {
      const row = groundwater({
        WellOpenIntervalBottomMeasure: -30,
        WellOpenIntervalBottomUnit: 'm',
        [measure]: -20
      })
      assert.equal(raisesBottom(validator, row), false, `${name} ${measure}`)
    }
  }
})

test('Should reject WellOpenIntervalBottomMeasure against a null other depth (null reads as 0, known limit)', async () => {
  for (const [name, validator] of validators) {
    const row = groundwater({
      WellOpenIntervalBottomMeasure: -10,
      WellOpenIntervalBottomUnit: 'm',
      BoreholeDepthMeasure: null,
      BoreholeDepthUnit: 'm'
    })
    assert.equal(raisesBottom(validator, row), true, name)
  }
})

test('Should not compare WellOpenIntervalBottomMeasure in ft with BoreholeDepthMeasure in m', async () => {
  for (const [name, validator] of validators) {
    const row = bottomRow(siblings[1], -20, { bottomUnit: 'ft', unit: 'm' })
    assert.equal(raisesBottom(validator, row), false, name)
  }
})

test('Should not compare WellOpenIntervalBottomMeasure in m with WellDepthMeasure in ft', async () => {
  for (const [name, validator] of validators) {
    const row = bottomRow(siblings[2], -20, { bottomUnit: 'm', unit: 'ft' })
    assert.equal(raisesBottom(validator, row), false, name)
  }
})

test('Should reject WellOpenIntervalBottomMeasure below WellDepthMeasure when both are in ft', async () => {
  for (const [name, validator] of validators) {
    const row = bottomRow(siblings[2], -20, { bottomUnit: 'ft', unit: 'ft' })
    assert.equal(raisesBottom(validator, row), true, name)
  }
})

const bottomStringCases = [
  [
    'Bottom -30 below Borehole -20',
    {
      WellOpenIntervalBottomMeasure: -30,
      WellOpenIntervalBottomUnit: 'm',
      BoreholeDepthMeasure: -20,
      BoreholeDepthUnit: 'm'
    },
    true
  ],
  [
    'Bottom -20 above Borehole -30',
    {
      WellOpenIntervalBottomMeasure: -20,
      WellOpenIntervalBottomUnit: 'm',
      BoreholeDepthMeasure: -30,
      BoreholeDepthUnit: 'm'
    },
    false
  ],
  [
    'Bottom -20 equal Borehole -20',
    {
      WellOpenIntervalBottomMeasure: -20,
      WellOpenIntervalBottomUnit: 'm',
      BoreholeDepthMeasure: -20,
      BoreholeDepthUnit: 'm'
    },
    false
  ],
  [
    'Bottom -30 below Well -20',
    {
      WellOpenIntervalBottomMeasure: -30,
      WellOpenIntervalBottomUnit: 'm',
      WellDepthMeasure: -20,
      WellDepthUnit: 'm'
    },
    true
  ],
  [
    'Bottom -30 equal Well -30',
    {
      WellOpenIntervalBottomMeasure: -30,
      WellOpenIntervalBottomUnit: 'm',
      WellDepthMeasure: -30,
      WellDepthUnit: 'm'
    },
    false
  ],
  [
    'Bottom -10 with no other depth',
    { WellOpenIntervalBottomMeasure: -10, WellOpenIntervalBottomUnit: 'm' },
    false
  ]
]
for (const [name, validator] of validators) {
  for (const [label, row, rejected] of bottomStringCases) {
    test(`Should ${rejected ? 'reject' : 'accept'} ${label} as numbers and as text (${name})`, async () => {
      for (const form of forms) {
        assert.equal(
          raisesBottom(validator, groundwater(inForm(row, form))),
          rejected,
          form
        )
      }
    })
  }
}

test('Should reject Water level elevation without ResultValueType Calculated', async () => {
  validate({ ActivityMediaName: 'Groundwater', CharacteristicName: 'Water level elevation', ResultValue: 100, ResultUnit: 'm', ResultValueType: 'Actual' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WaterLevelElevation-ResultValueType'), true)
})

test('Should accept Water level elevation with ResultValueType Calculated', async () => {
  validate({ ActivityMediaName: 'Groundwater', CharacteristicName: 'Water level elevation', ResultValue: 100, ResultUnit: 'm', ResultValueType: 'Calculated' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WaterLevelElevation-ResultValueType'), false)
})

test('Should reject Water level elevation without ResultValueType', async () => {
  validate({ ActivityMediaName: 'Groundwater', CharacteristicName: 'Water level elevation', ResultValue: 100, ResultUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WaterLevelElevation-ResultValueType'), true)
})

test('Should accept other CharacteristicName with ResultValueType Actual', async () => {
  validate({ ActivityMediaName: 'Groundwater', CharacteristicName: 'Temperature, water', ResultValue: 5, ResultUnit: 'deg C', ResultValueType: 'Actual' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WaterLevelElevation-ResultValueType'), false)
})

test('Should reject Water level elevation without ResultAnalyticalMethodName', async () => {
  validate({ ActivityMediaName: 'Groundwater', CharacteristicName: 'Water level elevation', ResultValue: 100, ResultUnit: 'm', ResultValueType: 'Calculated' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WaterLevelElevation-ResultAnalyticalMethodName'), true)
})

test('Should accept Water level elevation with ResultAnalyticalMethodName', async () => {
  validate({ ActivityMediaName: 'Groundwater', CharacteristicName: 'Water level elevation', ResultValue: 100, ResultUnit: 'm', ResultValueType: 'Calculated', ResultAnalyticalMethodName: 'Calculated' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-WaterLevelElevation-ResultAnalyticalMethodName'), false)
})

test('Should reject Water level in well without ActivityDepthAltitudeReferencePoint (message key)', async () => {
  validate({ ActivityMediaName: 'Groundwater', CharacteristicName: 'Water level in well, depth from a reference point', ResultValue: -10, ResultUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-WaterLevel-ActivityDepthAltitudeReferencePoint'), true)
})

test('Should reject Multilevel Well without open interval', async () => {
  validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: 'Multilevel Well' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-MultilevelWell-WellOpenInterval'), true)
})

test('Should accept Multilevel Well with open interval', async () => {
  validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: 'Multilevel Well', WellOpenIntervalTopMeasure: -10, WellOpenIntervalTopUnit: 'm', WellOpenIntervalBottomMeasure: -20, WellOpenIntervalBottomUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-MultilevelWell-WellOpenInterval'), false)
})

test('Should reject Multilevel Well missing WellOpenIntervalTopMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: 'Multilevel Well', WellOpenIntervalTopUnit: 'm', WellOpenIntervalBottomMeasure: -20, WellOpenIntervalBottomUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-MultilevelWell-WellOpenInterval'), true)
})

test('Should reject Multilevel Well missing WellOpenIntervalTopUnit', async () => {
  validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: 'Multilevel Well', WellOpenIntervalTopMeasure: -10, WellOpenIntervalBottomMeasure: -20, WellOpenIntervalBottomUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-MultilevelWell-WellOpenInterval'), true)
})

test('Should reject Multilevel Well missing WellOpenIntervalBottomMeasure', async () => {
  validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: 'Multilevel Well', WellOpenIntervalTopMeasure: -10, WellOpenIntervalTopUnit: 'm', WellOpenIntervalBottomUnit: 'm' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-MultilevelWell-WellOpenInterval'), true)
})

test('Should reject Multilevel Well missing WellOpenIntervalBottomUnit', async () => {
  validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: 'Multilevel Well', WellOpenIntervalTopMeasure: -10, WellOpenIntervalTopUnit: 'm', WellOpenIntervalBottomMeasure: -20 })
  assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-MultilevelWell-WellOpenInterval'), true)
})

test('Should accept Well without open interval', async () => {
  validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: 'Well' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-MultilevelWell-WellOpenInterval'), false)
})

test('Should reject Top of subaqueous sediment without Porewater', async () => {
  validate({ ActivityMediaName: 'Surface Water', ActivityDepthAltitudeReferencePoint: 'Top of subaqueous sediment' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ActivityDepthAltitudeReferencePoint-SubaqueousSediment-Porewater'), true)
})

test('Should accept Top of subaqueous sediment with Porewater', async () => {
  validate({ ActivityMediaName: 'Porewater', ActivityDepthAltitudeReferencePoint: 'Top of subaqueous sediment' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ActivityDepthAltitudeReferencePoint-SubaqueousSediment-Porewater'), false)
})

for (const value of ['Borehole', 'Dug Well', 'Multilevel Well', 'Nested Well', 'Other-Ground Water', 'Piezometer', 'Seep', 'Sump', 'Well']) {
  test(`Should reject groundwater-only MonitoringLocationType with Surface Water: ${value}`, async () => {
    validate({ ActivityMediaName: 'Surface Water', MonitoringLocationType: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-GroundwaterOnly-ActivityMediaName'), true)
  })
}

for (const value of ['Borehole', 'Dug Well', 'Multilevel Well', 'Nested Well', 'Other-Ground Water', 'Piezometer', 'Seep', 'Sump', 'Well']) {
  test(`Should accept groundwater-only MonitoringLocationType with Groundwater: ${value}`, async () => {
    validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-GroundwaterOnly-ActivityMediaName'), false)
  })
}

for (const value of ['Borehole', 'Dug Well', 'Multilevel Well', 'Nested Well', 'Other-Ground Water', 'Piezometer', 'Seep', 'Sump', 'Well']) {
  test(`Should accept groundwater-only MonitoringLocationType with Porewater: ${value}`, async () => {
    validate({ ActivityMediaName: 'Porewater', MonitoringLocationType: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-GroundwaterOnly-ActivityMediaName'), false)
  })
}

test('Should accept Spring with Surface Water', async () => {
  validate({ ActivityMediaName: 'Surface Water', MonitoringLocationType: 'Spring' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-GroundwaterOnly-ActivityMediaName'), false)
})

for (const value of ['Water level elevation', 'Water level in well, depth from a reference point']) {
  test(`Should reject groundwater-only CharacteristicName with Surface Water: ${value}`, async () => {
    validate({ ActivityMediaName: 'Surface Water', CharacteristicName: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-GroundwaterOnly-ActivityMediaName'), true)
  })
}

for (const value of ['Water level elevation', 'Water level in well, depth from a reference point']) {
  test(`Should accept groundwater-only CharacteristicName with Groundwater: ${value}`, async () => {
    validate({ ActivityMediaName: 'Groundwater', CharacteristicName: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-GroundwaterOnly-ActivityMediaName'), false)
  })
}

for (const value of ['Atmosphere', 'Canal Drainage', 'Canal Irrigation', 'Canal Transport', 'Estuary', 'Great Lake', 'Lake/Pond', 'Ocean', 'Pond-Stormwater', 'Reservoir', 'River/Stream', 'Storm Sewer']) {
  test(`Should reject surface-water-only MonitoringLocationType with Groundwater: ${value}`, async () => {
    validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-SurfaceWaterOnly-ActivityMediaName'), true)
  })
}

for (const value of ['Atmosphere', 'Canal Drainage', 'Canal Irrigation', 'Canal Transport', 'Estuary', 'Great Lake', 'Lake/Pond', 'Ocean', 'Pond-Stormwater', 'Reservoir', 'River/Stream', 'Storm Sewer']) {
  test(`Should reject surface-water-only MonitoringLocationType with Porewater: ${value}`, async () => {
    validate({ ActivityMediaName: 'Porewater', MonitoringLocationType: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-SurfaceWaterOnly-ActivityMediaName'), true)
  })
}

for (const value of ['Atmosphere', 'Canal Drainage', 'Canal Irrigation', 'Canal Transport', 'Estuary', 'Great Lake', 'Lake/Pond', 'Ocean', 'Pond-Stormwater', 'Reservoir', 'River/Stream', 'Storm Sewer', 'Unspecified', 'Wetland']) {
  test(`Should accept surface-water-only MonitoringLocationType with Surface Water: ${value}`, async () => {
    validate({ ActivityMediaName: 'Surface Water', MonitoringLocationType: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-SurfaceWaterOnly-ActivityMediaName'), false)
  })
}

for (const [site, media] of [['Ocean', 'Ocean Water'], ['River/Stream', 'Surface Water Sediment'], ['Atmosphere', 'Ambient Air'], ['Atmosphere', 'Rainwater']]) {
  test(`Should accept surface-water-only MonitoringLocationType ${site} with other media: ${media}`, async () => {
    validate({ ActivityMediaName: media, MonitoringLocationType: site })
    assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-SurfaceWaterOnly-ActivityMediaName'), false)
  })
}

for (const media of ['Groundwater', 'Porewater']) {
  for (const value of ['Unspecified', 'Wetland']) {
    test(`Should accept MonitoringLocationType with ${media}: ${value}`, async () => {
      validate({ ActivityMediaName: media, MonitoringLocationType: value })
      assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-SurfaceWaterOnly-ActivityMediaName'), false)
    })
  }
}

test('Should accept Spring with Groundwater', async () => {
  validate({ ActivityMediaName: 'Groundwater', MonitoringLocationType: 'Spring' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-MonitoringLocationType-SurfaceWaterOnly-ActivityMediaName'), false)
})

for (const value of ['Bankfull Height', 'Depth of water column', 'Depth, Secchi disk depth', 'Depth, snow cover', 'Ice thickness', 'Light attenuation, depth at 99%', 'Transparency, Secchi tube with disk', 'Transparency, tube with disk', 'Water level', 'Water level (probe)', 'White ice thickness']) {
  test(`Should reject surface-water-only CharacteristicName with Groundwater: ${value}`, async () => {
    validate({ ActivityMediaName: 'Groundwater', CharacteristicName: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-SurfaceWaterOnly-ActivityMediaName'), true)
  })
}

for (const value of ['Bankfull Height', 'Depth of water column', 'Depth, Secchi disk depth', 'Depth, snow cover', 'Ice thickness', 'Light attenuation, depth at 99%', 'Transparency, Secchi tube with disk', 'Transparency, tube with disk', 'Water level', 'Water level (probe)', 'White ice thickness']) {
  test(`Should reject surface-water-only CharacteristicName with Porewater: ${value}`, async () => {
    validate({ ActivityMediaName: 'Porewater', CharacteristicName: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-SurfaceWaterOnly-ActivityMediaName'), true)
  })
}

for (const value of ['Bankfull Height', 'Depth of water column', 'Depth, Secchi disk depth', 'Depth, snow cover', 'Ice thickness', 'Light attenuation, depth at 99%', 'Transparency, Secchi tube with disk', 'Transparency, tube with disk', 'Water level', 'Water level (probe)', 'White ice thickness']) {
  test(`Should accept surface-water-only CharacteristicName with Surface Water: ${value}`, async () => {
    validate({ ActivityMediaName: 'Surface Water', CharacteristicName: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-SurfaceWaterOnly-ActivityMediaName'), false)
  })
}

for (const media of ['Ocean Water', 'Surface Water Sediment', 'Ambient Air']) {
  test(`Should accept surface-water-only CharacteristicName with other media: ${media}`, async () => {
    validate({ ActivityMediaName: media, CharacteristicName: 'Water level' })
    assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-SurfaceWaterOnly-ActivityMediaName'), false)
  })
}

test('Should reject ResultValue 0 when ResultUnit is DOY', async () => {
  validate({ ActivityMediaName: 'Surface Water', CharacteristicName: 'Day, ice on', ResultValue: 0, ResultUnit: 'DOY' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ResultValue-DOY-Range'), true)
})

test('Should reject ResultValue 367 when ResultUnit is DOY', async () => {
  validate({ ActivityMediaName: 'Surface Water', CharacteristicName: 'Day, ice on', ResultValue: 367, ResultUnit: 'DOY' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ResultValue-DOY-Range'), true)
})

test('Should reject ResultValue 1.5 when ResultUnit is DOY', async () => {
  validate({ ActivityMediaName: 'Surface Water', CharacteristicName: 'Day, ice on', ResultValue: 1.5, ResultUnit: 'DOY' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ResultValue-DOY-Range'), true)
})

test('Should accept ResultValue 300 when ResultUnit is DOY', async () => {
  validate({ ActivityMediaName: 'Surface Water', CharacteristicName: 'Day, ice on', ResultValue: 300, ResultUnit: 'DOY' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ResultValue-DOY-Range'), false)
})

test('Should accept ResultValue 1 when ResultUnit is DOY', async () => {
  validate({ ActivityMediaName: 'Surface Water', CharacteristicName: 'Day, ice on', ResultValue: 1, ResultUnit: 'DOY' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ResultValue-DOY-Range'), false)
})

test('Should accept ResultValue 366 when ResultUnit is DOY', async () => {
  validate({ ActivityMediaName: 'Surface Water', CharacteristicName: 'Day, ice on', ResultValue: 366, ResultUnit: 'DOY' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ResultValue-DOY-Range'), false)
})


test('Should reject non-numeric ResultValue when ResultUnit is DOY', async () => {
  validate({ ActivityMediaName: 'Surface Water', CharacteristicName: 'Day, ice on', ResultValue: 'Unknown', ResultUnit: 'DOY' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ResultValue-DOY-Range'), true)
})

test('Should reject Top of subaqueous sediment with Groundwater', async () => {
  validate({ ActivityMediaName: 'Groundwater', ActivityDepthAltitudeReferencePoint: 'Top of subaqueous sediment' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-ActivityDepthAltitudeReferencePoint-SubaqueousSediment-Porewater'), true)
})

for (const value of ['Water level elevation', 'Water level in well, depth from a reference point']) {
  test(`Should accept groundwater-only CharacteristicName with Porewater: ${value}`, async () => {
    validate({ ActivityMediaName: 'Porewater', CharacteristicName: value })
    assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-GroundwaterOnly-ActivityMediaName'), false)
  })
}

test('Should accept surface-water-only CharacteristicName with Surface Water', async () => {
  validate({ ActivityMediaName: 'Surface Water', CharacteristicName: 'Water level' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-SurfaceWaterOnly-ActivityMediaName'), false)
})

test('Should reject surface-water-only CharacteristicName with Groundwater', async () => {
  validate({ ActivityMediaName: 'Groundwater', CharacteristicName: 'Water level' })
  assert.equal(checkProperty(validate.errors, 'message', 'error-CharacteristicName-SurfaceWaterOnly-ActivityMediaName'), true)
})
