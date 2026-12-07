import { evaluateExpression } from './arithmetic.js'
import { widgetSchema, type Expression, type WidgetSpec } from './schema.ts'

type Success<T> = { ok: true; value: T }
type Failure = { ok: false; error: string }
type Result<T> = Success<T> | Failure
type InputValues = ReadonlyMap<string, number>
type Output = WidgetSpec['outputs'][number]

export type Widget = {
  spec: WidgetSpec
  inputs: ReadonlyMap<string, WidgetSpec['inputs'][number]>
  defaults: InputValues
  orderedOutputs: readonly Output[]
  evaluate: (overrides?: InputValues) => Result<InputValues>
}

function failure(error: string): Failure {
  return { ok: false, error }
}

function duplicateId(items: readonly { id: string }[]) {
  const seen = new Set<string>()
  for (const { id } of items) {
    if (seen.has(id)) return id
    seen.add(id)
  }
}

function references(expression: Expression): string[] {
  if (expression.kind === 'ref') return [expression.id]
  if ('argument' in expression) return references(expression.argument)
  if (expression.kind === 'binary') return expression.args.flatMap(references)
  return []
}

function orderOutputs(inputs: InputValues, outputs: readonly Output[]): Result<Output[]> {
  const byId = new Map(outputs.map((output) => [output.id, output]))
  const ordered = new Map<string, Output>()
  const visiting = new Set<string>()

  function visit(output: Output): Failure | undefined {
    if (ordered.has(output.id)) return
    if (visiting.has(output.id)) return failure(`Circular formula reference at "${output.id}".`)
    visiting.add(output.id)
    for (const ref of references(output.expression)) {
      if (inputs.has(ref)) continue
      const dependency = byId.get(ref)
      if (!dependency) return failure(`Formula "${output.id}" references unknown field "${ref}".`)
      const error = visit(dependency)
      if (error) return error
    }
    visiting.delete(output.id)
    ordered.set(output.id, output)
  }

  for (const output of outputs) {
    const error = visit(output)
    if (error) return error
  }
  return { ok: true, value: [...ordered.values()] }
}

