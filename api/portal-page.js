import {verifySession} from '../portal-session.mjs'
import {readCookie} from './portal.js'
import {portalPage} from '../portal-page.mjs'
const project='https://vtnchsjrrwkbunketenm.supabase.co'
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store, private')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 res.setHeader('Referrer-Policy','no-referrer')
 if(req.method!=='GET')return res.status(405).end()
 const space=req.query?.space
 if(!['candidate','consultant','company','admin'].includes(space))return res.status(404).end()
 const token=readCookie(req.headers.cookie,'__Host-digitalio-session'),key=process.env.SUPABASE_PUBLISHABLE_KEY
 const redirect=()=>{res.setHeader('Location','/connexion?espace='+({admin:'admin',company:'entreprise',candidate:'candidat',consultant:'candidat'}[space]));return res.status(303).end()}
 try{
  if(!await verifySession(token,key))return redirect()
  const response=await fetch(project+'/rest/v1/rpc/digitalio_portal',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({op:'access'}),signal:AbortSignal.timeout(6000),redirect:'error'})
  if(!response.ok)return redirect()
  const a=await response.json()
  const allowed=space==='admin'?a.kind==='staff'&&a.admin_enabled&&!a.mfa:space==='company'?a.kind==='company'&&a.company_enabled:['candidate','consultant'].includes(a.kind)&&a.candidate_enabled
  if(!allowed)return redirect()
  if(space==='consultant'){res.setHeader('Location','/espace-candidat');return res.status(303).end()}
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.status(200).send(portalPage(space))
 }catch{return redirect()}
}
