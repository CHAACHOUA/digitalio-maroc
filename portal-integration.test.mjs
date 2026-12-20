import {strict as assert} from 'node:assert'
import {readCookie,validRequest} from './api/portal.js'
import gate from './api/portal-page.js'
import cv from './api/cv.js'
import {inspectCv} from './cv-inspect.mjs'
import {readFileSync} from 'node:fs'
const req={method:'POST',headers:{origin:'https://www.e-digitalio.com','x-digitalio':'portal','content-type':'application/json'},body:{action:'access'}}
assert(validRequest(req))
assert(!validRequest({...req,headers:{...req.headers,origin:'https://invalid.example'}}))
assert(!validRequest({...req,headers:{...req.headers,'x-digitalio':'contact'}}))
assert(!validRequest({...req,body:{x:'a'.repeat(25000)}}))
assert.equal(readCookie('a=1; __Host-digitalio-session=abc','__Host-digitalio-session'),'abc')
assert.equal(readCookie('__Host-digitalio-session=abc; __Host-digitalio-session=def','__Host-digitalio-session'),'')
const stub=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(s){this.code=s;return this},end(){},json(v){this.body=v}})
for(const space of ['admin','candidate','consultant','company']){const res=stub();await gate({method:'GET',headers:{},query:{space}},res);assert.equal(res.code,303);assert.equal(res.headers.Location,'/connexion?espace='+({admin:'admin',company:'entreprise',candidate:'candidat',consultant:'candidat'}[space]));assert.equal(res.headers['X-Robots-Tag'],'noindex, nofollow')}
const response=stub();await cv(req,response);assert.equal(response.code,401)
assert.equal(inspectCv('evil.pdf',Buffer.from('not pdf').toString('base64')),null)
// Minimal structural fixture only, not a document accepted by a malware scanner.
const pdf=Buffer.from('%PDF-1.7\nminimal test\n%%EOF').toString('base64');assert.equal(inspectCv('test.pdf',pdf).mime,'application/pdf');assert.equal(inspectCv('test.exe',pdf),null);assert.equal(inspectCv('../test.pdf',pdf),null);assert.equal(inspectCv('test.docx',pdf),null)
const html=readFileSync('dist/connexion/index.html','utf8');assert(html.includes('noindex,nofollow'));assert(!html.includes('access_token'));assert(!readFileSync('dist/sitemap.xml','utf8').includes('/connexion'))
console.log('OK: origine, CSRF, cookies, quatre routes privées, upload anonyme refusé, signatures et indexation.')
