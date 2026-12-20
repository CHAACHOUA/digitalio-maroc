import {strict as assert} from 'node:assert'
import handler,{passwordOk,readCookie} from './api/portal.js'
const originalFetch=globalThis.fetch,oldKey=process.env.SUPABASE_PUBLISHABLE_KEY,oldUrl=process.env.SUPABASE_URL
const headers={origin:'https://www.e-digitalio.com','x-digitalio':'portal','content-type':'application/json'}
const id='11000000-0000-4000-8000-000000000081',code='22000000-0000-4000-8000-000000000081'
const jwt='test.'+Buffer.from(JSON.stringify({iss:'https://vtnchsjrrwkbunketenm.supabase.co/auth/v1',sub:id,session_id:code,aud:'authenticated',aal:'aal1',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.test'
const res=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(s){this.code=s;return this},json(v){this.body=v}})
const invoke=async(action,payload={},cookie='')=>{const r=res();await handler({method:'POST',headers:{...headers,cookie},body:{action,payload}},r);return r}
const cookiePair=(r,name)=>r.headers['Set-Cookie'].find(x=>x.startsWith(name+'=')).split(';')[0]
const secret='test-only-password-123'
let requests=[]
let allowed=true
try{
 process.env.SUPABASE_PUBLISHABLE_KEY='test-public-key'
 process.env.SUPABASE_URL='https://vtnchsjrrwkbunketenm.supabase.co'
 assert(!passwordOk('short'));assert(passwordOk(secret));assert(!passwordOk('é'.repeat(37)))
 globalThis.fetch=async (url,options)=>{
  const parsed=new URL(url),body=options.body?JSON.parse(options.body):null;requests.push({path:parsed.pathname,method:options.method,body,redirect:parsed.searchParams.get('redirect_to')})
  const out=x=>new Response(JSON.stringify(x),{status:200})
  if(parsed.pathname.endsWith('/digitalio_registration_availability'))return out({candidate:true,company:allowed})
  if(parsed.pathname.endsWith('/signup'))return out({id})
  if(parsed.pathname.endsWith('/recover'))return out({})
  if(parsed.pathname.endsWith('/token'))return out({access_token:jwt,expires_in:3600})
  if(parsed.pathname.endsWith('/user'))return out({id})
  if(parsed.pathname.endsWith('/logout'))return out({})
  throw Error('unexpected network request')
 }
 let r=await invoke('signup',{kind:'candidate',email:'test@example.invalid',password:'short'})
 assert.equal(r.code,400);assert.equal(requests.length,0)
 allowed=false;r=await invoke('signup',{kind:'company',email:'test@example.invalid',password:secret});assert.equal(r.code,403);assert.equal(requests.length,1)
 allowed=true;r=await invoke('signup',{kind:'candidate',email:'test@example.invalid',password:secret})
 assert.equal(r.code,200);assert.equal(requests.at(-1).path,'/auth/v1/signup');assert.equal(requests.at(-1).redirect,'https://www.e-digitalio.com/connexion')
 assert.equal(requests.at(-1).body.code_challenge_method,'s256');assert(!r.headers['Set-Cookie'].some(x=>x.startsWith('__Host-digitalio-session=')))
 const signupCookie=cookiePair(r,'__Host-digitalio-pkce')
 assert.match(signupCookie,/\.signup\.candidate$/)
 r=await invoke('exchange',{code},signupCookie);assert.equal(r.code,200);assert.equal(r.body.kind,'candidate');assert.equal(readCookie(cookiePair(r,'__Host-digitalio-session'),'__Host-digitalio-session'),jwt)
 r=await invoke('recover',{kind:'company',email:'test@example.invalid'});assert.equal(r.code,200)
 const recoverCookie=cookiePair(r,'__Host-digitalio-pkce');assert.match(recoverCookie,/\.recover\.company$/)
 r=await invoke('exchange',{code},recoverCookie);assert.equal(r.code,200);assert(r.body.recovery);assert.equal(cookiePair(r,'__Host-digitalio-session'),'__Host-digitalio-session=')
 const recovery=cookiePair(r,'__Host-digitalio-recovery')
 r=await invoke('admin_home',{},recovery);assert.equal(r.code,401)
 r=await invoke('reset_password',{password:secret});assert.equal(r.code,401)
 r=await invoke('reset_password',{password:secret},recovery);assert.equal(r.code,200)
 assert(requests.some(r=>r.path==='/auth/v1/user'&&r.method==='PUT'&&r.body.password===secret))
 assert.equal(cookiePair(r,'__Host-digitalio-recovery'),'__Host-digitalio-recovery=')
 console.log('OK: signup, PKCE email confirmation, closed registration, password validation, isolated recovery and password reset.')
}finally{
 globalThis.fetch=originalFetch
 for(const [k,v] of [['SUPABASE_PUBLISHABLE_KEY',oldKey],['SUPABASE_URL',oldUrl]]){if(v===undefined)delete process.env[k];else process.env[k]=v}
}
