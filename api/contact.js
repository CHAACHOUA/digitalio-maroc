import {contactReady,recipient,subject} from '../contact-config.mjs'
import {createHash} from 'node:crypto'

const allowedOrigins=new Set(['https://digitalio-maroc.vercel.app','https://e-digitalio.com','https://www.e-digitalio.com'])
const sizes={profile:16,first:80,last:80,email:254,phone:26,company:150,message:2000}
const recent=new Map()
function admit(key,limit,ms){
 const now=Date.now()
 for(const [id,bucket] of recent)if(bucket.end<=now)recent.delete(id)
 if(!recent.has(key)){
  if(recent.size>=4000)return false
  recent.set(key,{end:now+ms,n:0})
 }
 return ++recent.get(key).n<=limit
}
export function mailFor(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!Object.hasOwn(sizes,k)))return null
 const v={}
 for(const [k,max] of Object.entries(sizes)){
  let value=body[k]??''
  if(typeof value!=='string'||value.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))return null
  if(k!=='message'&&/[\r\n]/.test(value))return null
  v[k]=value.trim()
  if(!v[k]&&!['company','phone'].includes(k))return null
 }
 if(!['Consultant','Entreprise','Partenaire','Autre'].includes(v.profile)||
   !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v.email)||
   v.phone&&(!/^\+?[\d ().-]+$/.test(v.phone)||!/^\d{7,15}$/.test(v.phone.replace(/\D/g,''))))return null
 const text=['Profil — '+v.profile,'Prénom — '+v.first,'Nom — '+v.last,'E-mail — '+v.email,
  'Téléphone — '+(v.phone||'Non renseigné'),'Entreprise — '+(v.company||'Non renseignée'),'',v.message].join('\n')
 return {subject,to:recipient,replyTo:v.email,text}
}
export async function deliver(mail,env,mailer){
 const port=Number(env.SMTP_PORT)
 const transport=mailer.createTransport({
  host:env.SMTP_HOST,port,secure:port===465,requireTLS:true,tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},
  auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},disableFileAccess:true,disableUrlAccess:true,
  connectionTimeout:6500,greetingTimeout:6500,socketTimeout:12000,logger:false,debug:false
 })
 const result=await transport.sendMail({...mail,from:env.SMTP_FROM,to:recipient,subject})
 if(!result.accepted?.some(address=>address.toLowerCase()===recipient))throw Error('SMTP refused')
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 const finish=status=>res.status(status).json({ok:status===200})
 if(req.method!=='POST')return finish(405)
 if(!contactReady())return finish(503)
 if(!allowedOrigins.has(req.headers.origin)||req.headers['x-digitalio']!=='contact')return finish(403)
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return finish(415)
 if(Number(req.headers['content-length'])>16000)return finish(413)
 const ip=req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'unknown'
 const hash=s=>createHash('sha256').update(s).digest('hex')
 if(!admit('ip:'+hash(ip),5,600000))return finish(429)
 try{
  const mail=mailFor(req.body)
  if(!mail)return finish(400)
  if(!admit('msg:'+hash(mail.text),1,60000))return finish(429)
  const {default:mailer}=await import('nodemailer')
  await deliver(mail,process.env,mailer)
  return finish(200)
 }catch{return finish(502)}
}
