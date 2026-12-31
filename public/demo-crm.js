const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const stages=['New','Quoted','Won','Lost']
function tracker(entries,shipments){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())
 const due=e=>['Won','Lost'].includes(e.stage)?'Closed':e.follow_up<today?'Overdue':e.follow_up===today?'Today':'Upcoming'
 const list=(title,headers,rows)=>'<section class=grid><article><h2>'+title+'</h2><div class=scroll><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<p>No records here yet.</p>')+'</div></article></section>'
 const field=(key,label,type='text')=>'<label>'+label+'<input required name="'+key+'" type="'+type+'" maxlength=100></label>'
 const cards=['Overdue','Today','Upcoming'].map(tag=>'<article><b>'+tag+'</b><strong class=big>'+entries.filter(e=>due(e)===tag).length+'</strong></article>').join('')
 const fields=field('customer','Customer')+field('contact','Contact')+'<label>Mode<select name=mode><option>Air</option><option>Sea</option></select></label>'+field('origin','Origin')+field('destination','Destination')+field('expected_volume','Expected volume with units')+field('follow_up','Follow-up','date')
 const entry=e=>[due(e),esc(e.customer),esc(e.contact),esc(e.mode),esc(e.origin)+' → '+esc(e.destination),esc(e.expected_volume),
 '<form class=flex method=post action=/change><input type=hidden name=id value="'+esc(e.id)+'"><input aria-label="Follow-up" type=date required name=follow_up value="'+esc(e.follow_up)+'"><select aria-label="Stage" name=stage>'+stages.map(s=>'<option '+(s===e.stage?'selected':'')+'>'+s+'</option>').join('')+'</select><button>Save</button></form>']
 const columns=['Due','Customer','Contact','Mode','Route','Volume','Follow-up and stage']
 return '<p>'+today+' · India time</p><section class="grid alerts">'+cards+'</section><section id=enquiries class=grid><article><h2>New enquiry</h2><form class=entry method=post action=/add>'+fields+'<button class=primary>Add enquiry</button></form></article></section><div id=follow>'+
 list('Due today and overdue',columns,entries.filter(e=>['Overdue','Today'].includes(due(e))).map(entry))+
 list('Upcoming and closed',columns,entries.filter(e=>['Upcoming','Closed'].includes(due(e))).map(entry))+
 '</div><div id=shipments>'+list('My shipments',['Job','Revenue · INR','Status','Invoice','Payment','Attention'],shipments.map(s=>[s.job,s.revenue==null?'—':Number(s.revenue).toLocaleString('en-IN',{minimumFractionDigits:2}),s.status,s.invoice,s.payment||'Unpaid',s.status==='Delivered'&&!s.invoice?'Check invoice':s.invoice&&!s.payment&&Date.parse('2026-12-15')-Date.parse(s.invoice)>60*86400000?'Unpaid over 60 days':'—'].map(esc)))+'</div>'
}

