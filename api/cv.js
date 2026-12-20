import {inspectCv} from '../cv-inspect.mjs'
import {verifySession} from '../portal-session.mjs'
import {readCookie} from './portal.js'
const project='https://vtnchsjrrwkbunketenm.supabase.co'
const allowedOrigins=new Set(['https://www.e-digitalio.com','https://e-digitalio.com','https://digitalio-maroc.vercel.app'])
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store, private');res.setHeader('X-Robots-Tag','noindex, nofollow')
 const answer=(s,error)=>res.status(s).json(s===200?{ok:true}:{ok:false,error})
 if(req.method!=='POST'||!allowedOrigins.has(req.headers.origin)||req.headers['x-digitalio']!=='portal'||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return answer(403,'Requête refusée.')
 if(Number(req.headers['content-length'])>4250000)return answer(413,'Fichier trop volumineux.')
 const token=readCookie(req.headers.cookie,'__Host-digitalio-session'),key=process.env.SUPABASE_PUBLISHABLE_KEY
 if(!await verifySession(token,key))return answer(401,'Connectez-vous pour continuer.')
 const headers={apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'}
 const rpc=async(op,payload)=>{const r=await fetch(project+'/rest/v1/rpc/digitalio_cv',{method:'POST',headers,body:JSON.stringify({op,payload}),redirect:'error',signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error('RPC refused');return r.json()}
 let reservation
 try{
  const inspected=inspectCv(req.body?.name,req.body?.data)
  if(!inspected)return answer(400,'Choisissez un CV PDF ou DOCX valide, de 3 Mo maximum.')
  reservation=await rpc('reserve',{name:req.body.name,mime:inspected.mime,size:inspected.file.length})
  if(!/^[-a-f0-9]{36}\/[-a-f0-9]{36}$/.test(reservation.path))throw Error('invalid path')
  const upload=await fetch(project+'/storage/v1/object/digitalio-cv-quarantine/'+reservation.path,{method:'POST',headers:{...headers,'Content-Type':inspected.mime,'x-upsert':'false'},body:inspected.file,redirect:'error',signal:AbortSignal.timeout(12000)})
  if(!upload.ok)throw Error('upload refused')
  await rpc('finalize',{id:reservation.id})
  return answer(200)
 }catch{if(reservation?.id)try{await rpc('cancel',{id:reservation.id})}catch{}return answer(503,'Dépôt indisponible. Aucun CV ne peut être consulté avant le contrôle de sécurité.')}
}
