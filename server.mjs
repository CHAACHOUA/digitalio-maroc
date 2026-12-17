import {createServer} from 'node:http'
import {mkdirSync} from 'node:fs'
import {backup} from 'node:sqlite'
import path from 'node:path'
import {application} from './app.mjs'
import {open} from './database.mjs'
import {random} from './security.mjs'
const args=process.argv.slice(2),env=process.env
if(!env.DIGITALIO_KEY){console.error('Définir DIGITALIO_KEY avant le lancement. Voir README.md.');process.exit(1)}
const folder=path.resolve(env.DIGITALIO_DATA||'../digitalio-prive')
mkdirSync(folder,{recursive:true,mode:0o700})
const d=open(path.join(folder,'demo.db'),env.DIGITALIO_KEY,(env.VALIDATED_SERVICES||'').split(',').filter(Boolean))
if(args[0]==='init'){
 const pass=random().slice(0,26),secret=d.createAdmin(env.ADMIN_EMAIL||'admin@example.invalid',pass)
 console.log('Compte local :',env.ADMIN_EMAIL||'admin@example.invalid','\nMot de passe généré :',pass,'\nClé MFA à importer manuellement dans votre application TOTP (SHA1, 6 chiffres, 30 s) :',secret,'\nConservez ces deux éléments séparément. Ne les envoyez pas dans un chat.')
 d.db.close()
}else if(args[0]==='backup'){
 const dest=path.join(folder,'backup-'+Date.now()+'.db')
 await backup(d.db,dest);d.db.close();console.log(dest)
}else{
 const port=Number(env.PORT||4173),origin=env.PUBLIC_ORIGIN||'http://127.0.0.1:'+port,handle=application(d,origin)
 if(origin!=='http://127.0.0.1:'+port&&(!origin.startsWith('https://')||new URL(origin).origin!==origin))throw Error('Origine non conforme')
 const server=createServer(async(req,res)=>{
 try{
 if(!req.url.startsWith('/')||req.url.startsWith('//')){res.writeHead(400);return res.end()}
 const chunks=[];let n=0
 for await(const part of req){n+=part.length;if(n>64000){res.writeHead(413);return res.end()}chunks.push(part)}
 const r=await handle(new Request(origin+req.url,{method:req.method,headers:req.headers,body:req.method==='POST'?Buffer.concat(chunks):undefined}),req.socket.remoteAddress)
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch{res.writeHead(400);res.end()}
 })
 server.requestTimeout=15000
 server.listen(port,'127.0.0.1',()=>console.log('Digitalio · Démonstration : '+origin+' · '+origin+'/admin/login'))
}
