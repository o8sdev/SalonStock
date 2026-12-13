import {z} from 'zod'
const name=z.string().trim().min(1).max(80)
const id=z.uuid()
const profile=z.object({
 name,role:z.enum(['super_admin','manager','employee','viewer']),active:z.boolean(),branches:z.array(id).max(100),
 overrides:z.record(z.string().max(20),z.boolean())
})
export const validation={
 branch:z.object({name,id:id.optional(),address:z.string().trim().min(1).max(220),contact:z.string().trim().max(150)}),
 branchStatus:z.object({id,active:z.boolean()}),
 settings:z.object({name,currency:z.string().refine(x=>Intl.supportedValuesOf('currency').includes(x),'Select a supported currency'),timezone:z.string().max(80).refine(x=>x==='UTC'||Intl.supportedValuesOf('timeZone').includes(x),'Select a time zone')}),
 employee:profile.extend({id}),
 invite:profile.extend({email:z.email().max(254)})
}