function validateBindings(spec: WidgetSpec): Failure | undefined {
  const inputs = new Map(spec.inputs.map((input) => [input.id, input]))
  const fields = new Set([...inputs.keys(), ...spec.outputs.map(({ id }) => id)])
  if (spec.experience?.overview?.metrics.some(({ field }) => !fields.has(field))) {
    return failure('Overview references an unknown field.')
  }
  if (spec.experience?.steps?.some(({ field }) => !fields.has(field))) {
    return failure('Explanation step references an unknown field.')
  }
  const scene = spec.experience?.scene
  for (const binding of [scene?.repeatBy, scene?.source]) {
    if (binding && !fields.has(binding.field)) return failure('Scene references an unknown field.')
  }
  const playback = spec.experience?.playback
  if (playback) {
    const input = inputs.get(playback.input)
    if (!input || input.min !== 0 || !Number.isSafeInteger(input.max) || input.max > 1_000_000) {
      return failure('Playback requires a bounded count input starting at zero.')
    }
    if ((playback.targetField && !fields.has(playback.targetField)) || playback.readouts.some(({ field }) => !fields.has(field)) ||
      (playback.threshold && !fields.has(playback.threshold.field))) {
      return failure('Playback references an unknown field.')
    }
  }
  const componentDuplicate = duplicateId(spec.components)
  if (componentDuplicate) return failure(`Duplicate component ID "${componentDuplicate}".`)

  for (const component of spec.components) {
    if (component.type === 'comparison') {
      if ((component.display === 'line' || component.display === 'grouped') && (!component.axis || !inputs.has(component.axis))) {
        return failure(`Chart "${component.id}" requires an editable axis input.`)
      }
      if ((component.axis && component.display !== 'line' && component.display !== 'grouped') ||
        (component.milestone && component.display !== 'line')) {
        return failure('Axis or milestone is incompatible with this chart.')
      }
      if ((component.unitField && component.display !== 'model') ||
        (component.display === 'model' && (!component.unitField || !fields.has(component.unitField)))) {
        return failure('Model diagram requires a known unit field.')
      }
      if (component.display === 'target' && component.items.length !== 2) {
        return failure('Target progress requires an actual and a target field.')
      }
      if (component.display === 'measurement' && component.items.length !== 3) {
        return failure('Measurement requires minimum, current and maximum fields in that order.')
      }
      if (component.display === 'grouped' && component.items.length > 4) {
        return failure('Grouped projections support up to four series.')
      }
      const milestone = component.milestone
      if (milestone && (!fields.has(milestone.field) || (milestone.whenPositive && !fields.has(milestone.whenPositive)))) {
        return failure('Line milestone references an unknown field.')
      }
      if (['proportion', 'line', 'grouped', 'target', 'funnel', 'model', 'columns', 'measurement', 'distribution', 'timeline'].includes(component.display ?? '')) {
        const units = new Set(component.items.map((item) => item.unit ?? component.unit ?? ''))
        if (units.size > 1) return failure(`Diagram "${component.id}" mixes units.`)
      }
      const duplicate = duplicateId(component.items)
      if (duplicate) return failure(`Duplicate item "${duplicate}" in "${component.id}".`)
      if (component.highlightedId && !component.items.some(({ id }) => id === component.highlightedId)) {
        return failure(`Component "${component.id}" has an unknown highlighted item.`)
      }
      for (const item of component.items) {
        if (!fields.has(item.field)) return failure(`Unknown comparison field "${item.field}".`)
      }
    } else if (component.type === 'result') {
      if (component.showFormula && !spec.outputs.some(({ id }) => id === component.field)) return failure('Formula display requires an output field.')
      if (component.whenPositive && !fields.has(component.whenPositive)) return failure('Unknown result availability field.')
      if (!fields.has(component.field)) return failure(`Unknown result field "${component.field}".`)
    } else {
      const input = inputs.get(component.field)
      if (!input) return failure(`Component "${component.id}" requires an input field.`)
      if (component.type === 'slider') {
        const steps = (input.max - input.min) / component.step
        const defaultStep = (input.defaultValue - input.min) / component.step
        const aligned = (value: number) => Math.abs(value - Math.round(value)) < 1e-8
        if (steps < 1 || steps > 1_000_000 || component.step < 1e-8 || !aligned(steps) || !aligned(defaultStep)) {
          return failure(`Slider "${component.id}" needs a step aligned with its bounds and default.`)
        }
      }
    }
  }
}

export function loadWidget(data: unknown): Result<Widget> {
  const parsed = widgetSchema.safeParse(data)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return failure(`${issue.path.join('.') || 'Widget'}: ${issue.message}`)
  }
  const spec = parsed.data
  const duplicate = duplicateId([...spec.inputs, ...spec.outputs])
  if (duplicate) return failure(`Duplicate field ID "${duplicate}".`)
  for (const { id, min, max, defaultValue } of spec.inputs) {
    if (min >= max || defaultValue < min || defaultValue > max) {
      return failure(`Input "${id}" needs increasing bounds and a default within them.`)
    }
  }
  const bindingError = validateBindings(spec)
  if (bindingError) return bindingError

  const inputs = new Map(spec.inputs.map((input) => [input.id, input]))
  const defaults = new Map(spec.inputs.map(({ id, defaultValue }) => [id, defaultValue]))
  const ordered = orderOutputs(defaults, spec.outputs)
  if (!ordered.ok) return ordered
  const outputs = ordered.value

  function evaluate(overrides?: InputValues): Result<InputValues> {
    const values = new Map(defaults)
    for (const [id, value] of overrides ?? []) {
      const input = inputs.get(id)
      if (!input) return failure(`Unknown input "${id}".`)
      if (!Number.isFinite(value) || value < input.min || value > input.max) {
        return failure(`Input "${id}" is outside its finite bounds.`)
      }
      values.set(id, value)
    }
    for (const { id, expression } of outputs) {
      try {
        values.set(id, evaluateExpression(expression, values))
      } catch (error) {
        return failure(`Formula "${id}": ${(error as Error).message}`)
      }
    }
    return { ok: true, value: values }
  }

  const initial = evaluate()
  if (!initial.ok) return initial
  return { ok: true, value: { spec, inputs, defaults, orderedOutputs: outputs, evaluate } }
}

export function parseWidgetJson(text: string): Result<Widget> {
  if (text.length > 100_000) return failure('Widget JSON exceeds 100,000 characters.')
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return failure('Invalid widget JSON.')
  }
  return loadWidget(data)
}
