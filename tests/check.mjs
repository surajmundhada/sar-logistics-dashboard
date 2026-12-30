import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const db = new PGlite()
const id = n => '00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const rows = async sql => (await db.query(sql)).rows
const denied = sql => assert.rejects(rows(sql),{code:'42501'})
const login = n => db.exec(`reset role; set role authenticated; set request.uid='${id(n)}';`)

await db.exec(`
 create role anon;
 create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$
 select current_setting('request.uid',true)::uuid $$;
 grant usage on schema auth to authenticated;
`)
await db.exec(readFileSync('supabase/migrations/202612300001_access.sql','utf8'))
await db.exec(`
 insert into auth.users values ${[1,2,3,4,5,6].map(n=>"('"+id(n)+"')").join(',')};
 insert into sar.zones values ('West'),('East');
 insert into sar.branches values ('A','West'),('B','West'),('C','East');
 insert into sar.salespeople values ('${id(11)}','One','A'),('${id(12)}','Two','B');
 insert into sar.profiles values
 ('${id(1)}','sales',null,null,'${id(11)}',true),
 ('${id(2)}','sales',null,null,'${id(12)}',true),
 ('${id(3)}','branch',null,'A',null,true),
 ('${id(4)}','zone','West',null,null,true),
 ('${id(5)}','leadership',null,null,null,true);
 insert into sar.shipments(job,branch,rep,owner_verified,status,customer,mode,direction,origin,destination,source_row,raw_record,date_method)
 select x,x,case when x='B' then '${id(12)}' else '${id(11)}' end::uuid,x!='C',
 'Delivered','Demo','Air','Import','X','Y',1,'{}','calendar' from sar.branches b(id,zone) cross join lateral (select b.id as x) v;
 insert into sar.shipment_financials(job,currency,revenue,cost,eligible)
 select job,'INR',100,125,job!='A' from sar.shipments;
 insert into sar.shipment_issues select job,'check','review','example' from sar.shipments;
 set role anon;
`)
await denied('select * from public.enquiries')
await denied('select * from public.my_shipments()')
await denied('select * from sar.shipments')
console.log('PASS signed out')
for(const [user,scope] of [[1,''],[2,''],[3,'A'],[4,'AB'],[5,'ABC'],[6,'']]){
 await login(user)
 for(const table of ['shipments','shipment_financials','shipment_issues']){
  assert.equal((await rows('select job from sar.'+table+' order by job')).map(x=>x.job).join(''),scope)
 }
 const feed=await rows('select * from public.my_shipments()')
 assert.deepEqual(feed.map(x=>x.job),user===1?['A']:user===2?['B']:[])
 if(feed.length) assert.deepEqual(Object.keys(feed[0]),['job','revenue','status','invoice','payment'])
 await denied("update sar.profiles set role='leadership'")
}
assert.deepEqual(await rows('select * from public.enquiries'),[])
console.log('PASS branch, zone, leadership, unassigned, verified owner and field scope')
const add="insert into public.enquiries(customer,contact,mode,origin,destination,expected_volume,follow_up) values ('Demo','Test','Air','X','Y','10 kg',current_date)"
await login(1)
const [entry]=await rows(add+' returning *')
assert.equal(entry.owner_id,id(11))
assert.equal(entry.stage,'New')
await denied("update public.enquiries set owner_id='"+id(12)+"'")
await denied(add.replace('(customer', '(owner_id,customer').replace("('Demo'", "('"+id(12)+"','Demo'"))
await assert.rejects(rows("update public.enquiries set stage='Invalid'"),{code:'23514'})
await rows("update public.enquiries set stage='Quoted'")
for(const n of [2,3,4,5,6]){
 await login(n)
 assert.deepEqual(await rows('select * from public.enquiries'),[])
 assert.deepEqual(await rows("update public.enquiries set stage='Lost' returning id"),[])
}
await login(1)
assert.deepEqual(await rows('select stage from public.enquiries'),[{stage:'Quoted'}])
await db.exec("reset role; update sar.profiles set active=false")
await login(1)
assert.deepEqual(await rows('select * from public.my_shipments()'),[])
assert.deepEqual(await rows('select * from public.enquiries'),[])
console.log('PASS owner-only CRM, stage checks, spoof attempts and access revocation')
await db.close()
