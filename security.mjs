import {createCipheriv,createDecipheriv,randomBytes,createHash,timingSafeEqual,scryptSync,createHmac} from 'node:crypto'
import {spawnSync} from 'node:child_process'
export const random=()=>randomBytes(32).toString('hex')
export const hash=v=>createHash('sha256').update(v).digest('hex')
export function fail(status,message){throw Object.assign(new Error(message),{status})}
export function requireThat(value,status=400,message='Vérifiez les champs demandés.'){if(!value)fail(status,message)}
export const password=(pass,salt=random())=>salt+':'+scryptSync(pass,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024}).toString('hex')
export function matches(plain,stored){
 const value=password(plain,stored?.split(':')[0])
 return !!stored&&timingSafeEqual(Buffer.from(value),Buffer.from(stored))
}
export function vault(key){
 requireThat(/^[a-f0-9]{64}$/i.test(key||''),500,'DIGITALIO_KEY doit contenir 64 caractères hexadécimaux.')
 const k=Buffer.from(key,'hex')
 return {
 seal(data){let iv=randomBytes(12),c=createCipheriv('aes-256-gcm',k,iv);return Buffer.concat([iv,c.update(data),c.final(),c.getAuthTag()]).toString('base64')},
 open(value){const a=Buffer.from(value,'base64'),c=createDecipheriv('aes-256-gcm',k,a.subarray(0,12));c.setAuthTag(a.subarray(-16));return Buffer.concat([c.update(a.subarray(12,-16)),c.final()])}
 }
}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function mfaSecret(){return [...randomBytes(32)].map(b=>alphabet[b%32]).join('')}
export function otp(secret,step=Math.floor(Date.now()/30000)){
 let bits=[...secret].map(c=>alphabet.indexOf(c).toString(2).padStart(5,'0')).join('')
 const key=Buffer.from(bits.match(/.{8}/g).map(s=>parseInt(s,2))),buf=Buffer.alloc(8)
 buf.writeBigUInt64BE(BigInt(step))
 const mac=createHmac('sha1',key).update(buf).digest(),i=mac[19]&15
 return String((mac.readUInt32BE(i)&0x7fffffff)%1000000).padStart(6,'0')
}
export function validateOTP(secret,code,last=0){
 const now=Math.floor(Date.now()/30000)
 if(!/^\d{6}$/.test(code))return 0
 return [now,now-1,now+1].find(i=>i>last&&timingSafeEqual(Buffer.from(otp(secret,i)),Buffer.from(String(code))))||0
}
// Adaptateur hors collecte. Un contrôle de structure ne remplace jamais l'analyse antivirus.
export function checkUpload(bytes,file,limit=10485760){
 requireThat(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=limit,413,'Taille non autorisée.')
 const ext=file.toLowerCase().split('.').pop()
 if(ext==='pdf'){
 requireThat(bytes.subarray(0,5).toString()==='%PDF-'&&bytes.subarray(-1024).includes('%%EOF')&&!/\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction|Encrypt)\b/i.test(bytes.toString('latin1')),415,'PDF refusé.')
 return 'application/pdf'
 }
 requireThat(ext==='docx'&&bytes.length>=22&&bytes.readUInt32LE(0)===0x04034b50,415,'Format non accepté.')
 const end=bytes.lastIndexOf(Buffer.from([80,75,5,6]))
 requireThat(end>=0&&end+22<=bytes.length,415,'Archive invalide.')
 let pos=bytes.readUInt32LE(end+16),size=0,n=bytes.readUInt16LE(end+10)
 const names=new Set()
 requireThat(n>0&&n<1000,415,'Archive refusée.')
 for(let i=0;i<n;i++){
 requireThat(pos+46<=end&&bytes.readUInt32LE(pos)===0x02014b50,415,'Structure DOCX invalide.')
 const length=bytes.readUInt16LE(pos+28),name=bytes.subarray(pos+46,pos+46+length).toString()
 size+=bytes.readUInt32LE(pos+24)
 requireThat(size<50000000&&!(bytes.readUInt16LE(pos+8)&1)&&!names.has(name)&&!/(^\/|\.\.|\\|vbaProject|embeddings|\.exe$|\.bin$)/i.test(name),415,'Contenu interdit.')
 names.add(name);pos+=46+length+bytes.readUInt16LE(pos+30)+bytes.readUInt16LE(pos+32)
 }
 requireThat(pos===end&&names.has('[Content_Types].xml')&&names.has('word/document.xml'),415,'Document Word invalide.')
 return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
}
export function scanUpload(bytes,file){
 const mime=checkUpload(bytes,file,Number(process.env.MAX_UPLOAD_BYTES||10485760))
 requireThat(process.env.CLAMDSCAN,503,'Analyse antivirus indisponible.')
 const scan=spawnSync(process.env.CLAMDSCAN,['--no-summary','-'],{input:bytes,timeout:30000,shell:false,windowsHide:true})
 requireThat(!scan.error&&scan.status===0&&/OK/.test(scan.stdout.toString()),422,'Document non validé.')
 return {mime,digest:hash(bytes),scan:'propre'}
}
export function fakePDF(kind){
 const cv=kind==='cv'
 const body='BT /F1 17 Tf 48 770 Td (DIGITALIO - DEMONSTRATION) Tj 0 -48 Td /F1 13 Tf ('+(cv?'CV fictif - Exemple Demo':'Projet fictif - Entreprise Demo')+') Tj 0 -30 Td ('+(cv?'Developpement web - React, JS, SQL - 4 ans':'Cadrage Power BI - Casablanca')+') Tj 0 -48 Td (Document genere pour les tests uniquement.) Tj ET'
 const parts=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+body.length+' >>\nstream\n'+body+'\nendstream']
 let src='%PDF-1.4\n',offsets=[]
 parts.forEach((v,i)=>{offsets.push(src.length);src+=(i+1)+' 0 obj\n'+v+'\nendobj\n'})
 return Buffer.from(src+'xref\n0 6\n0000000000 65535 f \n'+offsets.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+src.length+'\n%%EOF\n')
}
