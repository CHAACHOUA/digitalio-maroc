import assert from 'node:assert/strict'
import handler,{jobDocument,publishedJobs} from './api/jobboard.js'
const day=n=>new Date(Date.now()+n*86400000).toISOString()
const offer={slug:'test-offre',ref:'TEST',title:'Développeur <IT>',description:'Description de test <script>non-executable</script>',missions:'Missions de test uniquement.',skills:'TypeScript',training:'',city:'Rabat',field:'Développement',contract:'CDI',mode:'Hybride',experience:'3 ans',tech:'TypeScript',salary:'',company:'Digitalio',published:day(-1),expires:day(30),verified:true,demo:false}
const result=await publishedJobs('test',async()=>({ok:true,json:async()=>[offer,{...offer,slug:'expired',expires:day(-1)},{...offer,slug:'draft',verified:false},{...offer,slug:'demo',demo:true}]}))
assert.equal(result.length,1)
const detail=jobDocument('/offres-emploi/test-offre',{production:true,jobs:result})
assert.match(detail,/JobPosting/)
assert.match(detail,/offre=test-offre/)
assert.ok(!detail.includes('<script>non-executable</script>'))
const list=jobDocument('/offres-emploi',{production:true,jobs:result})
assert.match(list,/id="filters"/)
assert.match(list,/offres-emploi\/test-offre/)
assert.match(jobDocument('/offres-emploi',{production:true,jobs:[]}),/Candidature spontanée/)
assert.match(jobDocument('/',{production:true,jobs:[]}),/Offres d[’']emploi récentes/)
const headers={}
const res={code:0,setHeader(k,v){headers[k]=v},status(v){this.code=v;return this},send(v){this.body=v;return this},end(){return this}}
process.env.SUPABASE_URL='https://vtnchsjrrwkbunketenm.supabase.co'
process.env.SUPABASE_PUBLISHABLE_KEY='test'
globalThis.fetch=async()=>({ok:true,json:async()=>result})
await handler({method:'GET',query:{route:'detail',slug:'unknown'}},res)
assert.equal(res.code,404)
assert.doesNotMatch(res.body,/JobPosting/)
await handler({method:'GET',query:{route:'sitemap'}},res)
assert.equal(res.code,200)
assert.match(res.body,/offres-emploi\/test-offre/)
assert.doesNotMatch(res.body,/espace-candidat/)
globalThis.fetch=async()=>({ok:false})
await handler({method:'GET',query:{route:'list'}},res)
assert.equal(res.code,503)
await handler({method:'GET',query:{route:'home'}},res)
assert.equal(res.code,200)
assert.match(res.body,/Offres temporairement indisponibles/)
console.log('OK · jobboard dynamique, données structurées, expiration, sitemap, CTA et indisponibilité')
