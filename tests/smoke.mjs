import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {setTimeout as pause} from 'node:timers/promises'
const url='http://127.0.0.1:3389'
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3389'],{stdio:'inherit',env:{...process.env,APP_ORIGIN:url}})
try{
 let r
 for(let i=0;i<40&&!r;i++){await pause(500);r=await fetch(url+'/?signin=1').catch(()=>null)}
 assert.equal(r.status,200)
 const review=await fetch(url)
 assert.equal(review.url,url+'/review.html')
 assert.match(await review.text(),/Names and job IDs masked/)
 assert.match(await (await fetch(url+'/enquiries.html')).text(),/CRM sandbox/)
 assert.match(r.headers.get('cache-control'),/no-store/)
 assert.equal(r.headers.get('referrer-policy'),'same-origin')
 const html=await r.text()
 assert.ok(html.includes('Sign in')&&!html.includes('SAR27'))
 assert.equal((await fetch(url+'/ui.js')).status,200)
 assert.equal((await fetch(url+'/private/shipments.csv')).status,404)
 assert.equal((await fetch(url+'/add',{method:'POST',headers:{origin:url},body:new URLSearchParams()})).status,403)
 assert.equal((await fetch(url+'/logout',{method:'POST',headers:{origin:'https://example.com'}})).status,403)
 console.log('PASS production sign-in screen, private data boundary, write checks')
}finally{server.kill()}
