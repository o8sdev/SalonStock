import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('private Auth defaults and password links',()=>{
 const config=readFileSync('supabase/config.toml','utf8')
 assert.ok(config.split("[auth]")[1].split("[auth.rate_limit]")[0].includes("enable_signup = false"))
 for(const type of ['invite','recovery'])assert.ok(readFileSync('supabase/templates/'+type+'.html','utf8').includes('#token_hash={{ .TokenHash }}&amp;type='+type))
})
