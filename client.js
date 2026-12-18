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
 const nav=$('#nav'),toggle=$('#menu')
 toggle.onclick=()=>{toggle.setAttribute('aria-expanded',nav.classList.toggle('open'))}
 all('nav summary').forEach(s=>s.onclick=()=>all('nav details').forEach(d=>{if(d!==s.parentElement)d.open=false}))
 if($('#print'))$('#print').onclick=()=>window.print()
 if($('#share'))$('#share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('#share').textContent='Lien copié'}catch{prompt('Copiez ce lien',location.href)}}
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
 document.addEventListener('click',e=>{if(!e.target.closest('nav details'))all('nav details').forEach(d=>d.open=false);if(!e.target.closest('header')){$('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')}})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){all('nav details').forEach(d=>d.open=false);$('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')}})
 if(routes)addEventListener('hashchange',init)
 init()
})()
