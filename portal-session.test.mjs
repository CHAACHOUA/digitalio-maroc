import { strict as assert } from 'node:assert'
import { verifySession } from './portal-session.mjs'
const claims = { iss: 'https://vtnchsjrrwkbunketenm.supabase.co/auth/v1', sub: 'alice', session_id: 'session', exp: 1900000000, aud: 'authenticated', aal: 'aal2' }
const token = obj => ['header', Buffer.from(JSON.stringify(obj)).toString('base64url'), 'signature'].join('.')
const remote = async () => ({ ok: true, json: async () => ({ id: 'alice' }) })
const check = (obj, req=remote) => verifySession(token(obj), 'public-key', req, 1800000000000)
assert.equal((await check(claims)).id, 'alice')
assert.equal(await check({...claims, exp: 1}), null)
assert.equal(await check({...claims, aud: 'anon'}), null)
assert.equal(await check({...claims, iss: 'https://example.invalid'}), null)
assert.equal(await check(claims, async () => ({ok:false})), null)
assert.equal(await check(claims, async () => ({ok:true,json:async()=>({id:'bob'})})), null)
assert.equal(await check(claims, async () => ({ok:true,json:async()=>({id:'alice',is_anonymous:true})})), null)
assert.equal(await check(claims, async () => { throw Error('offline') }), null)
assert.equal(await verifySession('not-a-token', 'public-key'), null)
console.log('OK · vérification des sessions et refus des identités invalides')
