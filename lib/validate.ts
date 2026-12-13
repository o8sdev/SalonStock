import { z } from 'zod'
const name = z.string().trim().min(1).max(80)
const id = z.uuid()
const profile = z.object({
  name,
  role: z.enum(['super_admin', 'manager', 'employee', 'viewer']),
  active: z.boolean(),
  branches: z.array(id).max(100),
  overrides: z.record(z.string().max(20), z.boolean()),
})
export const amount = z
  .string()
  .trim()
  .transform((x) => x.replace(',', '.'))
  .pipe(
    z
      .string()
      .regex(
        /^[0-9]{1,12}([.][0-9]{1,4})?$/,
        'Tam hissədə ən çox 12, kəsr hissəsində 4 rəqəm ola bilər.',
      ),
  )
const toggle = z.object({ id, active: z.boolean() })
export const validation = {
  import: z.object({
    request: id,
    branch: id,
    rows: z
      .array(
        z.object({
          sku: z.string().trim().min(1).max(64),
          quantity: amount.refine((x) => Number(x) > 0),
        }),
      )
      .min(1)
      .max(250),
  }),
  movement: z.object({
    request: id,
    branch: id,
    product: id,
    destination: id.optional(),
    quantity: amount.refine((x) => Number(x) > 0, 'Miqdar sıfırdan böyük olmalıdır.'),
    note: z.string().trim().max(400),
    kind: z.enum([
      'receive',
      'consume',
      'remove',
      'return',
      'damaged',
      'expired',
      'adjust_in',
      'adjust_out',
      'transfer',
    ]),
  }),
  product: z.object({
    id: id.optional(),
    name: z.string().trim().min(1).max(100),
    sku: z.string().trim().min(1).max(64),
    barcode: z.string().trim().max(64),
    brand: z.string().trim().max(80),
    category: id,
    unit: id,
    minimum: amount,
    cost: amount.optional(),
    description: z.string().trim().max(600),
    image: z
      .string()
      .max(550000)
      .regex(/^($|\/9j\/[a-zA-Z0-9+/=]+$)/)
      .optional(),
  }),
  category: z.object({ id: id.optional(), name }),
  unit: z.object({ id: id.optional(), name, symbol: z.string().trim().min(1).max(12) }),
  categoryStatus: toggle,
  unitStatus: toggle,
  productStatus: toggle,
  threshold: z.object({ id, branch: id, minimum: z.union([amount, z.literal('')]) }),
  branch: z.object({
    name,
    id: id.optional(),
    address: z.string().trim().min(1).max(220),
    contact: z.string().trim().max(150),
  }),
  branchStatus: z.object({ id, active: z.boolean() }),
  settings: z.object({
    name,
    currency: z
      .string()
      .refine((x) => Intl.supportedValuesOf('currency').includes(x), 'Valyutanı seçin.'),
    timezone: z
      .string()
      .max(80)
      .refine(
        (x) => x === 'UTC' || Intl.supportedValuesOf('timeZone').includes(x),
        'Saat qurşağını seçin.',
      ),
  }),
  employee: profile.extend({ id, revision: z.number().int().positive() }),
  invite: profile.extend({ email: z.email().max(254) }),
}
