export const CV_LIMIT=3*1024*1024
export const DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
export function inspectCv(name,base64){
 if(typeof name!=='string'||name.length<1||name.length>150||/[\x00-\x1f\x7f/\\]/.test(name)||typeof base64!=='string'||base64.length>Math.ceil(CV_LIMIT/3)*4||base64.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64))return null
 const file=Buffer.from(base64,'base64')
 if(!file.length||file.length>CV_LIMIT)return null
 if(/\.pdf$/i.test(name)&&/^%PDF-[12]\.\d/.test(file.subarray(0,12).toString('ascii'))&&/%%EOF\s*$/.test(file.subarray(-2048).toString('latin1')))return {file,mime:'application/pdf'}
 // DOCX is a ZIP package. Inspect the bounded central directory (never decompress).
 if(!/\.docx$/i.test(name)||file.length<22||file.readUInt32LE(0)!==0x04034b50)return null
 const eocd=file.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]))
 if(eocd<0||eocd+22>file.length||file.readUInt16LE(eocd+4)!==0||file.readUInt16LE(eocd+6)!==0||eocd+22+file.readUInt16LE(eocd+20)!==file.length)return null
 const count=file.readUInt16LE(eocd+10),size=file.readUInt32LE(eocd+12),offset=file.readUInt32LE(eocd+16)
 if(count<3||count>1500||offset+size!==eocd)return null
 let pos=offset,total=0;const filenames=new Set()
 for(let n=0;n<count;n++){
  if(pos+46>eocd||file.readUInt32LE(pos)!==0x02014b50)return null
  const flags=file.readUInt16LE(pos+8),method=file.readUInt16LE(pos+10),packed=file.readUInt32LE(pos+20),unpacked=file.readUInt32LE(pos+24),len=file.readUInt16LE(pos+28),extra=file.readUInt16LE(pos+30),comment=file.readUInt16LE(pos+32),local=file.readUInt32LE(pos+42)
  if(flags&1||![0,8].includes(method)||!len||pos+46+len+extra+comment>eocd||local+30>offset||file.readUInt32LE(local)!==0x04034b50)return null
  const path=file.subarray(pos+46,pos+46+len).toString('utf8')
  if(path.includes('..')||path.startsWith('/')||path.includes('\\')||/vbaProject|activeX|embeddings\//i.test(path)||filenames.has(path))return null
  if(local+30+file.readUInt16LE(local+26)+file.readUInt16LE(local+28)+packed>offset)return null
  total+=unpacked;if(total>30*1024*1024||unpacked>10*1024*1024)return null
  filenames.add(path);pos+=46+len+extra+comment
 }
 if(pos!==eocd||!['[Content_Types].xml','_rels/.rels','word/document.xml'].every(x=>filenames.has(x)))return null
 return {file,mime:DOCX}
}

