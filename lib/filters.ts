import { z } from 'zod'
import { kinds } from './model'
export function readFilters(params: Record<string, string | string[]>) {
  const optional = (schema: z.ZodString) => schema.optional().catch(undefined)
  return z
    .object({
      branch: optional(z.string().uuid()),
      status: optional(z.string().max(30)),
      kind: z
        .enum(Object.keys(kinds) as [string, ...string[]])
        .optional()
        .catch(undefined),
      start: optional(z.string().date()),
      end: optional(z.string().date()),
      product: optional(z.string().uuid()),
      page: optional(z.string().regex(/^[1-9][0-9]{0,5}$/)),
    })
    .parse(params)
}
