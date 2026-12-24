import {randomBytes,createHash} from 'node:crypto'
import {verifySession} from '../portal-session.mjs'
import {contactReady} from '../contact-config.mjs'
import {deliver} from './contact.js'

const project='https://vtnchsjrrwkbunketenm.supabase.co'
const origins=new Set(['https://www.e-digitalio.com','https://e-digitalio.com','https://digitalio-maroc.vercel.app'])
const sessionCookie='__Host-digitalio-session',pkceCookie='__Host-digitalio-pkce',recoveryCookie='__Host-digitalio-recovery'
const operations=new Set(['access','register','candidate_home','candidate_save','candidate_preferences','company_home','company_save','company_request','admin_home','notifications','read_notification','candidate_status','request_status','invite_staff','revoke_invite','disable_user','registration_setting','company_review'])
const jobOperations=new Set(['candidate_jobs','job_apply','company_jobs','company_propose','job_save','job_status','ats_home','application_status','candidate_notes','candidate_note'])
const emailOk=e=>typeof e==='string'&&e.length<=254&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)
export const passwordOk=p=>typeof p==='string'&&Array.from(p).length>=12&&Buffer.byteLength(p,'utf8')<=72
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
class PortalError extends Error{constructor(status,code){super('Portal request failed');this.status=status;this.code=code}}
async function remote(path,key,token,data,method='POST',request=fetch){
 const response=await request(project+path,{method,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},...(data!==undefined?{body:JSON.stringify(data)}:{}),redirect:'error',signal:AbortSignal.timeout(10000)})
 let result;try{result=await response.json()}catch{result=null}
 if(!response.ok)throw new PortalError([400,401,403,422,429].includes(response.status)?response.status:502,result?.error_code)
 return result
}
const rpc=(op,payload,key,token)=>remote('/rest/v1/rpc/digitalio_portal',key,token,{op,payload})
function sessionToken(auth){
 const token=auth?.access_token
 if(typeof token!=='string'||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token)||token.length>3600)throw new PortalError(502)
 return token
}
function setSession(res,auth){
 const expiry=Math.min(3600, Number(auth.expires_in)||3600)
 res.setHeader('Set-Cookie',[cookie(sessionCookie,sessionToken(auth),expiry),cookie(pkceCookie,'',0),cookie(recoveryCookie,'',0)])
}
function setRecovery(res,auth){
 const expiry=Math.min(600,Number(auth.expires_in)||600)
 res.setHeader('Set-Cookie',[cookie(recoveryCookie,sessionToken(auth),expiry),cookie(sessionCookie,'',0),cookie(pkceCookie,'',0)])
}
async function totpFactors(key,token){
 const user=await remote('/auth/v1/user',key,token,undefined,'GET')
 return (user?.factors||[]).filter(f=>f.factor_type==='totp')
}
async function verifyTotp(key,token,user,factors,{factor,code}){
 if(!uuid(factor)||typeof code!=='string'||!/^\d{6}$/.test(code)||!factors.some(f=>f.id===factor))throw new PortalError(400)
 const path='/auth/v1/factors/'+factor
 const challenge=await remote(path+'/challenge',key,token,{})
 const auth=await remote(path+'/verify',key,token,{challenge_id:challenge.id,code})
 const confirmed=await verifySession(auth?.access_token,key)
 if(!confirmed||confirmed.id!==user.id||confirmed.aal!=='aal2')throw new PortalError(403)
 return auth
}
async function notify(op){
 if(!contactReady())return false
 try{
  const {default:mailer}=await import('nodemailer')
  await deliver({text:({company_request:'Une nouvelle demande entreprise est disponible dans votre espace Digitalio.',job_apply:'Une nouvelle candidature est disponible dans votre espace RH.',company_propose:'Une entreprise propose une offre à valider.'}[op]||'Un nouveau compte Digitalio a été créé.')+'\nhttps://www.e-digitalio.com/admin'},process.env,mailer)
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
  if(['start','signup','recover'].includes(action)){
   if(!emailOk(payload.email))throw new PortalError(400)
   const kind=payload.kind==='company'?'company':payload.kind==='candidate'?'candidate':'staff'
   if(action==='signup'){
    if(kind==='staff'||!passwordOk(payload.password))throw new PortalError(400)
    const available=await remote('/rest/v1/rpc/digitalio_registration_availability',key,null,{})
    if(available?.[kind]!==true)throw new PortalError(403)
   }
   const verifier=randomBytes(48).toString('base64url'),challenge=createHash('sha256').update(verifier).digest('base64url')
   const path=action==='signup'?'signup':action==='recover'?'recover':'otp'
   const auth=await remote('/auth/v1/'+path+'?redirect_to='+encodeURIComponent(req.headers.origin+'/connexion'),key,null,{email:payload.email.trim().toLowerCase(),...(action==='signup'?{password:payload.password}:action==='start'?{create_user:true}:{}),code_challenge:challenge,code_challenge_method:'s256'})
   // Email confirmation must remain enabled in Supabase; never create a session at signup.
   if(action==='signup'&&auth?.access_token)throw new PortalError(502)
   res.setHeader('Set-Cookie',[cookie(pkceCookie,verifier+'.'+action+'.'+kind,900),cookie(recoveryCookie,'',0)])
   return answer(200,{ok:true})
  }
  if(action==='exchange'){
   const [verifier,mode,kind]=readCookie(req.headers.cookie,pkceCookie).split('.')
   if(!/^[A-Za-z0-9_-]{64}$/.test(verifier)||!uuid(payload.code))throw new PortalError(400)
   const auth=await remote('/auth/v1/token?grant_type=pkce',key,null,{auth_code:payload.code,code_verifier:verifier})
   if(!await verifySession(auth?.access_token,key))throw new PortalError(401)
   if(mode==='recover'){
    setRecovery(res,auth)
    return answer(200,{ok:true,recovery:true,kind:['candidate','company','staff'].includes(kind)?kind:null})
   }
   setSession(res,auth)
   return answer(200,{ok:true,kind:['candidate','company','staff'].includes(kind)?kind:null})
  }
  if(['recovery_status','recovery_mfa_verify','reset_password'].includes(action)){
   const recovery=readCookie(req.headers.cookie,recoveryCookie)
   const user=await verifySession(recovery,key)
   if(!user)throw new PortalError(401)
   if(action==='recovery_status'||action==='recovery_mfa_verify'){
    const factors=user.aal==='aal1'?(await totpFactors(key,recovery)).filter(f=>f.status==='verified'):[]
    if(action==='recovery_status')return answer(200,{ok:true,data:{factors:factors.map(f=>f.id)}})
    const auth=await verifyTotp(key,recovery,user,factors,payload)
    setRecovery(res,auth)
    return answer(200,{ok:true})
   }
   if(!passwordOk(payload.password))throw new PortalError(400)
   await remote('/auth/v1/user',key,recovery,{password:payload.password},'PUT')
   try{await remote('/auth/v1/logout?scope=global',key,recovery,undefined)}catch{}
   res.setHeader('Set-Cookie',[cookie(recoveryCookie,'',0),cookie(sessionCookie,'',0),cookie(pkceCookie,'',0)])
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
   res.setHeader('Set-Cookie',[cookie(sessionCookie,'',0),cookie(pkceCookie,'',0),cookie(recoveryCookie,'',0)])
   return answer(200,{ok:true})
  }
  const user=await verifySession(token,key)
  if(!user)return answer(401,{ok:false,error:'Connectez-vous pour continuer.'})
  if(['mfa_info','mfa_enroll','mfa_verify'].includes(action)){
   const access=await rpc('access',{},key,token)
   if(access.kind!=='staff'||!access.admin_enabled)throw new PortalError(403)
   const factors=await totpFactors(key,token)
   if(action==='mfa_info')return answer(200,{ok:true,data:factors.map(f=>({id:f.id,status:f.status}))})
   if(action==='mfa_enroll'){
    if(factors.some(f=>f.status==='verified'))throw new PortalError(403)
    // An abandoned enrollment has no verified factor; remove only pending TOTP factors.
    for(const f of factors)if(f.status==='unverified')await remote('/auth/v1/factors/'+f.id,key,token,undefined,'DELETE')
    const enrolled=await remote('/auth/v1/factors',key,token,{factor_type:'totp',friendly_name:'Digitalio'})
    return answer(200,{ok:true,data:{id:enrolled.id,secret:enrolled.totp?.secret}})
   }
   setSession(res,await verifyTotp(key,token,user,factors,payload))
   return answer(200,{ok:true})
  }
  if(!operations.has(action)&&!jobOperations.has(action))throw new PortalError(400)
  const data=jobOperations.has(action)?await remote('/rest/v1/rpc/digitalio_job_portal',key,token,{op:action,payload}):await rpc(action,payload,key,token)
  const mail=['register','company_request'].includes(action)||['job_apply','company_propose'].includes(action)&&data?.created===true?await notify(action):undefined
  return answer(200,{ok:true,data,...(mail!==undefined?{email_notified:mail}:{})})
 }catch(err){
  const status=err instanceof PortalError?err.status:502
  if(action==='password'&&[400,401,422].includes(status))return answer(401,{ok:false,error:'Adresse e-mail ou mot de passe incorrect. Vérifiez également que votre adresse e-mail a été confirmée.'})
  if(action==='reset_password'&&err.code==='insufficient_aal')return answer(403,{ok:false,error:'Confirmez votre identité avec votre application d’authentification avant de changer votre mot de passe.',reason:'recovery_mfa_required'})
  if(action==='reset_password'&&err.code==='same_password')return answer(422,{ok:false,error:'Choisissez un mot de passe différent du précédent.'})
  if(action==='recover'&&err.code==='over_email_send_rate_limit')return answer(429,{ok:false,error:'Attendez avant de redemander un lien. Utilisez le dernier e-mail reçu.'})
  if(action==='recovery_mfa_verify'&&[400,422].includes(status))return answer(status,{ok:false,error:'Le code est invalide ou a expiré. Saisissez le code actuel de votre application.'})
  return answer(status,{ok:false,error:status===401?'Connexion expirée ou identifiants invalides.':status===403?'Accès non autorisé.':status===429?'Trop de tentatives. Réessayez plus tard.':[400,422].includes(status)?'Impossible de valider ces informations. Vérifiez-les puis réessayez.':'Service momentanément indisponible. Réessayez plus tard.'})
 }
}
