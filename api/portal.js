import {randomBytes,createHash} from 'node:crypto'
import {verifySession} from '../portal-session.mjs'
import {contactReady} from '../contact-config.mjs'
import {deliver} from './contact.js'

const project='https://vtnchsjrrwkbunketenm.supabase.co'
const origins=new Set(['https://www.e-digitalio.com','https://e-digitalio.com','https://digitalio-maroc.vercel.app'])
const sessionCookie='__Host-digitalio-session',pkceCookie='__Host-digitalio-pkce'
const operations=new Set(['access','register','candidate_home','candidate_save','candidate_preferences','company_home','company_save','company_request','admin_home','notifications','read_notification','candidate_status','request_status','invite_staff','revoke_invite','disable_user','registration_setting'])
const emailOk=e=>typeof e==='string'&&e.length<=254&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
export function readCookie(raw,name){
 if(typeof raw!=='string')return ''
 const values=raw.split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'='))
 return values.length===1?values[0].slice(name.length+1):''
}
const cookie=(name,value,age)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age
const validPayload=v=>v&&typeof v==='object'&&!Array.isArray(v)
export function validRequest(req){
 return req.method==='POST'&&origins.has(req.headers.origin)&&req.headers['x-digitalio']==='portal'&&/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')&&!(Number(req.headers['content-length'])>24000)&&validPayload(req.body)&&JSON.stringify(req.body).length<=24000
}
class PortalError extends Error{constructor(status){super('Portal request failed');this.status=status}}
async function remote(path,key,token,data,method='POST',request=fetch){
 const response=await request(project+path,{method,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},...(data!==undefined?{body:JSON.stringify(data)}:{}),redirect:'error',signal:AbortSignal.timeout(10000)})
 let result;try{result=await response.json()}catch{result=null}
 if(!response.ok)throw new PortalError([400,401,403,422,429].includes(response.status)?response.status:502)
 return result
}
const rpc=(op,payload,key,token)=>remote('/rest/v1/rpc/digitalio_portal',key,token,{op,payload})
function setSession(res,auth){
 if(typeof auth?.access_token!=='string'||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(auth.access_token)||auth.access_token.length>3600)throw new PortalError(502)
 const expiry=Math.min(3600, Number(auth.expires_in)||3600)
 res.setHeader('Set-Cookie',[cookie(sessionCookie,auth.access_token,expiry),cookie(pkceCookie,'',0)])
}
async function notify(op){
 if(!contactReady())return false
 try{
  const {default:mailer}=await import('nodemailer')
  await deliver({text:op==='company_request'?'Une nouvelle demande entreprise est disponible dans votre espace Digitalio.':'Un nouveau compte Digitalio a été créé. Consultez votre espace sécurisé.\nhttps://www.e-digitalio.com/admin'},process.env,mailer)
  return true
 }catch{return false}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store, private')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 const answer=(status,body)=>res.status(status).json(body)
 if(!validRequest(req))return answer(req.method!=='POST'?405:403,{ok:false,error:'Requête refusée.'})
 const key=process.env.SUPABASE_PUBLISHABLE_KEY
 if(!key||process.env.SUPABASE_URL?.replace(/\/$/,'')!==project)return answer(503,{ok:false,error:'Connexion momentanément indisponible.'})
 const {action,payload={}}=req.body
 if(!validPayload(payload))return answer(400,{ok:false,error:'Requête invalide.'})
 const token=readCookie(req.headers.cookie,sessionCookie)
 try{
  if(action==='availability'){
   const data=await remote('/rest/v1/rpc/digitalio_registration_availability',key,null,{})
   return answer(200,{ok:true,data:{candidate:data?.candidate===true,company:data?.company===true}})
  }
  if(action==='start'){
   if(!emailOk(payload.email))throw new PortalError(400)
   const verifier=randomBytes(48).toString('base64url'),challenge=createHash('sha256').update(verifier).digest('base64url')
   await remote('/auth/v1/otp?redirect_to='+encodeURIComponent(req.headers.origin+'/connexion'),key,null,{email:payload.email.trim().toLowerCase(),create_user:true,code_challenge:challenge,code_challenge_method:'s256'})
   res.setHeader('Set-Cookie',cookie(pkceCookie,verifier,900))
   return answer(200,{ok:true})
  }
  if(action==='exchange'){
   const verifier=readCookie(req.headers.cookie,pkceCookie)
   if(!/^[A-Za-z0-9_-]{64}$/.test(verifier)||!uuid(payload.code))throw new PortalError(400)
   const auth=await remote('/auth/v1/token?grant_type=pkce',key,null,{auth_code:payload.code,code_verifier:verifier})
   if(!await verifySession(auth?.access_token,key))throw new PortalError(401)
   setSession(res,auth)
   return answer(200,{ok:true})
  }
  if(action==='password'){
   if(!emailOk(payload.email)||typeof payload.password!=='string'||payload.password.length>256||!payload.password)throw new PortalError(400)
   const auth=await remote('/auth/v1/token?grant_type=password',key,null,{email:payload.email,password:payload.password})
   if(!await verifySession(auth?.access_token,key))throw new PortalError(401)
   setSession(res,auth)
   return answer(200,{ok:true})
  }
  if(action==='logout'){
   try{if(token)await remote('/auth/v1/logout?scope=local',key,token,undefined)}catch{}
   res.setHeader('Set-Cookie',[cookie(sessionCookie,'',0),cookie(pkceCookie,'',0)])
   return answer(200,{ok:true})
  }
  const user=await verifySession(token,key)
  if(!user)return answer(401,{ok:false,error:'Connectez-vous pour continuer.'})
  if(['mfa_info','mfa_enroll','mfa_verify'].includes(action)){
   const access=await rpc('access',{},key,token)
   if(access.kind!=='staff'||!access.admin_enabled)throw new PortalError(403)
   const authUser=await remote('/auth/v1/user',key,token,undefined,'GET')
   const factors=(authUser?.factors||[]).filter(f=>f.factor_type==='totp')
   if(action==='mfa_info')return answer(200,{ok:true,data:factors.map(f=>({id:f.id,status:f.status}))})
   if(action==='mfa_enroll'){
    if(factors.some(f=>f.status==='verified'))throw new PortalError(403)
    // An abandoned enrollment has no verified factor; remove only pending TOTP factors.
    for(const f of factors)if(f.status==='unverified')await remote('/auth/v1/factors/'+f.id,key,token,undefined,'DELETE')
    const enrolled=await remote('/auth/v1/factors',key,token,{factor_type:'totp',friendly_name:'Digitalio'})
    return answer(200,{ok:true,data:{id:enrolled.id,secret:enrolled.totp?.secret}})
   }
   if(!uuid(payload.factor)||!/^\d{6}$/.test(payload.code||'')||!factors.some(f=>f.id===payload.factor))throw new PortalError(400)
   const challenge=await remote('/auth/v1/factors/'+payload.factor+'/challenge',key,token,{})
   const auth=await remote('/auth/v1/factors/'+payload.factor+'/verify',key,token,{challenge_id:challenge.id,code:payload.code})
   const confirmed=await verifySession(auth?.access_token,key)
   if(!confirmed||confirmed.id!==user.id||confirmed.aal!=='aal2')throw new PortalError(403)
   setSession(res,auth)
   return answer(200,{ok:true})
  }
  if(!operations.has(action))throw new PortalError(400)
  const data=await rpc(action,payload,key,token)
  const mail=['register','company_request'].includes(action)?await notify(action):undefined
  return answer(200,{ok:true,data,...(mail!==undefined?{email_notified:mail}:{})})
 }catch(err){
  const status=err instanceof PortalError?err.status:502
  return answer(status,{ok:false,error:status===401?'Connexion expirée ou identifiants invalides.':status===403?'Accès non autorisé.':status===429?'Trop de tentatives. Réessayez plus tard.':[400,422].includes(status)?'Impossible de valider ces informations. Vérifiez-les puis réessayez.':'Service momentanément indisponible. Réessayez plus tard.'})
 }
}
