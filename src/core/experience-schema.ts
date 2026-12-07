import { z } from 'zod'

const id = z.string().regex(/^[a-z][a-zA-Z0-9_-]*$/).max(48)
const label = z.string().trim().min(1).max(100)
const coordinate = z.number().min(-200).max(200)
const positive = z.number().gt(0).max(200)
const color = z.enum(['ink', 'accent', 'soft', 'paper'])
const primitive = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('rect'), x: coordinate, y: coordinate, width: positive, height: positive, radius: z.number().min(0).max(20), color }),
  z.strictObject({ type: z.literal('line'), x1: coordinate, y1: coordinate, x2: coordinate, y2: coordinate, color }),
  z.strictObject({ type: z.literal('circle'), cx: coordinate, cy: coordinate, radius: positive, color }),
])

export const experienceSchema = z.strictObject({
  version: z.literal(1),
  intent: label,
  narrative: z.string().trim().min(1).max(500),
  assumptions: z.array(z.string().trim().min(1).max(200)).max(8),
  rationale: z.string().trim().min(1).max(300),
  overview: z.strictObject({
    illustration: z.literal('notebook-sales'),
    label,
    metrics: z.tuple([
      z.strictObject({ field: id, label, format: z.enum(['number', 'sgd']) }),
      z.strictObject({ field: id, label, format: z.enum(['number', 'sgd']) }),
    ]),
  }).optional(),
  steps: z.array(z.strictObject({
    label,
    explanation: z.string().trim().min(1).max(200),
    field: id,
  })).min(1).max(6).optional(),
  scene: z.strictObject({
    route: z.boolean().optional(),
    label,
    columns: z.number().int().min(1).max(12),
    capacity: z.number().int().min(1).max(48),
    shapes: z.array(primitive).min(1).max(8),
    repeatBy: z.strictObject({ field: id, unit: label }).optional(),
    source: z.strictObject({
      label,
      field: id,
      unit: label,
      shapes: z.array(primitive).min(1).max(8),
    }).optional(),
  }),
  playback: z.strictObject({
    input: id,
    targetField: id.optional(),
    label,
    unit: label,
    durationMs: z.number().int().min(500).max(30000),
    readouts: z.array(z.strictObject({ field: id, label, format: z.enum(['number', 'sgd', 'percent']), unit: label.optional() })).min(1).max(4),
    threshold: z.strictObject({
      field: id,
      below: label,
      equal: label,
      above: label,
    }).optional(),
  }),
})

export type Experience = z.infer<typeof experienceSchema>
