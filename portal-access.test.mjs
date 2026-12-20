import { strict as assert } from 'node:assert'
import { resolveAccess, mayAccess } from './portal-access.mjs'
const user = { id: 'alice', aal: 'aal1' }
const profile = { id: 'alice', disabled: false }
const flags = { candidate_accounts: true, company_accounts: true }
const memberships = [
  { profile_id: 'alice', company_id: 'a', status: 'active' },
  { profile_id: 'bob', company_id: 'b', status: 'active' },
  { profile_id: 'alice', company_id: 'c', status: 'revoked' }
]
const get = (u=user,p=profile,r=[],m=memberships,f=flags) => resolveAccess(u,p,r,m,f)
assert.equal(get(null).ok, false)
assert.equal(get(user,{...profile,disabled:true}).ok, false)
assert.equal(get(user,{id:'bob'}).ok, false)
const candidate=get()
assert(mayAccess(candidate,'candidate',{ownerId:'alice',userId:'alice'}))
assert(!mayAccess(candidate,'candidate',{ownerId:'bob',userId:'alice'}))
assert(!mayAccess(candidate,'candidate',{ownerId:'bob',userId:'bob'}))
assert(mayAccess(candidate,'company',{companyId:'a'}))
assert(!mayAccess(candidate,'company',{companyId:'b'}))
assert(!mayAccess(candidate,'company',{companyId:'c'}))
assert(!mayAccess(get(user,profile,[],memberships,{}),'company',{companyId:'a'}))
assert(!mayAccess(get(user,profile,['super_admin']),'admin',{permission:'users'}))
assert(get(user,profile,['super_admin']).requiresMfa)
const rh=get({...user,aal:'aal2'},profile,['rh'])
assert(mayAccess(rh,'admin',{permission:'candidates'}))
assert(!mayAccess(rh,'admin',{permission:'users'}))
const sales=get({...user,aal:'aal2'},profile,['commercial'])
assert(mayAccess(sales,'admin',{permission:'requests'}))
assert(!mayAccess(sales,'admin',{permission:'candidates'}))
assert(!mayAccess(get({...user,aal:'aal2'},profile,['self_declared_admin']),'admin',{permission:'users'}))
console.log('OK · séparation des trois espaces, droits, comptes désactivés et MFA')
