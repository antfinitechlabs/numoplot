import { z } from 'zod'
import { experienceSchema } from './experience-schema.ts'

const id = z.string().max(48).regex(/^[a-z][a-zA-Z0-9_-]*$/)
const label = z.string().trim().min(1).max(100)
const description = z.string().trim().min(1).max(300).optional()
const number = z.number()
const literal = z.strictObject({ kind: z.literal('number'), value: number })
const reference = z.strictObject({ kind: z.literal('ref'), id })
const operator = z.enum(['+', '-', '*', '/', 'max', 'dividePositive', 'pow'])

export type Expression =
  | z.infer<typeof literal>
  | z.infer<typeof reference>
  | { kind: 'floor' | 'ceil'; argument: Expression }
  | { kind: 'binary'; operator: z.infer<typeof operator>; args: [Expression, Expression] }

function expressionAtDepth(depth: number): z.ZodType<Expression> {
  if (depth === 0) return z.discriminatedUnion('kind', [literal, reference])
  const child = expressionAtDepth(depth - 1)
  return z.discriminatedUnion('kind', [
    literal,
    reference,
    z.strictObject({ kind: z.enum(['floor', 'ceil']), argument: child }),
    z.strictObject({ kind: z.literal('binary'), operator, args: z.tuple([child, child]) }),
  ])
}

const input = z.strictObject({ id, defaultValue: number, min: number, max: number })
const output = z.strictObject({ id, expression: expressionAtDepth(6) })
const component = { id, label }
const format = z.enum(['number', 'hours', 'sgd', 'ratio', 'percent'])
const unit = z.string().trim().min(1).max(32).optional()
const comparisonItem = z.strictObject({ id, label, field: id, unit })

// Binding relationships and formula dependencies are checked when loading a widget.
export const widgetSchema = z.strictObject({
  version: z.literal(1),
  title: label,
  experience: experienceSchema.optional(),
  inputs: z.array(input).max(32),
  outputs: z.array(output).max(32),
  components: z.array(z.discriminatedUnion('type', [
    z.strictObject({ ...component, type: z.literal('slider'), field: id, step: number.positive(), format }),
    z.strictObject({ ...component, type: z.literal('number'), field: id }),
    z.strictObject({ ...component, type: z.literal('result'), field: id, format, unit, description, showFormula: z.literal(true).optional(), whenPositive: id.optional() }),
    z.strictObject({
      ...component,
      type: z.literal('comparison'),
      display: z.enum(['donut', 'process', 'proportion', 'line', 'grouped', 'funnel', 'target', 'model', 'columns', 'measurement', 'distribution', 'timeline']).optional(),
      axis: id.optional(),
      unitField: id.optional(),
      axisLabel: label.optional(),
      milestone: z.strictObject({ field: id, label, whenPositive: id.optional() }).optional(),
      unit,
      items: z.array(comparisonItem).min(1).max(12),
      highlightedId: id.optional(),
      format,
      description,
    }),
  ])).min(1).max(40),
})

export type WidgetSpec = z.infer<typeof widgetSchema>
export type WidgetComponent = WidgetSpec['components'][number]
export type ValueFormat = z.infer<typeof format>