const samples=[{"job": "DEMO00024", "revenue": 113888.13, "status": "Delivered", "invoice": "2026-11-22", "payment": null}, {"job": "DEMO00048", "revenue": 179036.0, "status": "Delivered", "invoice": "2026-10-16", "payment": null}, {"job": "DEMO00072", "revenue": 78363.0, "status": "Booked", "invoice": null, "payment": null}, {"job": "DEMO00096", "revenue": 106015.0, "status": "Delivered", "invoice": "2026-11-23", "payment": null}, {"job": "DEMO00120", "revenue": 112364.0, "status": "Delivered", "invoice": "2026-10-14", "payment": null}, {"job": "DEMO00144", "revenue": 226549.06, "status": "Delivered", "invoice": "2026-09-24", "payment": null}, {"job": "DEMO00168", "revenue": 135953.44, "status": "Delivered", "invoice": "2026-11-24", "payment": null}, {"job": "DEMO00192", "revenue": 295764.0, "status": "Delivered", "invoice": "2026-10-20", "payment": null}, {"job": "DEMO00216", "revenue": 303563.0, "status": "Delivered", "invoice": "2026-09-25", "payment": null}, {"job": "DEMO00240", "revenue": 301465.0, "status": "Delivered", "invoice": "2026-11-15", "payment": null}, {"job": "DEMO00264", "revenue": 218131.0, "status": "Delivered", "invoice": "2026-10-17", "payment": null}, {"job": "DEMO00288", "revenue": 177188.0, "status": "Delivered", "invoice": "2026-09-20", "payment": null}, {"job": "DEMO00312", "revenue": 72788.0, "status": "Delivered", "invoice": "2026-11-25", "payment": null}, {"job": "DEMO00336", "revenue": 295678.0, "status": "Delivered", "invoice": "2026-10-19", "payment": null}, {"job": "DEMO00360", "revenue": 203494.0, "status": "Delivered", "invoice": "2026-09-15", "payment": null}, {"job": "DEMO00384", "revenue": 293424.0, "status": "Booked", "invoice": null, "payment": null}, {"job": "DEMO00408", "revenue": 324964.0, "status": "Delivered", "invoice": "2026-10-19", "payment": null}, {"job": "DEMO00432", "revenue": 41568.0, "status": "Delivered", "invoice": "2026-09-18", "payment": null}, {"job": "DEMO00456", "revenue": 124350.0, "status": "Delivered", "invoice": "2026-11-19", "payment": null}, {"job": "DEMO00480", "revenue": 125053.0, "status": "Delivered", "invoice": "2026-10-19", "payment": null}, {"job": "DEMO00504", "revenue": 66413.0, "status": "Delivered", "invoice": "2026-09-16", "payment": null}, {"job": "DEMO00528", "revenue": 99171.0, "status": "In transit", "invoice": null, "payment": null}, {"job": "DEMO00552", "revenue": 176690.0, "status": "Delivered", "invoice": null, "payment": null}, {"job": "DEMO00576", "revenue": 41520.0, "status": "Delivered", "invoice": "2026-09-20", "payment": null}, {"job": "DEMO00600", "revenue": 146745.0, "status": "Delivered", "invoice": "2026-11-24", "payment": null}, {"job": "DEMO00624", "revenue": 328028.76, "status": "Delivered", "invoice": "2026-10-25", "payment": null}, {"job": "DEMO00648", "revenue": 289226.0, "status": "Delivered", "invoice": "2026-09-24", "payment": null}, {"job": "DEMO00672", "revenue": 174153.0, "status": "Delivered", "invoice": "2026-11-21", "payment": null}, {"job": "DEMO00696", "revenue": 327005.0, "status": "Delivered", "invoice": "2026-10-19", "payment": null}, {"job": "DEMO00720", "revenue": 85630.0, "status": "Delivered", "invoice": "2026-09-14", "payment": null}];
const storageKey='freight-demo-v1'
const workspace=document.getElementById('workspace')
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())
const seed=[{id:'sample',customer:'Example Trading',contact:'Demo buyer',mode:'Air',origin:'BOM',
 destination:'DXB',expected_volume:'2 pallets',follow_up:today,stage:'New'}]
let entries=seed
try { entries=JSON.parse(localStorage.getItem(storageKey))||seed } catch {}
function draw(){
 workspace.innerHTML=tracker(entries,samples)
}
workspace.addEventListener('submit',event=>{
 event.preventDefault()
 const fields=Object.fromEntries(new FormData(event.target))
 if(fields.id){
  const item=entries.find(e=>e.id===fields.id)
  if(!item||!stages.includes(fields.stage))return
  item.stage=fields.stage
  item.follow_up=fields.follow_up
 }else{
  entries.unshift({...fields,id:crypto.randomUUID(),stage:'New'})
 }
 draw()
 try {localStorage.setItem(storageKey,JSON.stringify(entries))}
 catch {workspace.insertAdjacentHTML('afterbegin','<p>Storage unavailable. Changes will last only until you reload.</p>')}
})
draw()
