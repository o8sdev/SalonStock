import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkAuth } from '../scripts/check-auth.mjs'

test('İlk dəvətdən əvvəl qeydiyyat və giriş ayarları yoxlanılır', () => {
  const external = { anonymous_users: false, email: true }
  assert.doesNotThrow(() => checkAuth({ disable_signup: true, external }))
  for (const settings of [
    {},
    { disable_signup: false, external },
    { disable_signup: true, external: { ...external, anonymous_users: true } },
    { disable_signup: true, external: { ...external, email: false } },
  ])
    assert.throws(() => checkAuth(settings), /Supabase Auth/)
})

test('Qapalı qeydiyyat və şifrə keçidləri', () => {
  const config = readFileSync('supabase/config.toml', 'utf8')
  assert.ok(config.split('[auth]')[1].split('[auth.rate_limit]')[0].includes('enable_signup = false'))
  for (const type of ['invite', 'recovery'])
    assert.ok(
      readFileSync('supabase/templates/' + type + '.html', 'utf8').includes(
        '#token_hash={{ .TokenHash }}&amp;type=' + type,
      ),
    )
})
