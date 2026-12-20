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
 ;/*CALCULATORS*/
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
  const [role,level,city,mode,duration,start,count]=root.querySelectorAll('select,[data-place]')
  const box=root.querySelector('.brief-text'),state=root.querySelector('.copy-state')
  let plain=''
  const update=()=>{
   const r=role.selectedOptions[0]
   if(city.value==='À distance')mode.value='Télétravail'
   mode.disabled=city.value==='À distance'
   const rows=[['Profil',level.value+' · '+count.value+' poste'+(count.value==='1'?'':'s')],['Organisation',city.value==='À distance'?'Télétravail':(city.value.trim()||'Maroc, ville à préciser')+' · '+mode.value],['Durée',duration.value],['Démarrage',start.value],['Compétences à préciser',r.dataset.tools]]
   const node=(tag,t)=>{const a=document.createElement(tag);a.textContent=t;return a}
   const details=document.createElement('dl')
   for(const [k,v] of rows)details.append(node('dt',k),node('dd',v))
   box.replaceChildren(node('h3',r.textContent),node('p',r.dataset.what),details)
   plain=['Fiche de mission · '+r.textContent,r.dataset.what,...rows.map(([k,v])=>k+' — '+v)].join('\n\n')
   state.textContent=''
  }
  root.oninput=root.onchange=update;update()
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
  const backup=$('#mail-backup'),submit=contact.querySelector('button')
  contact.oninput=contact.onchange=e=>{
   if(!e.target.name)return
   status.textContent='';backup.hidden=true;backup.querySelector('textarea').value='';verify(e.target)
  }
  contact.onsubmit=async e=>{
   e.preventDefault()
   for(const field of fields)if(field.name)verify(field)
   if(!contact.reportValidity())return
   if(submit.disabled||contact.querySelector('[data-trap]').value)return
   const values=Object.fromEntries(new FormData(contact))
   const body=['Profil — '+values.profile,'Prénom — '+values.first.trim(),'Nom — '+values.last.trim(),'E-mail — '+values.email.trim(),'Téléphone — '+(values.phone.trim()||'Non renseigné'),'Entreprise — '+(values.company.trim()||'Non renseignée'),'',values.message.trim()].join('\r\n')
   const fallback=()=>{backup.querySelector('textarea').value=body;backup.hidden=false}
   if(contact.dataset.delivery!=='server'||routes){
    fallback()
    const uri='mailto:'+contact.dataset.to+'?subject='+encodeURIComponent(contact.dataset.subject)+'&body='+encodeURIComponent(body)
    if(uri.length>1900){
     status.textContent='Ce message est long. Copiez le texte dans votre messagerie pour l’envoyer en entier.'
    }else{
     status.textContent='Confirmez l’envoi dans votre messagerie.'
     window.location.href=uri
    }
    status.focus()
    return
   }
   submit.disabled=true;status.textContent='Envoi en cours…'
   try{
    const response=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json','X-Digitalio':'contact'},body:JSON.stringify(values),signal:AbortSignal.timeout(26000)})
    if(response.ok&&(await response.json()).ok===true){
     contact.reset();backup.hidden=true;status.textContent='Votre message a été envoyé.'
    }else{
     fallback()
     status.textContent=response.status===429?'Envois trop rapprochés. Patientez avant de réessayer.':'Envoi non confirmé. Vous pouvez nous écrire directement.'
    }
   }catch{fallback();status.textContent='Envoi non confirmé. Vérifiez votre connexion ou utilisez votre messagerie.'}
   finally{submit.disabled=false;status.focus()}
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
 document.addEventListener('click',e=>{const menu=$('.connection-menu[open]');if(menu&&!menu.contains(e.target))menu.open=false})
 document.addEventListener('keydown',e=>{const menu=$('.connection-menu[open]');if(e.key==='Escape'&&menu){menu.open=false;menu.querySelector('summary').focus()}})
 init()
})()
