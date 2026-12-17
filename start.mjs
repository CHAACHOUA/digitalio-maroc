import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {scryptSync,randomBytes,timingSafeEqual} from 'node:crypto'
import {Writable} from 'node:stream'
import {createInterface} from 'node:readline/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {open} from './database.mjs'
import {hash,random} from './security.mjs'
if(!process.stdin.isTTY)throw Error('Le démarrage interactif nécessite un terminal privé.')
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const folder=path.resolve(process.env.DIGITALIO_DATA||'../digitalio-prive')
mkdirSync(folder,{recursive:true,mode:0o700})
const info=path.join(folder,'verrou.json'),dbFile=path.join(folder,'demo.db')
const init=!existsSync(info)
if(init&&existsSync(dbFile))throw Error('Utilisez la clé serveur de la base existante avec node server.mjs.')
if(!init&&!existsSync(dbFile))throw Error('Base absente. Restaurez votre sauvegarde avant de continuer.')
const output=new Writable({write(c,enc,next){next()}})
const prompt=createInterface({input:process.stdin,output,terminal:true,historySize:0})
const ask=async label=>{process.stdout.write(label);let x=await prompt.question('');console.log();return x}
console.log('DIGITALIO MAROC · Démonstration locale · Données fictives uniquement.')
console.log('Saisie masquée. Gardez cette phrase secrète dans votre gestionnaire de mots de passe.')
const pass=await ask(init?'Choisissez une phrase secrète de 16 caractères minimum : ':'Phrase secrète du serveur : ')
if(pass.length<16||init&&pass!==await ask('Confirmez cette phrase : ')){prompt.close();throw Error('Phrase trop courte ou confirmation incorrecte.')}
const config=init?{salt:random()}:JSON.parse(readFileSync(info))
const key=scryptSync(pass,config.salt,32,{N:65536,r:8,p:3,maxmem:128*1024*1024}).toString('hex')
const verify=hash('digitalio:'+key)
if(!init&&!timingSafeEqual(Buffer.from(verify),Buffer.from(config.verify))){prompt.close();throw Error('Phrase incorrecte.')}
process.env.DIGITALIO_KEY=key
if(init){
 const email='admin@example.invalid',password=randomBytes(20).toString('base64url'),d=open(dbFile,key)
 const secret=d.createAdmin(email,password)
 d.db.close()
 writeFileSync(info,JSON.stringify({...config,verify}),{flag:'wx',mode:0o600})
 console.log('Identifiant : '+email+'\nMot de passe unique : '+password+'\nClé MFA manuelle : '+secret)
 console.log('Ajoutez la clé à une application TOTP (30 s, SHA1, six chiffres). Gardez ces éléments séparés et privés.')
 await ask('Après enregistrement, appuyez sur Entrée pour lancer le site.')
 console.clear()
}
prompt.close()
await import('./server.mjs')
