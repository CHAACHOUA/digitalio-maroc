import {crc32} from 'node:zlib'
import {fakePDF,checkUpload,requireThat as must} from './security.mjs'
// Archive OOXML sans compression pour des exemples constants reproductibles.
function archive(entries){
 const files=[],directory=[]
 let offset=0
 for(const [path,xml] of entries){
 const name=Buffer.from(path),data=Buffer.from(xml),header=Buffer.alloc(30)
 header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);header.writeUInt16LE(33,12)
 header.writeUInt32LE(crc32(data),14)
 header.writeUInt32LE(data.length,18);header.writeUInt32LE(data.length,22);header.writeUInt16LE(name.length,26)
 const index=Buffer.alloc(46)
 index.writeUInt32LE(0x02014b50);index.writeUInt16LE(20,4)
 header.copy(index,6,4);index.writeUInt32LE(offset,42)
 directory.push(index,name);files.push(header,name,data)
 offset+=header.length+name.length+data.length
 }
 const catalog=Buffer.concat(directory),end=Buffer.alloc(22)
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10)
 end.writeUInt32LE(catalog.length,12);end.writeUInt32LE(offset,16)
 return Buffer.concat([...files,catalog,end])
}
const mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
function word(kind){
 const cv=kind==='cv',lines=['DIGITALIO MAROC',cv?'CV fictif · Exemple Démo':'Besoin fictif · Entreprise Démo',cv?'Développement web à Marrakech':'Conseil IT à Casablanca',cv?'JavaScript, React et SQL · 4 ans d’expérience':'Cadrage d’un tableau de bord Power BI',cv?'Disponibilité dans un mois · CDI':'Durée estimée de deux mois','Document réservé aux tests. Aucune personne ni mission réelle.']
 return archive([
 ['[Content_Types].xml',`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${mime}.main+xml"/></Types>`],
 ['_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
 ['word/document.xml',`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${lines.map((s,i)=>`<w:p><w:pPr><w:spacing w:before="${i===5?700:150}" w:after="140"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${i<2?'<w:b/>':''}<w:color w:val="${i===0?'2478CF':'102B46'}"/><w:sz w:val="${[25,42,30,26,26,21][i]}"/></w:rPr><w:t>${s}</w:t></w:r></w:p>`).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>`]
 ])
}
export function fixture(kind,ext){
 return ext==='pdf'?fakePDF(kind):word(kind)
}
export function fileExample(type){
 const buttons=['pdf','docx'].map(ext=>{
 const file=fixture(type,ext),format=checkUpload(file,'demo.'+ext)
 return `<a class="link" data-example="${ext}" href="data:${format};base64,${file.toString('base64')}" download="digitalio-${type}.${ext}">Exemple ${ext.toUpperCase()}</a>`
 }).join('')
 return `<div class="full demo-doc"><h3>${type==='cv'?'CV':'Pièce jointe'} de démonstration</h3><p>Un PDF fictif est déjà joint. Pour tester un autre format, téléchargez l’un des exemples et sélectionnez-le sans le modifier.</p><div class="examples">${buttons}</div><label>Remplacer le PDF de test<input type="file" id="fixture" accept=".pdf,.docx"></label><p id="fileStatus" role="note">Seuls ces deux documents fictifs sont acceptés. Ne choisissez aucun document personnel.</p></div>`
}
export function checkedFixture(type,file){
 if(file==null)return fixture(type,'pdf')
 must(['cv','poste','besoin'].includes(type)&&['pdf','docx'].includes(file.ext)&&typeof file.content==='string'&&file.content.length<16000,415,'Document non autorisé.')
 const expected=fixture(type,file.ext)
 must(file.content===expected.toString('base64'),415,'Seuls les exemples fictifs intacts sont acceptés.')
 return Buffer.from(file.content,'base64')
}
