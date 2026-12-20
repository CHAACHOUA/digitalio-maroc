import {strict as assert} from 'node:assert'
import handler from './api/portal.js'
const req={method:'POST',headers:{origin:'https://www.e-digitalio.com','x-digitalio':'portal','content-type':'application/json'},body:{action:'availability'}}
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(s){this.code=s;return this},json(v){this.body=v}})
const originalFetch=globalThis.fetch
const oldKey=process.env.SUPABASE_PUBLISHABLE_KEY,oldUrl=process.env.SUPABASE_URL
let calls=0
try{
 process.env.SUPABASE_PUBLISHABLE_KEY='test-public-key'
 process.env.SUPABASE_URL='https://vtnchsjrrwkbunketenm.supabase.co'
 globalThis.fetch=async (url,options)=>{
  calls++
  assert(url.endsWith('/rest/v1/rpc/digitalio_registration_availability'))
  assert.equal(options.headers.Authorization,undefined)
  return new Response(JSON.stringify({candidate:true,company:false,unexpected:'not exposed'}),{status:200})
 }
 let res=response();await handler(req,res)
 assert.equal(res.code,200);assert.deepEqual(res.body,{ok:true,data:{candidate:true,company:false}})
 assert.equal(res.headers['Cache-Control'],'no-store, private')
 res=response();await handler({...req,headers:{...req.headers,origin:'https://invalid.example'}},res)
 assert.equal(res.code,403)
 for(const action of ['register','candidate_preferences','registration_setting','admin_home']){
  res=response();await handler({...req,body:{action,payload:{}}},res);assert.equal(res.code,401)
 }
 assert.equal(calls,1)
 console.log('OK: availability exposes booleans only; requests from other origins and anonymous privileged actions are blocked.')
}finally{
 globalThis.fetch=originalFetch
 for(const [k,v] of [['SUPABASE_PUBLISHABLE_KEY',oldKey],['SUPABASE_URL',oldUrl]]){if(v===undefined)delete process.env[k];else process.env[k]=v}
}
