import assert from 'node:assert/strict'
import { fixture } from './fixtures/arithmetic-widget.mjs'
import { test } from 'node:test'
import { loadWidget, parseWidgetJson } from '../src/core/calculation.ts'

const ref = (id) => ({ kind: 'ref', id })
const number = (value) => ({ kind: 'number', value })
const binary = (operator, left, right) => ({ kind: 'binary', operator, args: [left, right] })

function expectError(result, message) {
  assert.equal(result.ok, false)
  assert.match(result.error, message)
}

test('loads a widget and resolves outputs in dependency order', () => {
  const loaded = parseWidgetJson(JSON.stringify(fixture()))
  assert.equal(loaded.ok, true)
  const defaults = loaded.value.evaluate()
  assert.equal(defaults.value.get('monthlyValue'), 2000)
  assert.equal(defaults.value.get('half'), 1000)
  assert.equal(defaults.value.get('double'), 4000)
  const edited = loaded.value.evaluate(new Map([['hours', 41], ['rate', 75.5]]))
  assert.equal(edited.value.get('monthlyValue'), 3095.5)
  assert.equal(loaded.value.evaluate().value.get('monthlyValue'), 2000)
})

test('supports addition, subtraction, multiplication, division, and zero', () => {
  const spec = fixture()
  const expression = binary('-', binary('+', number(1), number(2)), number(3))
  spec.outputs[1].expression = expression
  assert.equal(loadWidget(spec).value.evaluate().value.get('monthlyValue'), 0)
})

test('rejects invalid JSON, unsupported versions, unknown keys and oversized source', () => {
  expectError(parseWidgetJson('{'), /Invalid widget JSON/)
  expectError(parseWidgetJson(' '.repeat(100_001)), /exceeds/)
  expectError(loadWidget({ ...fixture(), version: 2 }), /version/)
  expectError(loadWidget({ ...fixture(), extra: true }), /Unrecognized key/)
})

test('rejects unapproved expression shapes and excessive nesting', () => {
  const spec = fixture()
  spec.outputs[1].expression = binary('**', number(2), number(3))
  expectError(loadWidget(spec), /operator/)
  let expression = number(1)
  for (let depth = 0; depth < 7; depth++) expression = binary('+', expression, number(1))
  spec.outputs[1].expression = expression
  expectError(loadWidget(spec), /expression/)
  spec.outputs[1].expression = { kind: 'number', value: Infinity }
  expectError(loadWidget(spec), /number/)
})

test('rejects duplicate fields, unknown references and cycles', () => {
  const spec = fixture()
  spec.outputs[0].id = 'hours'
  expectError(loadWidget(spec), /Duplicate field ID/)
  spec.outputs[0].id = 'half'
  spec.outputs[1].expression = ref('missing')
  expectError(loadWidget(spec), /unknown field "missing"/)
  spec.outputs[1].expression = ref('half')
  expectError(loadWidget(spec), /Circular formula reference/)
})

test('rejects unknown components and incompatible bindings', () => {
  const spec = fixture()
  spec.components[1].field = 'monthlyValue'
  expectError(loadWidget(spec), /requires an input field/)
  spec.components[1].field = 'hours'
  spec.components[1].step = 7
  expectError(loadWidget(spec), /aligned/)
  spec.components[1].type = 'html'
  expectError(loadWidget(spec), /components/)
  spec.components[3].items[0].field = 'missing'
  spec.components[1] = fixture().components[1]
  expectError(loadWidget(spec), /Unknown comparison field/)
})

test('rejects invalid bounds and non-finite, unknown or out-of-range overrides', () => {
  const spec = fixture()
  spec.inputs[0].min = 200
  expectError(loadWidget(spec), /increasing bounds/)
  const { evaluate } = loadWidget(fixture()).value
  expectError(evaluate(new Map([['hours', NaN]])), /finite bounds/)
  expectError(evaluate(new Map([['hours', 161]])), /finite bounds/)
  expectError(evaluate(new Map([['monthlyValue', 1]])), /Unknown input/)
})

test('reports divide-by-zero and overflow at load or recalculation', () => {
  const spec = fixture()
  spec.outputs[1].expression = binary('/', ref('hours'), number(0))
  expectError(loadWidget(spec), /Division by zero/)
  spec.outputs[1].expression = binary('/', ref('hours'), ref('rate'))
  const { evaluate } = loadWidget(spec).value
  expectError(evaluate(new Map([['rate', 0]])), /Division by zero/)
  assert.equal(evaluate().value.get('monthlyValue'), 0.8)
  spec.outputs[1].expression = binary('*', number(Number.MAX_VALUE), number(2))
  expectError(loadWidget(spec), /non-finite number/)
})
