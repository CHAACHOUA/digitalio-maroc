(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
 const routes=window.snapshot
 const locationPath=()=>routes?location.hash.slice(1)||'/':location.pathname+location.search
 function init(){
 if(routes){
 const page=routes[locationPath().split('?')[0]]||routes['/404']
 $('#app').innerHTML=page.html.replace(/src="\/(cv|pilotage|marrakech|data)\.webp"/g,(_,key)=>'src="'+window.illustrations[key]+'"')
 document.title=page.title
 all('a[href^="/"]').forEach(a=>a.setAttribute('href','#'+a.getAttribute('href')))
 scrollTo({top:0,behavior:'instant'})
 }
 ;(function attachCalculators(compute){
 for(const box of document.querySelectorAll('[data-calc]')){
  const nums=Array.from(box.querySelectorAll('input[type=number]'))
  const find=s=>box.querySelector(s)
  const result=find('[data-total]'),rows=Array.from(box.querySelectorAll('[data-part]'))
  const warn=find('[data-warning]'),save=find('[data-save]'),compare=find('[data-compare]')
  const read=()=>nums.map(n=>n.valueAsNumber)
  const refresh=()=>{
   for(const n of nums){
    n.setAttribute('aria-invalid',String(!n.validity.valid))
    const r=n.closest('label').parentNode.querySelector('[type=range]')
    if(r&&n.validity.valid){r.max=Math.max(+r.dataset.limit,+n.value);r.value=n.value}
   }
   const bad=nums.find(n=>!n.validity.valid)
   warn.textContent=bad?bad.dataset.label+' attend une valeur de '+bad.min+' à '+bad.max+(bad.step==='1'?' en nombres entiers.':' par pas de '+bad.step+'.'):''
   if(save)save.disabled=!!bad
   if(bad){result.textContent='À compléter';rows.forEach(x=>x.textContent='—');return}
   const [amount,lines]=compute(box.dataset.calc,read())
   result.textContent=amount
   rows.forEach((row,i)=>row.textContent=lines[i][1])
  }
  for(const field of box.querySelectorAll('[data-field]')){
   const n=field.querySelector('input[type=number]'),r=field.querySelector('[type=range]')
   if(r)r.oninput=()=>{n.value=r.value;refresh()}
   n.oninput=refresh
  }
  if(save)save.onclick=()=>{
   const title=document.createElement('strong'),p=document.createElement('p')
   title.textContent='Scénario de référence · '+result.textContent
   p.textContent=nums.map(n=>n.dataset.label+' '+n.value+' '+n.dataset.unit).join(' · ')
   compare.replaceChildren(title,p);compare.hidden=false
   save.textContent='Remplacer la référence'
  }
  if(find('[data-clear]'))find('[data-clear]').onclick=()=>{for(const n of nums)n.value=n.defaultValue;compare.hidden=true;compare.replaceChildren();save.textContent='Comparer un scénario';refresh()}
  if(find('[data-print]'))find('[data-print]').onclick=()=>window.print()
  refresh()
 }
})(function compute(kind,values){
 const [a,b,c,d,e]=values
 const money=n=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(n)+' DH'
 const line=(t,n)=>[t,money(n)]
 if(kind==='revenu-mission'){
  const bill=a*b,fees=bill*c/100
  return [money(bill-fees-d-e),[line('Facturation HT',bill),line('Frais de gestion',fees),line('Dépenses',d),line('Retenues saisies',e)]]
 }
 if(kind==='tjm'){
  const total=(a+c+d)/(1-e/100),rate=Math.ceil((a+c+d)*100/((100-e)*b))
  return [money(rate)+'/jour',[line('Facturation nécessaire',total),line('Facturation au TJM arrondi',rate*b),line('Solde après frais et retenues',rate*b*(100-e)/100-c-d)]]
 }
 if(kind==='budget-projet'){
  const work=a*b,extra=(work+c)*d/100
  return [money(work+c+extra),[line('Prestation',work),line('Coûts fixes',c),line('Réserve',extra)]]
 }
 if(kind==='rentabilite'){
  const gain=b*c-d,net=gain*12-a
  return [gain<=0?'Non atteint':(a/gain<0.1?'Moins de 0,1':new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(a/gain))+' mois',[line('Temps valorisé par mois',b*c),line('Gain mensuel après frais',gain),line('Solde à douze mois',net),['Retour sur investissement à un an',new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(net*100/a)+' %']]]
 }
 throw new Error('Outil inconnu')
});
 const skip=$('.skip-main')
 if(skip)skip.onclick=e=>{e.preventDefault();$('#contenu').focus({preventScroll:true});$('#contenu').scrollIntoView()}
 for(const book of all('.casebook')){
  const controls=Array.from(book.querySelectorAll('button'))
  for(const button of controls)button.onclick=()=>{
   for(const option of controls){
    const active=option===button
    option.setAttribute('aria-pressed',String(active))
    document.getElementById(option.getAttribute('aria-controls')).hidden=!active
   }
  }
 }
 const directory=$('#directory'),toggle=$('#menu'),search=directory.querySelector('input')
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
 const matches=(text,term)=>norm(term).split(/\s+/).every(w=>norm(text).includes(w))
 const filterPages=()=>{
  let found=0
  for(const g of all('#directory .dir-group')){
   let count=0
   for(const a of g.querySelectorAll('a')){
    a.hidden=!matches(a.textContent+' '+a.dataset.keys,search.value)
    if(!a.hidden) count++
   }
   g.hidden=!count
   found+=count
  }
  $('#no-page').hidden=found>0
 }
 const close=()=>directory.close()
 toggle.onclick=()=>{
  search.value='';filterPages();directory.showModal();directory.scrollTop=0
  toggle.setAttribute('aria-expanded','true')
  if(matchMedia('(pointer:fine)').matches)search.focus({preventScroll:true})
 }
 directory.onclose=()=>toggle.setAttribute('aria-expanded','false')
 $('#close-dir').onclick=close
 directory.onclick=e=>{
  if(e.target.closest('a')){close();return}
  if(e.target!==directory)return
  const b=directory.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
 }
 search.oninput=filterPages
 search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();directory.querySelector('.dir-group a:not([hidden])')?.click()}}

 for(const finder of all('.role-finder')){
  const input=finder.querySelector('input'),filters=Array.from(finder.querySelectorAll('.role-filter button')),cards=Array.from(finder.querySelectorAll('.role-card')),clear=finder.querySelector('.clear-search')
  let selected=filters[0]
  const refresh=()=>{
   let count=0
   for(const c of cards){
    c.hidden=(selected!==filters[0]&&c.dataset.family!==selected.textContent)||!matches(c.dataset.match,input.value)
    if(!c.hidden)count++
   }
   for(const b of filters)b.setAttribute('aria-pressed',String(b===selected))
   finder.querySelector('.role-count').textContent=count?(count+' fiche'+(count>1?'s métiers':' métier')):'Aucun métier ne correspond à ces critères.'
   clear.hidden=!input.value&&selected===filters[0]
  }
  input.oninput=refresh
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cards.find(c=>!c.hidden)?.click()}}
  for(const b of filters)b.onclick=()=>{selected=b;refresh()}
  clear.onclick=()=>{selected=filters[0];input.value='';refresh();input.focus()}
  refresh()
 }
 for(const root of all('[data-brief]')){
  const [role,level,city,mode,duration,start,count]=root.querySelectorAll('select')
  const box=root.querySelector('.brief-text'),state=root.querySelector('.copy-state')
  let plain=''
  const update=()=>{
   const r=role.selectedOptions[0]
   if(city.value==='À distance')mode.value='Télétravail'
   mode.disabled=city.value==='À distance'
   const rows=[['Profil',level.value+' · '+count.value+' poste'+(count.value==='1'?'':'s')],['Organisation',city.value==='À distance'?'Télétravail':city.value+' · '+mode.value],['Durée',duration.value],['Démarrage',start.value],['Compétences à préciser',r.dataset.tools]]
   const node=(tag,t)=>{const a=document.createElement(tag);a.textContent=t;return a}
   const details=document.createElement('dl')
   for(const [k,v] of rows)details.append(node('dt',k),node('dd',v))
   box.replaceChildren(node('h3',r.textContent),node('p',r.dataset.what),details)
   plain=['Fiche de mission · '+r.textContent,r.dataset.what,...rows.map(([k,v])=>k+' — '+v)].join('\n\n')
   state.textContent=''
  }
  root.onchange=update;update()
  root.querySelector('.copy-brief').onclick=async()=>{try{await navigator.clipboard.writeText(plain);state.textContent='Fiche copiée.'}catch{const sel=getSelection(),range=document.createRange();range.selectNodeContents(box);sel.removeAllRanges();sel.addRange(range);state.textContent='Texte sélectionné. Utilisez la commande Copier.'}}
  root.querySelector('[data-download]').onclick=()=>{
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff'+plain],{type:'text/plain;charset=utf-8'}))
   a.href=url;a.download='Digitalio-mission-'+role.value+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
  }
 }



 if($('#print'))$('#print').onclick=()=>window.print()
 if($('#share'))$('#share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('#share').textContent='Lien copié'}catch{prompt('Copiez ce lien',location.href)}}
 const contact=$('#contact-form')
 if(contact){
  const status=contact.querySelector('[role=status]'),fields=contact.elements
  const verify=field=>{
   const value=field.value.trim()
   let error=''
   if(field.required&&!value)error=field.name==='profile'?'Choisissez votre profil.':'Renseignez ce champ.'
   else if(field.name==='phone'&&value&&(!/^\+?[\d ().-]+$/.test(value)||!/^\d{7,15}$/.test(value.replace(/\D/g,''))))error='Indiquez un numéro de téléphone valide ou laissez ce champ vide.'
   else if(field.name==='email'&&field.validity.typeMismatch)error='Vérifiez votre adresse e-mail.'
   field.setCustomValidity(error)
   if(field.hasAttribute('aria-invalid')||field.validity.valid)showError(field)
  }
  const showError=field=>{
   const note=document.getElementById('issue-'+field.name)
   if(!note)return
   note.textContent=field.validationMessage
   field.setAttribute('aria-invalid',String(!field.validity.valid))
  }
  for(const field of fields)if(field.name){
    const message=document.createElement('span')
    message.id='issue-'+field.name;message.className='issue'
    message.setAttribute('role','alert')
    field.setAttribute('aria-describedby',message.id)
    field.after(message)
    field.oninvalid=()=>showError(field)
  }
  contact.oninput=e=>{status.textContent='';verify(e.target)}
  contact.onchange=e=>{status.textContent='';verify(e.target)}
  contact.onsubmit=e=>{
   e.preventDefault()
   for(const field of fields)if(field.name)verify(field)
   if(!contact.reportValidity())return
   status.textContent='Formulaire valide. Ce test n’a envoyé ni enregistré votre message.'
   status.focus()
  }
  contact.querySelector('button').disabled=false
 }
 let ex=$('#example')
 async function approvedSample(){
 const f=$('#fixture')?.files?.[0]
 if(!f)return undefined
 const ext=f.name.split('.').pop().toLowerCase()
 const sample=all('[data-example]').find(a=>a.dataset.example===ext)
 if(!sample||f.size>12000)throw Error('Sélectionnez le PDF ou le DOCX fictif proposé sur cette page.')
 const content=btoa(String.fromCharCode(...new Uint8Array(await f.arrayBuffer())))
 if(content!==sample.getAttribute('href').split(',')[1])throw Error('Ce document est différent des exemples. Aucun envoi effectué.')
 return {ext,content}
 }
 if($('#fixture'))$('#fixture').onchange=async()=>{
 const status=$('#fileStatus')
 try{const item=await approvedSample();status.textContent='Exemple '+(item?.ext||'pdf').toUpperCase()+' prêt pour le test.'}
 catch(err){status.textContent=err.message}
 }
 if(ex)ex.onsubmit=async e=>{
 e.preventDefault()
 const out=ex.querySelector('[role=status]'),button=ex.querySelector('button')
 button.disabled=true
 try{
 const file=await approvedSample()
 if(!window.live){out.textContent='Formulaire de test vérifié. Ce formulaire de démonstration ne transmet et ne sauvegarde aucune donnée.';button.disabled=false;out.focus();return}
 const r=await fetch('/api/demo',{method:'POST',headers:{'Content-Type':'application/json','X-Digitalio':'1'},body:JSON.stringify({type:ex.dataset.kind,job:new URLSearchParams(location.search).get('offre'),ack:ex.elements.ack.checked,pool:!!ex.elements.pool?.checked,file,key:ex.dataset.key||=crypto.randomUUID()})})
 const v=await r.json()
 if(!r.ok)throw Error(v.error)
 if(ex.dataset.kind==='cv'){location.assign('/candidature-confirmation');return}
 out.textContent='Test enregistré dans la base de démonstration. Référence '+v.ref+'. Aucun e-mail n’a été envoyé.';button.textContent='Test enregistré'
 for(const field of ex.elements)field.disabled=true
 }catch(err){out.textContent=err.message||'Connexion impossible. Réessayez.';button.disabled=false}
 out.focus()
 }
 const f=$('#filters')
 if(f){
 let page=1
 const q=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 function draw(){
 const values=Object.fromEntries(new FormData(f))
 const results=(window.offers||[]).filter(j=>Object.entries(values).every(([k,v])=>!v||k==='order'||(k==='q'?q(j.text).includes(q(v)):j[k].split(',').some(t=>t.trim()===v))))
 if(values.order==='asc')results.reverse()
 if(!window.offers?.length)return
 $('#results').innerHTML=results.length?'<div class="grid">'+results.slice((page-1)*6,page*6).map(j=>j.html).join('')+'</div>':'<div class="empty">Aucun résultat. Essayez un autre filtre.</div>'
 $('#pager').replaceChildren()
 if(results.length>6)for(let i=1;i<=Math.ceil(results.length/6);i++){let b=document.createElement('button');b.textContent=i;b.className='btn'+(page===i?'':' out');b.onclick=()=>{page=i;draw()};$('#pager').append(b)}
 }
 f.oninput=()=>{page=1;draw()};f.onsubmit=e=>e.preventDefault();f.onreset=()=>setTimeout(f.oninput,0);draw()
 }
 }
 if(routes)addEventListener('hashchange',init)
 init()
})()
